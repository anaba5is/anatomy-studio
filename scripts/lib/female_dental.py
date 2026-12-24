"""Fit the HRA lower dental arch to the registered female mandible in mm.

The CT does not contain a complete posterior dentition. The envelope below
uses the HRA gingival boundaries and actual roots to estimate the local
alveolar process. Preserve the original scan separately. Numerical allowances
belong to this composite only. They do not define clinical tissue thickness.
"""

from __future__ import annotations

import igl
import manifold3d as mf
import numpy as np
import trimesh as tm
from scipy import ndimage as nd
from scipy.interpolate import PchipInterpolator, UnivariateSpline
from scipy.ndimage import gaussian_filter as gf
from scipy.ndimage import gaussian_filter1d
from skimage.measure import marching_cubes

from .female_maxilla import cartesian, polar, smooth, tooth_groups


def st(value):
    return np.ascontiguousarray(value, dtype=np.float32)


def unit(v):
    return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-10)


def compact(mesh, tol=0):
    solid = mf.Manifold(
        mf.Mesh64(
            np.array(mesh.vertices, dtype=np.float64, order="C"),
            np.array(mesh.faces, dtype=np.uint64, order="C"),
        )
    )
    if solid.is_empty() or str(solid.status()) != "Error.NoError":
        raise ValueError("Non-manifold dental surface")
    return solid.simplify(tol) if tol else solid


def tmf(solid):
    out = solid.to_mesh64()
    return tm.Trimesh(out.vert_properties, out.tri_verts, process=False)


def smin(x, y, k):
    return np.minimum(x, y) - st(0.25 / k) * np.maximum(k - np.abs(x - y), 0) ** 2


def smax(x, y, k):
    return -smin(-x, -y, k)


def dec(q, count):
    v, f, _, _ = igl.decimate(
        np.asfortranarray(q.vertices),
        np.asfortranarray(q.faces, dtype=np.int32),
        count,
        True,
    )
    return tm.Trimesh(v, f, process=False)


def exact_dist(m, v):
    v = np.asarray(v, dtype=float)
    return igl.signed_distance(
        v,
        np.asarray(m.vertices),
        np.asarray(m.faces),
        igl.SIGNED_DISTANCE_TYPE_PSEUDONORMAL,
    )[0]


def voxels(v, f, low, shape, pitch):
    # z-ray parity
    tri = (v[f] - low) / pitch
    L = np.ceil(tri[:, :, :2].min(1)).astype(int).clip(min=0)
    H = np.floor(tri[:, :, :2].max(1)).astype(int).clip(max=np.array(shape[:2]) - 1)
    dims = np.maximum(0, H + 1 - L)
    area = dims[:, 0] * dims[:, 1]
    ti = np.repeat(np.arange(len(tri)), area)
    num = np.arange(len(ti)) - np.repeat(np.cumsum(area) - area, area)
    I = L[ti, 0] + num // dims[ti, 1]
    J = L[ti, 1] + num % dims[ti, 1]
    a, b, c = tri[ti].transpose(1, 2, 0)
    u = b - a
    v = c - a
    x = I - a[0]
    y = J - a[1]
    det = u[0] * v[1] - u[1] * v[0]
    det[abs(det) < 1e-12] = 1e-12
    r = (x * v[1] - y * v[0]) / det
    t = (y * u[0] - x * u[1]) / det
    z = np.ceil(a[2] + r * u[2] + t * v[2]).astype(int)
    valid = (r >= 0) & (t >= 0) & (r + t <= 1) & (z < shape[2])
    inside = np.zeros(shape, np.uint8)
    np.bitwise_xor.at(inside, (I[valid], J[valid], np.maximum(0, z[valid])), 1)
    np.bitwise_xor.accumulate(inside, axis=2, out=inside)
    return inside > 0


def sdf(mask, spacing):
    d = nd.distance_transform_edt(~mask).astype("f")
    d[mask] = 1 - nd.distance_transform_edt(mask)[mask]
    return (d - 0.5) * spacing


def gfield(gum, theta_grid, y_grid):
    tt, yy = np.meshgrid(theta_grid, y_grid, indexing="ij")
    th = tt.ravel()
    y = yy.ravel()
    v = cartesian(th, np.full_like(th, 8.0), y)
    w = cartesian(th, np.full_like(th, 64.0), y)
    dirs = unit(w - v)

    def shoot(origins, directions):
        u = np.full(len(origins), np.nan)
        hits, idx, _ = gum.ray.intersects_location(
            origins, directions, multiple_hits=False
        )
        u[idx] = polar(hits)[1]
        return u.reshape(tt.shape)

    lo, hi = shoot(v, dirs), shoot(w, -dirs)

    return np.nan_to_num(lo, nan=100), np.nan_to_num(hi, nan=0)


