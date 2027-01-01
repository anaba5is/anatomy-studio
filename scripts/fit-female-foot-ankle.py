# /// script
# requires-python = ">=3.11,<3.14"
# dependencies = ["numpy", "scipy", "trimesh", "rtree"]
# ///
"""Fit the BodyParts3D 4.0 (CC BY 4.0) foot muscles and calcaneal tendon to the female model.

The male foot muscles are warped per side over the shared leg and foot bones, toes included.
The male calcaneal tendon is placed height by height on the female calcaneus and soleus, with
the calf muscles where the app draws them. Everything is cleared of bone and kept under the
skin HRAF0003. Run after the female skeleton and calf imports.
"""

import gzip
import json
import sys
from pathlib import Path

import numpy as np
import trimesh
from scipy.interpolate import RBFInterpolator, RegularGridInterpolator
from scipy.ndimage import distance_transform_edt, gaussian_filter
from scipy.spatial import cKDTree

root = Path(__file__).parents[1]
models = root / "public/models"
sys.path.insert(0, str(Path(__file__).parent / "lib"))
from read_chunk import read_chunk  # noqa: E402

SKIN = "HRAF0003"
CHUNK_FILE = "female-foot-ankle.bin"
FITTED_SOURCE = "BodyParts3D · Male"

BONES_RIGHT = [
    ("FJ3387", "HRAF0927"),
    ("FJ3366", "HRAF0928"),
    ("FJ3385", "BH:TALUS_RIGHT"),
    ("FJ3360", "BH:CALCANEUS_RIGHT"),
    ("FJ3308", "BH:NAVICULAR_RIGHT"),
    ("FJ3364", "BH:CUBOID_RIGHT"),
    ("FJ3377", "BH:MEDIAL_CUNEIFORM_RIGHT"),
    ("FJ3370", "BH:INTERMEDIATE_CUNEIFORM_RIGHT"),
    ("FJ3373", "BH:LATERAL_CUNEIFORM_RIGHT"),
    ("FJ3351", "BH:METATARSAL_1_RIGHT"),
    ("FJ3353", "BH:METATARSAL_2_RIGHT"),
    ("FJ3355", "BH:METATARSAL_3_RIGHT"),
    ("FJ3357", "BH:METATARSAL_4_RIGHT"),
    ("FJ3359", "BH:METATARSAL_5_RIGHT"),
    ("FJ3192 FJ3310", "BH:PHALANGE_FOOT_1_RIGHT"),
    ("FJ3189 FJ3300 FJ3319", "BH:PHALANGE_FOOT_2_RIGHT"),
    ("FJ3190 FJ3301 FJ3320", "BH:PHALANGE_FOOT_3_RIGHT"),
    ("FJ3191 FJ3302 FJ3321", "BH:PHALANGE_FOOT_4_RIGHT"),
    ("FJ3195 FJ3305 FJ3324", "BH:PHALANGE_FOOT_5_RIGHT"),
]
BONES_LEFT = [
    ("FJ3282", "HRAF0954"),
    ("FJ3260", "HRAF0955"),
    ("FJ3280", "BH:TALUS_LEFT"),
    ("FJ3256", "BH:CALCANEUS_LEFT"),
    ("FJ3307", "BH:NAVICULAR_LEFT"),
    ("FJ3258", "BH:CUBOID_LEFT"),
    ("FJ3271", "BH:MEDIAL_CUNEIFORM_LEFT"),
    ("FJ3264", "BH:INTERMEDIATE_CUNEIFORM_LEFT"),
    ("FJ3267", "BH:LATERAL_CUNEIFORM_LEFT"),
    ("FJ3241", "BH:METATARSAL_1_LEFT"),
    ("FJ3244", "BH:METATARSAL_2_LEFT"),
    ("FJ3247", "BH:METATARSAL_3_LEFT"),
    ("FJ3250", "BH:METATARSAL_4_LEFT"),
    ("FJ3253", "BH:METATARSAL_5_LEFT"),
    ("FJ3182 FJ3329", "BH:PHALANGE_FOOT_1_LEFT"),
    ("FJ3179 FJ3293 FJ3328", "BH:PHALANGE_FOOT_2_LEFT"),
    ("FJ3180 FJ3294 FJ3311", "BH:PHALANGE_FOOT_3_LEFT"),
    ("FJ3181 FJ3295 FJ3312", "BH:PHALANGE_FOOT_4_LEFT"),
    ("FJ3185 FJ3298 FJ3315", "BH:PHALANGE_FOOT_5_LEFT"),
]

