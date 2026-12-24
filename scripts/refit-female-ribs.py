"""Fit the supplemental rib cage to the female HRA organs, in millimeters.

Call refit_ribs(reader) with the original composite AtlasReader from
import-female-bonehub-skeleton.py. The caller owns normals, bounds and packing.
This offline registration used Python 3.11, NumPy 2.4.6 and SciPy 1.17.1.
"""

from hashlib import sha256

import numpy as np
from scipy import ndimage, optimize, sparse
from scipy.spatial import cKDTree

# Original 24 rib and two cartilage meshes in concept order, including indices.
# Refuse to apply a second displacement or to refit an unreviewed source.
ORIGINAL = "e02afb92e1726bae033f4bebdec7c92366504efa704f095cb823f2b29af6fe66"


def length(points):
    return np.linalg.norm(points, axis=-1)


def ramp(value):
    t = np.clip(value, 0, 1)
    return t * t * (3 - 2 * t)


def organ_distance(reader, identifier):
    """A 1 mm volume of the combined organ, including shared-wall segments."""
    meshes = [reader.mesh_mm(pid) for pid in reader.concepts[identifier]]
    points = np.vstack([p for p, _ in meshes])
    lo, hi = np.floor(points.min(0) - 18), np.ceil(points.max(0) + 18)
    surface = np.zeros((hi - lo).astype(int) + 1, dtype=bool)
    for vertices, faces in meshes:
        a, b, c = vertices[faces].transpose(1, 0, 2)
        u, v = b - a, c - a
        # Sample both sides of each triangle at no more than 0.5 mm spacing.
        counts = np.ceil(2 * np.maximum(length(u), length(v))).astype(int)
        for n in np.unique(counts):
            rows = counts == n
            i, j = np.tril_indices(n + 1)
            samples = (
                a[rows, None, :]
                + (j / n)[None, :, None] * u[rows, None, :]
                + ((i - j) / n)[None, :, None] * v[rows, None, :]
            )
            surface[tuple(np.rint(samples.reshape(-1, 3) - lo).astype(int).T)] = True

    solid = ndimage.binary_fill_holes(ndimage.binary_closing(surface, iterations=2))
    distance = ndimage.distance_transform_edt
    field = (distance(~solid) - distance(solid)).astype(np.float32)
    # Smooth stair steps and compensate for rasterizing the outer shell itself.
    field = ndimage.gaussian_filter(field, 1.1) + 0.6

    def query(xyz):
        out = np.zeros((len(xyz), 4))
        out[:, 0] = 100
        in_grid = ((xyz > lo + 1) & (xyz < hi - 1)).all(1)
        coords = (xyz[in_grid] - lo).T

        def sample(q):
            return ndimage.map_coordinates(field, q, order=1)

        out[in_grid, 0] = sample(coords)
        for j, step in enumerate(np.eye(3)):
            offset = step[:, None]
            out[in_grid, j + 1] = (
                sample(coords + offset) - sample(coords - offset)
            ) / 2
        return out

    return query


def spline(points, mobility):
    """Shared 20 mm cubic B-spline lattice across ribs and all cartilage bars."""
    coordinates = points / 20
    anchor = np.floor(coordinates).astype(int) - 1
    t = coordinates - np.floor(coordinates)
    weights = (
        np.stack(
            [
                (1 - t) ** 3,
                4 - 6 * t * t + 3 * t**3,
                1 + 3 * t + 3 * t * t - 3 * t**3,
                t**3,
            ]
        )
        / 6
    )
    anchor -= anchor.min(0)
    dims = anchor.max(0) + 4
    shifts = np.indices((4, 4, 4)).reshape(3, -1)
    columns = np.ravel_multi_index(anchor.T, dims)[:, None] + np.ravel_multi_index(
        shifts, dims
    )
    rows = np.arange(len(points))
    data = np.prod(
        weights[shifts[:, None, :], rows[:, None], np.arange(3)[:, None, None]], axis=0
    )
    used = np.unique(columns)
    basis = sparse.csr_matrix(
        (
            data.ravel(),
            np.searchsorted(used, columns).ravel(),
            np.arange(0, data.size + 1, 64),
        ),
        shape=(len(points), len(used)),
    )
    basis = sparse.diags(mobility) @ basis
    basis.data[basis.data < 1e-5] = 0
    basis.eliminate_zeros()
    return basis


