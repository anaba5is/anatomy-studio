"""Register the optic canals of the female composite after the oral fit.

Use the offline dependencies in register-female-dentition.py. This step
requires no CT images or network access. It preserves the CT-only model.
"""

from __future__ import annotations

import argparse
import hashlib
import json
from pathlib import Path

import numpy as np
from lib.female_mesh_io import read_mesh, replace_meshes
from lib.female_optic import MUSCLES, OPTIC, fit_muscles, fit_optic_canals

MODELS = Path(__file__).resolve().parents[1] / "public/models"
SOURCE = "3a88d328b4d6a5ca199860491b1ce4fc6bfa4cc9b7a9bd0b00bc0ec3a7eb9878"


def register(models):
    atlas = json.loads((models / "atlas-female.json").read_text())
    meshes = read_mesh(models, atlas, (*OPTIC, *MUSCLES))
    digest = hashlib.sha256()
    for key in sorted(meshes):
        vertices, faces = meshes[key]
        digest.update(np.asarray(vertices, dtype="<f4").tobytes())
        digest.update(np.asarray(faces, dtype="<u4").tobytes())
    if digest.hexdigest() != SOURCE:
        raise ValueError(
            "Expected the post-dental skull and original fitted optic layer. "
            "Already registered or different input."
        )
    updates = fit_optic_canals(meshes)
    updates.update(fit_muscles(meshes))
    replace_meshes(models, atlas, updates)
    print(
        "Registered both optic canals, nerves and dural sheaths, and the adjacent muscles."
    )


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--models", type=Path, default=MODELS)
    register(parser.parse_args().models)
