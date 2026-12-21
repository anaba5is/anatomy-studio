"""Geometry reader for Python and Blender tools. Explicit .gz reads stay compressed."""
import gzip
from pathlib import Path


def read_chunk(path: Path) -> bytes:
    try:
        return path.read_bytes()
    except FileNotFoundError:
        if path.suffix != ".bin":
            raise
        with gzip.open(path.with_suffix(".bin.gz"), "rb") as source:
            return source.read()
