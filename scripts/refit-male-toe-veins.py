# /// script
# requires-python = ">=3.11,<3.14"
# dependencies = ["numpy","scipy","trimesh","rtree"]
# ///
"""Lift the plantar digital veins into the sole of each foot.
uv run scripts/refit-male-toe-veins.py

In the BodyParts3D source, stretches of these veins lie up to 4 mm below the
skin of the sole. Each stretch rises until it clears the skin by CLEAR, and the
lift is shared across WIDTH, so a vein moves as a whole and keeps its round
shape. Only the height changes. IDs, points and triangles are unchanged, and the
originals stay in their source file. Lengths in millimeters, y up.
"""

import gzip
import json
from pathlib import Path

import numpy as np
import trimesh
from scipy.spatial import cKDTree

models = Path(__file__).parents[1] / "public/models"
FILE = "male-toe-vein-refits.bin"
CLEAR, WIDTH = 1.0, 4.0
# file, positions, normals, indices, vertices, index count
ORIGINAL = {
    "FJ2120": ("body-7", 2728328, 2740004, 2745844, 973, 5088),
    "FJ2175": ("body-7", 3740400, 3751992, 3757788, 966, 4896),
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


def read(name):
    return gzip.open(models / f"{name}.bin.gz").read()


skin = next(p for p in atlas["parts"] if p["id"] == "FJ2810")
b = read(Path(atlas["chunks"][skin["chunk"]]["url"]).stem)
v = np.frombuffer(b, "<f4", skin["vertexCount"] * 3, skin["positions"]).reshape(-1, 3).astype(float) * 1000
f = np.frombuffer(b, "<u4", skin["indexCount"], skin["indices"]).reshape(-1, 3)
feet = trimesh.Trimesh(v, f[v[f][:, :, 1].mean(1) < 60], process=False)


def sole(points):
    """Height of the lowest skin over each point of the floor."""
    low = np.full(len(points), np.inf)
    hit, ray, _ = feet.ray.intersects_location(points * [1, 0, 1] - [0, 50, 0], np.tile([0, 1.0, 0], (len(points), 1)))
    np.minimum.at(low, ray, hit[:, 1])
    assert np.isfinite(low).all(), "A vein runs beside the foot"
    return low


for key, (name, at, shade, corners, count, size) in ORIGINAL.items():
    b = read(name)
    raw = np.frombuffer(b, "<f4", count * 3, at).reshape(-1, 3)
    normal = np.frombuffer(b, "<i2", count * 3, shade).reshape(-1, 3).copy()
    faces = np.frombuffer(b, "<u4", size, corners).reshape(-1, 3)
    w = raw.astype(float) * 1000
    need = np.clip(sole(w) + CLEAR - w[:, 1], 0, None)
    near = cKDTree(w).query_ball_point(w, WIDTH)
    lift = np.array([need[i].max() for i in near])
    # Ease the lift along the vein without falling short anywhere.
    lift = np.maximum(need, [lift[i].mean() for i in near])
    moved = lift > 0.01
    w[:, 1] += np.where(moved, lift, 0)
    _, link = np.unique(raw, axis=0, return_inverse=True)
    link = link.reshape(-1)
    joined = np.zeros((link.max() + 1, 3))
    joined[link] = w
    smooth = trimesh.Trimesh(joined, link[faces], process=False).vertex_normals[link]
    normal[moved] = np.rint(smooth[moved].clip(-1, 1) * 32767)
    out = np.where(moved[:, None], w / 1000, raw).astype("<f4")
    p = next(p for p in atlas["parts"] if p["id"] == key)
    p |= {"chunk": index, "positions": append(out), "normals": append(normal), "indices": append(faces)}
    p["bounds"] = [out.min(0).astype(float).tolist(), out.max(0).astype(float).tolist()]
    print(f"{key}: {moved.sum()} of {count} points lifted, up to {lift.max():.1f} mm, least clearance {(w[:, 1] - sole(w)).min():.2f} mm")

packed = gzip.compress(bytes(data), mtime=0)
(models / (FILE + ".gz")).write_bytes(packed)
atlas["chunks"][index : index + 1] = [{"url": url, "bytes": len(data), "gzip": url + ".gz", "gzipBytes": len(packed)}]
path.write_text(json.dumps(atlas, ensure_ascii=False, separators=(",", ":")))
print(FILE, len(data), "bytes,", len(packed), "gzipped")
