# /// script
# requires-python = ">=3.11,<3.14"
# dependencies = ["numpy","scipy","trimesh","rtree"]
# ///
"""Fit the male trunk, shoulder and neck muscles to the female bones.
uv run scripts/fit-female-upper-body.py

scripts/import-female-forearms.py carries the arm below the shoulder.

No open source has these muscles for an adult female body. The male meshes keep their
own surface detail. A smooth warp carries them from the male bones to the female ones, matched
over the bone surfaces. The layers of the belly wall then move outward together
where the organs need the room, and everything stays under the skin.

BodyParts3D (CC BY 4.0) and Z-Anatomy (CC BY-SA 4.0) go to separate files.
Lengths in meters. No anatomist has reviewed the fit.
"""

import gzip
import json
import sys
from pathlib import Path

import numpy as np
import trimesh
from scipy.interpolate import RBFInterpolator
from scipy.ndimage import (
    distance_transform_edt,
    gaussian_filter,
    map_coordinates,
    maximum_filter,
    minimum_filter,
)
from scipy.spatial import cKDTree

sys.path.insert(0, str(Path(__file__).parent / "lib"))
from read_chunk import read_chunk  # noqa: E402

models = Path(__file__).parents[1] / "public/models"
male_atlas = json.loads((models / "atlas.json").read_text())
female_atlas = json.loads((models / "atlas-female.json").read_text())
SKIN = "HRAF0003"
FILES = {"FIT:fbp-": "female-upper-body.bin", "ZA:fza-": "female-upper-body-za.bin"}

# Matching male and female bones.
BONES = [
    ("FJ3178", "HRAF0823"), ("FJ3290", "HRAF0824"), ("FJ3393", "HRAF0825"), ("FJ3289", "BH:SKULL_MANDIBLE"),
    ("FJ3288", "HRAF0828 HRAF0959 HRAF0961"), ("FJ3152", "HRAF0827 HRAF0958 HRAF0960"),
    ("FJ3176", "HRAF0843"), ("FJ3177", "HRAF0844"), ("FJ3161", "HRAF0845"), ("FJ3164", "HRAF0846"),
    ("FJ3167", "HRAF0847"), ("FJ3170", "HRAF0848"), ("FJ3172", "HRAF0849"),
    ("FJ3158", "HRAF0831"), ("FJ3160", "HRAF0832"), ("FJ3163", "HRAF0833"), ("FJ3166", "HRAF0834"),
    ("FJ3169", "HRAF0835"), ("FJ3171", "HRAF0836"), ("FJ3173", "HRAF0837"), ("FJ3174", "HRAF0838"),
    ("FJ3175", "HRAF0839"), ("FJ3154", "HRAF0840"), ("FJ3155", "HRAF0841"), ("FJ3156", "HRAF0842"),
    ("FJ3157", "HRAF0855"), ("FJ3159", "HRAF0854"), ("FJ3162", "HRAF0853"), ("FJ3165", "HRAF0852"), ("FJ3168", "HRAF0851"),
    ("FJ3239 FJ3242 FJ3245 FJ3248 FJ3251 FJ3254 FJ3255", "BH:COSTAL_CARTILAGES_LEFT"),
    ("FJ3333 FJ3335 FJ3337 FJ3339 FJ3341 FJ3343 FJ3345", "BH:COSTAL_CARTILAGES_RIGHT"),
    ("FJ3237", "BH:CLAVICLE_LEFT"), ("FJ3362", "BH:CLAVICLE_RIGHT"),
    ("FJ3279", "BH:SCAPULA_LEFT"), ("FJ3384", "BH:SCAPULA_RIGHT"),
    ("FJ3262", "BH:HUMERUS_LEFT"), ("FJ3368", "BH:HUMERUS_RIGHT"),
    ("FJ3277", "BH:RADIUS_LEFT"), ("FJ3349", "BH:RADIUS_RIGHT"),
    ("FJ3286", "BH:ULNA_LEFT"), ("FJ3391", "BH:ULNA_RIGHT"),
    ("FJ3259", "HRAF0937"), ("FJ3365", "HRAF0911"),
]
RIBS = {
    "LEFT": "FJ3228 FJ3229 FJ3230 FJ3231 FJ3232 FJ3233 FJ3234 FJ3235 FJ3236 FJ3225 FJ3226 FJ3227",
    "RIGHT": "FJ3334 FJ3336 FJ3338 FJ3340 FJ3342 FJ3344 FJ3346 FJ3347 FJ3348 FJ3330 FJ3331 FJ3332",
}
BONES += [(p, f"BH:RIB_{i + 1}_{side}") for side, ids in RIBS.items() for i, p in enumerate(ids.split())]

