# /// script
# requires-python = ">=3.11,<3.14"
# dependencies = ["numpy","scipy","trimesh","rtree"]
# ///
"""Fit the male limb and trunk vessels and pelvic floor to the female body.
uv run scripts/fit-female-vessels.py, after the scripts that fit the female muscles.

The meshes are BodyParts3D 4.0 (CC BY 4.0). A vessel is carried along its own
center line, so it stays round. The trunk and legs follow the warp of
fit-female-upper-body.py. The arms follow the bone by bone fit of
import-female-forearms.py. The ends meet the vessels already in the female model. Then one
smooth field moves each vessel out of muscle and bone, and holds the veins under
the skin between muscle and skin. Lengths in millimeters. The fit is approximate.
"""

import gzip
import json
import runpy
from pathlib import Path

import numpy as np
import trimesh
from scipy.interpolate import RBFInterpolator
from scipy.sparse import csr_matrix, diags
from scipy.spatial import cKDTree
from trimesh.ray.ray_triangle import RayMeshIntersector

here = Path(__file__).resolve().parent
body = runpy.run_path(str(here / "fit-female-upper-body.py"))
arms = runpy.run_path(str(here / "import-female-forearms.py"))
male, female, load, shade = (body[k] for k in ("male_atlas", "female_atlas", "load", "shade"))
models = body["models"]
FILE = "female-vessels.bin"
SOURCE = "BodyParts3D male model, fitted to the female bones"
body["BONES"] += [
    ("FJ3282", "HRAF0954"), ("FJ3387", "HRAF0927"), ("FJ3260", "HRAF0955"), ("FJ3366", "HRAF0928"),
    ("FJ3280", "BH:TALUS_LEFT"), ("FJ3385", "BH:TALUS_RIGHT"), ("FJ3256", "BH:CALCANEUS_LEFT"), ("FJ3360", "BH:CALCANEUS_RIGHT"),
    ("FJ3241", "BH:METATARSAL_1_LEFT"), ("FJ3351", "BH:METATARSAL_1_RIGHT"),
    ("FJ3253", "BH:METATARSAL_5_LEFT"), ("FJ3359", "BH:METATARSAL_5_RIGHT"),
]

# Name, id, left and right source. The arms use the left source for both sides.
ARM = [
    ("axillary artery", "axillary-a", "FJ2216"), ("brachial artery", "brachial-a", "FJ2219"),
    ("radial artery", "radial-a", "FJ2242"), ("ulnar artery", "ulnar-a", "FJ2258"),
    ("axillary vein", "axillary-v", "FJ2217"), ("brachial vein", "brachial-v", "FJ2313"),
    ("cephalic vein", "cephalic-v", "FJ2220"), ("basilic vein", "basilic-v", "FJ2218"),
    ("median cubital vein", "median-cubital-v", "FJ2235"),
]
TRUNK = [
    ("subclavian artery", "subclavian-a", "FJ3479", "FJ3579"), ("subclavian vein", "subclavian-v", "FJ3486", "FJ3587"),
    ("internal thoracic artery", "internal-thoracic-a", "FJ1972", "FJ1937"),
    ("common iliac artery", "common-iliac-a", "FJ3464", "FJ3565"), ("internal iliac artery", "internal-iliac-a", "FJ3468", "FJ3569"),
    ("external iliac artery", "external-iliac-a", "FJ3466", "FJ3567"), ("external iliac vein", "external-iliac-v", "FJ3484", "FJ3568"),
    ("femoral artery", "femoral-a", "FJ2074", "FJ2143"), ("popliteal artery", "popliteal-a", "FJ2086", "FJ2170"),
    ("anterior tibial artery", "ant-tibial-a", "FJ2065", "FJ2130"), ("posterior tibial artery", "post-tibial-a", "FJ2087", "FJ2172"),
    ("femoral vein", "femoral-v", "FJ2102", "FJ2144"), ("popliteal vein", "popliteal-v", "FJ2117", "FJ2171"),
    ("great saphenous vein", "great-saphenous-v", "FJ2103", "FJ2145"), ("small saphenous vein", "small-saphenous-v", "FJ2121", "FJ2176"),
]
MIDDLE = [("Azygos vein", "azygos-vein", "FJ3416"), ("Hemiazygos vein", "hemiazygos-vein", "FJ3434"), ("Accessory hemiazygos vein", "accessory-hemiazygos-vein", "FJ1981")]
FLOOR = [
    ("coccygeus", "coccygeus", "FJ2542", "FJ2547"), ("iliococcygeus", "iliococcygeus", "FJ2544", "FJ2549"),
    ("pubococcygeus", "pubococcygeus", "FJ2545", "FJ2550"), ("tendinous arch of levator ani", "tendinous-arch-levator-ani", "FJ2552", "FJ2553"),
]
UNDER_SKIN = ("cephalic-v", "basilic-v", "median-cubital-v", "great-saphenous-v", "small-saphenous-v")
# Where a new vessel meets one already in the female model: that part, and which end of it.
# None is the nearest point along it.
MEET = {
    "common-iliac-a": ("HRAF0732", (0, -1, 0)),
    "subclavian-a-l": ("HRAF0736", (0.5, 1, 0)), "subclavian-a-r": ("HRAF0737", None),
    "external-iliac-v-l": ("HRAF0653", (0.3, -1, 0)), "external-iliac-v-r": ("HRAF0654", (-0.3, -1, 0)),
    "subclavian-v-l": ("FIT:brachiocephalic-vein-left", (1, 0.6, 0)), "subclavian-v-r": ("FIT:brachiocephalic-vein-right", (-0.6, 1, 0)),
}


