"""Register the HRA upper dental row to the female composite CT maxilla.

fit_upper(meshes) accepts {ID: (vertices_mm, triangles)} after the female
profile fit. It returns replacements for the maxilla and upper gingiva only.
The CT reference, inferior jaw, dental meshes and bite are untouched.

Offline dependencies: NumPy, SciPy, trimesh, scikit-image, libigl 2.6.3,
manifold3d 3.5.5. The gum's open source interfaces are fitted to the CT
ridge and measured crown surfaces. Its closed inner surface and thickness
are estimates, not an independent segmentation or a periodontal model.
"""

from __future__ import annotations

import igl
import manifold3d
import numpy as np
import trimesh as tm
from scipy.interpolate import UnivariateSpline
from scipy.ndimage import gaussian_filter, gaussian_filter1d
from scipy.sparse import coo_matrix, csc_matrix, diags, eye, kron
from scipy.sparse.csgraph import connected_components
from scipy.sparse.linalg import spsolve
from scipy.spatial import cKDTree
from skimage.measure import marching_cubes

SKULL = "BH:SKULL_CRANIAL_MAXILLA"
GUM = "HRAF0456"
TEETH = "HRAF0466"


def smooth(t):
    t = np.clip(t, 0, 1)
    return t * t * (3 - 2 * t)


def gaussian(t):
    return np.exp(-0.5 * t * t)


def polar(p):
    x, y, z = np.asarray(p).T
    return np.degrees(np.arctan2(x - 3, z + 8)), np.hypot(x - 3, z + 8), y


def cartesian(t, r, y):
    angle = np.radians(t)
    return np.column_stack((3 + r * np.sin(angle), y, -8 + r * np.cos(angle)))


def tooth_groups(teeth):
    f = teeth.faces
    graph = coo_matrix(
        (np.ones(f.size), (f.ravel(), np.roll(f, 1, 1).ravel())),
        shape=(len(teeth.vertices),) * 2,
    )
    count, labels = connected_components(graph, directed=False)
    if count != 14:
        raise ValueError("Unexpected number of upper dental components")
    return [np.flatnonzero(labels == i) for i in range(count)]


def _initial_maxilla(v):
    # Controls from radial sections through the registered upper dental row.
    # The distal CT border crosses the crowns on both sides. Its left
    # tuberosity also falls short of the last root. Protect the rest of the CT.
    t, r, y = polar(v)
    x, _, z = v.T
    local = (
        smooth((1520 - y) / 12)
        * smooth((z + 30) / 10)
        * smooth((42 - abs(x)) / 10)
        * smooth((r - 10) / 9)
    )
    dy = (
        4.35 * gaussian((t + 89) / 14)
        + 4.4 * gaussian((t - 102) / 12)
        + gaussian((t + 66) / 22)
        + gaussian((t - 75) / 20)
    ) * smooth((1513 - y) / 12)
    dx = 1.8 * gaussian((t - 32) / 9) * gaussian((y - 1505) / 5) * smooth((r - 28) / 7)
    dx += (
        2.35
        * gaussian((t - 103) / 13)
        * gaussian((y - 1507) / 5)
        * smooth((r - 20) / 7)
    )
    dz = (
        -2.5
        * gaussian((t - 103) / 15)
        * gaussian((y - 1507) / 5)
        * smooth((r - 16) / 9)
    )
    return v + local[:, None] * np.column_stack((dx, dy, dz))


def _fit_maxilla(bone, teeth, groups):
    # Sample vertices, triangle centers and edge midpoints. The upper 40%
    # of each tooth's height and the lower 30% are conservative checks for
    # root and crown respectively. The source has no labeled cervical line.
    v, f, edges = teeth.vertices, teeth.faces, teeth.edges_unique
    h = np.empty(len(v))
    for ids in groups:
        y = v[ids, 1]
        h[ids] = (y.max() - y) / np.ptp(y)
    points = np.vstack([v, v[f].mean(1), v[edges].mean(1)])
    h = np.concatenate([h, h[f].mean(1), h[edges].mean(1)])
    mask = (h <= 0.405) | (h >= 0.70)
    samples = points[mask]
    target = np.where(h[mask] <= 0.405, 0.78, -0.40)

    # Smoothly spread each contact correction over neighboring CT vertices.
    p = np.asarray(bone.vertices)
    x, y, z = p.T
    active = (abs(x) < 42) & (z > -28) & (y < 1519) & (y > 1490)
    active &= ~((abs(x) < 5) & (z > 32))
    e = bone.edges_unique
    incidence = csc_matrix(
        (np.tile([1.0, -1.0], len(e)), (np.arange(len(e)).repeat(2), e.ravel())),
        shape=(len(e), len(p)),
    )
    incidence = diags(1 / np.maximum(bone.edges_unique_length, 1)) @ incidence
    lap = incidence.T @ incidence
    regularizer = 0.045 * eye(len(p)) + (lap + (lap @ lap) * 0.6)
    reg = kron(regularizer[active, :][:, active], eye(3), format="csc")

    pos = _initial_maxilla(p)
    pos[~active] = p[~active]
    initial = pos.copy()
    for _ in range(8):
        surface = tm.Trimesh(pos.copy(), bone.faces, process=False)
        hit, dist, face = tm.proximity.closest_point(surface, samples)
        dist[surface.contains(samples)] *= -1
        use = (dist + target) * np.sign(target) > 0
        if not use.any():
            break
        tri = face[use]
        weights = tm.triangles.points_to_barycentric(surface.triangles[tri], hit[use])
        coefficients = np.einsum("ij,ik->ijk", weights, surface.face_normals[tri])
        columns = (surface.faces[tri, :, None] * 3 + np.arange(3)).ravel()
        rows = np.arange(len(tri)).repeat(9)
        a = csc_matrix(
            (coefficients.ravel(), (rows, columns)), shape=(len(tri), len(p) * 3)
        )[:, active.repeat(3)]
        prior = (pos[active] - initial[active]).ravel()
        rhs = a.T @ (dist + target)[use] - 0.09 * (reg @ prior)
        pos[active] += 0.8 * spsolve(a.T @ a + reg, rhs).reshape(-1, 3)

    result = tm.Trimesh(pos, bone.faces, process=False)
    if np.any((result.face_normals * bone.face_normals).sum(1) <= 0):
        raise ValueError("Upper jaw registration inverted a CT face")
    return result


