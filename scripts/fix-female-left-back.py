# /// script
# requires-python = ">=3.11,<3.14"
# dependencies = ["numpy==2.4.6","scipy==1.17.1","trimesh","rtree"]
# ///
"""Seat the female left latissimus dorsi over the left deep back muscles.

Run uv run scripts/fix-female-left-back.py --apply once, after the back and upper body
imports. The left deep back muscles (FIT:deep-back-left) sit further back than the right
ones and showed through the latissimus. The latissimus and trapezius move back over them
where the skin leaves room. The deep muscles move forward only for what is left over.
"""

import argparse
import gzip
import json
from pathlib import Path

import numpy as np
import trimesh
from scipy.interpolate import RegularGridInterpolator
from scipy.ndimage import gaussian_filter, grey_dilation

MODELS = Path(__file__).resolve().parent.parent / "public" / "models"
DEEP, LAT, TRAP = "FIT:deep-back-left", "ZA:fza-latissimus-dorsi-l", "FIT:fbp-trapezius-l"
CLEAR = 0.6  # between the deep muscles and the latissimus
SKIN = 3.0  # least depth left under the skin
MOST = 11.0  # largest move of the outer muscles
STEP = 2.0


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--apply", action="store_true")
    args = parser.parse_args()
    manifest = MODELS / "atlas-female.json"
    atlas = json.loads(manifest.read_text())
    parts = {p["id"]: p for p in atlas["parts"]}
    data = {}

    def load(pid):
        p = parts[pid]
        k = p["chunk"]
        if k not in data:
            data[k] = bytearray(gzip.decompress((MODELS / Path(atlas["chunks"][k]["gzip"]).name).read_bytes()))
        v = np.frombuffer(data[k], "<f4", p["vertexCount"] * 3, p["positions"]).reshape(-1, 3).astype(float) * 1000
        f = np.frombuffer(data[k], "<u4", p["indexCount"], p["indices"]).reshape(-1, 3).copy()
        return v, f

    meshes = {i: load(i) for i in (DEEP, LAT, TRAP, "HRAF0003")}
    solid = {i: trimesh.Trimesh(*m) for i, m in meshes.items()}

    # Rays from behind the body: depth of each surface over the back, on a 2 mm grid.
    xs, ys = np.arange(-20, 131, STEP), np.arange(860, 1341, STEP)
    gx, gy = np.meshgrid(xs, ys, indexing="ij")
    origin = np.c_[gx.ravel(), gy.ravel(), np.full(gx.size, -400.0)]
    ahead = np.tile([0.0, 0.0, 1.0], (len(origin), 1))

    def depth(pid, nearest):
        loc, ray, _ = solid[pid].ray.intersects_location(origin, ahead, multiple_hits=True)
        out = np.full(len(origin), np.inf if nearest else -np.inf)
        (np.minimum if nearest else np.maximum).at(out, ray, loc[:, 2])
        return out.reshape(gx.shape)

    skin = depth("HRAF0003", True)
    deep = depth(DEEP, True)
    front = depth(LAT, False)
    outer = np.minimum(depth(LAT, True), depth(TRAP, True))

    both = np.isfinite(front) & np.isfinite(deep)
    need = np.where(both, front + CLEAR - np.where(both, deep, 0), 0.0)
    # Only the back sheet: beside the midline, where the deep muscles lie.
    need = np.clip(np.where(gx > 3, need, 0), 0, 14)
    room = np.where(np.isfinite(outer), np.clip(outer - skin - SKIN, 0, None), MOST)
    room = gaussian_filter(-grey_dilation(-np.minimum(room, MOST), size=5), 2)

    # A broad, even field that covers every point that needs it, so no ridge forms.
    wide = grey_dilation(need, size=7)
    for _ in range(12):
        wide = np.maximum(grey_dilation(need, size=3), gaussian_filter(wide, 4))
    wide = gaussian_filter(wide, 3)
    back = np.minimum(wide, room)
    rest = gaussian_filter(grey_dilation(np.clip(need - back, 0, None), size=5), 2)
    assert need.max() > 5, "The left back is already seated"

    field = lambda a: RegularGridInterpolator((xs, ys), a, bounds_error=False, fill_value=0.0)
    shift = {LAT: (field(back), -1), TRAP: (field(back), -1), DEEP: (field(rest), 1)}
    for pid, (amount, sign) in shift.items():
        v, f = meshes[pid]
        move = amount(v[:, :2])
        if pid == DEEP:
            # Flatten only the back of the deep muscles. The front stays on the spine and ribs.
            reach = field(np.where(np.isfinite(deep), deep, 0))(v[:, :2])
            move *= np.clip(1 - (v[:, 2] - reach - move) / 14.0, 0, 1)
        new = v.copy()
        new[:, 2] += sign * move
        before, after = abs(trimesh.Trimesh(v, f).volume), abs(trimesh.Trimesh(new, f).volume)
        print("%-26s mL %.0f to %.0f, largest move %.1f mm" % (pid, before / 1000, after / 1000, move.max()))
        meshes[pid] = new, f

        p = parts[pid]
        buf, n = data[p["chunk"]], p["vertexCount"]
        out = (new / 1000).astype("<f4")
        out[move < 0.01] = np.frombuffer(buf, "<f4", n * 3, p["positions"]).reshape(-1, 3)[move < 0.01]
        buf[p["positions"] : p["positions"] + n * 12] = out.tobytes()
        # Turn the stored normals with their faces, which keeps hard edges as they were.
        old, now = (trimesh.Trimesh(x, f, process=False) for x in (v, new))
        sums = np.zeros((2, n, 3))
        for k, mesh in enumerate((old, now)):
            face = np.cross(mesh.triangles[:, 1] - mesh.triangles[:, 0], mesh.triangles[:, 2] - mesh.triangles[:, 0])
            for c in range(3):
                np.add.at(sums[k], f[:, c], face)
        a, b = (s / (np.linalg.norm(s, axis=1)[:, None] + 1e-12) for s in sums)
        shade = np.frombuffer(buf, "<i2", n * 3, p["normals"]).reshape(-1, 3).astype(float) / 32767
        turned = shade + (b - a)
        turned /= np.linalg.norm(turned, axis=1)[:, None] + 1e-12
        turned = np.rint(turned * 32767).astype("<i2")
        keep = np.linalg.norm(b - a, axis=1) < 1e-4
        turned[keep] = np.frombuffer(buf, "<i2", n * 3, p["normals"]).reshape(-1, 3)[keep]
        buf[p["normals"] : p["normals"] + n * 6] = turned.tobytes()
        p["bounds"] = [out.min(0).astype(float).tolist(), out.max(0).astype(float).tolist()]

    if args.apply:
        for k, buf in data.items():
            if k not in {parts[i]["chunk"] for i in shift}:
                continue
            chunk = atlas["chunks"][k]
            zipped = gzip.compress(bytes(buf), 9, mtime=0)
            chunk["gzipBytes"] = len(zipped)
            (MODELS / Path(chunk["gzip"]).name).write_bytes(zipped)
        manifest.write_text(json.dumps(atlas, ensure_ascii=False, separators=(",", ":")))


if __name__ == "__main__":
    main()