class DentalField:
    """Short-range signed distances on a 0.28 mm grid in the HRA frame."""

    def __init__(self, meshes):
        self.pitch = 0.28
        self.low = np.array([-51.53, 1449.182, -38.212])
        self.shape = tuple(
            np.ceil((np.array([56, 1508, 49]) - self.low) / self.pitch).astype(int)
        )
        v = [st(np.arange(s) * self.pitch + l) for l, s in zip(self.low, self.shape)]
        self.x, self.y, self.z = x, _y, z = [
            q.reshape(np.where(np.arange(3) == i, len(q), 1)) for i, q in enumerate(v)
        ]
        self.th = st(np.rad2deg(np.arctan2(x - 3, z + 8)))
        self.rad = st(np.hypot(x - 3, z + 8))
        self.teeth, self.bone, self.gum = [
            tm.Trimesh(*meshes[k], process=False)
            for k in ("HRAF0465", "BH:SKULL_MANDIBLE", "HRAF0457")
        ]
        if not np.allclose(
            self.gum.bounds[0], [-38.85955, 1450.1146, -33.85843], atol=0.001, rtol=0
        ):
            raise ValueError(
                "Expected the original HRA lower gingiva, before registration"
            )
        self.gum.vertices += [0, -3.3, 7.45]
        self.groups = sorted(
            tooth_groups(self.teeth),
            key=lambda ids: np.median(polar(self.teeth.vertices[ids])[0]),
        )

    def data(self):
        """Fill the cavity between the two sides of the measured gum."""
        p, shape, low = self.pitch, self.shape, self.low
        theta = np.arange(-136, 136, 0.2)
        yy = np.linspace(1445, 1506, 306)
        gli, ghi = gfield(self.gum, theta, yy)
        fill = np.zeros(shape, bool)
        ct = (self.th[:, 0, :] - theta[0]) / 0.2
        for i, y in enumerate(self.y.ravel()):

            def sample(grid, y=y):
                return nd.map_coordinates(
                    grid, [ct, np.full(ct.shape, (y - 1445) / 0.2)], order=1
                )

            lower = sample(gli)
            upper = sample(ghi)
            fill[:, i, :] = (self.rad[:, 0, :] > lower) & (self.rad[:, 0, :] < upper)
        tv = voxels(self.teeth.vertices, self.teeth.faces, low, shape, p)
        bv = voxels(self.bone.vertices, self.bone.faces, low, shape, p)
        self.T = sdf(tv, p)
        self.B = sdf(bv, p)
        anchors = []
        for ids in self.groups:
            v = self.teeth.vertices[ids]
            elevation = v[:, 1]
            anchors.append(
                (np.median(polar(v)[0]), elevation.min() + 0.625 * np.ptp(elevation))
            )
        t, h = np.array(anchors).T
        crest = st(PchipInterpolator(t, h)(np.clip(self.th, t[0], t[-1])))
        fill |= tv & (self.y < crest + 0.5)
        fill = nd.binary_closing(
            fill, iterations=max(1, round(0.88 / p)), border_value=0
        )
        self.G = sdf(nd.binary_fill_holes(fill), p)
        # Voxel parity is a coarse estimate. Measure socket clearances from
        # the actual tooth triangles, especially near the thin incisor roots.
        for mesh, field in [(self.bone, self.B), (self.teeth, self.T)]:
            band = np.flatnonzero(np.abs(field) < 2.7)
            for chunk in np.array_split(band, len(band) // 400000 + 1):
                ijk = np.column_stack(np.unravel_index(chunk, self.shape))
                field.reshape(-1)[chunk] = st(exact_dist(mesh, self.low + ijk * p))

    def extract(self, field, tol, origin=None):
        # Do not let a grid boundary leave the reconstructed volume open.
        field = st(field)
        for axis in range(3):
            sl = [slice(None)] * 3
            sl[axis] = [0, -1]
            field[tuple(sl)] = 2
        v, f, _, _ = marching_cubes(field, level=0.003143, gradient_direction="descent")
        mesh = tm.Trimesh(
            v.astype(float) * self.pitch + (self.low if origin is None else origin),
            f,
            process=False,
        )
        if mesh.volume < 0:
            mesh.invert()
        if mesh.body_count > 1:
            mesh = max(mesh.split(only_watertight=False), key=lambda m: abs(m.volume))
        return tmf(compact(mesh, tol))

    def prepare(self):
        self.data()
        B, G, T, th, rad, y, p = (
            self.B,
            self.G,
            self.T,
            self.th,
            self.rad,
            self.y,
            self.pitch,
        )
        z = self.z

        r0 = []
        h0 = []
        a0 = []
        for ids in self.groups:
            v = self.teeth.vertices[ids]
            a, r, yy = polar(v)
            lo, hi = yy.min(), yy.max()
            a0.append(np.median(a))
            r0.append(np.median(r))
            h0.append(lo + 0.625 * (hi - lo))
        crest = st(UnivariateSpline(a0, h0, s=1.3, ext=3)(th))
        line = st(UnivariateSpline(a0, r0, s=1.8, ext=3)(th))
        d = crest - y
        # Make a smooth field from the source cuff. Remove rear vertical return
        # beyond the molars. Preserve the CT at the jaw base and posterior ramus.
        side = np.abs(th)
        edge = st(np.maximum(-th - 94, th - 102) * 0.46)
        zone = np.minimum(13 - T, np.minimum(y - 1459.0, 1501.0 - y))
        zone = np.minimum(zone, np.minimum(z + 25, rad - 12))
        zone = np.minimum(zone, 50 - rad)
        zone = np.minimum(zone, (124 - side) * 0.6)
        zone = st(zone)
        active = smooth((zone - 0.5) / 6.5) * smooth((21.0 - d) / 10.0)
        raw = nd.gaussian_filter(G, 0.65 / p)
        pad = smax(T - 1.28, 0.72 - d, 1.3)
        envelope = smin(raw, pad, 1.5)
        envelope = smax(envelope, T - 6.3, 2.2)
        envelope = smax(envelope, edge - 1.15, 2.0)
        envelope = smax(envelope, -d - 3.0, 1.3)
        # Mandible is the supporting volume within the cuff, retaining an
        # intact wall around the deep parts of the measured roots.
        cortex = nd.gaussian_filter(envelope + 1.45, 0.85 / p)
        cortex = smin(cortex, smax(T - 0.91, 2 - d, 1.1), 0.7)
        cortex = smax(cortex, 1.2 - d, 1.5)
        cortex = nd.gaussian_filter(cortex, 0.75 / p)
        cortex = smin(cortex, smax(T - 0.74, 2.1 - d, 1.25), 0.88)
        cortex = smin(cortex, B + smooth((-edge + 2.5) / 6) * 12, 2.0)
        # Retain the posterior rise of the ramus behind the second molars.
        active = active * smooth((-edge + 7) / 6)
        # Avoid losing lower jaw volume beneath the roots.
        active *= np.maximum(smooth((17.0 - d) / 8.0), smooth((6.0 - T) / 4))
        combined = B + (cortex - B) * active
        combined = smin(combined, np.maximum(T - 0.82, 2.1 - d), 1.53)
        combined = B + (nd.gaussian_filter(combined, 0.53 / p) - B) * smooth(
            (zone + 0.2) / 3.6
        )
        self.Z = zone
        self.M = combined
        self.d = d
        self.line = line


def make_outer(w):
    p = w.pitch
    lo = np.floor((np.array([-64, 1445, -64]) - w.low) / p).astype(int)
    hi = np.ceil((np.array([65, 1536, 53]) - w.low) / p).astype(int)
    o = w.low + lo * p
    shp = tuple(hi - lo + 1)
    out = np.ones(shp, "f") * 6
    sl = tuple(slice(start, start + size) for start, size in zip(-lo, w.shape))

    v, f = w.bone.vertices, w.bone.faces
    vol = voxels(v, f, o, shp, p)
    # Find the region within 3 grid cells of the CT jaw's surface
    shell = nd.binary_dilation(vol, iterations=3) ^ nd.binary_erosion(vol, iterations=3)
    ix = np.flatnonzero(shell)
    out[vol] = -6
    for batch in np.array_split(ix, len(ix) // 400000 + 1):
        pts = o + np.column_stack(np.unravel_index(batch, shp)) * p
        ds = exact_dist(w.bone, pts)
        out.reshape(-1)[batch] = ds
    np.clip(out, -1.2 * p, 1.2 * p, out=out)
    return o, sl, out


def height(w):
    v = w.gum.vertices
    ids = np.abs(exact_dist(w.teeth, v)) < 1.1
    t, _, h = polar(v[ids])
    bins = np.arange(-98, 111, 2)
    heights = np.array([np.percentile(h[np.abs(t - i) < 2.5], 97) for i in bins])
    filt = gaussian_filter1d(heights, 1.05)
    return st(PchipInterpolator(bins, filt)(np.clip(w.th, bins[0], bins[-1])))


def sockets(w):
    zone, bone = w.Z, w.M
    o, sl, out = make_outer(w)
    bone = smax(bone, 0.224 - w.T, 0.34)
    q = np.clip(bone, -w.pitch * 1.2, w.pitch * 1.2)
    out[sl] = out[sl] + (q - out[sl]) * smooth((zone + 1.0) / 1.25)
    # Surface noise at the original CT mesh's self-intersecting region.
    for center, span in [([14, 1458, 16], [7, 7, 7]), ([-16, 1458, 16], [7, 7, 7])]:
        hi = ((np.array(center) + span - o) / w.pitch).astype(int)
        low = ((np.array(center) - span - o) / w.pitch).astype(int)
        sub = tuple(slice(l, H) for l, H in zip(low, hi))
        x, y, z = [
            (np.arange(l, H) * w.pitch + origin - c).reshape(
                np.where(np.arange(3) == i, H - l, 1)
            )
            for i, (l, H, c, origin) in enumerate(zip(low, hi, center, o))
        ]
        a = out[sub]
        a += (gf(a, 0.36 / w.pitch) - a) * smooth(
            (6.4 - np.maximum(np.maximum(abs(x), abs(y)), abs(z))) / 2.4
        )
    m = w.extract(out, tol=0.035, origin=o)
    m = tmf(compact(m, 0.055))
    m = dec(m, int(0.89 * len(m.faces)))
    m = tmf(compact(m, 0.057))
    return dec(m, int(len(m.faces) * 0.97))


def gingiva(w):
    p, T, G, d, th, rad, M, y = w.pitch, w.T, w.G, w.d, w.th, w.rad, w.M, w.y
    natural = height(w)
    h = natural - y
    toward = smooth((rad - w.line + 4) / 6.5)
    back = smooth((abs(th) - 42) / 31.0)
    shift, span, blend = 0.7, 11.0, 0.77
    base = 0.81 * d + 0.19 * (h - 1.46)
    # Source crown boundary and a small rounded edge covering the lateral crest.
    gum = gf(np.clip(G, -5.0, 5.0), 0.54 / p)
    near = smax(T - 1.18, 0.87 - h, 1.36)
    cuff = smin(gum, near, 1.2)
    terminal = np.maximum(-th - 92, th - 102) * 0.52
    extent = span + 0.44 * toward
    width = (
        (1.18 + toward * 0.24)
        * smooth((extent - base) / 4.5)
        * smooth((3.5 - terminal) / 6.3)
    )
    base_shell = gf(np.clip(M, -4.0, 4.0), 0.71 / p) - width
    wgt = smooth((base - 1.35) / 3.5)
    outer = (1.0 - wgt) * cuff + wgt * base_shell
    outer = smin(outer, base_shell + np.maximum(0, 1.35 - base) * 0.65, 1.0)
    # Curve away from the unlined posterior ramus and round the margin.
    outer = smax(outer, np.maximum(-h - 0.03 + 0.35 * T, base - extent), 1.6)
    outer = smax(outer, terminal - 0.35, 2.25)
    outer = smax(outer, T - 7.4, 1.9)
    outer = smax(outer, G - 6, 1.2)
    outer = smax(outer, rad - 47, 1.0)
    outer = smax(outer, 14.6 - rad, 1.0)
    # Near the back teeth avoid a flap beyond the bony support.
    anchored = gf(np.clip(M, -5, 5), 0.54 / p) - width
    anchored = smax(anchored, base - extent, 2.3)
    anchored = smax(anchored, -d - 0.84, 1.8)
    anchored = smax(anchored, terminal - shift, 3.0)
    anchored = smax(anchored, T - 7.72, 2.0)
    anchored = smin(anchored, smax(T - 1.48, -d - 0.13, 1.3), 1.1)
    # transition smoothly between measured collar and the support at the molars
    transition = smooth((np.abs(th) - 45) / 21) * blend
    outer = outer * (1.0 - transition) + anchored * transition
    outer = smax(outer, rad - w.line - 8.5, 1.6)
    outer = smax(outer, w.line - rad - 7.8, 1.3)
    outer = smax(outer, terminal - 1.0, 2.3)
    outer = gf(outer, 0.56 / p)
    # maintain a thin contour over the distal wall of the tooth socket
    cap = smax(gf(M, 0.36 / p) - 0.96, base - extent + 2.0, 1.8)
    cap = smax(cap, -base + 0.8, 1.6)
    cap = smax(cap, terminal + 1.0, 2.3)
    cap = smax(cap, T - 7.25, 1.2)
    outer = smin(outer, cap + np.maximum(0, 1.0 - back) * 3.5, 0.76)
    core = smax(outer, 0.184 - M, 0.57)
    ext = smax(gf(core, 0.165 / p), 0.137 - T, 0.31)
    gum = w.extract(ext, tol=0.027)
    gum = dec(gum, int(0.89 * len(gum.faces)))
    gum = tmf(compact(gum, 0.045))
    gum = dec(gum, int(0.94 * len(gum.faces)))
    return gum


def smooth_gingival_margin(gum):
    """Resolve a local fold on the left molar margin after simplification.

    The two short averaging passes are confined to a 3 mm neighborhood.
    The largest displacement in the reviewed model is 0.13 mm.
    """
    center = [33.02, 1484.19, -4.01]
    # The fold was measured on the Float32 buffer, with coordinates
    # stored in meters. Evaluate the correction at that same precision.
    v = (np.asarray(gum.vertices) / 1000).astype("<f4").astype(float) * 1000
    f = np.array(gum.faces)
    weight = np.exp(-0.5 * np.sum((v - center) ** 2, axis=1) / 0.76**2)
    affected = np.flatnonzero(weight > 0.001)
    neighbors = {i: np.unique(f[(f == i).any(1)]) for i in affected}
    for _ in range(2):
        updated = v.copy()
        for i, adjacent in neighbors.items():
            updated[i] += 0.15 * weight[i] * (v[adjacent].mean(0) - v[i])
        v = updated
    mesh = tm.Trimesh(v, f, process=False)
    if np.any(np.sum(mesh.face_normals * gum.face_normals, axis=1) <= 0):
        raise ValueError("Folding at the lower molar margin")
    return mesh


def fit_lower(meshes):
    field = DentalField(meshes)
    field.prepare()
    jaw = sockets(field)
    gum = smooth_gingival_margin(gingiva(field))
    if not jaw.is_volume or not gum.is_volume:
        raise ValueError("The fitted jaw or gingiva is open")
    return {
        "BH:SKULL_MANDIBLE": (jaw.vertices, jaw.faces),
        "HRAF0457": (gum.vertices, gum.faces),
    }


def compute_socket(teeth, p=0.23, padding=0.215):
    lo, hi = teeth.bounds + np.array([[-3.1], [3.07]])
    grid = tuple(np.ceil((hi - lo) / p).astype(int))
    mask = voxels(teeth.vertices, teeth.faces, lo, grid, p)
    s = sdf(mask, p)
    j = np.flatnonzero(abs(s) < 1.4)
    for ids in np.array_split(j, len(j) // 240000 + 1):
        v = lo + np.column_stack(np.unravel_index(ids, grid)) * p
        s.reshape(-1)[ids] = st(exact_dist(teeth, v))
    F = gf(np.clip(s, -2.0, 2.0), 0.12 / p)
    v, f, _, _ = marching_cubes(
        st(F),
        level=padding + 0.003,
        gradient_direction="descent",
        allow_degenerate=True,
    )
    m = tm.Trimesh(v.astype(float) * p + lo, f, process=False)
    if m.volume < 0:
        m.invert()
    q = tmf(compact(m, 0.042))
    v = dec(q, int(0.9 * len(q.faces)))
    return v


def relieve_maxilla(assembly, teeth):
    """Carve clearance around only the measured upper tooth surfaces."""
    socket = compute_socket(teeth)
    m = tmf(compact(assembly) - compact(socket))
    # Remove near-coincident vertices created by the boolean operation.
    result = dec(m, int(len(m.faces) * 0.997))
    if not result.is_volume:
        raise ValueError("Open maxillary sockets")
    return result
