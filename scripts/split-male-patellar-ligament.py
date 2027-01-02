# /// script
# requires-python = ">=3.11,<3.14"
# dependencies = ["numpy","scipy","trimesh","rtree"]
# ///
"""Give each patellar ligament its own part.
uv run scripts/split-male-patellar-ligament.py

BodyParts3D draws rectus femoris, its tendon and the patellar ligament as one
mesh that runs behind the patella to the tibia. The cut is level with the lower
quarter of the patella, where the ligament begins, and lies behind the bone. The
lower end of the ligament is then raised onto the tibia, which it sank into.
Rectus femoris keeps its ID. The originals stay in body-1.bin.gz, so every run
starts from the same points. Lengths in millimeters, y up, z forward.
"""

import gzip
import json
from pathlib import Path

import numpy as np
import trimesh
from trimesh.ray.ray_triangle import RayMeshIntersector

models = Path(__file__).parents[1] / "public/models"
FILE = "male-patellar-ligament.bin"
# positions, normals, indices, vertices, index count in body-1
ORIGINAL = {
    "FJ1433": (2625668, 2636588, 2642048, 910, 3750),
    "FJ1433M": (2657048, 2668064, 2673572, 918, 3750),
}
SIDES = {
    "right": ("FJ1433", "FJ3381", "FJ3387"),
    "left": ("FJ1433M", "FJ3275", "FJ3282"),
}
ABOVE = 11  # Height of the cut over the tip of the patella.
CLEAR = 0.8  # Front of the ligament above the bone.


def read(part, atlas):
    b = gzip.open(models / (Path(atlas["chunks"][part["chunk"]]["url"]).name + ".gz")).read()
    v = np.frombuffer(b, "<f4", part["vertexCount"] * 3, part["positions"]).reshape(-1, 3)
    f = np.frombuffer(b, "<u4", part["indexCount"], part["indices"]).reshape(-1, 3)
    return trimesh.Trimesh(v.astype(float) * 1000, f)


def original(key):
    p, _, i, count, size = ORIGINAL[key]
    b = gzip.open(models / "body-1.bin.gz").read()
    v = np.frombuffer(b, "<f4", count * 3, p).reshape(-1, 3).astype(float) * 1000
    m = trimesh.Trimesh(v, np.frombuffer(b, "<u4", size, i).reshape(-1, 3))
    return max(m.split(only_watertight=False), key=lambda x: len(x.faces))


def half(m, level, way):
    """The part above (1) or below (-1) a level cut, closed by clipping ears."""
    m = trimesh.Trimesh(*trimesh.intersections.slice_faces_plane(m.vertices, m.faces, [0, way, 0], [0, level, 0])[:2])
    m.merge_vertices()
    edges = m.edges[trimesh.grouping.group_rows(m.edges_sorted, require_count=1)]
    after = {b: a for a, b in edges}  # The cap runs against the open edge.
    ring = [next(iter(after))]
    while after[ring[-1]] != ring[0]:
        ring.append(after[ring[-1]])
    assert len(ring) == len(edges), "One open edge per cut"
    q = m.vertices[:, [2, 0]] * [-way, 1]  # Seen from outside the cut.
    turn = lambda a, b, c: float(np.linalg.det([q[b] - q[a], q[c] - q[a]]))
    cap = []
    while len(ring) > 3:
        for i in range(len(ring)):
            a, b, c = ring[i - 1], ring[i], ring[(i + 1) % len(ring)]
            inside = lambda p: min(turn(a, b, p), turn(b, c, p), turn(c, a, p)) >= 0
            if turn(a, b, c) > 0 and not any(inside(p) for p in ring if p not in (a, b, c)):
                cap.append((a, b, c))
                del ring[i]
                break
        else:
            raise ValueError("The cut could not be closed")
    return trimesh.Trimesh(m.vertices, np.vstack([m.faces, cap, [ring]]), process=False)