# Name, id, right-hand sources. The left ones end in M, or are listed.
MUSCLES = [
    ("Pectoralis major", "pectoralis-major", "FJ1446 FJ1447 FJ1464"),
    ("Pectoralis minor", "pectoralis-minor", "FJ1456"),
    ("Serratus anterior", "serratus-anterior", "FJ1459"),
    ("External oblique", "external-oblique", "FJ1452"),
    ("External intercostal muscles", "ext-intercostal", "FJ1451"),
    ("Internal intercostal muscles", "int-intercostal", "FJ1455"),
    ("Transversus thoracis", "transversus-thoracis", "FJ1461"),
    ("Trapezius", "trapezius", "FJ1520 FJ1521 FJ1554"),
    ("Rhomboid major", "rhomboid-major", "FJ1536"),
    ("Rhomboid minor", "rhomboid-minor", "FJ1537"),
    ("Levator scapulae", "levator-scapulae", "FJ1532"),
    ("Splenius capitis", "splenius-capitis", "FJ1545"),
    ("Subclavius", "subclavius", "FJ1460"),
    ("Sternocleidomastoid", "scm", "FJ1595|FJ1573"),
    ("Deltoid", "deltoid", "FJ1467 FJ1468 FJ1513"),
    ("Supraspinatus", "supraspinatus", "FJ1506"),
    ("Infraspinatus", "infraspinatus", "FJ1500"),
    ("Subscapularis", "subscapularis", "FJ1504"),
    ("Teres major", "teres-major", "FJ1507"),
    ("Teres minor", "teres-minor", "FJ1508"),
    ("Coracobrachialis", "coracobrachialis", "FJ1488"),
]
ZA = [
    ("Rectus abdominis", "rectus-abdominis", "abd-rectus-abdominis"),
    ("Internal abdominal oblique", "internal-oblique", "abd-internal-oblique"),
    ("Transversus abdominis", "transversus-abdominis", "abd-transversus-abdominis"),
    ("Latissimus dorsi", "latissimus-dorsi", "muscle-latissimus-dorsi"),
]
WALL = ("external-oblique", "internal-oblique", "transversus-abdominis", "rectus-abdominis", "linea-alba", "inguinal-ligament")
raw = {}


def load(atlas, ids):
    points, faces, count = [], [], 0
    for i in ids.split():
        p = next(p for p in atlas["parts"] if p["id"] == i)
        name = Path(atlas["chunks"][p["chunk"]]["url"]).name.removesuffix(".gz")
        if name not in raw:
            raw[name] = read_chunk(models / name)
        points.append(np.frombuffer(raw[name], "<f4", p["vertexCount"] * 3, p["positions"]).reshape(-1, 3).astype(float))
        faces.append(np.frombuffer(raw[name], "<u4", p["indexCount"], p["indices"]).reshape(-1, 3).astype(int) + count)
        count += p["vertexCount"]
    return np.concatenate(points), np.concatenate(faces)


def box(v):
    lo, hi = v.min(0), v.max(0)
    mid = (lo + hi) / 2
    out = [mid]
    for axis in range(3):
        for end in (lo, hi):
            q = mid.copy()
            q[axis] = end[axis]
            out.append(q)
    return np.array(out)