def elastic_energy(points, faces, mobility):
    """Regularize displacement gradients and penalize relative edge strain."""
    pairs = faces[:, [[0, 1], [1, 2], [2, 0]]].reshape(-1, 2)
    edges = np.unique(np.sort(pairs, axis=1), axis=0)
    sizes = length(points[edges[:, 0]] - points[edges[:, 1]])
    active = (sizes > 0.15) & (mobility[edges].max(1) > 0)
    weights = 1 / np.maximum(sizes[active], 0.45)
    edges = edges[active]
    difference = sparse.csr_matrix(
        (
            np.column_stack([weights, -weights]).ravel(),
            edges.ravel(),
            np.arange(0, 2 * len(edges) + 1, 2),
        ),
        shape=(len(edges), len(points)),
    )
    transpose = difference.T.tocsr()
    original = difference @ points
    initial_length = length(original)

    def evaluate(displacement):
        gradient = difference @ displacement
        deformed = original + gradient
        size = length(deformed)
        strain = size - initial_length
        excess = np.maximum(np.abs(strain) - 0.095, 0)
        value = (
            1.1 * np.sum(gradient**2) + 42 * np.sum(strain**2) + 770 * np.sum(excess**2)
        )
        force = (42 * strain + 770 * np.sign(strain) * excess) / np.maximum(size, 1e-10)
        return value, transpose @ (1.1 * gradient + deformed * force[:, None])

    return evaluate


def solve(points, faces, mobility, guards, organs):
    """Alternate local organ clearance constraints and a smooth cage fit."""
    basis = spline(points, mobility)
    transpose = basis.T.tocsr()
    elastic = elastic_energy(points, faces, mobility)
    anchor_cost = 3 * ramp((5 - guards) / 3)[:, None]

    def envelopes(xyz):
        fields = np.stack([read(xyz) for read in organs], axis=1)
        closest = np.argmin(fields[:, :, 0], axis=1)
        return fields[np.arange(len(xyz)), closest]

    def loss(x):
        controls = x.reshape(-1, 3)
        d = basis @ controls
        residual = np.minimum(np.einsum("ij,ij->i", unit, d[mask]) * weight - target, 0)
        value, grad = elastic(d)
        value += (
            np.sum(residual**2)
            + np.sum(d * d * anchor_cost)
            + 0.022 * np.sum(controls**2)
        )
        grad[mask] += unit * (residual * weight)[:, None]
        grad += anchor_cost * d
        return value / 2, (transpose @ grad + 0.022 * controls).ravel()

    initial = envelopes(points)
    margin = 1.85
    x = np.zeros(3 * basis.shape[1])
    # A small outward bias near the lung bases stops the cage sliding down
    # into the narrow interval between the thoracic and abdominal organs.
    for i, limit in enumerate([95, 85, 80, 75, 70, 65, 60]):
        d = basis @ x.reshape(-1, 3)
        data = envelopes(points + d) if i else initial
        mask = (initial[:, 0] < margin + (7 if i else 0)) & (mobility > 0)
        weight = np.sqrt(ramp((guards[mask] - (2 if i else 3)) / 9.5))
        unit = data[mask, 1:]
        unit[:, 1] *= 0.4 if i else 0.1
        if i:
            outward = points[mask] * [0.45, 0, 1] + [0, 0, 85]
            outward /= np.maximum(length(outward)[:, None], 1)
            unit += outward * ramp((1230 - points[mask, 1]) / 25)[:, None] * 0.95
        unit /= np.maximum(length(unit)[:, None], 0.5 if i else 0.2)
        target = (
            margin - data[mask, 0] + np.einsum("ij,ij->i", unit, d[mask])
        ) * weight
        result = optimize.minimize(
            loss,
            x,
            method="L-BFGS-B",
            jac=True,
            options={"ftol": 1e-7, "maxiter": limit},
        )
        if not np.isfinite(result.fun) or result.status not in (0, 1):
            raise ValueError(f"Rib registration failed. {result.message}")
        x = result.x
    return basis @ x.reshape(-1, 3)


