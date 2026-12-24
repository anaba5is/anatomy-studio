"""Fit the HRA palatal surfaces to the revised female composite in mm.

The HRA crosswalk identifies HRAF0463 as hard palate (UBERON:0003216,
including the bony and mucosal parts) and HRAF0464 as mucosa of the soft
palate (UBERON:0005024). The original hard-palate surface is open at its
interfaces with the gum and soft palate. The superior sheet still intersects
the CT plate at the alveolar margins. The two reference sources do not
measure independent tissue thicknesses.
"""

import json
from pathlib import Path

import numpy as np
from scipy.ndimage import map_coordinates
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components

HARD = "HRAF0463"
SOFT = "HRAF0464"


def smooth(x):
    t = np.clip(x, 0, 1)
    return t * t * (3 - 2 * t)


def _components(vertices, faces):
    graph = coo_matrix(
        (np.ones(faces.size), (faces.ravel(), np.roll(faces, 1, 1).ravel())),
        shape=(len(vertices), len(vertices)),
    )
    count, labels = connected_components(graph, directed=False)
    groups = sorted(
        (np.flatnonzero(labels == i) for i in range(count)), key=len, reverse=True
    )
    if list(map(len, groups)) != [3509, 3281, 226, 176, 176, 155, 145, 141, 108]:
        raise ValueError("Unexpected hard-palate topology")
    return groups


def _hard(v, groups):
    # Recover the HRA proportions before the separate box registration,
    # retaining the translation of the dental row. Both broad surfaces share
    # a posterior border with the soft palate in that coordinate system.
    low = np.array([-28.44961919, 1496.11766262, -18.89276636])
    high = np.array([34.03702751, 1520.25420589, 31.7148758])
    source = low + (v - v.min(0)) / np.ptp(v, axis=0) * (high - low)
    x, y, z = source.T
    oral, nasal = groups[:2]
    q = v.copy()
    w = 1 - smooth((z + 13) / 17)
    edge = np.column_stack([1.8 + (x - 1.8) * 0.715, y - 5.75, z - 3.3])
    q[oral] += w[oral, None] * (edge[oral] - v[oral])
    a = nasal
    q[a, 0] = 1.8 + (x[a] - 1.8) * (0.57 + 0.145 * (1 - smooth((z[a] + 12) / 12)))
    q[a, 1] = y[a] - 5.75 + 8.2 * smooth((z[a] + 12) / 35)
    q[a, 2] = z[a] - 3.3 - 3.25 * smooth((z[a] + 12) / 38)
    return q


def _soft(v):
    # Undo the taper used in the mouth fit only near the common boundary.
    # The uvula and posterior tissue keep their existing positions.
    x, y, z = v.T
    weight = np.clip((0.99 + (z + 15) / 65) / (1 + 7.45 / 65), 0, 1)
    source = v + (1 - weight[:, None]) * [0, -3.3, 7.45]
    edge = source + np.column_stack(
        [-0.285 * (x - 1.8), np.full(len(x), -5.75), np.full(len(x), -3.3)]
    )
    w = smooth((z + 47) / 28) * smooth((y - 1487) / 17)
    return v + w[:, None] * (edge - v)


def _preserve_winding(source, faces, result):
    # The source contains slivers. Restore a positive projected area on
    # those triangles with the least squared change of their three corners.
    a, b, c = source[faces].transpose(1, 0, 2)
    normal = np.cross(b - a, c - a)
    area = np.linalg.norm(normal, axis=1) * 0.5
    normal /= np.maximum(2 * area[:, None], 1e-16)
    for _ in range(15):
        u, v, w = result[faces].transpose(1, 0, 2)
        projected = np.sum(np.cross(v - u, w - u) * normal, axis=1)
        small = np.flatnonzero(projected < 0.14 * area)
        if not len(small):
            return result
        for i in small:
            u, v, w = result[faces[i]]
            grad = np.cross(np.array([v - w, w - u, u - v]), normal[i])
            residual = 0.34 * area[i] - np.dot(np.cross(v - u, w - u), normal[i])
            result[faces[i]] += residual * grad / np.sum(grad * grad)
    raise ValueError("Unresolved palatal winding change")


