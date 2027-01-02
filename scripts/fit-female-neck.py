# /// script
# requires-python = ">=3.11,<3.14"
# dependencies = ["numpy","scipy","trimesh","rtree"]
# ///
"""Fit the male hyoid bone and front neck muscles to the female neck.
uv run scripts/fit-female-neck.py

Uses the method of fit-female-upper-body.py, anchored to the skull, jaw, spine,
larynx, thyroid gland, first ribs and shoulder girdle. The female sources have no
hyoid, so its place is estimated from the jaw, larynx and spine. Muscles that
press into the larynx, thyroid gland or jaw then move out to its surface, and all
stay under the skin. Lengths in meters. No anatomist has reviewed the fit.
"""

import gzip
import json
import runpy
from pathlib import Path

import numpy as np
import trimesh
from scipy.spatial import cKDTree

fit = runpy.run_path(str(Path(__file__).with_name("fit-female-upper-body.py")))
load, shade, under_skin = fit["load"], fit["shade"], fit["under_skin"]
models, male, female = fit["models"], fit["male_atlas"], fit["female_atlas"]
FILE = "female-neck.bin"

SKULL = "FJ3309 FJ3281 FJ3386 FJ3394 FJ3200 FJ3274 FJ3380 FJ3269 FJ3375 FJ3287 FJ3392"
KEEP = {"FJ3178", "FJ3290", "FJ3289", "FJ3176", "FJ3177", "FJ3161", "FJ3164", "FJ3167", "FJ3170", "FJ3172",
        "FJ3158", "FJ3160", "FJ3237", "FJ3362", "FJ3279", "FJ3384", "FJ3228", "FJ3334", "FJ3229", "FJ3336"}
ANCHORS = [pair for pair in fit["BONES"] if pair[0] in KEEP] + [
    (SKULL, "BH:SKULL_CRANIAL_MAXILLA"),
    ("FJ2808", "HRAF0770"), ("FJ2769", "HRAF0769"),
    ("FIT:thyroid-male", "FIT:thyroid-female"),
]
# Name, id, left and right sources.
MUSCLES = [
    ("Sternohyoid", "sternohyoid", "FJ1574", "FJ1596"),
    ("Sternothyroid", "sternothyroid", "FJ1575", "FJ1597"),
    ("Thyrohyoid", "thyrohyoid", "FJ1577", "FJ1599"),
    ("Omohyoid", "omohyoid", "FJ1565", "FJ1586"),
    ("Mylohyoid", "mylohyoid", "FJ1562", "FJ1583"),
    ("Geniohyoid", "geniohyoid", "FJ1559", "FJ1580"),
    ("Stylohyoid", "stylohyoid", "FJ1576", "FJ1598"),
    ("Digastric", "digastric", "FJ1555 FJ1560 FJ1578", "FJ1556 FJ1579"),
    ("Scalenus anterior", "scalenus-anterior", "FJ1570", "FJ1592"),
    ("Scalenus medius", "scalenus-medius", "FJ1571", "FJ1593"),
    ("Scalenus posterior", "scalenus-posterior", "FJ1572", "FJ1594"),
    ("Longus capitis", "longus-capitis", "FJ1561", "FJ1582"),
]
SOLID = ["HRAF0770", "HRAF0769", "FIT:thyroid-female", "BH:SKULL_MANDIBLE"]


# Ends that stop short after the warp, and the bone each one reaches for.
REACH = {"geniohyoid": "BH:SKULL_MANDIBLE", "digastric": "BH:SKULL_MANDIBLE",
         "scalenus-posterior-l": "BH:RIB_2_LEFT", "scalenus-posterior-r": "BH:RIB_2_RIGHT"}


def reach(v, body, width=0.018):
    """Ease the nearest end of a muscle onto its bone."""
    spot, far, _ = trimesh.proximity.closest_point(body, v)
    end = int(np.argmin(far))
    fade = np.clip(1 - np.linalg.norm(v - v[end], axis=1) / width, 0, 1)
    v += (spot[end] - v[end]) * (fade * fade * (3 - 2 * fade))[:, None]


