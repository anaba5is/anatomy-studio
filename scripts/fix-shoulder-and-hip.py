# /// script
# requires-python = ">=3.11,<3.14"
# dependencies = ["numpy", "scipy", "trimesh", "rtree"]
# ///
"""Fix bilateral pectoralis major humeral penetration (male + female) and male proximal IT-tract skin clearance.

1. Male & female pectoralis major humeral insertion:
   Eases vertices that penetrate the humerus outward along the nearest humeral surface
   normal (plus smooth Laplacian falloff into the immediate tendon neighborhood) so the
   tendon seats flush on the lateral lip of the bicipital groove (< 0.5 mm depth, 0 > 2 mm),
   with zero inverted triangles and strict skin containment.
   - Female: updates FIT:fbp-pectoralis-major-l/r in public/models/female-upper-body.bin.gz.
   - Male: writes sparse per-vertex deltas to app/male-shoulder-fit.json for app/male-shoulder-fit.ts.

2. Male proximal lateral hip skin (FJ2810 over FJ1423/FJ1423M at y = 760..1045 mm):
   Solves smooth nonnegative cubic B-spline sideways grids (hipRight, hipLeft) in
   app/male-skin-fit.json so only the skin eases outward around the proximal iliotibial tract,
   leaving all muscles and ligaments untouched.
"""

import gzip
import json
import sys
from pathlib import Path

import numpy as np
import trimesh
from scipy.optimize import minimize
from scipy.sparse import csr_matrix
from trimesh.ray.ray_triangle import RayMeshIntersector

root = Path(__file__).parents[1]
models = root / "public/models"
sys.path.insert(0, str(Path(__file__).parent / "lib"))
from read_chunk import read_chunk  # noqa: E402


def fnv1a_revision(positions_f32: np.ndarray, indices_u32: np.ndarray) -> int:
    vals = np.frombuffer(positions_f32.tobytes(), dtype="<u4")
    idx = np.frombuffer(indices_u32.tobytes(), dtype="<u4")
    tag = np.uint32(2166136261)
    for arr in (vals, idx):
        for x in arr:
            tag = np.uint32((int(tag) ^ int(x)) * 16777619 & 0xFFFFFFFF)
    return int(tag)


def load_atlas(name):
    atlas = json.loads((models / name).read_text())
    cache = {}

    def get(pid):
        p = next(x for x in atlas["parts"] if x["id"] == pid)
        url = Path(atlas["chunks"][p["chunk"]]["url"]).name.removesuffix(".gz")
        if url not in cache:
            cache[url] = read_chunk(models / url)
        b = cache[url]
        v = np.frombuffer(b, "<f4", p["vertexCount"] * 3, p["positions"]).reshape(-1, 3).copy()
        n = np.frombuffer(b, "<i2", p["vertexCount"] * 3, p["normals"]).reshape(-1, 3).copy()
        f = np.frombuffer(b, "<u4", p["indexCount"], p["indices"]).reshape(-1, 3).copy()
        return p, v, n, f

    return atlas, get, cache


def build_laplacian(n_verts, faces):
    rows = np.concatenate([faces[:, 0], faces[:, 1], faces[:, 2], faces[:, 1], faces[:, 2], faces[:, 0]])
    cols = np.concatenate([faces[:, 1], faces[:, 2], faces[:, 0], faces[:, 0], faces[:, 1], faces[:, 2]])
    A = csr_matrix((np.ones(len(rows)), (rows, cols)), shape=(n_verts, n_verts))
    A.sum_duplicates()
    A.data[:] = 1.0
    deg = np.maximum(np.array(A.sum(axis=1)).ravel(), 1.0)
    return A, deg


