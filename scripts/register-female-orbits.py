"""Register the HRA v1.10 eyes to the composite BoneHub orbits.

Run after the skull and brain registration in fix-female-head.py. This is a
one-time offline adjustment. Use an unmodified copy of the original eye
meshes (as in dc7f5de). Requires NumPy and SciPy. The standalone CT bones,
skull, chiasm and all triangle indices remain unchanged.

The globe, lids and intrinsic structures translate together. The displacement
of the extrinsic soft tissues varies between the globe and orbital apex.
Control points are in millimeters in the registered atlas coordinate system,
estimated from axial, sagittal and coronal sections. At this intermediate
stage the simplified CT orbital apices intersect the nerves and sheaths.
Run register-female-optic.py after dental registration for the final fit.
"""

from __future__ import annotations

import hashlib
import importlib.util
import json
from pathlib import Path

import numpy as np
from scipy.spatial import cKDTree
from scipy.spatial.distance import cdist

ROOT = Path(__file__).resolve().parents[1]
ORBIT = (*range(20, 70), *range(382, 394), *range(633, 647))
SOURCE = "eccd31fff1efce9be55ecb20d1e62c240771e9a0eb79a6cfb5a6ba7384ff3cff"


def smooth(x):
    t = np.clip(x, 0, 1)
    return t * t * (3 - 2 * t)


def register(k, points, right, sclera):
    """Return fitted points in mm, preserving the globe and muscular insertions."""
    step = np.array([7.65, -4.35, 2.45] if right else [-4.35, -4.2, 3.1])
    if k < 66 or k in (641, 644):  # Eye, eyelids and posterior ciliary arteries
        return points + step

    x, y, z = points.T
    side = -1 if right else 1
    lateral = x * side
    shift = np.tile(step, (len(points), 1))
    # Medial rim and orbital apex. The donor skull is slightly asymmetric.
    shift[:, 0] += side * 0.38 * np.maximum(0, (23 if right else 25) - lateral)
    apex = np.empty_like(shift)
    apex[:, 0] = 2.65 + 0.41 * (lateral - 16) if right else 1.95 - 0.4 * (lateral - 17)
    apex[:, 1] = -2.6
    apex[:, 2] = 4.0 if right else 4.2
    depth = smooth(-z / 20)[:, None]
    shift += depth * (apex - shift)

    if k in (66, 67, 68, 69):
        # The nerve and sheath share a single mapping from disc to HRAF0070.
        end = np.array([1.6, 10.2, -3.7] if right else [-2.3, 10.1, -3.8])
        shift += smooth((-z - 18) / 19)[:, None] * (end - shift)
        return points + shift

    if k in (387, 393):  # Superior oblique at the superomedial turn
        shift[:, 0] += (
            side
            * (4.6 if right else 5.1)
            * smooth((z + 20) / 18)
            * smooth((31 - lateral) / 13)
        )
    if k in (382, 388, 383, 389):  # Medial and inferior rectus near the apex
        shift[:, 0] += side * 0.6 * smooth(-z / 18)
    if k in (386, 392):  # Lateral rectus near the lateral wall
        shift[:, 0] -= side * (1.55 if right else 0.45) * smooth(-z / 15)
    if k in (634, 638):  # Superior ophthalmic veins along the roof
        shift[:, 1] -= 3.3 * smooth((y - 1563) / 12)
    if k in (385, 391):  # Inferior oblique near the floor
        shift[:, 1] += 0.85 * smooth((1548 - y) / 6)

    # Smooth the displacements across each thin muscle or vessel to maintain
    # its caliber. Keep the original mapping at the globe insertion.
    muscle = 382 <= k <= 393
    sigma = 4.5 if muscle else 3.5
    weights = np.exp(-cdist(points, points, metric="sqeuclidean") / (2 * sigma**2))
    average = weights @ shift / weights.sum(1)[:, None]
    if muscle:
        gap = cKDTree(sclera).query(points)[0]
        average = shift + smooth((gap - 0.6) / 3)[:, None] * (average - shift)
    return points + average


def main():
    spec = importlib.util.spec_from_file_location(
        "head", ROOT / "scripts/fix-female-head.py"
    )
    head = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(head)
    helpers = head.load_imp()
    manifest = head.MODELS / "atlas-female.json"
    atlas = json.loads(manifest.read_text())
    parts = {int(p["id"][4:]): p for p in atlas["parts"] if p["id"].startswith("HRAF")}
    buffers = {
        i: head.read_chunk_bytes(atlas, i)
        for i in sorted({parts[k]["chunk"] for k in ORBIT})
    }
    meshes = {
        k: head.get_part_mesh_m(buffers[parts[k]["chunk"]], parts[k]) for k in ORBIT
    }
    digest = hashlib.sha256(b"".join(meshes[k][0].tobytes() for k in ORBIT)).hexdigest()
    if digest != SOURCE:
        raise SystemExit(
            "Expected original HRA eye geometry. Already fitted or different source. No files changed."
        )
    mm = {k: v.astype(float) * 1000 for k, (v, _) in meshes.items()}
    for k in ORBIT:
        p = parts[k]
        right = "right" in p["name"].lower()
        if not right and "left" not in p["name"].lower():
            raise ValueError(p["id"] + " is missing its side")
        new = register(k, mm[k], right, mm[26 if right else 65])
        head.put_part_mesh_m(buffers[p["chunk"]], p, new / 1000, meshes[k][1], helpers)
    for i, data in buffers.items():
        head.write_chunk_bytes(atlas, i, data)
    manifest.write_text(json.dumps(atlas, ensure_ascii=False, separators=(",", ":")))
    print(
        f"Registered {len(ORBIT)} female orbital structures in {len(buffers)} chunks."
    )


if __name__ == "__main__":
    main()
