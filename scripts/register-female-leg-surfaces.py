"""Replay smooth registration of four Visible Human Female muscle surfaces.

Start with the original leg buffers from ff9da5b and run before fit-female.py.
One doubled, zero-volume face on the right fibularis is removed. A cubic
displacement field follows each existing affine fit. It was calibrated from
the adjacent HRA bones, skin and neighboring muscles with volume, stretch and
bending constraints. It is an approximate teaching fit, with no new tendons.
"""

from __future__ import annotations

import hashlib
import json
import runpy
from pathlib import Path

import numpy as np
from scipy.ndimage import map_coordinates

HERE = Path(__file__).resolve().parent


def warp(points, field):
    """Evaluate a uniform cubic B-spline in mm. Coefficients are micrometers."""
    shape = field["shape"]
    coefficients = np.zeros((int(np.prod(shape)), 3))
    rows = np.asarray(field["controls"], dtype=int)
    coefficients[rows[:, 0]] = rows[:, 1:] / 1000
    grid = coefficients.reshape(*shape, 3)
    sample = (points - field["origin"]) / field["spacing"]
    if (sample < 1).any() or (sample >= np.asarray(shape) - 2).any():
        raise ValueError("Muscle outside the calibrated spline grid")
    displacement = np.column_stack(
        [
            map_coordinates(grid[..., i], sample.T, order=3, prefilter=False)
            for i in range(3)
        ]
    )
    # Snap to 0.1 micrometer before conversion to the atlas units.
    return np.ascontiguousarray((points + displacement).round(4) / 1000, dtype="<f4")


def volume(points, faces):
    a, b, c = (points - points.mean(0))[faces].transpose(1, 0, 2)
    return np.sum(a * np.cross(b, c)) / 6


def repair_fibularis(vertices, faces):
    """Remove an opposing duplicate pair without changing the supporting surface."""
    # Vertex 1566 belongs only to two opposite copies of [138, 464, 1566].
    # Project it onto their base and split the two actual surface faces there.
    rows = [180, 1051, 1633, 2250]
    expected = [[138, 463, 464], [138, 464, 1566], [464, 1004, 138], [138, 1566, 464]]
    if (
        not np.array_equal(faces[rows], expected)
        or np.count_nonzero(faces == 1566) != 2
    ):
        raise ValueError("Unexpected right fibularis topology")
    a, b, p = vertices[[138, 464, 1566]].astype(float)
    edge = b - a
    t = ((p - a) @ edge) / (edge @ edge)
    if not 0 < t < 1:
        raise ValueError("Projected point falls outside the source edge")
    vertices[1566] = a + t * edge
    faces[rows] = [
        [138, 463, 1566],
        [1566, 463, 464],
        [464, 1004, 1566],
        [1566, 1004, 138],
    ]
    # Every edge must now have exactly two incident faces.
    edges = np.concatenate([faces[:, [i, (i + 1) % 3]] for i in range(3)])
    _, counts = np.unique(np.sort(edges, axis=1), axis=0, return_counts=True)
    if not np.all(counts == 2):
        raise ValueError("Right fibularis has a boundary or non-manifold edge")


def main():
    fit = runpy.run_path(str(HERE / "fit-female.py"))
    io = runpy.run_path(str(HERE / "fix-female-head.py"))
    helpers = io["load_imp"]()
    manifest = io["MODELS"] / "atlas-female.json"
    atlas = fit["meta"]
    poses = json.loads((HERE / "female-leg-registration.json").read_text())
    fields = json.loads((HERE / "female-leg-surfaces.json").read_text())
    chunks = {}
    for pid, field in fields.items():
        part = fit["parts"][pid]
        index = part["chunk"]
        if index not in chunks:
            chunks[index] = io["read_chunk_bytes"](atlas, index)
        raw, faces = io["get_part_mesh_m"](chunks[index], part)
        if (
            hashlib.sha256(raw.tobytes() + faces.tobytes()).hexdigest()
            != field["source"]
        ):
            raise ValueError(f"{pid} has already been registered or its source changed")
        source_faces = faces
        original = raw.astype(float) * 1000
        affine = fit["leg_registration"](pid, original, poses[pid])
        posed = fit["apply"](affine, original)
        output = warp(posed, field)
        if pid == "VHF0059":
            faces = faces.copy()
            repair_fibularis(output, faces)
            offset = part["indices"]
            chunks[index][offset : offset + faces.nbytes] = faces.tobytes()
        if hashlib.sha256(output.tobytes()).hexdigest() != field["registered"]:
            raise ValueError(f"{pid} does not match the reviewed registration")
        final = output.astype(float) * 1000
        for reference in (original, posed):
            ratio = volume(final, faces) / volume(reference, source_faces)
            if not 0.97 < ratio < 1.03:
                raise ValueError(f"{pid} volume changed by more than 3%")
        io["put_part_mesh_m"](chunks[index], part, output, faces, helpers)

    # Complete all source and result checks before writing the first file.
    for index, buffer in chunks.items():
        io["write_chunk_bytes"](atlas, index, buffer)
    manifest.write_text(json.dumps(atlas, ensure_ascii=False, separators=(",", ":")))
    print(f"Registered {len(fields)} female leg surfaces. Run fit-female.py next.")


if __name__ == "__main__":
    main()
