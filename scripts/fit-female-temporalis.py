# /// script
# requires-python = ">=3.11,<3.14"
# dependencies = ["numpy", "scipy", "trimesh", "rtree"]
# ///
"""Fit the sculpted Z-Anatomy (CC BY-SA 4.0) male temporalis muscles (`ZA:muscle-temporalis-l/r`)
onto the female BoneHub skull and mandible (`BH:SKULL_CRANIAL_MAXILLA`, `BH:SKULL_MANDIBLE`).

Preserves the sculpted muscle-fiber detail of the male temporalis while aligning its origin
in the temporal fossa and insertion on the mandibular coronoid process to the female skull.
Stored in a standalone CC BY-SA 4.0 chunk (`female-temporalis-za.bin.gz`), omitted from Native only.
"""

import gzip
import json
import sys
from pathlib import Path

import numpy as np
import trimesh
from scipy.interpolate import RBFInterpolator
from scipy.spatial import cKDTree

root = Path(__file__).parents[1]
models = root / "public/models"
sys.path.insert(0, str(Path(__file__).parent / "lib"))
from read_chunk import read_chunk  # noqa: E402

CHUNK_FILE = "female-temporalis-za.bin"
SKIN = "HRAF0003"
MALE_CRANIUM = "FJ3200 FJ3274 FJ3380 FJ3281 FJ3386 FJ3287 FJ3392 FJ3269 FJ3375 FJ3394"
MALE_MANDIBLE = "FJ3289"
FEMALE_CRANIUM = "BH:SKULL_CRANIAL_MAXILLA"
FEMALE_MANDIBLE = "BH:SKULL_MANDIBLE"

raw_cache = {}


def load(atlas, ids):
    pts, faces, off = [], [], 0
    for pid in ids.split():
        p = next(x for x in atlas["parts"] if x["id"] == pid)
        name = Path(atlas["chunks"][p["chunk"]]["url"]).name.removesuffix(".gz")
        if name not in raw_cache:
            raw_cache[name] = read_chunk(models / name)
        b = raw_cache[name]
        v = np.frombuffer(b, "<f4", p["vertexCount"] * 3, p["positions"]).reshape(-1, 3).astype(float)
        f = np.frombuffer(b, "<u4", p["indexCount"], p["indices"]).reshape(-1, 3).astype(int) + off
        pts.append(v)
        faces.append(f)
        off += p["vertexCount"]
    return np.concatenate(pts), np.concatenate(faces)


def box_pts(v):
    lo, hi = v.min(0), v.max(0)
    mid = (lo + hi) / 2
    out = [mid]
    for axis in range(3):
        for end in (lo, hi):
            q = mid.copy()
            q[axis] = end[axis]
            out.append(q)
    return np.array(out)


def build_skull_warp(male_atlas, female_atlas):
    pairs = [
        (load(male_atlas, MALE_CRANIUM), load(female_atlas, FEMALE_CRANIUM)),
        (load(male_atlas, MALE_MANDIBLE), load(female_atlas, FEMALE_MANDIBLE)),
    ]
    s = np.concatenate([box_pts(a[0]) for a, _ in pairs])
    d = np.concatenate([box_pts(b[0]) for _, b in pairs])
    warp = RBFInterpolator(s, d - s, kernel="thin_plate_spline", smoothing=1e-4)

    samples = []
    for (v, f), (w, g) in pairs:
        ms, md = trimesh.Trimesh(v, f, process=False), trimesh.Trimesh(w, g, process=False)
        n_s = 140 if len(v) > 8000 else 80
        p, at = trimesh.sample.sample_surface(ms, n_s, seed=13)
        q, qt = trimesh.sample.sample_surface(md, 8000, seed=17)
        samples.append((p, ms.face_normals[at], q, md.face_normals[qt], cKDTree(q)))

    for step in range(4):
        src_l, dst_l, gaps = [], [], []
        for p, n, q, m, tree in samples:
            at = p + warp(p)
            tip = p + n * 0.001
            turn = tip + warp(tip) - at
            turn /= np.linalg.norm(turn, axis=1, keepdims=True).clip(1e-12)
            far, idx = tree.query(at, 50)
            facing = np.einsum("ij,ikj->ik", turn, m[idx]) > 0.5
            best = np.where(facing.any(1), facing.argmax(1), 0)
            pick = idx[np.arange(len(at)), best]
            gap = far[np.arange(len(at)), best]
            keep = facing.any(1) & (gap < max(0.010, np.quantile(gap, 0.85)))
            if keep.any():
                src_l.append(p[keep])
                dst_l.append(q[pick][keep])
                gaps.append(gap[keep])
        s, d, gap = map(np.concatenate, (src_l, dst_l, gaps))
        print(f"  skull bone warp round {step}: {len(s)} pts, RMS {1000 * np.sqrt((gap**2).mean()):.2f} mm")
        warp = RBFInterpolator(s, d - s, kernel="thin_plate_spline", smoothing=2e-3)
    return warp


