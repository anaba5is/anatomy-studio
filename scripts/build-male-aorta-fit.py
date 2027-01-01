#!/usr/bin/env python3
"""Generate runtime vertex shifts for the male aortic arch and descending aorta join.

FJ1931 (descending thoracic aorta) ran on past the end of FJ3411 (arch of aorta) at
1360 mm and showed behind it. The two now meet in one shared outline.

Writes app/male-aorta-fit.json in the exact format used by app/male-pelvic-fit.ts.
"""
import gzip
import json
from pathlib import Path
import numpy as np

ROOT = Path(__file__).parents[1]
MANIFEST = json.loads((ROOT / "public/models/atlas.json").read_text())


def load_mesh(pid: str):
    p = next(x for x in MANIFEST["parts"] if x["id"] == pid)
    c = MANIFEST["chunks"][p["chunk"]]
    raw = gzip.decompress((ROOT / "public" / c["gzip"].lstrip("/")).read_bytes())
    v = np.frombuffer(raw, dtype=np.float32, count=p["vertexCount"] * 3, offset=p["positions"]).reshape(-1, 3).copy()
    idx = np.frombuffer(raw, dtype=np.uint32, count=p["indexCount"], offset=p["indices"]).copy()
    return p, v, idx


def fnv_revision(positions: np.ndarray, indices: np.ndarray) -> int:
    words = np.frombuffer(positions.astype(np.float32).tobytes(), dtype=np.uint32)
    tag = 2166136261
    for stream in (words, indices.astype(np.uint32)):
        for w in stream.tolist():
            tag = ((tag ^ w) * 16777619) & 0xFFFFFFFF
    return tag