def clear(v, body, gap=0.0009, width=0.007):
    """Move points out of a solid part, sharing the move so a muscle keeps its shape."""
    for _ in range(6):
        spot, far, at = trimesh.proximity.closest_point(body, v)
        n = body.face_normals[at]
        depth = np.einsum("ij,ij->i", v - spot, n)
        need = np.where((depth < gap) & (far < 0.012), gap - depth, 0)[:, None] * n
        if np.abs(need).max() < 1e-5:
            return
        near = cKDTree(v).query_ball_point(v, width)
        size = np.linalg.norm(need, axis=1)
        for i, group in enumerate(near):
            best = group[int(np.argmax(size[group]))]
            fade = 1 - np.linalg.norm(v[best] - v[i]) / width
            if size[best] * fade > size[i]:
                need[i] = need[best] * fade
        v += need


def main():
    fit["BONES"][:] = ANCHORS
    warp = fit["warp_bones"]()
    wanted = [("FIT:fbp-hyoid", "Hyoid bone", "skeletal", "FJ2772")]
    groups = []
    for name, key, left, right in MUSCLES:
        for side, code, source in (("Left", "l", left), ("Right", "r", right)):
            wanted.append((f"FIT:fbp-{key}-{code}", f"{side} {name[0].lower() + name[1:]}", "muscular", source))
        groups.append((f"FIT:fbp-{key}", name, [f"FIT:fbp-{key}-l", f"FIT:fbp-{key}-r"]))
    solid = []
    for key in SOLID:
        v, f = load(female, key)
        m = trimesh.Trimesh(v, f)
        m.merge_vertices()
        solid.append(m)
    skin = trimesh.Trimesh(*load(female, fit["SKIN"]))

    mine = {part for part, *_ in wanted} | {group for group, *_ in groups}
    female["triangles"] -= sum(p["indexCount"] // 3 for p in female["parts"] if p["id"] in mine)
    female["parts"] = [p for p in female["parts"] if p["id"] not in mine]
    female["concepts"] = [c for c in female["concepts"] if c["id"] not in mine]
    url, buf = f"/models/{FILE}", bytearray()
    slot = next((i for i, c in enumerate(female["chunks"]) if c["url"] == url), len(female["chunks"]))
    for part, name, system, source in wanted:
        v, f = load(male, source)
        v = v + warp(v)
        start = v.copy()
        if system == "muscular":
            bone = next((b for k, b in REACH.items() if k in part), None)
            if bone:
                reach(v, trimesh.Trimesh(*load(female, bone)))
            for m in solid + solid:
                clear(v, m)
        under_skin(v, skin)
        print(f"{name}: moved up to {1000 * np.linalg.norm(v - start, axis=1).max():.1f} mm after the warp")
        v = v.astype("<f4")
        entry = {"id": part, "name": name, "system": system, "conceptId": part, "chunk": slot}
        for key, stream in (("positions", v), ("normals", shade(v.astype(float), f)), ("indices", f.astype("<u4"))):
            buf += bytes(-len(buf) % 4)
            entry[key] = len(buf)
            buf += stream.tobytes()
        entry |= {"vertexCount": len(v), "indexCount": f.size, "bounds": [v.min(0).tolist(), v.max(0).tolist()]}
        female["parts"].append(entry)
        female["concepts"].append({"id": part, "name": name, "elements": [part]})
        female["triangles"] += len(f)
    female["concepts"] += [{"id": i, "name": n, "elements": e} for i, n, e in groups]
    packed = gzip.compress(bytes(buf), 9, mtime=0)
    (models / f"{FILE}.gz").write_bytes(packed)
    female["chunks"][slot : slot + 1] = [{"url": url, "bytes": len(buf), "gzip": f"{url}.gz", "gzipBytes": len(packed)}]
    (models / "atlas-female.json").write_text(json.dumps(female, ensure_ascii=False, separators=(",", ":")))
    print(FILE, len(packed), "gzipped,", len(female["parts"]), "parts,", len(female["concepts"]), "concepts")


if __name__ == "__main__":
    main()