def _align_margin(gum):
    # Retain the HRA scalloped outer margin. The left row has a measured
    # posterior gap. Keep that gap and extend the distal turn around the last
    # existing tooth, leaving the dental mesh itself in the original pose.
    t, r, y = polar(gum.vertices)
    y = y + 0.92 + 1.88 * smooth((abs(t) - 42) / 42)
    radius = r + 1.25 * gaussian((t + 16) / 13) * smooth((r - 34) / 6)
    radius += 1.35 * gaussian((t + 62) / 18) * smooth((r - 25) / 5)
    radius += 0.85 * gaussian((t - 78) / 24) * smooth((r - 24) / 4)
    t = t + 9 * smooth((t - 84) / 28)
    return tm.Trimesh(cartesian(t, radius, y), gum.faces, process=False)


def _margin_parameters(source, teeth, groups, angle):
    samples = np.vstack(
        [
            source.vertices,
            source.triangles_center,
            source.vertices[source.edges_unique].mean(1),
        ]
    )
    t, _, y = polar(samples)
    bins = np.arange(-120, 126, 0.5)
    line = np.full(len(bins), np.nan)
    for i, degrees in enumerate(bins):
        hits = y[abs(t - degrees) < 1]
        if len(hits) > 3:
            line[i] = np.quantile(hits, 0.025)
    ok = np.isfinite(line)
    line = gaussian_filter1d(np.interp(bins, bins[ok], line[ok]), 1.95)
    margin = np.interp(angle, bins, line).astype("f")
    anchors = []
    for ids in groups:
        t, r, y = polar(teeth.vertices[ids])
        anchors.append((np.median(t), np.median(r), y.max() - 0.62 * np.ptp(y)))
    t, r, y = np.array(sorted(anchors)).T
    arch = UnivariateSpline(t, r, s=2.0, ext=3)(angle).astype("f")
    crest = UnivariateSpline(t, y, s=1.25, ext=3)(angle).astype("f")
    margin = np.maximum(margin + 0.15, crest - 0.67)
    margin += 1.30 * smooth((angle - 81) / 18)
    return margin, arch, crest


def _gap_adjustment(bone, angle, crest):
    # Carry the gingiva over the actual CT ridge in the space between the
    # left premolar and posterior teeth. No extra tooth is assumed.
    theta = np.arange(-101.0, 120.0)
    th, radius = np.meshgrid(theta, np.arange(13.0, 48.0, 0.35), indexing="ij")
    points = cartesian(th.ravel(), radius.ravel(), np.full(th.size, 1465.0))
    hits, indices, _ = bone.ray.intersects_location(
        points, np.tile([0.0, 1.0, 0.0], (len(points), 1)), multiple_hits=False
    )
    heights = np.full(th.size, np.nan)
    heights[indices] = hits[:, 1]
    low = np.nanmin(heights.reshape(th.shape), axis=1)
    order = np.argsort(angle.ravel())
    reference = np.interp(theta, angle.ravel()[order], crest.ravel()[order])
    gap = smooth((theta - 46) / 8) * smooth((76 - theta) / 8)
    response = gaussian_filter1d(np.maximum(0.0, reference - low + 1.5) * gap, 3.0)
    return np.interp(angle, theta, response).astype("f")