def warp_bones():
    """Start from each bone's box, then follow its surface."""
    pairs = [(load(male_atlas, a), load(female_atlas, b)) for a, b in BONES]
    s = np.concatenate([box(a[0]) for a, _ in pairs])
    d = np.concatenate([box(b[0]) for _, b in pairs])
    warp = RBFInterpolator(s, d - s, kernel="thin_plate_spline", smoothing=1e-4)
    samples = []
    for (v, f), (w, g) in pairs:
        near, far = trimesh.Trimesh(v, f), trimesh.Trimesh(w, g)
        size = int(np.clip(near.area / 0.0004, 24, 70))
        p, at = trimesh.sample.sample_surface(near, size, seed=3)
        q, qt = trimesh.sample.sample_surface(far, 6000, seed=5)
        samples.append((p, near.face_normals[at], q, far.face_normals[qt], cKDTree(q)))
    for step in range(4):
        source, target, gaps = [], [], []
        for p, n, q, m, tree in samples:
            at = p + warp(p)
            tip = p + n * 0.001
            turn = tip + warp(tip) - at
            turn /= np.linalg.norm(turn, axis=1, keepdims=True)
            far, index = tree.query(at, 60)
            facing = np.einsum("ij,ikj->ik", turn, m[index]) > 0.5
            best = np.where(facing.any(1), facing.argmax(1), 0)
            pick = index[np.arange(len(at)), best]
            gap = far[np.arange(len(at)), best]
            keep = facing.any(1) & (gap < max(0.012, np.quantile(gap, 0.8)))
            source.append(p[keep]), target.append(q[pick][keep]), gaps.append(gap[keep])
        s, d, gap = map(np.concatenate, (source, target, gaps))
        print(f"bone surfaces, round {step}: {len(s)} points, typical gap {1000 * np.sqrt((gap**2).mean()):.2f} mm")
        warp = RBFInterpolator(s, d - s, kernel="thin_plate_spline", smoothing=2e-3)
    return warp


def cylinder(v):
    """Height, angle from the front and distance from the body's long axis."""
    x, z = v[:, 0], v[:, 2] + 0.06
    return v[:, 1], np.degrees(np.arctan2(x, z)), np.hypot(x, z)


ROWS, COLS = 96, 80  # 5 mm from y 0.75, 3 degrees from -120


def grid(v, best, empty):
    y, a, r = cylinder(v)
    i, j = np.rint((y - 0.75) / 0.005).astype(int), np.rint((a + 120) / 3).astype(int)
    ok = (i >= 0) & (i < ROWS) & (j >= 0) & (j < COLS)
    out = np.full((ROWS, COLS), empty)
    best.at(out, (i[ok], j[ok]), r[ok])
    return out


def dense(v, f, count):
    return trimesh.sample.sample_surface(trimesh.Trimesh(v, f, process=False), count, seed=9)[0]


def filled(a, empty):
    """Give cells without a sample the value of the nearest one."""
    gone = a == empty
    return a[tuple(distance_transform_edt(gone, return_distances=False, return_indices=True))]


def taut(surface):
    """Span the hollows from the ribs to the pubis in one smooth line, like a wall under tension."""
    out = surface.copy()
    rows = np.arange(10, 86)  # y from 0.80 to 1.175
    for j in range(COLS):
        hull = []
        for x in rows:
            z = surface[x, j]
            while len(hull) > 1 and (hull[-1][0] - hull[-2][0]) * (z - hull[-2][1]) >= (hull[-1][1] - hull[-2][1]) * (x - hull[-2][0]):
                hull.pop()
            hull.append((x, z))
        out[rows, j] = np.interp(rows, *np.array(hull).T)
    angle = np.abs(np.arange(COLS) * 3 - 120)
    middle = np.clip((85 - angle) / 35, 0, 1)
    out = surface + (out - surface) * middle * middle * (3 - 2 * middle)
    return np.maximum(gaussian_filter(out, (4.0, 2.0)), surface - 0.001)


