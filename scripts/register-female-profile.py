"""Register the lower face and cervicomedullary junction of the female composite.

One-time offline fit from the skull pose at dc7f5de, using NumPy and SciPy.
All distances are millimeters in the HRA frame. Keep the original skin, brain
vault, eye sockets, mandibular condyles and CT-only reference in place.
See docs/female-registration.md for the landmark checks and limitations.
"""

from __future__ import annotations

import json
import runpy
from pathlib import Path

import numpy as np
from scipy.spatial.transform import Rotation

head = runpy.run_path(str(Path(__file__).with_name("fix-female-head.py")))
helpers = head["load_imp"]()
MODELS = head["MODELS"]
SKULL = ("BH:SKULL_CRANIAL_MAXILLA", "BH:SKULL_MANDIBLE")
# Calibrated rotations (radians, about each centroid) and offsets (mm)
# for the four glands that crossed the mandibular or cranial surface.
GLANDS = {
    446: ([0, 0, 0], [-0.459, 0, -0.459]),
    448: ([-0.00804, 0.00804, -0.00079], [-0.427, -1.084, -0.140]),
    449: ([0.06416, -0.10584, -0.00250], [3.808, -2.169, -0.113]),
    451: ([-0.00003, 0.00533, 0], [-2.547, -0.203, -1.309]),
}
# Bilateral medulla, caudal pons, nearby ventricular and peduncular meshes.
STEM = (*range(183, 191), 201, *range(318, 327))
CORD = tuple(range(353, 359))
# Leave the lower gingiva in its source coordinates until the dentition
# pass. Its contours are the reference for the missing posterior ridge.
ORAL = (*range(446, 457), *range(458, 467), 515, 516)


def step(t):
    t = np.clip(t, 0, 1)
    return t * t * (3 - 2 * t)


def fit_skull(v):
    x, y, z = v.T
    # Taper below the orbital floor and across the ascending ramus.
    arch = step((z + 55) / 37) * step((54 - abs(x)) / 22) * step((1538 - y) / 23)
    # At the left tip the nasal bone already has <1 mm of soft tissue.
    # Bring the root forward and leave the tip and cranial vault fixed.
    bridge = step((1576 - y) / 18) * step((y - 1547) / 9)
    bridge *= step((15 - abs(x)) / 8) * step((z - 6) / 18)
    return v + np.column_stack(
        [np.zeros(len(v)), -3.3 * arch, 7.45 * arch + 4.6 * bridge]
    )


def fit_oral(k, v):
    if k in GLANDS:
        rotation, offset = GLANDS[k]
        center = v.mean(0)
        v = Rotation.from_rotvec(rotation).apply(v - center) + center + offset

    # Both legacy exports are in circulation. Normalize by the actual
    # geometry rather than the manifest, which had stale oral bounds.
    boxes = {
        456: ([-29.5, 1497.5, -26.5], [64, 14, 56.5]),
        463: ([-27.5, 1499, -25.5], [60.5, 13, 49]),
    }
    if k in boxes:
        lo, spans = boxes[k]
        if k == 463 and not np.allclose(v.min(0), lo, atol=0.001, rtol=0):
            # Reproduce the earlier palate export's intermediate Float32
            # storage when the older chunk still contains the unfitted mesh.
            raw = (v / 1000).astype("<f4") * 1000
            first = np.array(lo) + (raw - raw.min(0)) / np.ptp(raw, axis=0) * np.array(
                spans
            )
            v = (first / 1000).astype("<f4").astype(float) * 1000
        v = lo + (v - v.min(0)) / np.ptp(v, axis=0) * spans
    if k == 453:
        v += [2, 16, 5.3]
    if k == 454:
        v += [2, 18.2, 12.4]
        v[:, 2] -= 1.85 * step((v[:, 2] - 30) / 11)

    # Both dental arches undergo the same rigid translation. Preserve their
    # occlusion and taper the soft tissues toward the pharynx.
    weight = 1.0
    if k in (458, 459, 462, 464):
        weight = np.minimum(1.0, 0.99 + (v[:, 2:3] + 15) / 65)
    elif k in (448, 449):
        weight = 0.0
    elif k in (450, 451):
        weight = 0.97
    elif k in (446, 447, 515, 516):
        weight = 0.27
    return v + np.array([0, -3.3, 7.45]) * weight


def fit(k, v):
    if k in SKULL:
        return fit_skull(v)
    number = int(k[4:])
    y = v[:, 1:2]
    # The previous uniform brain scaling left the cord below the medulla.
    # Share the correction across both sides of the join. Movements vanish
    # above the caudal pons and below the upper cervical canal.
    if number in STEM:
        return v + np.clip((1551 - y) / 26.2, 0, 1) ** 1.05 * [-0.85, -10.5, -2.1]
    if number in CORD:
        return v + np.clip((y - 1436) / 67.4, 0, 1) ** 1.4 * [2.7, 14.2, 1.8]
    return fit_oral(number, v)


def main():
    file = MODELS / "atlas-female.json"
    atlas = json.loads(file.read_text())
    parts = {p["id"]: p for p in atlas["parts"]}
    ids = [*SKULL, *(f"HRAF{n:04d}" for n in (*ORAL, *STEM, *CORD))]
    indices = sorted({parts[pid]["chunk"] for pid in ids})
    buffers = {i: head["read_chunk_bytes"](atlas, i) for i in indices}
    meshes = {
        k: head["get_part_mesh_m"](buffers[parts[k]["chunk"]], parts[k]) for k in ids
    }
    for key, expected in [
        ("HRAF0353", 1503.38),
        ("HRAF0453", 1491.0),
        ("HRAF0466", 1515.36),
    ]:
        if abs(meshes[key][0][:, 1].max() * 1000 - expected) > 0.6:
            raise ValueError(f"{key} already fitted or unexpected reference pose")
    for pid in ids:
        part = parts[pid]
        v, faces = meshes[pid]
        adjusted = fit(pid, v.astype(float) * 1000)
        if not np.isfinite(adjusted).all():
            raise ValueError(pid)
        head["put_part_mesh_m"](
            buffers[part["chunk"]], part, adjusted / 1000, faces, helpers
        )
    for i, raw in buffers.items():
        head["write_chunk_bytes"](atlas, i, raw)
    file.write_text(json.dumps(atlas, ensure_ascii=False, separators=(",", ":")))
    print(f"Registered {len(ids)} cranial, oral and cervicomedullary surfaces.")


if __name__ == "__main__":
    main()