def seat(m, tibia):
    """Raise the front of the lower end until it clears the tibia."""
    m = trimesh.Trimesh(*trimesh.remesh.subdivide_to_size(m.vertices, m.faces, 4))
    m.merge_vertices()
    n = m.vertex_normals
    far = m.vertices * [1, 1, 0] + [0, 0, 200]
    hit, ray, _ = RayMeshIntersector(tibia).intersects_location(far, np.tile([0, 0, -1.0], (len(far), 1)), multiple_hits=False)
    bone = np.full(len(far), -np.inf)
    bone[ray] = hit[:, 2]
    v = m.vertices.copy()
    front = n[:, 2] > 0
    v[front, 2] = np.maximum(v[front, 2], bone[front] + CLEAR)
    moved = v[:, 2] - m.vertices[:, 2]
    return trimesh.Trimesh(v, m.faces, process=False), moved


def pack(m):
    """Smooth shading with a crisp edge at the cut."""
    flat = np.abs(m.face_normals[:, 1]) > 0.999
    body = trimesh.Trimesh(m.vertices, m.faces[~flat], process=False)
    normal = body.vertex_normals[m.faces]
    normal[flat] = m.face_normals[flat][:, None]
    at = (m.vertices[m.faces] / 1000).astype("<f4").reshape(-1, 3)
    shade = np.rint(normal.clip(-1, 1) * 32767).astype("<i2").reshape(-1, 3)
    rows = np.concatenate([at.view("<u4"), shade.astype("<u4")], 1)
    _, first, link = np.unique(rows, axis=0, return_index=True, return_inverse=True)
    return at[first], shade[first], link.reshape(-1).astype("<u4")


path = models / "atlas.json"
atlas = json.loads(path.read_text())
parts = {p["id"]: p for p in atlas["parts"]}
url = "/models/" + FILE
index = next((i for i, c in enumerate(atlas["chunks"]) if c["url"] == url), len(atlas["chunks"]))
data = bytearray()


def append(array):
    data.extend(bytes(-len(data) % 4))
    data.extend(array.tobytes())
    return len(data) - array.nbytes


for side, (muscle, patella, tibia) in SIDES.items():
    whole = original(muscle)
    level = parts[patella]["bounds"][0][1] * 1000 + ABOVE
    upper = half(whole, level, 1)
    lower = half(whole, level, -1)
    assert abs(upper.volume + lower.volume - whole.volume) < 1, "The cut must keep the whole volume"
    lower, moved = seat(lower, read(parts[tibia], atlas))
    key, name = f"{muscle}:patellar-ligament", f"{side.capitalize()} patellar ligament"
    if key not in parts:
        parts[key] = {"id": key, "name": name, "conceptId": key, "system": "connective", "indexCount": 0}
        atlas["parts"].insert(atlas["parts"].index(parts[muscle]) + 1, parts[key])
        atlas["concepts"].append({"id": key, "name": name[0].lower() + name[1:], "elements": [key]})
    for k, m in ((muscle, upper), (key, lower)):
        assert m.is_watertight and m.volume > 0
        v, n, f = pack(m)
        p = parts[k]
        atlas["triangles"] += len(f) // 3 - p["indexCount"] // 3
        p |= {"chunk": index, "positions": append(v), "normals": append(n), "indices": append(f)}
        p |= {"vertexCount": len(v), "indexCount": len(f)}
        p["bounds"] = [v.min(0).astype(float).tolist(), v.max(0).astype(float).tolist()]
        print(f"{p['name']}: {len(f) // 3} triangles, {m.volume / 1000:.2f} mL")
    print(f"  cut at {level:.1f}, lower end raised up to {moved.max():.2f} mm")

packed = gzip.compress(bytes(data), mtime=0)
(models / (FILE + ".gz")).write_bytes(packed)
atlas["chunks"][index : index + 1] = [{"url": url, "bytes": len(data), "gzip": url + ".gz", "gzipBytes": len(packed)}]
path.write_text(json.dumps(atlas, ensure_ascii=False, separators=(",", ":")))
print(FILE, len(data), "bytes,", len(packed), "gzipped")