def fit_palates(meshes):
    """Return {ID: (vertices_mm, uint32_faces)} for the two HRA surfaces."""
    state = json.loads(
        (
            Path(__file__).resolve().parents[1] / "female-palate-registration.json"
        ).read_text()
    )
    controls = np.zeros((int(np.prod(state["shape"])), 3))
    rows = np.array(state["controls"])
    controls[rows[:, 0]] = rows[:, 1:] / 10000
    controls = controls.reshape(*state["shape"], 3)
    result = {}
    for key in (HARD, SOFT):
        points, triangles = meshes[key]
        v, f = np.asarray(points, dtype=float), np.asarray(triangles, dtype=np.uint32)
        if key == HARD:
            if not np.allclose(v.min(0), [-27.5, 1495.7, -18.05], atol=0.02, rtol=0):
                raise ValueError(
                    "Expected hard palate from the first female profile fit"
                )
            groups = _components(v, f)
            q = _hard(v, groups)
        else:
            if not np.allclose(v.max(0), [27.2, 1520.82, -9.29], atol=0.02, rtol=0):
                raise ValueError("Expected mucosa from the first female profile fit")
            q = _soft(v)
        # Shared cubic B-spline registration calibrated against the CT,
        # upper gum, dental row and dorsal tongue. Displacements are in mm.
        coordinates = ((q - state["origin"]) / state["spacing"]).T
        disp = np.stack(
            [
                map_coordinates(
                    controls[..., j],
                    coordinates,
                    order=3,
                    prefilter=False,
                    mode="nearest",
                )
                for j in range(3)
            ],
            axis=1,
        )
        q += disp * smooth((q[:, 1:2] - 1490) / 8) * smooth((q[:, 2:3] + 44) / 6)
        if key == HARD:
            # Seven small interfaces originally shared coordinates with
            # the HRA gingiva. Fit them rigidly at the new lingual border.
            shifts = [
                [1.747442, 0.2, -2.805164],
                [-5.901468, -1.6, -0.628627],
                [3.880200, -2.2, -2.488785],
                [-7.166957, -2.2, -0.689007],
                [3.906618, -0.4, -2.267342],
                [-4.872468, 0.8, -2.182099],
                [4.010617, -2.8, -2.272652],
            ]
            for group, offset in zip(groups[2:], shifts):
                q[group] = v[group] + offset
        # Small tapered offsets at the left molar and posterior nasal spine.
        x, y, z = q.T.copy()
        left = np.exp(
            -0.5
            * (
                ((x - 22.7) / 3.8) ** 2
                + ((y - 1507.8) / 3.2) ** 2
                + ((z + 11.4) / 4.1) ** 2
            )
        )
        spine = np.exp(
            -0.5
            * (
                ((x + 1.8) / 3.3) ** 2
                + ((y - 1512.4) / 3) ** 2
                + ((z + 19.5) / 3.2) ** 2
            )
        )
        q += np.column_stack([-0.5 * left, -0.8 * spine, -0.22 * spine])
        if key == HARD:
            q[groups[2]] += [0.1, -0.06, -0.1]
            a = groups[0]
            q[a, 1] -= 0.1 * np.exp(
                -0.5 * (((x[a] - 11.8) / 2.5) ** 2 + ((z[a] + 8.6) / 2.5) ** 2)
            )
        else:
            # Pin the posterior tonsillar folds and limit motion to the
            # velar attachment. Preserve the source contours of the uvula.
            weight = smooth((v[:, 2] + 36) / 20) * smooth((v[:, 1] - 1491) / 17)
            q = v + (q - v) * weight[:, None]
        result[key] = (_preserve_winding(v, f, q), f)
    return result
