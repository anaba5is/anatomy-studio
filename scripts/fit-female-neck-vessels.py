# /// script
# requires-python = ">=3.11,<3.14"
# dependencies = ["numpy","scipy","trimesh","rtree"]
# ///
"""Fit the male carotid arteries and internal jugular veins to the female neck.
uv run scripts/fit-female-neck-vessels.py, after fit-female-neck.py and
fit-female-vessels.py.

The upper part of each vessel is Z-Anatomy (CC BY-SA 4.0) and the lower part of
each jugular vein is BodyParts3D (CC BY 4.0), so the result is CC BY-SA 4.0. The
vessels follow the warp of fit-female-neck.py along their own center lines. Their
lower ends meet the vessels already in the female model. Lengths in millimeters.
No anatomist has reviewed the fit.
"""

import gzip
import json
import runpy
from pathlib import Path

import numpy as np
import trimesh
from scipy.spatial import cKDTree

here = Path(__file__).resolve().parent
neck = runpy.run_path(str(here / "fit-female-neck.py"))
tubes = runpy.run_path(str(here / "fit-female-vessels.py"))
fit = neck["fit"]
models, male, female, load, shade = (fit[k] for k in ("models", "male_atlas", "female_atlas", "load", "shade"))
FILE = "female-neck-vessels-za.bin"
VESSELS = [
    ("common carotid artery", "common-carotid", "arterial", ""),
    ("internal carotid artery", "internal-carotid", "arterial", ""),
    ("external carotid artery", "external-carotid", "arterial", ""),
    ("internal jugular vein", "internal-jugular", "venous", "FJ3485 FJ3585"),
]
DOWN = (0, -1, 0)


def under(items, side, muscle, rounds=6):
    """Slide the vessels of one side in until they clear the inner face of a muscle."""
    v, f = load(female, muscle)
    m = trimesh.Trimesh(v * 1000, f, process=False)
    way = np.array([0.75 * side, 0, 0.66])
    c = np.concatenate([x[4] for x in items])
    r = np.concatenate([x[5] for x in items])
    near = cKDTree(c).query_ball_point(c, 16)
    for _ in range(rounds):
        hit, ray, _ = m.ray.intersects_location(c - 60 * way, np.tile(way, (len(c), 1)))
        inner = np.full(len(c), np.inf)
        np.minimum.at(inner, ray, ((hit - c[ray]) * way).sum(1))
        # Only where the muscle is at hand, and never by more than a vessel can bend.
        need = np.where(np.abs(inner) < 18, np.clip(r + 0.4 - inner, 0, 6), 0)
        if need.max() < 0.2:
            break
        share = np.array([(need[i] * (w := np.exp(-0.5 * (np.linalg.norm(c[i] - p, axis=1) / 7) ** 2))).sum() / w.sum() for i, p in zip(near, c)])
        c -= np.maximum(share, 0.6 * need)[:, None] * way * 0.8
    at = 0
    for x in items:
        print(f"{x[1]}: {np.linalg.norm(c[at:at + len(x[4])] - x[4], axis=1).max():.1f} mm in under sternocleidomastoid")
        x[4] = c[at : at + len(x[4])]
        at += len(x[4])


def main():
    fit["BONES"][:] = neck["ANCHORS"]
    warp = fit["warp_bones"]()
    along = lambda p: p + warp(p / 1000) * 1000
    items = []
    for name, key, system, lower in VESSELS:
        for n, (code, side) in enumerate((("l", "Left"), ("r", "Right"))):
            pieces = [f"ZA:neck-{key}-{code}"] + lower.split()[n:n + 1]
            v, f = load(male, " ".join(pieces))
            v = v * 1000
            c, r = tubes["center_line"](v, f)
            at, off = tubes["carry"](along, v, c, r)
            items.append([f"neck-{key}-{code}", f"{side} {name}", system, f, at, r, off, v, c])
    meet = tubes["MEET"]
    meet.clear()
    meet |= {
        "neck-common-carotid-l": ("HRAF0734", (0, 1, 0), DOWN),
        "neck-common-carotid-r": ("HRAF0737", (0, 1, 0), DOWN),
        "neck-internal-jugular-l": ("FIT:brachiocephalic-vein-left", (1, 0.6, 0), DOWN),
        "neck-internal-jugular-r": ("FIT:brachiocephalic-vein-right", (-0.6, 1, 0), DOWN),
    }
    for system in ("arterial", "venous"):
        # These lie under sternocleidomastoid. Pushed by the muscles, they would end up beside it.
        tubes["settle"]([x for x in items if x[2] == system], ("skeletal", "endocrine"))

    for code, side in (("l", 1), ("r", -1)):
        under([x for x in items if x[0].endswith("-" + code)], side, f"FIT:fbp-scm-{code}")

    mine = {f"ZA:fza-{x[0]}" for x in items} | {f"ZA:fza-{x[0][:-2]}" for x in items}
    female["triangles"] -= sum(p["indexCount"] // 3 for p in female["parts"] if p["id"] in mine)
    female["parts"] = [p for p in female["parts"] if p["id"] not in mine]
    female["concepts"] = [c for c in female["concepts"] if c["id"] not in mine]
    url, buf = f"/models/{FILE}", bytearray()
    slot = next((i for i, c in enumerate(female["chunks"]) if c["url"] == url), len(female["chunks"]))
    for key, name, system, f, at, _, off, *_ in items:
        part, v = f"ZA:fza-{key}", ((at + off) / 1000).astype("<f4")
        entry = {"id": part, "name": name, "system": system, "conceptId": part, "chunk": slot}
        for k, stream in (("positions", v), ("normals", shade(v.astype(float), f)), ("indices", f.astype("<u4"))):
            buf += bytes(-len(buf) % 4)
            entry[k] = len(buf)
            buf += stream.tobytes()
        entry |= {"vertexCount": len(v), "indexCount": int(f.size), "bounds": [v.min(0).tolist(), v.max(0).tolist()]}
        female["parts"].append(entry)
        female["concepts"].append({"id": part, "name": name, "elements": [part]})
        female["triangles"] += len(f)
    for name, key, *_ in VESSELS:
        pair = [f"ZA:fza-neck-{key}-{c}" for c in "lr"]
        female["concepts"].append({"id": f"ZA:fza-neck-{key}", "name": name[0].upper() + name[1:], "elements": pair})
    packed = gzip.compress(bytes(buf), 9, mtime=0)
    (models / f"{FILE}.gz").write_bytes(packed)
    female["chunks"][slot : slot + 1] = [{"url": url, "bytes": len(buf), "gzip": f"{url}.gz", "gzipBytes": len(packed)}]
    (models / "atlas-female.json").write_text(json.dumps(female, ensure_ascii=False, separators=(",", ":")))
    print(FILE, len(packed), "gzipped,", len(female["parts"]), "parts,", len(female["concepts"]), "concepts")


main()
