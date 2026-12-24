"""Register female optic nerves and sheaths to the post-dental composite.

The calibration stores transverse displacement knots and two small clearance
volumes derived from the Visible Human Female CT (Andrey Fedorov, 2026,
https://doi.org/10.5281/zenodo.24544426, CC BY 4.0). These are estimates
constrained by the CT and the existing HRA surfaces. The ophthalmic artery remains incomplete at the canal. The independent
CT view retains the original bone surfaces.
"""

from pathlib import Path

import manifold3d as mf
import numpy as np
import trimesh as tm
from scipy.interpolate import PchipInterpolator

SKULL = "BH:SKULL_CRANIAL_MAXILLA"
OPTIC = (SKULL, "HRAF0066", "HRAF0067", "HRAF0068", "HRAF0069")


def _basis(side):
    axis = np.array([-0.65 * side, 0.68, -1.0])
    axis /= np.linalg.norm(axis)
    transverse = np.cross(axis, [0.0, 1.0, 0.0])
    transverse /= np.linalg.norm(transverse)
    up = np.cross(transverse, axis)
    origin = np.array([-13.2 if side < 0 else 17.25, 1557.1, -25.0])
    return origin, axis, np.stack([-side * transverse, up])


def _weld_keys(vertices):
    # Test in the actual Float32 meter frame used by the model audit.
    return np.floor((vertices / 1000).astype("<f4").astype(float) * 1e5 + 0.5).astype(
        int
    )


def _shear(vertices, faces, origin, axis, transverse, knots):
    """Apply the same continuous, volume-preserving shear to both surfaces."""
    depth = (vertices - origin) @ axis
    levels = knots[:, 0]
    zones = np.searchsorted(levels, depth)
    points, positions = list(vertices), list(depth)
    result, intersections = [], {}

    # Long triangles can chord across the bend. Split at every direction
    # change using the same point on the two faces incident to each edge.
    for a, b, c in faces:
        low = min(zones[a], zones[b], zones[c])
        high = max(zones[a], zones[b], zones[c])
        if low == high:
            result.append([a, b, c])
            continue
        polygon = []
        for u, w in [(a, b), (b, c), (c, a)]:
            polygon.append(u)
            cuts = range(min(zones[u], zones[w]), max(zones[u], zones[w]))
            for k in cuts if depth[u] < depth[w] else reversed(cuts):
                key = (min(u, w), max(u, w), k)
                if key not in intersections:
                    t = (levels[k] - depth[u]) / (depth[w] - depth[u])
                    intersections[key] = len(points)
                    points.append(vertices[u] + t * (vertices[w] - vertices[u]))
                    positions.append(levels[k])
                polygon.append(intersections[key])
        for zone in range(low, high + 1):
            start = levels[zone - 1] if zone else -np.inf
            stop = levels[zone] if zone < len(levels) else np.inf
            section = [n for n in polygon if start <= positions[n] <= stop]
            if len(section) == 4:
                r, s, t, u = section
                if np.linalg.norm(points[r] - points[t]) > np.linalg.norm(
                    points[s] - points[u]
                ):
                    section = section[1:] + section[:1]
            elif len(section) == 5:
                j = next(
                    i for i, n in enumerate(section) if start < positions[n] < stop
                )
                section = section[j:] + section[:j]
            if not 3 <= len(section) <= 5:
                raise ValueError("Unexpected optic section")
            result.extend(
                [section[0], section[j], section[j + 1]]
                for j in range(1, len(section) - 1)
            )

    # The axial coordinate stays fixed. Both displacements vary only with
    # depth. The determinant is one on every slab.
    off = np.column_stack([np.interp(positions, levels, t) for t in knots[:, 1:].T])
    before = np.asarray(points)
    after = before + off @ transverse
    f = np.asarray(result, dtype=np.uint32)

    def normals(p):
        a, b, c = p[f].transpose(1, 0, 2)
        return np.cross(b - a, c - a)

    if np.any((normals(before) * normals(after)).sum(1) <= 0):
        raise ValueError("Optic registration folded a triangle")
    if len(np.unique(_weld_keys(after), axis=0)) != len(after):
        raise ValueError("Optic registration introduced a collapsed edge")
    return after, f


def _solid(v, f):
    solid = mf.Manifold(
        mf.Mesh64(
            np.array(v, dtype=np.float64, order="C"),
            np.array(f, dtype=np.uint64, order="C"),
        )
    )
    if solid.status() != mf.Error.NoError or solid.is_empty():
        raise ValueError("Invalid optic clearance volume")
    return solid


def _local_weld(solid):
    # The Boolean cut can make edges smaller than the model audit grid.
    # Merge only new junctions at the orbital apices. Never simplify the
    # rest of the skull, including the fitted upper dental sockets.
    surface = solid.to_mesh64()
    v, f = np.array(surface.vert_properties), np.asarray(surface.tri_verts)
    _, first, inverse, counts = np.unique(
        _weld_keys(v),
        axis=0,
        return_index=True,
        return_inverse=True,
        return_counts=True,
    )
    inverse = inverse.ravel()
    points = v[first].copy()
    for i in np.flatnonzero(counts > 1):
        cluster = v[inverse == i]
        x, y, z = cluster.T
        if not np.all((abs(x) < 26) & (y > 1540) & (y < 1570) & (z > -36) & (z < -15)):
            raise ValueError("Weld would affect unregistered cranial anatomy")
        points[i] = cluster.mean(0)
    faces = inverse[f]
    a, b, c = faces.T
    keep = (a != b) & (b != c) & (c != a)
    faces = faces[keep].astype(np.uint32)
    result = tm.Trimesh(points, faces, process=False)
    if not result.is_volume or result.body_count != 1:
        raise ValueError("Optic clearance broke the cranial surface")
    return points, faces


