"""Replay the female composite arm registration from the original BoneHub CT.

Run after import-female-bonehub-skeleton.py and fix-female-head.py. Use
--ribs once on the unadjusted cage for the additional thoracic fit. The
independent CT view and the HRA organ meshes are never rewritten here.

Registration matrices are in millimeters. They encode the fitted pose, with
the current shoulder sockets, wrist, digit axes and HRA skin as constraints.
Matrices map CT positions to atlas coordinates, except the phalange matrices
which operate on the opened digit chains. See docs/female-registration.md.
"""

from __future__ import annotations

import argparse
import gzip
import json
import runpy
from pathlib import Path

import numpy as np
from scipy.interpolate import PchipInterpolator

HERE = Path(__file__).resolve().parent
bone = runpy.run_path(str(HERE / "import-female-bonehub-skeleton.py"))
MODELS = bone["MODELS"]
MATRICES = json.loads((HERE / "female-arm-registration.json").read_text())
LONG = ("HUMERUS", "RADIUS", "ULNA")
MIRROR = {f"BH:{name}_RIGHT": f"BH:{name}_LEFT" for name in LONG}

# Knuckles and finger centerlines from the open HRA hand, in mm. Each
# chain in the source is one curled mesh. Keep all its faces and vertices.
DIGITS = (
    ((406, 874, -17), (435, 871, -2), (457, 867, 10)),
    ((428, 835, -32), (451, 810, -22), (464, 795, -12), (474, 783, -4)),
    ((416, 821, -34), (430, 785, -25), (441, 765, -14), (450, 748, -6)),
    ((395, 816, -40), (406, 780, -30), (413, 760, -21), (419, 737, -11)),
    ((377, 817, -42), (383, 780, -28), (385, 766, -22), (386, 757, -17)),
)


def open_digit(ct, side, number, points):
    """Transfer the donor's transverse surface detail along the open digit."""
    palm = np.asarray(MATRICES["palm_" + side])
    metacarpal = ct.pts_mm(f"BH:METACARPAL_{number}_{side}")
    root = bone["contact_pts"](metacarpal, points)
    axis = np.linalg.svd(points - points.mean(0), full_matrices=False)[2][0]
    axis *= np.sign(axis @ (points.mean(0) - root))
    along = points @ axis
    t = (along - along.min()) / np.ptp(along)
    section = points - np.outer(along, axis)
    grid = np.linspace(0, 1, 16)
    centers = [
        np.average(section, axis=0, weights=np.exp(-0.5 * ((t - g) / 0.069) ** 2))
        for g in grid
    ]
    offset = section - PchipInterpolator(grid, centers)(t)
    path = np.array(DIGITS[number - 1], dtype=float)
    if side == "RIGHT":
        path[:, 0] *= -1
    direction = bone["normalize"](path[-1] - path[0])
    path[0] += direction
    length = np.r_[0, np.cumsum(np.linalg.norm(np.diff(path, axis=0), axis=1))]
    spline = PchipInterpolator(length / length[-1], path)
    rotate = bone["rot_between"]
    align = rotate(palm @ axis, direction) @ palm
    width = (0.93, 0.94, 0.94, 0.92, 0.92)[number - 1]
    offsets = offset @ align.T * width
    return spline(t) + np.array(
        [rotate(direction, tangent) @ v for v, tangent in zip(offsets, spline(t, 1))]
    )


def register_arms(ct):
    results = {}
    for pid, matrix in MATRICES.items():
        if not pid.startswith("BH:"):
            continue
        vertices, faces = ct.mesh_mm(MIRROR.get(pid, pid))
        transform = np.asarray(matrix)
        if (np.linalg.det(transform[:, :3]) < 0) != (pid in MIRROR):
            raise ValueError(f"Unexpected reflection for {pid}")
        if pid.startswith("BH:PHALANGE_HAND_"):
            *_, digit, side = pid.split("_")
            vertices = open_digit(ct, side, int(digit), vertices)
        new = bone["apply_mat"](transform, vertices)
        # In particular, restore outward winding on mirrored right bones.
        pos, tri, stats = bone["clean_and_orient_mesh"](new / 1000, faces)
        if (
            len(tri) != len(faces)
            or stats["vol"] <= 0
            or any(stats[k] for k in ("bnd", "nm", "deg", "flip"))
        ):
            raise ValueError(f"{pid} is no longer a closed oriented mesh")
        results[pid] = pos, tri
    if len(results) != 42:
        raise ValueError("Expected three long bones and 18 hand bones per side")
    return results


def write_skeleton(atlas, replacements):
    """Repack once, retaining the original data of every unmodified part."""
    data = atlas.data
    index = atlas.parts["BH:ULNA_RIGHT"]["chunk"]
    chunk = data["chunks"][index]
    path = MODELS / Path(chunk["gzip"]).name
    members = [p for p in data["parts"] if p["chunk"] == index]
    if not set(replacements).issubset({p["id"] for p in members}):
        raise ValueError("Unexpected model layout")
    original = atlas._buf(index)
    result = bytearray()

    def put(raw):
        result.extend(bytes(-len(result) % 4))
        offset = len(result)
        result.extend(raw)
        return offset

    for part in members:
        pid = part["id"]
        if pid in replacements:
            pos, tri = replacements[pid]
            normals = bone["compute_normals_i16"](pos, tri)
            fields = (
                pos.astype("<f4").tobytes(),
                normals.tobytes(),
                tri.astype("<u4").tobytes(),
            )
            part.update(
                vertexCount=len(pos),
                indexCount=tri.size,
                bounds=[
                    v.astype(float).round(8).tolist() for v in (pos.min(0), pos.max(0))
                ],
            )
        else:
            fields = [
                original[part[key] : part[key] + size]
                for key, size in (
                    ("positions", 12 * part["vertexCount"]),
                    ("normals", 6 * part["vertexCount"]),
                    ("indices", 4 * part["indexCount"]),
                )
            ]
        if pid in MIRROR:
            part["fittedSource"] = (
                "BoneHub VHF · mirrored left " + MIRROR[pid][3:-5].lower()
            )
        part["positions"], part["normals"], part["indices"] = map(put, fields)
    packed = gzip.compress(result, compresslevel=9, mtime=0)
    chunk.update(bytes=len(result), gzipBytes=len(packed))
    data["triangles"] = sum(p["indexCount"] for p in data["parts"]) // 3
    raw = path.with_suffix("")
    if raw.exists():
        raw.write_bytes(result)
    path.write_bytes(packed)
    atlas.path.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--ribs", action="store_true", help="Also refit an unadjusted rib cage"
    )
    options = parser.parse_args()
    atlas = bone["AtlasReader"](MODELS / "atlas-female.json")
    ct = bone["AtlasReader"](MODELS / "bonehub.json")
    updates = register_arms(ct)
    if options.ribs:
        refit = runpy.run_path(str(HERE / "refit-female-ribs.py"))["refit_ribs"]
        for pid, positions in refit(atlas).items():
            updates[pid] = ((positions / 1000).astype("<f4"), atlas.mesh_mm(pid)[1])
    write_skeleton(atlas, updates)
    print(f"Registered {len(updates)} female skeletal meshes. Original CT preserved.")


if __name__ == "__main__":
    main()
