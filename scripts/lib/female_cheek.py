"""Register the original HRA cheek lining in the female dental vestibule.

Coordinates are in millimeters. The existing HRA lining includes the turn
inside the lips, but the lips themselves are not separate mesh records.
"""

from __future__ import annotations

import json
from pathlib import Path

import numpy as np
from scipy.ndimage import map_coordinates


def _orient(original, faces, fitted, fraction):
    """Protect narrow faces along the folds during the displacement."""
    a, b, c = original[faces].transpose(1, 0, 2)
    normal = np.cross(b - a, c - a)
    area = np.linalg.norm(normal, axis=1)
    normal /= np.maximum(area[:, None], 1.0e-12)
    minimum = np.maximum(1.0e-4, area * fraction)
    for _ in range(55):
        a, b, c = fitted[faces].transpose(1, 0, 2)
        projected = np.einsum("ij,ij->i", np.cross(b - a, c - a), normal)
        ids = np.flatnonzero(projected < minimum)
        if not len(ids):
            return
        for i in ids:
            a, b, c = fitted[faces[i]]
            gradient = np.cross(np.array([b - c, c - a, a - b]), normal[i])
            delta = 1.25 * minimum[i] - np.dot(np.cross(b - a, c - a), normal[i])
            fitted[faces[i]] += delta * gradient / (gradient * gradient).sum()
    raise ValueError("Unresolved buccal surface inversion")


def fit_cheek(vertices, faces):
    """Return a fitted copy without changing vertex count or connectivity."""
    if len(vertices) != 15176 or not np.allclose(
        vertices.min(0), [-34.0, 1472.7, -20.55], atol=0.01, rtol=0
    ):
        raise ValueError("Expected the intermediate HRA buccal surface")
    # Undo the previous box fit. Source extrema from the HRA v1.10 export.
    low = np.array([-67.63664633, 1453.04858685, -38.13459724])
    high = np.array([68.81672889, 1513.92805576, 46.89223692])
    source = low + (vertices - vertices.min(0)) / np.ptp(vertices, axis=0) * (
        high - low
    )
    data = json.loads(
        (
            Path(__file__).resolve().parents[1] / "female-cheek-registration.json"
        ).read_text()
    )
    coeffs = np.zeros((int(np.prod(data["shape"])), 3))
    rows = np.asarray(data["controls"], dtype=int)
    coeffs[rows[:, 0]] = rows[:, 1:] / 10000
    grid = coeffs.reshape(*data["shape"], 3)
    coords = (source - data["origin"]) / data["spacing"]
    if np.any(coords < 1) or np.any(coords >= np.asarray(data["shape"]) - 2):
        raise ValueError("Buccal lining outside calibration")
    # The spline follows the corridor from the new dental arches to the
    # original outer skin. It is constrained by both jaws and both gums.
    fitted = source + np.column_stack(
        [
            map_coordinates(grid[..., i], coords.T, order=3, prefilter=False)
            for i in range(3)
        ]
    )
    # Two residual patches at the left retromolar turn. The adjustment
    # falls off smoothly toward the fixed posterior attachment.
    for center, spread, delta in [
        ([27, 1506, -19], [4.2, 6, 5], [3.14, -0.68, 0.35]),
        ([32, 1482, -15], [4, 7, 4], [1.95, -0.03, 1.1]),
    ]:
        weight = np.exp(-0.5 * np.sum(((source - center) / spread) ** 2, axis=1))
        fitted += 1.18 * weight[:, None] * delta
    _orient(source, faces, fitted, 0.19)

    # Smooth the local crossing of two nonadjacent source triangles on
    # the lateral cheek. Neighboring vertices shift by less than 0.4 mm.
    center = fitted[faces[[3339, 3234]]].mean((0, 1))
    weight = np.exp(-0.5 * (np.linalg.norm(fitted - center, axis=1) / 0.75) ** 2)
    neighbors = {
        i: np.setdiff1d(faces[(faces == i).any(1)].ravel(), [i])
        for i in np.flatnonzero(weight > 0.001)
    }
    for _ in range(2):
        prev = fitted.copy()
        for i, adjacent in neighbors.items():
            fitted[i] += 0.42 * weight[i] * (prev[adjacent].mean(0) - prev[i])
    _orient(source, faces, fitted, 0.18)
    return fitted, faces