def fit_optic_canals(meshes, calibration=None):
    """Take post-dental {ID: (vertices_mm, faces)}. Return five replacements."""
    if calibration is None:
        calibration = (
            Path(__file__).resolve().parents[1] / "female-optic-calibration.npz"
        )
    if [len(meshes[k][0]) for k in OPTIC[1:]] != [2124, 1072, 2124, 1072]:
        raise ValueError("Expected original fitted eye layer before optic registration")
    updates = {}
    with np.load(calibration, allow_pickle=False) as data:
        skull = _solid(*meshes[SKULL])
        for side, name, first in [(-1, "right", 66), (1, "left", 68)]:
            for n in (first, first + 1):
                key = f"HRAF{n:04d}"
                updates[key] = _shear(
                    *meshes[key], *_basis(side), data[name + "_knots"]
                )
            skull = skull - _solid(data[name + "_vertices"], data[name + "_faces"])
        updates[SKULL] = _local_weld(skull)
    return updates


# Signed medial and superior displacements, in millimeters. The posterior
# displacement tapers to zero before the globe. The anterior insertions
# and original contacts with the sclera are retained.
MEDIAL = [
    (-21, 0.17, 0.03),
    (-19, 0.28, 0.09),
    (-16, 0.56, 0.19),
    (-12, 0.68, 0.5),
    (-10, 0.54, 0.38),
    (-6, 0, 0),
]
SUPERIOR = [(-21, -0.98, 4.57), (-15.1, -0.11, 1.35), (-10.99, 0, 0.22), (-6.02, 0, 0)]
OBLIQUE = [(-22, 0.72, 1.68), (-14.68, 0.67, 1.09), (-9.74, 0.4, 0.68), (-5.59, 0, 0)]
RIGHT_LATERAL = [
    (-24, -0.02, -0.23),
    (-21, 0.01, -0.17),
    (-19.4, 0.2, -0.16),
    (-17.5, 0, -0.18),
    (-14, -0.24, -0.08),
    (-11, -0.4, 0),
    (-6, 0, 0),
]
MUSCLES = {
    "HRAF0382": MEDIAL,
    "HRAF0384": SUPERIOR,
    "HRAF0387": OBLIQUE,
    "HRAF0388": MEDIAL,
    "HRAF0390": SUPERIOR,
    "HRAF0392": RIGHT_LATERAL,
    "HRAF0393": OBLIQUE,
}


def fit_muscles(meshes):
    """Keep rectus and oblique muscle surfaces clear of the optic sheaths."""
    updates = {}
    for key, values in MUSCLES.items():
        v, f = meshes[key]
        right = int(key[4:]) >= 388
        transverse = np.array([[1 if right else -1, 0.0, 0.0], [0.0, 1.0, 0.0]])
        knots = np.array(values, dtype=float)
        if values is MEDIAL or values is RIGHT_LATERAL:
            x = np.clip(v[:, 2], knots[0, 0], knots[-1, 0])
            motion = PchipInterpolator(knots[:, 0], knots[:, 1:])(x)
            if values is RIGHT_LATERAL:
                # Restrict the posterior adjustment to the margin nearest
                # the bony spur and nerve. Keep the inferior venous bed.
                t = np.clip((v[:, 1] - 1550.5) / 1.9, 0, 1)
                z = np.clip((-v[:, 2] - 14.0) / 3.0, 0, 1)
                motion *= (1 - z + z * t * t * (3 - 2 * t))[:, None]
            vv = v + motion @ transverse
            if key == "HRAF0382":
                # One vertex of the left medial rectus crosses its opposite
                # wall at the inferior margin. Leave the insertion fixed.
                if np.linalg.norm(v[134] - [19.996, 1549.389, 7.838]) > 0.002:
                    raise ValueError("Unexpected medial rectus margin")
                vv[134, 1] += 0.065
            ff = f
            original = tm.Trimesh(v, f, process=False)
            target = tm.Trimesh(vv, ff, process=False)
            if np.any((original.face_normals * target.face_normals).sum(1) <= 0.5):
                raise ValueError(key + " folds at the apex")
        else:
            vv, ff = _shear(v, f, np.zeros(3), np.array([0, 0, 1.0]), transverse, knots)
        fixed = v[:, 2] >= 10
        if not np.allclose(vv[: len(v)][fixed], v[fixed], rtol=0, atol=1e-8):
            raise ValueError(key + " changed the anterior insertion")
        m = tm.Trimesh(vv, ff, process=False)
        vol = tm.Trimesh(v, f, process=False).volume
        if not m.is_volume or abs(m.volume / vol - 1) > 0.005:
            raise ValueError(key + " failed volume check")
        updates[key] = vv, ff
    return updates