def check_shape(identifier, original, fitted, faces):
    def measures(points):
        a, b, c = points[faces].transpose(1, 0, 2)
        normals = np.cross(b - a, c - a)
        volume = np.sum((a - points.mean(0)) * normals) / 6
        return normals, volume

    old, old_volume = measures(original)
    new, new_volume = measures(fitted)
    if abs(new_volume / old_volume - 1) > 0.03:
        raise ValueError(f"{identifier} volume changed by more than 3%")
    if np.any(np.sum(old * new, axis=1) <= 0.65 * length(old) * length(new)):
        raise ValueError(f"{identifier} has a folded or excessively rotated face")
    if length(fitted - original).max() > 13:
        raise ValueError(f"{identifier} moved by more than 13 mm")


def refit_ribs(reader):
    """Return changed positions keyed by mesh ID. Never modify reader or files."""
    ids = reader.concepts["BH:ribs"] + reader.concepts["BH:costal-cartilages"]
    digest = sha256()
    meshes = {}
    offset = 0
    triangles = []
    for pid in ids:
        vertices, faces = reader.mesh_mm(pid)
        digest.update(vertices.astype("<f4").tobytes())
        digest.update(faces.astype("<u4").tobytes())
        meshes[pid] = (vertices, faces, slice(offset, offset + len(vertices)))
        triangles.append(faces + offset)
        offset += len(vertices)
    if digest.hexdigest() != ORIGINAL:
        raise ValueError(
            "Expected the original registered rib cage. It was already fitted or changed."
        )

    vertices = np.vstack([v for v, _, _ in meshes.values()])

    def near(keys):
        return cKDTree(reader.group_mm(keys)).query(vertices)[0]

    clavicle = near(["BH:CLAVICLE_LEFT", "BH:CLAVICLE_RIGHT"])
    scapula = near(["BH:SCAPULA_LEFT", "BH:SCAPULA_RIGHT"])
    spine = near([f"HRAF{i:04}" for i in range(831, 843)])
    sternum = near(["HRAF0823", "HRAF0824"])
    back = near(["FIT:deep-back-left", "FIT:deep-back-right"])
    guards = np.minimum.reduce([clavicle, scapula, spine, sternum, back])
    lock = np.minimum.reduce(
        [clavicle, scapula - 0.9, spine - 1.5, sternum, back - 1.6]
    )
    mobility = ramp((lock - 1.5) / 8)
    mobility *= ramp((near(reader.concepts["HRA:mammary_gland"]) - 2) / 5)
    mobility *= ramp((near(["HRAF0003"]) - 1.5) / 8)
    for pid, (positions, _, rows) in meshes.items():
        # Preserve the unresolved first-rib/clavicle interface and floating ribs.
        if pid.startswith("BH:RIB_"):
            if int(pid.split("_")[1]) in (1, 11, 12):
                mobility[rows] = 0
        else:
            # Ten equal-sized bars in order, as built by the BoneHub importer.
            mobility[rows.start : rows.start + len(positions) // 10] = 0

    organs = [
        organ_distance(reader, key) for key in ("HRA:lungs", "HRA:spleen", "HRA:liver")
    ]
    displacement = solve(vertices, np.vstack(triangles), mobility, guards, organs)
    if not np.all(np.isfinite(displacement)):
        raise ValueError("Non-finite rib cage displacement")
    result = {}
    for pid, (original, faces, rows) in meshes.items():
        if np.any(displacement[rows]):
            fitted = original + displacement[rows]
            check_shape(pid, original, fitted, faces)
            result[pid] = fitted
    return result
