# Right vagus–bronchus scratch fit

No tested correction is suitable for production. This experiment covers the right vagus only; it does not test a left-side correction. Run `node scripts/experiment-vagus-fit.mjs` for the in-memory composite experiment. It reads the public assembled geometry and writes no model files. Native source inspection is **opt-in**: set `VAGUS_SOURCE_BLEND` to a trusted Z-Anatomy `Startup.blend` and, if needed, `BLENDER_BIN` to a trusted Blender executable. For example:

```sh
VAGUS_SOURCE_BLEND=/tmp/z-anatomy/extracted/Z-Anatomy/Startup.blend node scripts/experiment-vagus-fit.mjs
```

That optional command opens the specified Blender file in the background and runs the read-only source inspection embedded in the script. It does not save the file. Blender and the original source are not required for the default run; without them, all candidates are rejected because source control-point preservation cannot be checked.

## Source evidence

The available source object `Vagus nerve (X).r` contains 21 Bézier splines. Against the source object's own `Right main bronchus`, the native-space test finds 50 non-coplanar crossing triangle pairs **before** the cross-atlas fit. Expressed using the importer's ten-landmark transform, their intersection points span x −11.39 to −10.21, y 1358.36 to 1361.21, z −25.95 to −10.72 mm. The separately assembled BodyParts3D right main bronchus `FJ2539` and registered vagus `ZA:vagus-r` have 28 pairs in the same neighborhood. Triangle pairs are not independent anatomical crossings. Cross-source registration can add discrepancy, but the source result rules out attributing all intersections solely to that registration.

In this source file, one long spline (index 2) traverses the test band. All controls and handles of the other 20 splines lie at y ≤1228.87 or ≥1455.44 mm in the fitted frame; the long spline's endpoints are at y 1568.77 and 1142.87 mm. Its controls 27 and 28 pass from approximately (−11.64, 1363.88, −3.93) to (−10.41, 1357.86, −29.99) mm. These are source-model controls, not independently verified biological branch points. The sweep's support is y 1335–1385 mm; it leaves the source endpoints and other spline controls outside that band. It also leaves all packed vagus vertices outside the band bit-identical. This establishes what is preserved in the available model, not preservation of every biological branch or an anatomically correct course.

## Bounded search

A compact C1 field displaces all vagus vertices in the band coherently, with zero displacement at its ends. Twelve trials use nominal 1, 2, 4 and 8 mm in posterior, patient-right, and posterior/right directions; an anterior 4 mm displacement is a negative control. The actual largest shift is at most 7.928 mm. Only 30 of 1,074 packed vagus vertices and 72 incident faces lie in the affected band, so this is a coarse-mesh test rather than a spline refit.

The script rejects remaining right-bronchus crossings; new non-coplanar crossing pairs against nearby atlas surfaces or nonadjacent vagus faces; a face reversal or an edge-length ratio outside 0.80–1.25; an inconclusive or failing sampled posterior/containment screen; or unavailable source control evidence. It checks the separately reconstructed right recurrent-nerve start against the vagus: the sampled gap remains 0.873010 mm in every trial. Triangle indices are unchanged and the original vagus has no unmatched or nonmanifold welded edges. Synthetic crossing/separation and reversed-face controls exercise the geometry helpers; the anterior negative control fails on **measured** remaining bronchial and new adjacent crossing pairs, not on its label. The zero control reproduces the original positions, bronchial pairs, adjacent crossing pairs and self-crossing set.

| Trial | Bronchus pairs | New adjacent pairs | Posterior screen | Outcome |
| --- | ---: | ---: | --- | --- |
| Baseline | 28 | — | 12 of 18 projected vertices not clearly posterior | Existing discrepancy |
| Posterior 1 mm | 30 | 54 | 12 of 18 not clearly posterior | Reject |
| Rightward 4 mm | 24 | 139 | 6 of 12 not clearly posterior | Reject |
| Rightward 8 mm | 30 | 286 | 2 of 14 not clearly posterior | Reject |
| Anterior 4 mm, negative control | 26 | 118 | 12 of 18 not clearly posterior | Reject |

The remaining eight directional trials also fail. None creates a detected nonadjacent self-crossing or flips a face; edge ratios remain within the stated range. These are necessary screens, not evidence that a route is anatomically valid. The rightward 4 mm case illustrates the binding constraint: it reduces the target count to 24, but adds 61 triangle-pair changes with the azygos vein `FJ3416` and 27 with the right upper lobar artery `FJ2973`. Example new intersections occur near (−14.314, 1359.823, −20.939) and (−16.379, 1367.712, −1.611) mm respectively. Existing atlas surfaces already overlap; pair changes can reflect migration across triangle boundaries rather than new distinct lesions.

The posterior test uses z-directed rays and generalized winding only on sampled nerve vertices. `FJ2539` has two nonmanifold welded edges, and 12 of 18 baseline projected vertices are not clearly posterior by this conservative screen. It cannot prove the course is anterior, posterior or outside a closed biological lumen. The obstacle scan uses metadata bounding boxes expanded by 15 mm and tests 122 nearby atlas parts; it skips degenerate faces and does not prove continuous clearance, coplanar contact, contained intersections, or absence of issues in geometry missed by those bounds. No degenerate obstacle triangles were skipped in this run. The original source curves, coarse sampled surface and fitted atlas can each differ from a real specimen.

An anatomist should review the original source trunk and its right bronchus together with the BodyParts3D airway, azygos vein and right pulmonary vessels, then choose independently supported landmarks and a reviewed path before any new deformation. The [right vagal trunk and pulmonary branches vary around the posterior bronchial region](https://pmc.ncbi.nlm.nih.gov/articles/PMC4580102/); the [right pulmonary vagal branches](https://pmc.ncbi.nlm.nih.gov/articles/PMC10942205/) are not established by this composite. Keep fine branch junctions, clearances and specimen-specific spatial claims ungraded pending that review.

## Left-side source check

A separate read-only inspection of the same Blender file found non-coplanar crossings between `Vagus nerve (X).l` and both `Left main bronchus` and `Aortic arch` before alignment. The bronchial crossings overlap the fitted crossing region at atlas heights of roughly 1,358–1,362 mm. The arch crossings overlap at approximately 1,376–1,395 mm. This manual check excluded endpoint-only contacts. It is separate from the right-sided script above.

The surface resolutions and donor pairings differ across the source and the final assembly. Comparing raw triangle-pair counts between them cannot establish better alignment. Inspect the original pathways on both sides before changing registration or using these surfaces to teach fine contact relationships.