female_fit = json.loads((root / "app/female-fit.json").read_text())

# Female calf muscles, which the app poses with app/female-fit.json, and their male pairs.
CALF = {
    "l": {"soleus": "VHF0022", "male_soleus": "FJ1437M", "tendon": "FJ1405M",
          "calcaneus": ("FJ3256", "BH:CALCANEUS_LEFT"),
          "deep": ("VHF0022", "VHF0019", "VHF0023")},
    "r": {"soleus": "VHF0060", "male_soleus": "FJ1437", "tendon": "FJ1405",
          "calcaneus": ("FJ3360", "BH:CALCANEUS_RIGHT"),
          "deep": ("VHF0060", "VHF0057", "VHF0061")},
}

STRUCTURES = [
    ("Calcaneal tendon", "calcaneal-tendon", "connective", "FJ1405"),
    ("Abductor hallucis", "abductor-hallucis", "muscular", "FJ1400"),
    ("Abductor digiti minimi of foot", "abductor-digiti-minimi-foot", "muscular", "FJ1390"),
    ("Flexor digitorum brevis", "flexor-digitorum-brevis", "muscular", "FJ1413"),
    ("Flexor hallucis brevis", "flexor-hallucis-brevis", "muscular", "FJ1393 FJ1396"),
    ("Flexor accessorius", "flexor-accessorius", "muscular", "FJ1412"),
    ("Adductor hallucis", "adductor-hallucis", "muscular", "FJ1398 FJ1445"),
    ("Extensor hallucis brevis", "extensor-hallucis-brevis", "muscular", "FJ1407"),
    ("Flexor digiti minimi brevis of foot", "flexor-digiti-minimi-brevis-foot", "muscular", "FJ1391"),
]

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


def posed_mesh(atlas, pid):
    """A female part where the app draws it: app/female-fit.json holds row-major 3x4 matrices."""
    part = next(x for x in atlas["parts"] if x["id"] == pid)
    v, f = load(atlas, pid)
    fit = female_fit.get(pid)
    if fit and part["system"] in ("borrowed", "donor-muscle"):
        m = np.array(fit["matrix"], dtype=float).reshape(3, 4)
        v = v @ m[:, :3].T + m[:, 3]
    return trimesh.Trimesh(v, f, process=True)


def back_of(mesh):
    """Depth of the backmost surface at any (x, height), filled outward from the muscle."""
    lo, hi = mesh.bounds
    xs = np.arange(lo[0] - 0.04, hi[0] + 0.04, 0.0015)
    ys = np.arange(0.08, 0.32, 0.002)
    gx, gy = np.meshgrid(xs, ys, indexing="ij")
    origin = np.c_[gx.ravel(), gy.ravel(), np.full(gx.size, -0.5)]
    loc, ray, _ = mesh.ray.intersects_location(origin, np.tile([0.0, 0.0, 1.0], (len(origin), 1)))
    z = np.full(len(origin), np.inf)
    np.minimum.at(z, ray, loc[:, 2])
    z = z.reshape(gx.shape)
    near = distance_transform_edt(~np.isfinite(z), return_distances=False, return_indices=True)
    z = gaussian_filter(z[tuple(near)], 3)
    return RegularGridInterpolator((xs, ys), z, bounds_error=False, fill_value=None)


def level_middle(v, heights, reach):
    """Middle of width, and the back and front, of a surface at each height."""
    out = []
    for y in heights:
        q = v[np.abs(v[:, 1] - y) < reach]
        out.append([(q[:, 0].min() + q[:, 0].max()) / 2, q[:, 2].min(), q[:, 2].max()])
    return np.array(out)


def smoothstep(t):
    t = np.clip(t, 0, 1)
    return t * t * (3 - 2 * t)