def under_skin(v, skin, gap=0.0018):
    spot, _, at = trimesh.proximity.closest_point(skin, v)
    n = skin.face_normals[at]
    depth = np.einsum("ij,ij->i", v - spot, n)
    far = np.linalg.norm(v - spot, axis=1)
    inside = -depth
    over = (depth > 0) | (far < 2 * gap)
    wish = np.where(depth > 0, gap, np.maximum(inside, gap + (inside - gap) * 0.5))
    v[over] -= n[over] * (wish - inside)[over][:, None]
    return int((depth > 0).sum()), float(depth.max())


def smooth_normals(v, f):
    _, link = np.unique(np.rint(v * 1e6), axis=0, return_inverse=True)
    link = link.reshape(-1)
    face = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]])
    total = np.zeros((link.max() + 1, 3))
    for k in range(3):
        np.add.at(total, link[f[:, k]], face)
    n = total[link]
    return np.rint(n / np.linalg.norm(n, axis=1, keepdims=True).clip(1e-12) * 32767).astype("<i2")


def main():
    male_atlas = json.loads((models / "atlas.json").read_text())
    female_atlas = json.loads((models / "atlas-female.json").read_text())
    skin = trimesh.Trimesh(*load(female_atlas, SKIN), process=False)
    f_cran = trimesh.Trimesh(*load(female_atlas, FEMALE_CRANIUM), process=True)
    f_mand = trimesh.Trimesh(*load(female_atlas, FEMALE_MANDIBLE), process=True)

    warp = build_skull_warp(male_atlas, female_atlas)

    wanted = [
        ("ZA:fza-temporalis-l", "Left temporalis", "ZA:muscle-temporalis-l"),
        ("ZA:fza-temporalis-r", "Right temporalis", "ZA:muscle-temporalis-r"),
    ]
    group = ("ZA:fza-temporalis", "Temporalis", ["ZA:fza-temporalis-l", "ZA:fza-temporalis-r"])

    mine = {pid for pid, *_ in wanted} | {group[0]}
    old = [p for p in female_atlas["parts"] if p["id"] in mine]
    female_atlas["triangles"] -= sum(p["indexCount"] // 3 for p in old)
    female_atlas["parts"] = [p for p in female_atlas["parts"] if p["id"] not in mine]
    female_atlas["concepts"] = [c for c in female_atlas["concepts"] if c["id"] not in mine]

    url = f"/models/{CHUNK_FILE}"
    slot = next((i for i, c in enumerate(female_atlas["chunks"]) if c["url"] == url), len(female_atlas["chunks"]))
    buf = bytearray()

    for pid, pname, src in wanted:
        v, f = load(male_atlas, src)
        v = v + warp(v)
        # Gentle clearance against female skull/mandible
        for obs in (f_cran, f_mand):
            ins = obs.contains(v)
            if ins.any():
                spot, dist, tri = trimesh.proximity.closest_point(obs, v[ins])
                n = obs.face_normals[tri]
                flip = np.einsum("ij,ij->i", spot - v[ins], n) < 0
                n[flip] = -n[flip]
                v[ins] = spot + n * 0.0003
        out_n, max_d = under_skin(v, skin, gap=0.0018)
        m = trimesh.Trimesh(v, f, process=True)
        c_in = int(f_cran.contains(v).sum())
        m_in = int(f_mand.contains(v).sum())
        print(f"  {pid:25s} tris={len(f):5d} wt={int(m.is_watertight)} cran_in={c_in} mand_in={m_in} skin={out_n}({max_d*1000:+.1f}mm)")
        v32 = v.astype("<f4")
        n16 = smooth_normals(v, f)
        i32 = f.astype("<u4")
        entry = {
            "id": pid,
            "name": pname,
            "system": "muscular",
            "conceptId": pid,
            "chunk": slot,
        }
        for k, stream in (("positions", v32), ("normals", n16), ("indices", i32)):
            buf += bytes(-len(buf) % 4)
            entry[k] = len(buf)
            buf += stream.tobytes()
        entry |= {
            "vertexCount": len(v32),
            "indexCount": i32.size,
            "bounds": [v32.min(0).tolist(), v32.max(0).tolist()],
        }
        female_atlas["parts"].append(entry)
        female_atlas["concepts"].append({"id": pid, "name": pname, "elements": [pid]})
        female_atlas["triangles"] += len(f)

    female_atlas["concepts"].append({"id": group[0], "name": group[1], "elements": group[2]})
    packed = gzip.compress(bytes(buf), 9, mtime=0)
    (models / f"{CHUNK_FILE}.gz").write_bytes(packed)
    female_atlas["chunks"][slot : slot + 1] = [
        {"url": url, "bytes": len(buf), "gzip": f"{url}.gz", "gzipBytes": len(packed)}
    ]
    (models / "atlas-female.json").write_text(json.dumps(female_atlas, ensure_ascii=False, separators=(",", ":")))
    print(f"Wrote {CHUNK_FILE}.gz ({len(packed)/1024:.1f} KB) · {len(female_atlas['parts'])} parts · {len(female_atlas['concepts'])} concepts")


if __name__ == "__main__":
    main()