def smoothstep(t: np.ndarray) -> np.ndarray:
    t = np.clip(t, 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


class section:
    """The posterior aortic outline of a closed tube cut at one height (mm)."""

    def __init__(self, v, idx, y):
        faces = idx.reshape(-1, 3)
        pts = []
        for a, b in ((0, 1), (1, 2), (2, 0)):
            p, q = v[faces[:, a]], v[faces[:, b]]
            cut = (p[:, 1] - y) * (q[:, 1] - y) < 0
            t = (y - p[cut, 1]) / (q[cut, 1] - p[cut, 1])
            pts.append(p[cut] + t[:, None] * (q[cut] - p[cut]))
        pts = np.concatenate(pts)[:, [0, 2]]
        pts = pts[pts[:, 1] < -10.0]  # leave the ascending limb out
        self.mid = (pts.min(axis=0) + pts.max(axis=0)) / 2
        d = pts - self.mid
        angles = np.arctan2(d[:, 1], d[:, 0])
        order = np.argsort(angles)
        self.angles, self.radii = angles[order], np.hypot(*d.T)[order]

        self.size = np.ptp(pts, axis=0)

    def radius(self, angle):
        return float(np.interp(angle, self.angles, self.radii, period=2 * np.pi))


def main():
    p3411, v3411_m, i3411 = load_mesh("FJ3411")
    p1931, v1931_m, i1931 = load_mesh("FJ1931")

    v3411 = v3411_m.astype(np.float64) * 1000.0
    v1931 = v1931_m.astype(np.float64) * 1000.0

    o3411 = v3411.copy()
    o1931 = v1931.copy()

    # ------------------------------------------------------------------
    # Join 1: FJ3411 posterior limb <-> FJ1931 superior end at y = 1360 mm
    # ------------------------------------------------------------------
    # The arch ends 21 x 24 mm wide (cut on a slant) and the descending aorta is 18 x 16 mm.
    # They meet in between, each tapering over a long run so that neither gets a waist or a step.
    JOIN = 1360.0
    JOIN_SIZE = np.array([20.2, 19.4])  # side to side, front to back
    arch = section(v3411, i3411, JOIN + 0.3)
    top = section(v1931, i1931, JOIN)
    # Side to side they meet halfway. Front to back the descending aorta already curves
    # forward into the arch, so the join stays close to its own line and off the spine.
    centre = np.array([0.5 * (arch.mid[0] + top.mid[0]), 0.8 * top.mid[1] + 0.2 * arch.mid[1]])

    # Descending aorta: widen the upper shaft evenly, side to side and front to back.
    grow = JOIN_SIZE / top.size - 1
    cap = o1931[:, 1] > JOIN - 0.5
    for k, (x, y, z) in enumerate(o1931):
        w = smoothstep((y - 1300.0) / 48.0)
        if w <= 0 or cap[k]:
            continue
        local = section(o1931, i1931, float(np.clip(y, 1305.0, JOIN - 0.5))).mid
        d = np.array([x, z]) - local
        v1931[k, [0, 2]] = local + w * (centre - top.mid) + (1 + w * grow) * d

    # The part that ran on into the arch folds into a cap just inside its end.
    for k in np.where(cap)[0]:
        x, y, z = o1931[k]
        own = section(o1931, i1931, float(np.clip(y, 1305.0, 1370.0)))
        d = np.array([x, z]) - own.mid
        rho = min(1.0, np.hypot(*d) / own.radius(np.arctan2(d[1], d[0])))
        v1931[k, [0, 2]] = centre + 0.96 * rho * (top.radius(np.arctan2(d[1], d[0])) * d / max(np.hypot(*d), 1e-6)) * (1 + grow)
        v1931[k, 1] = JOIN + 0.05 * max(y - JOIN, 0.0)

    # Arch: the posterior limb takes the widened descending outline, fading out before the summit.
    end = section(v1931, i1931, JOIN - 0.5)
    for k, (x, y, z) in enumerate(o3411):
        w = smoothstep((1392.0 - y) / 32.0) * smoothstep((-6.0 - z) / 14.0)
        if w <= 0:
            continue
        local = section(o3411, i3411, float(np.clip(y, JOIN + 0.3, 1390.0))).mid
        d = np.array([x, z]) - local
        ang = np.arctan2(d[1], d[0])
        v3411[k, [0, 2]] = local + w * (end.mid - arch.mid) + (1 + w * (end.radius(ang) / arch.radius(ang) - 1)) * d

    # Build JSON payload
    out = {}
    for pid, p, orig, fitted, indices in [
        ("FJ3411", p3411, o3411, v3411, i3411),
        ("FJ1931", p1931, o1931, v1931, i1931),
    ]:
        diff = fitted - orig
        shifts = []
        for idx_v in range(len(orig)):
            dx, dy, dz = diff[idx_v]
            if abs(dx) >= 0.02 or abs(dy) >= 0.02 or abs(dz) >= 0.02:
                shifts.append([idx_v, round(float(dx), 2), round(float(dy), 2), round(float(dz), 2)])
        low = [round(float(x), 2) for x in fitted.min(axis=0)]
        high = [round(float(x), 2) for x in fitted.max(axis=0)]
        rev = fnv_revision((orig / 1000.0).astype(np.float32), indices)
        out[pid] = {
            "count": int(p["vertexCount"]),
            "indices": int(p["indexCount"]),
            "revisions": [rev],
            "low": low,
            "high": high,
            "shifts": shifts,
        }
        max_shift = np.linalg.norm(diff, axis=1).max()
        print(f"  {pid}: {len(shifts)}/{len(orig)} verts shifted, max={max_shift:.2f} mm")

    for name, v, idx, y in (("arch end", v3411, i3411, JOIN + 0.4), ("descending top", v1931, i1931, JOIN - 1.0)):
        cut = section(v, idx, y)
        print(f"After Join 1: {name} ctr={cut.mid.round(2)} mean r={cut.radii.mean():.2f}")

    out_path = ROOT / "app/male-aorta-fit.json"
    out_path.write_text(json.dumps(out, separators=(",", ":")) + "\n")
    print(f"Wrote {out_path} ({out_path.stat().st_size} bytes)")


if __name__ == "__main__":
    main()