def fit_tendon(male_atlas, female_atlas, side):
    """Lay the male calcaneal tendon on the female heel and soleus, one height at a time.

    Heights stay where they are up to the lower end of soleus and stretch above it, so the
    top passes under the gastrocnemius. Below soleus the tendon runs straight to the back of
    the calcaneus. Above, it keeps its depth behind soleus.
    """
    ids = CALF[side]
    v, f = load(male_atlas, ids["tendon"])
    male_soleus = trimesh.Trimesh(*load(male_atlas, ids["male_soleus"]), process=True)
    female_soleus = posed_mesh(female_atlas, ids["soleus"])
    heel_m = trimesh.Trimesh(*load(male_atlas, ids["calcaneus"][0]), process=True)
    heel_f = trimesh.Trimesh(*load(female_atlas, ids["calcaneus"][1]), process=True)
    m_back, f_back = back_of(male_soleus), back_of(female_soleus)

    # Middle line of the male tendon, and the female line it follows.
    dense = trimesh.sample.sample_surface(trimesh.Trimesh(v, f, process=False), 40000, seed=3)[0]
    levels = np.linspace(v[:, 1].min() + 0.004, v[:, 1].max() - 0.004, 45)
    middle = level_middle(dense, levels, 0.004)
    mid_x = gaussian_filter(middle[:, 0], 1.5)

    knee = 0.115  # lower end of soleus
    stretch = (0.268 - knee) / (v[:, 1].max() - knee)
    y = v[:, 1]
    new_y = np.where(y > knee, knee + (y - knee) * stretch, y)
    cm = np.interp(y, levels, mid_x)

    def heel_point(mesh, height):
        q = trimesh.sample.sample_surface(mesh, 20000, seed=5)[0]
        q = q[np.abs(q[:, 1] - height) < 0.004]
        low = q[q[:, 2] < q[:, 2].min() + 0.004]
        return np.array([np.median(low[:, 0]), q[:, 2].min()])

    at_heel = heel_point(heel_f, 0.032) - heel_point(heel_m, 0.032)
    top = 0.150
    soleus_mid = lambda mesh, height: mesh.section(plane_origin=[0, height, 0], plane_normal=[0, 1, 0]).bounds.mean(0)[0]
    x_top = soleus_mid(female_soleus, top)
    m_top = np.interp(top, levels, mid_x)
    z_top = f_back((x_top, top))[()] - m_back((m_top, top))[()]

    width, thick = 0.78, 0.85
    t = smoothstep((new_y - 0.045) / (top - 0.045))
    foot_x = np.interp(0.032, levels, mid_x) + at_heel[0]
    line = foot_x + (x_top - foot_x) * t
    # Above soleus the line follows the muscle upward.
    rows = np.linspace(top, 0.27, 13)
    axis = gaussian_filter(np.array([soleus_mid(female_soleus, h) for h in rows]), 1.5)
    line = np.where(new_y > top, np.interp(new_y, rows, axis - axis[0] + x_top), line)
    new_x = line + (v[:, 0] - cm) * width

    low_z = v[:, 2] + at_heel[1] + (z_top - at_heel[1]) * t
    depth = v[:, 2] - m_back((v[:, 0], y))
    high_z = f_back((new_x, new_y)) + np.minimum(depth * thick, 0.0006) - 0.0006
    u = smoothstep((new_y - 0.11) / 0.05)
    new_z = low_z * (1 - u) + high_z * u
    return np.c_[new_x, new_y, new_z], f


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


def build_side_warp(male_atlas, female_atlas, bone_pairs, label):
    pairs = [(load(male_atlas, a), load(female_atlas, b)) for a, b in bone_pairs]
    s = np.concatenate([box_pts(a[0]) for a, _ in pairs])
    d = np.concatenate([box_pts(b[0]) for _, b in pairs])
    warp = RBFInterpolator(s, d - s, kernel="thin_plate_spline", smoothing=1e-4)

    samples = []
    for (v, f), (w, g) in pairs:
        m_src, m_dst = trimesh.Trimesh(v, f, process=False), trimesh.Trimesh(w, g, process=False)
        n_samp = int(np.clip(m_src.area / 0.00015, 20, 60))
        p, at = trimesh.sample.sample_surface(m_src, n_samp, seed=7)
        q, qt = trimesh.sample.sample_surface(m_dst, 4000, seed=11)
        samples.append((p, m_src.face_normals[at], q, m_dst.face_normals[qt], cKDTree(q)))

    for step in range(4):
        src_l, dst_l, gaps = [], [], []
        for p, n, q, m, tree in samples:
            at = p + warp(p)
            tip = p + n * 0.001
            turn = tip + warp(tip) - at
            turn /= np.linalg.norm(turn, axis=1, keepdims=True).clip(1e-12)
            far, idx = tree.query(at, 40)
            facing = np.einsum("ij,ikj->ik", turn, m[idx]) > 0.45
            best = np.where(facing.any(1), facing.argmax(1), 0)
            pick = idx[np.arange(len(at)), best]
            gap = far[np.arange(len(at)), best]
            keep = facing.any(1) & (gap < max(0.010, np.quantile(gap, 0.85)))
            if keep.any():
                src_l.append(p[keep])
                dst_l.append(q[pick][keep])
                gaps.append(gap[keep])
        s, d, gap = map(np.concatenate, (src_l, dst_l, gaps))
        print(f"  {label} bone warp round {step}: {len(s)} pts, RMS {1000 * np.sqrt((gap**2).mean()):.2f} mm")
        warp = RBFInterpolator(s, d - s, kernel="thin_plate_spline", smoothing=1.5e-3)
    return warp