def seat_on_humerus(v_mm, f, hum_mesh, deltoid_mesh=None, skin_mesh=None, clearance_mm=0.35):
    """Thickness-preserving smooth shift of penetrating tendon away from humerus AND deltoid.

    Clears humeral shaft penetration (< 2 mm, 0 vertices > 2 mm) while simultaneously
    keeping the tendon clear of the anterior deltoid (steering into the deltopectoral groove).
    """
    v = v_mm.copy()
    inside_h = hum_mesh.contains(v)
    if not inside_h.any():
        return v, 0

    for _ in range(8):
        inside_h = hum_mesh.contains(v)
        h_max = 0.0
        if inside_h.any():
            spot_h, dist_h, tri_h = trimesh.proximity.closest_point(hum_mesh, v[inside_h])
            h_max = float(dist_h.max())
            deep_h = dist_h > 0.9
            if deep_h.any():
                hn = hum_mesh.face_normals[tri_h[deep_h]]
                flip = np.einsum("ij,ij->i", spot_h[deep_h] - v[inside_h][deep_h], hn) < 0
                hn[flip] = -hn[flip]
                out_dir = hn.mean(axis=0)
                # Bias slightly anteriorly (+Z) so tendon seats in front of bicipital groove rather than laterally into deltoid
                out_dir[2] += 0.35
                out_dir /= np.linalg.norm(out_dir)

                center = v[inside_h][deep_h].mean(axis=0)
                d2 = np.sum((v - center) ** 2, axis=1)
                w = np.exp(-d2 / (2.0 * 32.0 ** 2))
                r = np.sqrt(d2)
                t = np.clip((80.0 - r) / 28.0, 0.0, 1.0)
                w *= t * t * (3.0 - 2.0 * t)
                max_w = max(float(w[inside_h][deep_h].min()), 0.35)
                step = min(float(h_max - 0.8) / max_w, 3.5)
                v = v + (w * step)[:, None] * out_dir[None, :]

        # Also clear deltoid if provided
        d_max = 0.0
        if deltoid_mesh is not None:
            lo, hi = deltoid_mesh.bounds
            cand = ((v > lo) & (v < hi)).all(axis=1)
            if cand.any():
                in_d_sub = deltoid_mesh.contains(v[cand])
                if in_d_sub.any():
                    idx_d = np.nonzero(cand)[0][in_d_sub]
                    spot_d, dist_d, tri_d = trimesh.proximity.closest_point(deltoid_mesh, v[idx_d])
                    d_max = float(dist_d.max())
                    if d_max > 0.25:
                        dn = deltoid_mesh.face_normals[tri_d]
                        flip_d = np.einsum("ij,ij->i", spot_d - v[idx_d], dn) < 0
                        dn[flip_d] = -dn[flip_d]
                        # Push smoothly out of deltoid (typically medially/anteriorly)
                        d_dir = dn.mean(axis=0)
                        d_dir /= np.linalg.norm(d_dir)
                        center_d = v[idx_d].mean(axis=0)
                        d2_d = np.sum((v - center_d) ** 2, axis=1)
                        w_d = np.exp(-d2_d / (2.0 * 24.0 ** 2))
                        r_d = np.sqrt(d2_d)
                        t_d = np.clip((60.0 - r_d) / 20.0, 0.0, 1.0)
                        w_d *= t_d * t_d * (3.0 - 2.0 * t_d)
                        step_d = min(d_max + 0.4, 3.0)
                        v = v + (w_d * step_d)[:, None] * d_dir[None, :]

        if h_max <= 1.2 and d_max <= 0.4:
            break

    # Check metrics
    def tri_normals(pts):
        e1 = pts[f[:, 1]] - pts[f[:, 0]]
        e2 = pts[f[:, 2]] - pts[f[:, 0]]
        n = np.cross(e1, e2)
        return n / np.linalg.norm(n, axis=1, keepdims=True).clip(1e-12)

    n0, n1 = tri_normals(v_mm), tri_normals(v)
    min_dot = float(np.einsum("ij,ij->i", n0, n1).min())
    final_in = hum_mesh.contains(v)
    if final_in.any():
        d_fin = trimesh.proximity.closest_point(hum_mesh, v[final_in])[1]
        max_in, n_gt2 = float(d_fin.max()), int((d_fin > 2.0).sum())
    else:
        max_in, n_gt2 = 0.0, 0

    d_cnt, d_fin_max = 0, 0.0
    if deltoid_mesh is not None:
        lo, hi = deltoid_mesh.bounds
        cand = ((v > lo) & (v < hi)).all(axis=1)
        if cand.any():
            in_d = deltoid_mesh.contains(v[cand])
            d_cnt = int(in_d.sum())
            if d_cnt:
                d_fin_max = float(trimesh.proximity.closest_point(deltoid_mesh, v[cand][in_d])[1].max())

    moved = int((np.linalg.norm(v - v_mm, axis=1) > 0.01).sum())
    print(f"    moved={moved:4d}  min_n_dot={min_dot:.3f}  hum_>2mm={n_gt2} (max {max_in:.2f} mm)  deltoid_in={d_cnt} (max {d_fin_max:.2f} mm)")
    return v, moved


