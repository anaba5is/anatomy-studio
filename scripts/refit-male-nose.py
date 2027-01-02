# /// script
# requires-python = ">=3.11,<3.14"
# dependencies = ["numpy","scipy","trimesh"]
# ///
"""Seat the nasal cartilages under the skin of the nose.
uv run scripts/refit-male-nose.py

In the BodyParts3D source the tip of the nasal cartilages stands up to 5 mm
outside the skin. In front of FRONT their depth is reduced by a quarter and they
rise by up to 3 mm. Everything behind, including the joint with the bone, keeps
its place. IDs, points and triangles are unchanged, and the originals stay in
their source file, so every run starts from the same points. Lengths in
millimeters, y up, z forward.
"""

import gzip
import json
from pathlib import Path

import numpy as np
import trimesh

models = Path(__file__).parents[1] / "public/models"
FILE = "male-nose-refits.bin"
FRONT, DEPTH, RISE, EASE = 88, 0.75, 3, 12
# file, positions, normals, indices, vertices, index count
ORIGINAL = {
    "FJ2554": ("body-9", 1114640, 1117160, 1118420, 210, 1050),
    "FJ2555": ("body-9", 1122620, 1125452, 1126868, 236, 1164),
    "FJ2556": ("body-9", 1131524, 1135076, 1136852, 296, 1140),
    "FJ2557": ("body-9", 1141412, 1144568, 1146148, 263, 1026),
    "FJ2558": ("body-9", 1150252, 1153996, 1155868, 312, 1224),
}

path = models / "atlas.json"
atlas = json.loads(path.read_text())
url = "/models/" + FILE
index = next((i for i, c in enumerate(atlas["chunks"]) if c["url"] == url), len(atlas["chunks"]))
data = bytearray()


def append(array):
    data.extend(bytes(-len(data) % 4))
    data.extend(array.tobytes())
    return len(data) - array.nbytes


for key, (name, at, shade, corners, count, size) in ORIGINAL.items():
    b = gzip.open(models / f"{name}.bin.gz").read()
    raw = np.frombuffer(b, "<f4", count * 3, at).reshape(-1, 3)
    normal = np.frombuffer(b, "<i2", count * 3, shade).reshape(-1, 3).copy()
    faces = np.frombuffer(b, "<u4", size, corners).reshape(-1, 3)
    v = raw.astype(float) * 1000
    ahead = v[:, 2] - FRONT
    front = ahead > 0
    v[front, 2] = FRONT + ahead[front] * DEPTH
    v[:, 1] += RISE * np.clip(ahead / EASE, 0, 1)
    # Shade the moved points from the new surface, joined across seams.
    _, link = np.unique(raw, axis=0, return_inverse=True)
    link = link.reshape(-1)
    joined = np.zeros((link.max() + 1, 3))
    joined[link] = v
    smooth = trimesh.Trimesh(joined, link[faces], process=False).vertex_normals[link]
    normal[front] = np.rint(smooth[front].clip(-1, 1) * 32767)
    out = np.where(front[:, None], v / 1000, raw).astype("<f4")
    p = next(p for p in atlas["parts"] if p["id"] == key)
    p |= {"chunk": index, "positions": append(out), "normals": append(normal), "indices": append(faces)}
    p["bounds"] = [out.min(0).astype(float).tolist(), out.max(0).astype(float).tolist()]
    print(f"{p['name']}: {front.sum()} of {count} points moved, up to {np.linalg.norm(v - raw * 1000.0, axis=1).max():.1f} mm")

packed = gzip.compress(bytes(data), mtime=0)
(models / (FILE + ".gz")).write_bytes(packed)
atlas["chunks"][index : index + 1] = [{"url": url, "bytes": len(data), "gzip": url + ".gz", "gzipBytes": len(packed)}]
path.write_text(json.dumps(atlas, ensure_ascii=False, separators=(",", ":")))
print(FILE, len(data), "bytes,", len(packed), "gzipped")
