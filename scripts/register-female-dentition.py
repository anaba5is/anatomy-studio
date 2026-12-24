# /// script
# requires-python = ">=3.11,<3.14"
# dependencies = [
#   "numpy==2.4.6", "scipy==1.17.1", "trimesh==5.2.6", "scikit-image==0.26.0",
#   "libigl==2.6.3", "manifold3d==3.5.5", "embreex==4.4.0.post1", "rtree==1.4.1",
# ]
# ///
"""Register the female oral assembly after the orbital, skeletal and facial fits.

Run once on the intermediate model. Both dental rows, their relative pose and
the independent CT remain unchanged. The registered alveolar ridges, socket
relief and gingival thickness are estimates, documented in female-registration.md.
"""

from __future__ import annotations

import argparse
import json
from pathlib import Path

import numpy as np
import trimesh as tm
from lib.female_cheek import fit_cheek
from lib.female_dental import fit_lower, relieve_maxilla
from lib.female_maxilla import fit_upper
from lib.female_mesh_io import read_mesh, replace_meshes
from lib.female_palate import fit_palates
from scipy.ndimage import map_coordinates

HERE = Path(__file__).resolve().parent
MODELS = HERE.parent / "public/models"
MAXILLA = "BH:SKULL_CRANIAL_MAXILLA"
MANDIBLE = "BH:SKULL_MANDIBLE"
TONGUE = ("HRAF0458", "HRAF0459", "HRAF0460", "HRAF0461", "HRAF0462")
TISSUE = ("HRAF0453", "HRAF0454", "HRAF0455", *TONGUE)
INPUT = (
    MAXILLA,
    MANDIBLE,
    "HRAF0452",
    "HRAF0456",
    "HRAF0457",
    "HRAF0465",
    "HRAF0466",
    "HRAF0463",
    "HRAF0464",
    *TISSUE,
)


def tongue_field():
    """One cubic displacement field for the tongue and its two papillary meshes.

    Control offsets are calibrated against the registered jaw and tooth surfaces.
    The least-squares fit penalizes local bending, displacement and divergence.
    A shared field preserves coincident points across soft-tissue boundaries.
    """
    field = json.loads((HERE / "female-tongue-registration.json").read_text())
    shape = field["shape"]
    weights = np.zeros((int(np.prod(shape)), 3))
    rows = np.asarray(field["controls"], dtype=int)
    weights[rows[:, 0]] = rows[:, 1:] / 10000
    lattice = weights.reshape(*shape, 3)

    def adjust(v):
        u = (v - field["origin"]) / field["spacing"]
        if np.any(u < 1) or np.any(u >= np.array(shape) - 2):
            raise ValueError("Tongue outside the calibrated grid")
        return v + np.column_stack(
            [
                map_coordinates(lattice[..., i], u.T, order=3, prefilter=False)
                for i in range(3)
            ]
        )

    return adjust


def preserve_slivers(original, updated, f):
    """Preserve winding at nearly collinear, subpixel source triangles."""

    def normals(v):
        a, b, c = v[f].transpose(1, 0, 2)
        return np.cross(b - a, c - a)

    target = normals(original)
    changed = normals(updated)
    for row in np.flatnonzero((target * changed).sum(1) <= 0):
        face = f[row]
        tri = updated[face]
        j = np.argmax(np.linalg.norm(np.roll(tri, -1, axis=0) - tri, axis=1))
        a, b, c = face[np.roll(np.arange(3), -j)]
        edge = updated[b] - updated[a]
        height = np.cross(target[row], edge)
        height /= np.linalg.norm(height)
        difference = np.dot(updated[c] - updated[a], height)
        delta = np.linalg.norm(target[row]) / np.linalg.norm(edge) - difference
        if abs(delta) > 0.05:
            raise ValueError("Unexpected folded tongue surface")
        updated[c] += delta * height
    if ((target * normals(updated)).sum(1) <= 0).any():
        raise ValueError("Unresolved face orientation")
    return updated


def oral_tissues(meshes):
    field = tongue_field()
    updates = {}
    for key in TISSUE:
        v, f = meshes[key]
        if key == "HRAF0453":
            out = v + [0, 0, 1.3]
        elif key == "HRAF0454":
            out = v + [0, -2.75, -2.76]
        elif key == "HRAF0455":
            out = v.copy()
            out[:, 0] = 1.5 + 0.955 * (v[:, 0] - 1.5)
            out[:, 2] -= 0.38
        else:
            out = preserve_slivers(v, field(v), f)
        updates[key] = (out, f)
    return updates


def register(models):
    manifest = models / "atlas-female.json"
    atlas = json.loads(manifest.read_text())
    meshes = read_mesh(models, atlas, INPUT)
    if len(meshes[MANDIBLE][0]) != 2256 or len(meshes["HRAF0457"][0]) != 80860:
        raise ValueError(
            "Expected original oral meshes. Already fitted or different source."
        )
    replacements = fit_lower(meshes)
    replacements.update(fit_upper(meshes))
    # Match the precision of the millimeter coordinates used to review
    # the upper support before calculating the space surrounding the roots.
    v, f = replacements[MAXILLA]
    bone = tm.Trimesh(v.astype("<f4").astype(float), f, process=False)
    teeth = tm.Trimesh(*meshes["HRAF0466"], process=False)
    relieved = relieve_maxilla(bone, teeth)
    replacements[MAXILLA] = (relieved.vertices, relieved.faces)
    replacements.update(oral_tissues(meshes))
    replacements["HRAF0452"] = fit_cheek(*meshes["HRAF0452"])
    replacements.update(fit_palates(meshes))
    for k in [MAXILLA, MANDIBLE, "HRAF0456", "HRAF0457"]:
        m = tm.Trimesh(*replacements[k], process=False)
        if not m.is_volume or m.body_count != 1:
            raise ValueError("Expected one oriented closed surface for " + k)
    replace_meshes(models, atlas, replacements)
    print(
        "Registered both jaws and gingivae and the adjacent oral tissues. The 28 tooth surfaces are unchanged."
    )


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--models", type=Path, default=MODELS)
    register(parser.parse_args().models)