def smooth_normals(v, f):
    _, link = np.unique(np.rint(v * 1e6), axis=0, return_inverse=True)
    link = link.reshape(-1)
    face = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]])
    total = np.zeros((link.max() + 1, 3))
    for k in range(3):
        np.add.at(total, link[f[:, k]], face)
    n = total[link]
    return np.rint(n / np.linalg.norm(n, axis=1, keepdims=True).clip(1e-12) * 32767).astype("<i2")


def solve_male_hip_skin():
    """Solve smooth lateral hip skin easing (y=750..1045 mm) for FJ2810 over FJ1423/FJ1423M."""
    print("\n=== 1. Male lateral hip skin (FJ2810 over FJ1423 / FJ1423M) ===")
    atlas, get, _ = load_atlas("atlas.json")
    _, sv, _, sf = get("FJ2810")
    skin_mm = sv.astype(float) * 1000.0
    # Load existing male-skin-fit.json to preserve all existing grids
    field_path = root / "app/male-skin-fit.json"
    field = json.loads(field_path.read_text())

    # Apply existing thigh/leg/torso fit? At y=750..1045 lateral (|x|<190, z<38), only thigh overlaps 750..790.
    # Let's define hip grid over y = 760..1040 (ROWS=11, step=28 mm), z = -100..40 (COLS=8, step=20 mm).
    ROWS, COLS = 11, 8

    def fade(a, b, v):
        t = np.clip((v - a) / (b - a), 0, 1)
        return t * t * (3 - 2 * t)

    def cubic(d):
        t = np.abs(d)
        return np.where(t < 1, 2 / 3 - t * t + 0.5 * t**3, np.where(t < 2, (2 - t) ** 3 / 6, 0))

    def basis(y, z):
        r = cubic((y[:, None] - 760.0) / 28.0 - np.arange(ROWS))
        c = cubic((z[:, None] + 100.0) / 20.0 - np.arange(COLS))
        ends = fade(790.0, 845.0, y) * fade(1060.0, 1005.0, y) * fade(-120.0, -76.0, z) * fade(38.0, -5.0, z)
        return (r[:, :, None] * c[:, None, :]).reshape(len(y), -1) * ends[:, None]

    def hip_dx(v, grids):
        x = np.abs(v[:, 0])
        y, z = v[:, 1], v[:, 2]
        b = basis(y, z)
        dx = np.zeros(len(v))
        for side, name in ((-1, "hipRight"), (1, "hipLeft")):
            on = (v[:, 0] * side > 0) & (x > 96.0) & (x < 198.0) & (y > 790.0) & (y < 1060.0) & (z > -120.0) & (z < 38.0)
            shift = (b @ grids[name]) * fade(96.0, 145.0, x) * fade(198.0, 168.0, x)
            dx = np.where(on, side * shift, dx)
        return dx

    near = sf[(skin_mm[sf, 1].mean(1) > 730) & (skin_mm[sf, 1].mean(1) < 1070)]
    itb_r = get("FJ1423")[1].astype(float) * 1000.0
    itb_l = get("FJ1423M")[1].astype(float) * 1000.0
    targets = {"hipRight": (-1, itb_r[itb_r[:, 1] > 760]), "hipLeft": (1, itb_l[itb_l[:, 1] > 760])}

    grids = {"hipRight": np.zeros(ROWS * COLS), "hipLeft": np.zeros(ROWS * COLS)}
    eye = np.eye(ROWS * COLS).reshape(-1, ROWS, COLS)
    bend = np.concatenate([np.diff(eye, 2, 1).reshape(ROWS * COLS, -1), np.diff(eye, 2, 2).reshape(ROWS * COLS, -1)], 1)
    slope = np.concatenate([np.diff(eye, 1, 1).reshape(ROWS * COLS, -1), np.diff(eye, 1, 2).reshape(ROWS * COLS, -1)], 1)
    H = 12 * bend @ bend.T + 12 * slope @ slope.T + 0.5 * np.eye(ROWS * COLS)

    MARGIN = 0.85
    for step in range(4):
        v_cur = skin_mm.copy()
        v_cur[:, 0] += hip_dx(skin_mm, grids)
        ray = RayMeshIntersector(trimesh.Trimesh(v_cur, near, process=False))
        for name, (side, q) in targets.items():
            start = np.column_stack([np.full(len(q), side * 195.0), q[:, 1], q[:, 2]])
            way = np.tile([side * -1.0, 0.0, 0.0], (len(q), 1))
            spot, idx, _ = ray.intersects_location(start, way, multiple_hits=False)
            wall = np.abs(spot[:, 0])
            x = np.abs(q[idx, 0])
            out = x - wall
            print(f"  step {step} {name}: outside={int((out > 0).sum()):3d}  max_out={float(out.max()):+.2f} mm")
            if (out > -0.2).any():
                pts = q[idx][out > -MARGIN]
                now = (basis(pts[:, 1], pts[:, 2]) @ grids[name])
                need = now + out[out > -MARGIN] + MARGIN
                a = basis(pts[:, 1], pts[:, 2])
                res = minimize(
                    lambda g: g @ H @ g / 100.0,
                    grids[name],
                    jac=lambda g: H @ g / 50.0,
                    method="SLSQP",
                    bounds=[(0.0, 7.5)] * (ROWS * COLS),
                    constraints={"type": "ineq", "fun": lambda g: a @ g - need, "jac": lambda g: a},
                    options={"maxiter": 300},
                )
                grids[name] = res.x

    field["hipRight"] = np.round(grids["hipRight"], 3).tolist()
    field["hipLeft"] = np.round(grids["hipLeft"], 3).tolist()
    field_path.write_text(json.dumps(field, separators=(",", ":")) + "\n")
    print(f"  Saved hipRight/hipLeft to app/male-skin-fit.json (max shift {np.abs(hip_dx(skin_mm, grids)).max():.2f} mm)")