def _fields(gum, bone, teeth, shape, origin, pitch):
    fields = [np.full(shape, 20, dtype="f") for _ in range(3)]
    tree = cKDTree(gum.vertices)
    for ids in np.array_split(np.arange(np.prod(shape)), int(np.prod(shape) // 350000)):
        points = np.array(np.unravel_index(ids, shape)).T * pitch + origin
        near = tree.query(points)[0] < 6.0
        if not near.any():
            continue
        for mesh, field in zip((gum, bone, teeth), fields):
            field.ravel()[ids[near]] = igl.signed_distance(
                points[near],
                mesh.vertices,
                mesh.faces,
                igl.SIGNED_DISTANCE_TYPE_PSEUDONORMAL,
            )[0]
    return fields


def _min(a, b, scale):
    weight = np.maximum(0.0, scale - abs(a - b)) / scale
    return np.minimum(a, b) - scale * weight * weight * 0.25


def _max(a, b, scale):
    return -_min(-a, -b, scale)


def _gum_surface(gum, bone, teeth, groups):
    pitch = 0.28
    origin = np.array([-37.212, 1488.213, -27.151])
    shape = tuple(np.ceil(([42.0, 1519.1, 44.8] - origin) / pitch).astype(int))
    x, y, z = [
        (np.arange(n) * pitch + offset).astype("f") for n, offset in zip(shape, origin)
    ]
    x, y, z = x[:, None, None], y[None, :, None], z[None, None, :]
    angle, radius = np.degrees(np.arctan2(x - 3, z + 8)), np.hypot(x - 3, z + 8)
    margin, arch, crest = _margin_parameters(gum, teeth, groups, angle)
    distance = y - margin
    distance += _gap_adjustment(bone, angle, crest) * smooth((6 - distance) / 5)

    # The open HRA surface supplies the outer envelope. Fit the inner side
    # against the maxillary bone and the exact unmodified crowns. Widths
    # and clearances here are numerical allowances in mm for this assembly.
    tissue, skull, dental = _fields(gum, bone, teeth, shape, origin, pitch)
    natural = gaussian_filter(np.clip(tissue, -3.8, 3.8), 0.38 / pitch)
    collar = _max(dental - 1.30, -distance + 0.42, 1.15)
    native = _min(natural, collar, 0.90)
    edge = np.maximum(-angle - 102.0, angle - 119.0) * 0.44
    width = 1.34 - 0.51 * smooth((arch - radius - 2) / 3.2)
    width = width * smooth((9.5 - distance) / 4.1) * smooth((1.9 - edge) / 3.5)
    anchor = gaussian_filter(np.clip(skull, -5, 5), 0.76 / pitch) - width
    blend = smooth((distance - 1.25) / 3.3)
    outer = native * (1 - blend) + anchor * blend
    outer = _min(outer, anchor + np.maximum(0.0, 1.65 - distance) * 0.69, 0.95)
    outer = _max(outer, np.maximum(-distance - 0.25, distance - 9.45), 1.12)
    outer = _max(outer, edge - 0.25, 1.5)
    outer = _max(outer, abs(radius - arch) - 9.2, 1.5)
    outer = _max(outer, abs(tissue) - 4.7, 1.2)
    outer = _max(outer, dental - 9.5, 1.3)
    outer = gaussian_filter(outer, 0.45 / pitch)
    core = gaussian_filter(_max(outer, 0.22 - skull, 0.63), 0.18 / pitch)
    field = _max(core, 0.145 - dental, 0.32)

    v, f, _, _ = marching_cubes(field, level=0.003142, gradient_direction="descent")
    shell = tm.Trimesh(v.astype(float) * pitch + origin, f, process=False)
    if shell.volume < 0:
        shell.invert()
    shell = max(shell.split(only_watertight=False), key=lambda m: m.area)
    solid = manifold3d.Manifold(
        manifold3d.Mesh64(
            np.asarray(shell.vertices), np.asarray(shell.faces, dtype=np.uint64)
        )
    )
    if solid.is_empty() or str(solid.status()) != "Error.NoError":
        raise ValueError("Gingival isosurface is not manifold")
    simplified = solid.simplify(0.028).to_mesh64()
    shell = tm.Trimesh(simplified.vert_properties, simplified.tri_verts, process=False)
    v, f, _, _ = igl.decimate(
        np.asfortranarray(shell.vertices),
        np.asfortranarray(shell.faces, dtype=np.int32),
        18500,
        True,
    )
    result = tm.Trimesh(v, f, process=False)
    if not result.is_volume:
        raise ValueError("Gingival simplification opened the surface")
    return result


def fit_upper(meshes):
    """Take the registered profile in mm. Return just the two updated meshes."""
    bone, gum, teeth = [
        tm.Trimesh(*meshes[k], process=False) for k in (SKULL, GUM, TEETH)
    ]
    if len(gum.vertices) != 7458 or len(bone.vertices) != 24734:
        raise ValueError("Expected the pre-dental female composite")
    if not np.allclose(gum.bounds[0], [-29.5, 1494.2, -19.05], atol=0.02):
        raise ValueError(
            "Apply the female facial profile before registering the upper gum"
        )
    groups = tooth_groups(teeth)
    adjusted = _fit_maxilla(bone, teeth, groups)
    shell = _gum_surface(_align_margin(gum), adjusted, teeth, groups)
    return {
        k: (np.asarray(obj.vertices), np.asarray(obj.faces, dtype=np.uint32))
        for k, obj in [(SKULL, adjusted), (GUM, shell)]
    }