def clean_mesh(v, f, min_faces=35):
    """Weld coincident vertices and remove tiny disconnected debris fragments."""
    m = trimesh.Trimesh(vertices=v, faces=f, process=True)
    comps = m.split(only_watertight=False)
    if len(comps) > 1:
        kept = [c for c in comps if len(c.faces) >= min_faces]
        if not kept:
            kept = [max(comps, key=lambda c: len(c.faces))]
        m = trimesh.util.concatenate(kept)
    return np.array(m.vertices, dtype=float), np.array(m.faces, dtype=int), len(m.split(only_watertight=False))


BARY = np.array(
    [[1, 0, 0], [0, 1, 0], [0, 0, 1]]
    + [[i / 5, j / 5, (5 - i - j) / 5] for i in range(5) for j in range(5 - i) if max(i, j, 5 - i - j) < 5]
)


def clear_bones(v, f, bones, gap=0.0004, rounds=60):
    """Ease a muscle off bone, testing points across each face and not only its corners.

    The push spreads to neighboring vertices, so the surface bends without spikes.
    """
    v = v.copy()
    ends = np.concatenate([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]])
    ends = np.unique(np.sort(ends, axis=1), axis=0)
    ends = np.concatenate([ends, ends[:, ::-1]])
    count = np.bincount(ends[:, 0], minlength=len(v)).clip(1)[:, None]
    for _ in range(rounds):
        q = np.einsum("ij,fjk->fik", BARY, v[f]).reshape(-1, 3)
        push = np.zeros_like(q)
        for bone in bones:
            lo, hi = bone.bounds
            near = np.nonzero(((q > lo) & (q < hi)).all(axis=1))[0]
            if not len(near):
                continue
            near = near[bone.contains(q[near])]
            if not len(near):
                continue
            spot, depth, tri = trimesh.proximity.closest_point(bone, q[near])
            push[near] = spot + bone.face_normals[tri] * gap - q[near]
        size = np.linalg.norm(push, axis=1)
        if size.max() < 0.0006:
            break
        move = np.zeros_like(v)
        best = np.zeros(len(v))
        corner = f[np.arange(len(q)) // len(BARY)]
        weight = BARY[np.arange(len(q)) % len(BARY)]
        for i in np.argsort(size):
            if size[i] == 0:
                continue
            for k in range(3):
                if weight[i, k] > 0.15:
                    move[corner[i, k]] = push[i]
                    best[corner[i, k]] = size[i]
        spread = move.copy()
        for _ in range(3):
            mean = np.zeros_like(v)
            np.add.at(mean, ends[:, 0], spread[ends[:, 1]])
            spread = np.where((best > 0)[:, None], move, mean / count * 0.9)
        v += 0.7 * spread
    return v


def under_skin(v, skin, gap=0.0024):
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


def max_in(v, obs_list):
    best_cnt, best_mm = 0, 0.0
    for obs in obs_list:
        lo, hi = obs.bounds
        cand = ((v > lo) & (v < hi)).all(axis=1)
        if not cand.any():
            continue
        sub = v[cand]
        ins = obs.contains(sub)
        if ins.any():
            d = trimesh.proximity.closest_point(obs, sub[ins])[1] * 1000.0
            best_cnt += int(ins.sum())
            best_mm = max(best_mm, float(d.max()))
    return best_cnt, best_mm


def main():
    male_atlas = json.loads((models / "atlas.json").read_text())
    female_atlas = json.loads((models / "atlas-female.json").read_text())
    skin = trimesh.Trimesh(*load(female_atlas, SKIN), process=False)

    warp_r = build_side_warp(male_atlas, female_atlas, BONES_RIGHT, "Right leg/foot")
    warp_l = build_side_warp(male_atlas, female_atlas, BONES_LEFT, "Left leg/foot")

    # Every bone of each leg and foot, toes included
    bone_obs = {"l": [], "r": []}
    for p in female_atlas["parts"]:
        if p["system"] == "skeletal" and p["bounds"][0][1] < 0.2:
            code = "l" if p["bounds"][0][0] + p["bounds"][1][0] > 0 else "r"
            bone_obs[code].append(trimesh.Trimesh(*load(female_atlas, p["id"]), process=True))

    deep_obs = {c: [posed_mesh(female_atlas, i) for i in CALF[c]["deep"]] for c in "lr"}
    wanted, groups = [], []
    for base, slug, system, right_ids in STRUCTURES:
        left_ids = " ".join(i + "M" for i in right_ids.split())
        for side, code, src, warp in (("Left", "l", left_ids, warp_l), ("Right", "r", right_ids, warp_r)):
            pid = f"FIT:fbp-{slug}-{code}"
            if base.endswith(" of leg"):
                pname = f"{base[:-7]} of {side.lower()} leg"
            elif base.endswith(" of foot"):
                pname = f"{base[:-8]} of {side.lower()} foot"
            else:
                pname = f"{side} {base[0].lower() + base[1:]}"
            wanted.append((pid, pname, system, slug, code, src, warp))
        groups.append((f"FIT:fbp-{slug}", base, [f"FIT:fbp-{slug}-l", f"FIT:fbp-{slug}-r"]))

    mine = {pid for pid, *_ in wanted} | {gid for gid, *_ in groups}
    old = [p for p in female_atlas["parts"] if p["id"] in mine]
    female_atlas["triangles"] -= sum(p["indexCount"] // 3 for p in old)
    female_atlas["parts"] = [p for p in female_atlas["parts"] if p["id"] not in mine]
    female_atlas["concepts"] = [c for c in female_atlas["concepts"] if c["id"] not in mine]

    url = f"/models/{CHUNK_FILE}"
    slot = next((i for i, c in enumerate(female_atlas["chunks"]) if c["url"] == url), len(female_atlas["chunks"]))
    buf = bytearray()

    for pid, pname, system, slug, code, src, warp in wanted:
        if slug == "calcaneal-tendon":
            v, f = fit_tendon(male_atlas, female_atlas, code)
        else:
            v, f = load(male_atlas, src)
            v = v + warp(v)
        v, f, npieces = clean_mesh(v, f, min_faces=35)
        obstacles = bone_obs[code] + (deep_obs[code] if slug == "calcaneal-tendon" else [])

        for _ in range(2):
            v = clear_bones(v, f, obstacles)
            under_skin(v, skin, gap=0.0024)

        q = np.einsum("ij,fjk->fik", BARY, v[f]).reshape(-1, 3)
        b_cnt, b_mm = max_in(q, bone_obs[code])
        outside = int((~skin.contains(q)).sum())
        print(f"  {pid:42s} pcs={npieces:2d} tris={len(f):5d}  bone_in={b_cnt:4d}({b_mm:.1f}mm)  outside_skin={outside}")
        v32 = v.astype("<f4")
        n16 = smooth_normals(v, f)
        i32 = f.astype("<u4")
        entry = {
            "id": pid,
            "name": pname,
            "system": system,
            "conceptId": pid,
            "fittedSource": FITTED_SOURCE,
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

    female_atlas["concepts"] += [{"id": gid, "name": gname, "elements": elems} for gid, gname, elems in groups]
    packed = gzip.compress(bytes(buf), 9, mtime=0)
    (models / f"{CHUNK_FILE}.gz").write_bytes(packed)
    female_atlas["chunks"][slot : slot + 1] = [
        {"url": url, "bytes": len(buf), "gzip": f"{url}.gz", "gzipBytes": len(packed)}
    ]
    (models / "atlas-female.json").write_text(json.dumps(female_atlas, ensure_ascii=False, separators=(",", ":")))
    print(f"Wrote {CHUNK_FILE}.gz ({len(packed)/1024:.1f} KB) · {len(female_atlas['parts'])} parts · {len(female_atlas['concepts'])} concepts")


if __name__ == "__main__":
    main()