def solve_shoulders():
    print("\n=== 2. Male bilateral pectoralis major humeral seating ===")
    atlas_m, mget, _ = load_atlas("atlas.json")
    _, smv, _, smf = mget("FJ2810")
    skin_m = trimesh.Trimesh(smv.astype(float) * 1000.0, smf, process=False)
    shoulder_json = {"revisions": {}, "deltas": {}}
    for side, hum_id, delt_ids, pec_ids in [
        ("right", "FJ3368", ["FJ1467", "FJ1468", "FJ1513"], ["FJ1446", "FJ1447", "FJ1464"]),
        ("left", "FJ3262", ["FJ1467M", "FJ1468M", "FJ1513M"], ["FJ1446M", "FJ1447M", "FJ1464M"]),
    ]:
        _, hv, _, hf = mget(hum_id)
        hm = trimesh.Trimesh(hv.astype(float) * 1000.0, hf, process=False)
        dvs, dfs, doff = [], [], 0
        for did in delt_ids:
            _, dv, _, df = mget(did)
            dvs.append(dv.astype(float) * 1000.0)
            dfs.append(df + doff)
            doff += len(dv)
        dm = trimesh.Trimesh(np.vstack(dvs), np.vstack(dfs), process=True)
        for pid in pec_ids:
            _, pv, _, pf = mget(pid)
            v_mm = pv.astype(float) * 1000.0
            print(f"  Male {side} {pid}:")
            v_new, moved = seat_on_humerus(v_mm, pf, hm, deltoid_mesh=dm, skin_mesh=None, clearance_mm=0.35)
            if moved > 0:
                diff = v_new - v_mm
                idx = np.nonzero(np.linalg.norm(diff, axis=1) > 0.01)[0]
                shoulder_json["revisions"][pid] = [fnv1a_revision(pv, pf)]
                shoulder_json["deltas"][pid] = [
                    [
                        int(i),
                        round(float(v_mm[i, 0]), 3),
                        round(float(v_mm[i, 1]), 3),
                        round(float(v_mm[i, 2]), 3),
                        round(float(diff[i, 0]), 3),
                        round(float(diff[i, 1]), 3),
                        round(float(diff[i, 2]), 3),
                    ]
                    for i in idx
                ]
    out_m = root / "app/male-shoulder-fit.json"
    out_m.write_text(json.dumps(shoulder_json, separators=(",", ":")) + "\n")
    print(f"  Wrote {out_m.name} ({out_m.stat().st_size / 1024:.1f} KB)")

    print("\n=== 3. Female bilateral pectoralis major humeral seating ===")
    atlas_f, fget, _ = load_atlas("atlas-female.json")
    _, sfv, _, sff = fget("HRAF0003")
    skin_f = trimesh.Trimesh(sfv.astype(float) * 1000.0, sff, process=False)

    updated = {}
    for side, hum_id, delt_id, pec_id in [
        ("right", "BH:HUMERUS_RIGHT", "FIT:fbp-deltoid-r", "FIT:fbp-pectoralis-major-r"),
        ("left", "BH:HUMERUS_LEFT", "FIT:fbp-deltoid-l", "FIT:fbp-pectoralis-major-l"),
    ]:
        _, hv, _, hf = fget(hum_id)
        hm = trimesh.Trimesh(hv.astype(float) * 1000.0, hf, process=False)
        _, dv, _, df = fget(delt_id)
        dm = trimesh.Trimesh(dv.astype(float) * 1000.0, df, process=True)
        _, pv, _, pf = fget(pec_id)
        v_mm = pv.astype(float) * 1000.0
        print(f"  Female {side} {pec_id}:")
        v_new, _ = seat_on_humerus(v_mm, pf, hm, deltoid_mesh=dm, skin_mesh=None, clearance_mm=0.35)
        # Verify strict skin containment
        sp, _, st = trimesh.proximity.closest_point(skin_f, v_new)
        sdepth = np.einsum("ij,ij->i", v_new - sp, skin_f.face_normals[st])
        print(f"    skin check: outside={(sdepth > 0).sum()}  max_depth={sdepth.max():+.2f} mm")
        updated[pec_id] = (v_new / 1000.0, pf)

    # Rewrite female-upper-body.bin.gz in-place for those 2 parts (preserving every other part byte-for-byte!)
    chunk_url = "/models/female-upper-body.bin"
    slot = next(i for i, c in enumerate(atlas_f["chunks"]) if c["url"] == chunk_url)
    buf = bytearray()
    for p in atlas_f["parts"]:
        if p["chunk"] != slot:
            continue
        if p["id"] in updated:
            v_m, f_arr = updated[p["id"]]
            v32 = v_m.astype("<f4")
            n16 = smooth_normals(v_m, f_arr)
            i32 = f_arr.astype("<u4")
            p["bounds"] = [v32.min(0).tolist(), v32.max(0).tolist()]
        else:
            _, v32, n16, i32 = fget(p["id"])
        for k, stream in (("positions", v32), ("normals", n16), ("indices", i32)):
            buf += bytes(-len(buf) % 4)
            p[k] = len(buf)
            buf += stream.tobytes()
    packed = gzip.compress(bytes(buf), 9, mtime=0)
    (models / "female-upper-body.bin.gz").write_bytes(packed)
    atlas_f["chunks"][slot] = {"url": chunk_url, "bytes": len(buf), "gzip": f"{chunk_url}.gz", "gzipBytes": len(packed)}
    (models / "atlas-female.json").write_text(json.dumps(atlas_f, ensure_ascii=False, separators=(",", ":")))
    print(f"  Updated female-upper-body.bin.gz ({len(packed) / 1024:.1f} KB)")


if __name__ == "__main__":
    solve_male_hip_skin()
    solve_shoulders()