def mm(ids):
    v, f = load(male, ids)
    v = v * 1000
    if ids == "FJ3479":  # The female model already has the first part of this artery.
        f = f[v[f][:, :, 0].mean(1) > 28]
        used, f = np.unique(f, return_inverse=True)
        v, f = v[used], f.reshape(-1, 3)
    return v, f


def smooth(a, b, v):
    t = np.clip((v - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def center_line(v, f):
    """The middle of the tube at each point, and its radius there."""
    _, first, link = np.unique(np.rint(v * 1e3), axis=0, return_index=True, return_inverse=True)
    link = link.reshape(-1)
    m = trimesh.Trimesh(v[first], link[f], process=False)
    m.update_faces(m.nondegenerate_faces())
    if m.volume < 0:
        m.invert()
    n = m.vertex_normals
    ray = RayMeshIntersector(m)
    spot, index, _ = ray.intersects_location(m.vertices - n * 0.02, -n, multiple_hits=False)
    thick = np.full(len(n), np.nan)
    thick[index] = np.linalg.norm(spot - m.vertices[index], axis=1)
    thick[~np.isfinite(thick)] = np.nanmedian(thick)
    tree = cKDTree(m.vertices)
    near = tree.query(m.vertices, min(24, len(m.vertices)))[1]
    radius = np.median(thick[near], 1) / 2
    c = m.vertices - n * radius[:, None]
    for _ in range(3):
        d, i = cKDTree(c).query(c, min(24, len(c)))
        w = np.exp(-0.5 * (d / np.maximum(radius[:, None], 0.6)) ** 2)
        c = (c[i] * w[..., None]).sum(1) / w.sum(1)[:, None]
    return c[link], radius[link]


def carry(warp, v, c, radius, mirrored=False):
    """Move each slice of the tube as a whole: one shift and one turn."""
    step = 2.0
    at = warp(c)
    jacobian = np.stack([(warp(c + step * e) - warp(c - step * e)) / (2 * step) for e in np.eye(3)], 2)
    d, i = cKDTree(c).query(c, min(40, len(c)))
    w = np.exp(-0.5 * (d / np.maximum(1.5 * radius[:, None], 2.0)) ** 2)
    w /= w.sum(1)[:, None]
    shift = np.einsum("ij,ijk->ik", w, (at - c)[i])
    j = np.einsum("ij,ijkl->ikl", w, jacobian[i])
    u, _, k = np.linalg.svd(j)
    flip = np.sign(np.linalg.det(u @ k)) * (-1 if mirrored else 1)
    u[:, :, 2] *= flip[:, None]
    turn = u @ k
    return c + shift, np.einsum("ikl,il->ik", turn, v - c)


def tip(points, way):
    """The middle of the end of a vessel that lies furthest along way."""
    s = points @ (np.array(way, float) / np.linalg.norm(way))
    return points[s > s.max() - 4].mean(0)


def main():
    trunk = body["warp_bones"]()
    along = lambda p: p + trunk(p / 1000) * 1000
    atlas, source_arm = arms["legs"]["Atlas"](), arms["Male"]()
    limb = {}
    for side, s in (("left", 1), ("right", -1)):
        flip = np.array([s, 1.0, 1.0])
        bone = lambda n: (lambda v, f: (v * flip, f if s > 0 else f[:, ::-1]))(*atlas.mesh(f"BH:{n}_{side.upper()}"))
        p, q = arms["controls"](source_arm, bone)
        limb[s] = RBFInterpolator(p, q, kernel="linear", smoothing=2.0, degree=1)

    def arm_warp(s):
        flip = np.array([s, 1.0, 1.0])

        def warp(p):  # p on the left side
            w = smooth(85, 150, p[:, 0])[:, None]
            return (1 - w) * along(p * flip) + w * limb[s](p) * flip

        return warp

    items = []  # key, name, system, points, faces, center, radius, offset
    for name, key, source in ARM:
        v, f = mm(source)
        c, r = center_line(v, f)
        for s, code, side in ((1, "l", "Left"), (-1, "r", "Right")):
            at, off = carry(arm_warp(s), v, c, r, s < 0)
            items.append([f"{key}-{code}", f"{side} {name}", "arterial" if key.endswith("-a") else "venous", f if s > 0 else f[:, ::-1], at, r, off, v, c])
    for name, key, left, right in TRUNK:
        for source, code, side in ((left, "l", "Left"), (right, "r", "Right")):
            v, f = mm(source)
            c, r = center_line(v, f)
            at, off = carry(along, v, c, r)
            if key == "external-iliac-v":  # The female iliac veins already reach this far down.
                f = f[at[f][:, :, 1].mean(1) < 884]
                used, f = np.unique(f, return_inverse=True)
                f, v, c, r, at, off = f.reshape(-1, 3), v[used], c[used], r[used], at[used], off[used]
            items.append([f"{key}-{code}", f"{side} {name}", "arterial" if key.endswith("-a") else "venous", f, at, r, off, v, c])
    for name, key, source in MIDDLE:
        v, f = mm(source)
        c, r = center_line(v, f)
        at, off = carry(along, v, c, r)
        items.append([key, name, "venous", f, at, r, off, v, c])

    # One graph of center points for each system, so that joined vessels move together.
    for system in ("arterial", "venous"):
        settle([x for x in items if x[2] == system])

    parts = [(f"FIT:fpv-{x[0]}", x[1], x[2], x[4] + x[6], x[3]) for x in items]
    for name, key, left, right in FLOOR:
        for source, code, side in ((left, "l", "Left"), (right, "r", "Right")):
            v, f = mm(source)
            parts.append((f"FIT:fpv-{key}-{code}", f"{side} {name}", "connective" if "arch" in name else "muscular", along(v), f))
    v, f = mm("FJ2543 FJ2548")
    parts.append(("FIT:fpv-ext-anal-sphincter", "External anal sphincter", "muscular", along(v), f))
    write(parts)


def settle(items, solid=("muscular", "donor-muscle", "skeletal")):
    centers = np.concatenate([x[4] for x in items])
    radius = np.concatenate([x[5] for x in items])
    owner = np.concatenate([np.full(len(x[4]), i) for i, x in enumerate(items)])
    # Nodes every 3 mm on each vessel. A node links to its neighbors on its own vessel,
    # and to others only where the two were joined in the source.
    source = np.concatenate([x[8] * ([1 if x[0].endswith("-l") else -1, 1, 1] if x[0][:-2] in [k for _, k, _ in ARM] else [1, 1, 1]) for x in items])
    cell = np.column_stack([owner, np.rint(centers / 3)]).astype(int)
    _, first, link = np.unique(cell, axis=0, return_index=True, return_inverse=True)
    link = link.reshape(-1)
    count = np.bincount(link)
    mean = lambda a: np.stack([np.bincount(link, a[:, k]) / count for k in range(a.shape[1])], 1)
    p, r, who, old = mean(centers), mean(radius[:, None])[:, 0], owner[first], mean(source)
    tree = cKDTree(old)
    pairs = tree.sparse_distance_matrix(tree, 32.0, output_type="coo_matrix")
    i, j, d = pairs.row, pairs.col, pairs.data
    keep = (who[i] == who[j]) | (d < 10)
    # A thick vessel bends over a longer stretch than a thin one.
    stiff = np.clip(2.6 * r, 6.0, 15.0)
    s = csr_matrix((np.exp(-0.5 * (d[keep] / stiff[i[keep]]) ** 2), (i[keep], j[keep])), shape=(len(p), len(p)))
    i0, j0 = i[(d < 6) & (who[i] != who[j])], j[(d < 6) & (who[i] != who[j])]
    s = s + diags(np.ones(len(p)))
    s = diags(1 / np.asarray(s.sum(1)).ravel()) @ s
    keys = [x[0] for x in items]

    # Meet the vessels already there. The shift fades over about 5 cm.
    for key, (part, way, *down) in MEET.items():
        mine = np.nonzero(np.array([k.startswith(key) for k in keys])[who])[0]
        if not len(mine):
            continue
        heart = np.array(down[0]) if down else np.array([0, 1, 0]) if "iliac" in key else np.array([-1 if key.endswith("-l") else 1, 0, 0])
        high = old[mine] @ heart
        end = mine[high > high.max() - 5]
        v = load(female, part)[0] * 1000
        goal = tip(v, way) if way else v[cKDTree(v).query(p[end].mean(0), 30)[1]].mean(0)
        move = goal - p[end].mean(0)
        far = np.linalg.norm(old - old[end].mean(0), axis=1)
        mate = (old[:, 0] * old[end[0], 0] > 0) | (not key.endswith(("-l", "-r")))
        p += (np.exp(-0.5 * (far / 45) ** 2) * mate)[:, None] * move
        print(f"{key} meets {part}: moved {np.linalg.norm(move):.1f} mm")

    points, normals, kind = [], [], []
    for n, part in enumerate(q for q in female["parts"] if q["system"] in solid and not q["id"].startswith("FIT:fpv-")):
        v, f = load(female, part["id"])
        m = trimesh.Trimesh(v * 1000, f, process=False)
        a, at = trimesh.sample.sample_surface(m, int(np.clip(m.area / 9, 150, 9000)), seed=n)
        points.append(a), normals.append(m.face_normals[at] * (1 if m.volume > 0 else -1)), kind.append(np.full(len(a), n * 2 + (part["system"] == "skeletal")))
    points, normals, kind = map(np.concatenate, (points, normals, kind))
    walls = cKDTree(points)
    skin = trimesh.Trimesh(*(lambda v, f: (v * 1000, f))(*load(female, body["SKIN"])))
    q, at = trimesh.sample.sample_surface(skin, 150000, seed=1)
    outside, out = cKDTree(q), skin.face_normals[at]
    light = np.array([any(k.startswith(u) for u in UNDER_SKIN) for k in keys])[who]
    start = p.copy()
    for turn in range(80):
        push = np.zeros_like(p)
        d, i = walls.query(p, 48)
        height = np.einsum("ijk,ijk->ij", p[:, None] - points[i], normals[i])
        # The nearest sample of each muscle or bone tells which side of it we are on.
        fresh = np.ones_like(d, bool)
        for k in range(1, 48):
            fresh[:, k] = (kind[i[:, k]][:, None] != kind[i[:, :k]]).all(1)
        room = np.where(light, r + 0.3, 0.75 * r)[:, None]
        deep = np.where(light, 30.0, 6.0)[:, None]
        lack = np.where(fresh & (height < room) & (height > -deep) & (d < deep + 3), room - height, 0)
        lack = np.minimum(lack, 2.0)
        push += np.einsum("ij,ijk->ik", lack, normals[i]) / np.maximum((lack > 0).sum(1), 1)[:, None]
        e, k = outside.query(p)
        inside = np.einsum("ij,ij->i", q[k] - p, out[k])
        # Where muscle lies right under the skin there is no room for both. The skin wins.
        tight = np.clip(r + 1.2 - inside, 0, 4.0)
        push *= np.clip(1 - tight / 1.5, 0, 1)[:, None]
        push -= (1.6 if turn > 50 else 1.0) * tight[:, None] * out[k]
        p = start + s @ (p + 0.6 * push - start)
        if turn % 20 == 19:
            print(f"  round {turn + 1}: moved {np.linalg.norm(p - start, axis=1).mean():.1f} mm on average, {(lack.max(1) > 1).mean() * 100:.0f}% still over 1 mm into a wall, {(inside < r).sum()} at the skin")
    joined = [(a, b) for a, b in zip(i0, j0) if who[a] < who[b]]
    gaps = {}
    for a, b in joined:
        name = keys[who[a]], keys[who[b]]
        now, before = np.linalg.norm(p[a] - p[b]), np.linalg.norm(old[a] - old[b])
        first_gap = np.linalg.norm(start[a] - start[b])
        if name not in gaps or before < gaps[name][0]:
            gaps[name] = before, first_gap, now
    for name, (before, first_gap, now) in sorted(gaps.items()):
        print("  %s to %s: %.1f mm apart in the source, %.1f after the warp, %.1f fitted" % (*name, before, first_gap, now))
    # Even out what is left, then hand the shift back to the full meshes.
    move = p - mean(centers)
    for _ in range(3):
        move = s @ move
    d, i = cKDTree(p - move).query(centers, 1)
    base = p - move
    near = [np.nonzero(who == n)[0] for n in range(len(items))]
    at = 0
    for n, x in enumerate(items):
        t = cKDTree(base[near[n]])
        d, i = t.query(x[4], min(16, len(near[n])))
        if d.ndim == 1:
            d, i = d[:, None], i[:, None]
        w = np.exp(-0.5 * (d / np.maximum(4.0, x[5][:, None])) ** 2) + 1e-9
        x[4] = x[4] + (move[near[n]][i] * w[..., None]).sum(1) / w.sum(1)[:, None]
        # Last, ease any stretch that still touches the skin back under it.
        for _ in range(12):
            e, k = outside.query(x[4] + x[6])
            over = np.clip(1.0 - np.einsum("ij,ij->i", q[k] - x[4] - x[6], out[k]), 0, None)
            if over.max() < 0.2:
                break
            d, i = cKDTree(x[4]).query(x[4], min(60, len(x[4])))
            w = np.exp(-0.5 * (d / 5.0) ** 2)
            step = -(over[:, None] * out[k])
            x[4] = x[4] + 1.5 * (step[i] * w[..., None]).sum(1) / w.sum(1)[:, None]


def write(parts):
    old = [p for p in female["parts"] if p["id"].startswith("FIT:fpv-")]
    female["triangles"] -= sum(p["indexCount"] // 3 for p in old)
    female["parts"] = [p for p in female["parts"] if not p["id"].startswith("FIT:fpv-")]
    female["concepts"] = [c for c in female["concepts"] if not c["id"].startswith("FIT:fpv-")]
    url, buf = f"/models/{FILE}", bytearray()
    slot = next((i for i, c in enumerate(female["chunks"]) if c["url"] == url), len(female["chunks"]))
    for part, name, system, v, f in parts:
        v = (v / 1000).astype("<f4")
        entry = {"id": part, "name": name, "system": system, "conceptId": part, "chunk": slot, "fittedSource": SOURCE}
        for key, stream in (("positions", v), ("normals", shade(v.astype(float), f)), ("indices", f.astype("<u4"))):
            buf += bytes(-len(buf) % 4)
            entry[key] = len(buf)
            buf += stream.tobytes()
        entry |= {"vertexCount": len(v), "indexCount": int(f.size), "bounds": [v.min(0).tolist(), v.max(0).tolist()]}
        female["parts"].append(entry)
        female["concepts"].append({"id": part, "name": name, "elements": [part]})
        female["triangles"] += len(f)
    for left in [p for p in parts if p[0].endswith("-l")]:
        name = left[1].removeprefix("Left ")
        female["concepts"].append({"id": left[0][:-2], "name": name[0].upper() + name[1:], "elements": [left[0], left[0][:-1] + "r"]})
    floor = [f"FIT:fpv-{k}-{c}" for k in ("iliococcygeus", "pubococcygeus") for c in "lr"]
    female["concepts"].append({"id": "FIT:fpv-levator-ani", "name": "Levator ani", "elements": floor})
    packed = gzip.compress(bytes(buf), 9, mtime=0)
    (models / f"{FILE}.gz").write_bytes(packed)
    female["chunks"][slot : slot + 1] = [{"url": url, "bytes": len(buf), "gzip": f"{url}.gz", "gzipBytes": len(packed)}]
    (models / "atlas-female.json").write_text(json.dumps(female, ensure_ascii=False, separators=(",", ":")))
    print(len(parts), "parts,", len(female["parts"]), "in all,", len(female["concepts"]), "concepts,", len(packed), "bytes")


if __name__ == "__main__":
    main()