def make_room(fitted):
    """Fit all layers of the belly wall between the organs and the skin, in order."""
    organs = [
        p["id"] for p in female_atlas["parts"]
        if p["system"] in ("digestive", "urinary") and p["bounds"][1][1] > 0.8 and p["bounds"][0][1] < 1.2
        and p["bounds"][1][2] > -0.05
    ]
    full = grid(np.concatenate([dense(*load(female_atlas, i), 20000) for i in organs]), np.maximum, 0.0)
    skin = dense(*load(female_atlas, SKIN), 900000)
    skin = skin[np.abs(skin[:, 0]) < 0.18]
    edge = gaussian_filter(filled(grid(skin, np.maximum, 0.0), 0.0), 1.5) - 0.006
    wall = {k: m for k, m in fitted.items() if any(w in k for w in WALL)}
    cloud = np.concatenate([dense(v, f, 80000) for k, (v, f) in wall.items() if "inguinal" not in k])
    inner = gaussian_filter(minimum_filter(filled(grid(cloud, np.minimum, np.inf), np.inf), 3), 1.2)
    outer = gaussian_filter(maximum_filter(filled(grid(cloud, np.maximum, 0.0), 0.0), 3), 1.2)
    angle = np.abs(np.arange(COLS) * 3 - 120)
    front = np.clip((112 - angle) / 20, 0, 1)
    front = front * front * (3 - 2 * front)
    grow_in = np.maximum(taut(np.maximum(maximum_filter(full, 3) + 0.002, inner)) - inner, 0) * front
    grow_in = np.minimum(grow_in, np.maximum(edge - 0.010 - inner, 0))
    grow_out = gaussian_filter(np.minimum(grow_in, np.maximum(edge - outer, -0.02)), 1.0)
    print(f"belly wall moves outward by up to {1000 * grow_in.max():.0f} mm")
    # The ribs carry the wall above this height.
    rise = np.clip((1.20 - (0.75 + 0.005 * np.arange(ROWS))) / 0.06, 0, 1)[:, None]
    grow_in, grow_out = grow_in * rise, grow_out * rise
    # Near the midline the wall moves forward without spreading sideways.
    middle = slice(36, 45)
    keep = (inner[:, middle] / (inner + grow_in)[:, middle]).mean(1)
    keep = gaussian_filter(keep, 3)
    for k, (v, f) in wall.items():
        y, a, r = cylinder(v)
        row = (y - 0.75) / 0.005
        ok = (row > 0) & (row < ROWS - 1) & (np.abs(a) < 116)
        row, a, r = row[ok], a[ok], r[ok]

        def field(g, angle):
            return map_coordinates(g, [row, (angle + 120) / 3], order=1)

        near, far = field(inner, a), field(outer, a)
        t = np.clip((r - near) / np.maximum(far - near, 0.004), 0, 1)
        rest = r - (near + t * (far - near))
        k = np.interp(row, np.arange(ROWS), keep)
        side = np.clip(np.abs(a) / 85, 0, 1)
        turned = a * (k + (1 - k) * side * side * (3 - 2 * side))
        low = field(inner + grow_in, turned)
        high = field(outer + grow_out, turned)
        # Leave the wall alone where nothing pushes on it.
        far_out = low + t * (high - low) + rest
        angle = np.radians(turned)
        v[ok, 0], v[ok, 2] = far_out * np.sin(angle), far_out * np.cos(angle) - 0.06


def under_skin(v, skin, gap=0.0025):
    """Ease anything near or past the skin back under it."""
    spot, _, at = trimesh.proximity.closest_point(skin, v)
    n = skin.face_normals[at]
    depth = np.einsum("ij,ij->i", v - spot, n)
    far = np.linalg.norm(v - spot, axis=1)
    # Slide to a softer limit so nothing flattens in one step.
    inside = -depth
    over = (depth > 0) | (far < 2 * gap)
    wish = np.where(depth > 0, gap, np.maximum(inside, gap + (inside - gap) * 0.5))
    v[over] -= n[over] * (wish - inside)[over][:, None]
    return int((depth > 0).sum()), float(depth.max())


def shade(v, f):
    """Smooth shading across points that share a place."""
    _, link = np.unique(np.rint(v * 1e6), axis=0, return_inverse=True)
    link = link.reshape(-1)
    face = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]])
    total = np.zeros((link.max() + 1, 3))
    for k in range(3):
        np.add.at(total, link[f[:, k]], face)
    n = total[link]
    return np.rint(n / np.linalg.norm(n, axis=1, keepdims=True).clip(1e-12) * 32767).astype("<i2")


