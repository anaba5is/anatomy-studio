"""Repack changed female model chunks without modifying unrelated mesh data."""

from __future__ import annotations

import gzip
import json
import runpy
from pathlib import Path

import numpy as np

HERE = Path(__file__).resolve().parents[1]
compute_normals = runpy.run_path(str(HERE / "import-female-bonehub-skeleton.py"))[
    "compute_normals_i16"
]


def read_mesh(folder, atlas, keys):
    """Read a subset in millimeters, without loading the whole body."""
    chunks = {}
    meshes = {}
    for part in atlas["parts"]:
        if part["id"] not in keys:
            continue
        i = part["chunk"]
        if i not in chunks:
            src = folder / Path(atlas["chunks"][i]["gzip"]).name
            chunks[i] = gzip.decompress(src.read_bytes())
        v = np.frombuffer(chunks[i], "<f4", part["vertexCount"] * 3, part["positions"])
        f = np.frombuffer(chunks[i], "<u4", part["indexCount"], part["indices"])
        meshes[part["id"]] = (
            v.reshape(-1, 3).astype(float) * 1000,
            f.reshape(-1, 3).copy(),
        )
    if set(meshes) != set(keys):
        raise ValueError("Missing female mesh")
    return meshes


def replace_meshes(folder, atlas, updates):
    parts = {p["id"]: p for p in atlas["parts"]}
    pending = {}
    for index in sorted({parts[pid]["chunk"] for pid in updates}):
        chunk = atlas["chunks"][index]
        target = folder / Path(chunk["gzip"]).name
        source = gzip.decompress(target.read_bytes())
        data = bytearray()

        def store(block, data=data):
            data.extend(bytes(-len(data) % 4))
            offset = len(data)
            data.extend(block)
            return offset

        members = [p for p in parts.values() if p["chunk"] == index]
        for p in sorted(members, key=lambda p: p["positions"]):
            pid = p["id"]
            if pid in updates:
                v, f = updates[pid]
                v = np.ascontiguousarray(v / 1000, dtype="<f4")
                f = np.ascontiguousarray(f, dtype="<u4")
                if not np.isfinite(v).all() or not len(f) or f.max() >= len(v):
                    raise ValueError("Invalid geometry for " + pid)
                normals = compute_normals(v, f)
                fields = (v.tobytes(), normals.tobytes(), f.tobytes())
                p.update(
                    vertexCount=len(v),
                    indexCount=f.size,
                    bounds=[
                        xyz.astype(float).round(8).tolist()
                        for xyz in (v.min(0), v.max(0))
                    ],
                )
            else:
                fields = [
                    source[p[name] : p[name] + length]
                    for name, length in (
                        ("positions", p["vertexCount"] * 12),
                        ("normals", p["vertexCount"] * 6),
                        ("indices", p["indexCount"] * 4),
                    )
                ]
            p["positions"], p["normals"], p["indices"] = map(store, fields)
        compressed = gzip.compress(data, compresslevel=9, mtime=0)
        pending[target] = compressed
        if target.with_suffix("").exists():
            pending[target.with_suffix("")] = data
        chunk.update(bytes=len(data), gzipBytes=len(compressed))
    atlas["triangles"] = sum(p["indexCount"] for p in parts.values()) // 3
    for path, content in pending.items():
        path.write_bytes(content)
    (folder / "atlas-female.json").write_text(
        json.dumps(atlas, ensure_ascii=False, separators=(",", ":"))
    )