def main():
    wanted, groups = [], []
    for name, key, ids in MUSCLES:
        right, _, left = ids.partition("|")
        left = left or " ".join(i + "M" for i in ids.split())
        for side, code, source in (("Left", "l", left), ("Right", "r", right)):
            wanted.append((f"FIT:fbp-{key}-{code}", f"{side} {name[0].lower() + name[1:]}", "muscular", source))
        groups.append((f"FIT:fbp-{key}", name, [f"FIT:fbp-{key}-l", f"FIT:fbp-{key}-r"]))
    for name, key, source in ZA + [("Inguinal ligament", "inguinal-ligament", "abd-inguinal-ligament")]:
        for side, code in (("Left", "l"), ("Right", "r")):
            system = "connective" if "ligament" in key else "muscular"
            wanted.append((f"ZA:fza-{key}-{code}", f"{side} {name[0].lower() + name[1:]}", system, f"ZA:{source}-{code}"))
        groups.append((f"ZA:fza-{key}", name, [f"ZA:fza-{key}-l", f"ZA:fza-{key}-r"]))
    wanted.append(("ZA:fza-linea-alba", "Linea alba", "connective", "ZA:abd-linea-alba"))

    warp = warp_bones()
    fitted = {}
    for part, _, _, source in wanted:
        v, f = load(male_atlas, source)
        fitted[part] = (v + warp(v), f)
    make_room(fitted)
    skin = trimesh.Trimesh(*load(female_atlas, SKIN))

    mine = {part for part, *_ in wanted} | {group for group, *_ in groups}
    old = [p for p in female_atlas["parts"] if p["id"] in mine]
    female_atlas["triangles"] -= sum(p["indexCount"] // 3 for p in old)
    female_atlas["parts"] = [p for p in female_atlas["parts"] if p["id"] not in mine]
    female_atlas["concepts"] = [c for c in female_atlas["concepts"] if c["id"] not in mine]
    for prefix, file in FILES.items():
        url, buf = f"/models/{file}", bytearray()
        slot = next((i for i, c in enumerate(female_atlas["chunks"]) if c["url"] == url), len(female_atlas["chunks"]))
        for part, name, system, _ in wanted:
            if not part.startswith(prefix):
                continue
            v, f = fitted[part]
            out, far = under_skin(v, skin)
            if out:
                print(f"{name}: {out} points were outside the skin, by up to {1000 * far:.1f} mm")
            v = v.astype("<f4")
            entry = {"id": part, "name": name, "system": system, "conceptId": part, "chunk": slot}
            for key, stream in (("positions", v), ("normals", shade(v.astype(float), f)), ("indices", f.astype("<u4"))):
                buf += bytes(-len(buf) % 4)
                entry[key] = len(buf)
                buf += stream.tobytes()
            entry |= {"vertexCount": len(v), "indexCount": f.size, "bounds": [v.min(0).tolist(), v.max(0).tolist()]}
            female_atlas["parts"].append(entry)
            female_atlas["concepts"].append({"id": part, "name": name, "elements": [part]})
            female_atlas["triangles"] += len(f)
        female_atlas["concepts"] += [{"id": i, "name": n, "elements": e} for i, n, e in groups if i.startswith(prefix)]
        packed = gzip.compress(bytes(buf), 9, mtime=0)
        (models / f"{file}.gz").write_bytes(packed)
        chunk = {"url": url, "bytes": len(buf), "gzip": f"{url}.gz", "gzipBytes": len(packed)}
        female_atlas["chunks"][slot : slot + 1] = [chunk]
        print(f"{file}.gz {len(packed) / 1e6:.2f} MB")
    (models / "atlas-female.json").write_text(json.dumps(female_atlas, ensure_ascii=False, separators=(",", ":")))
    print(len(female_atlas["parts"]), "parts", len(female_atlas["concepts"]), "concepts")


if __name__ == "__main__":
    main()
