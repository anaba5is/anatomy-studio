# Female model registration

The female composite combines the HuBMAP Human Reference Atlas (HRA), BoneHub CT bones and a separate lower-limb muscle set. Open the [female reference](https://anatomystudio.org/?body=female) to explore the layers. The independent CT skeleton preserves the original scan, including the incomplete right elbow. See [source credits and adaptations](../public/ATTRIBUTION.md).

## What changed

Measurements compare the composite at `ff9da5b` with the revised geometry. These checks detect specific alignment problems in the teaching model. They do not establish clinical accuracy.

| Check | Before | Revised |
| --- | ---: | ---: |
| Nasal root to skin, anterior ray | 13.1 mm | 8.7 mm |
| Anterior maxilla to skin | 24.0 mm | 15.9 mm |
| Chin to skin | 18.3 mm | 11.0 mm |
| Forehead to skin | 2.9 mm | 2.9 mm |
| Eye, eye muscle and ophthalmic vessel vertices inside the skull, excluding optic nerves and sheaths | 6,775 | 0 |
| Optic nerve and sheath vertices inside bone | 935 | 0 |
| Right humerus to radius, closest vertices | 29.1 mm | 1.1 mm |
| Right humerus to ulna, closest vertices | 62.6 mm | 0.8 mm |
| Lung and rib cage crossing triangle pairs | 4,634 | 961 |
| Liver and spleen crossing triangle pairs with the cage | 682 | 0 |
| Tested calf and shin muscle vertices inside tibia or fibula | 2,195 | 0 |

### Profile and nervous system

Profile rays run anteriorly at x = 1.35 mm, at heights of 1,560, 1,502, 1,458 and 1,604 mm respectively. The nasal root moves forward while the nasal tip and forehead remain fixed. Both dental arches translate 7.45 mm forward and 3.3 mm down together. The original skin remains fixed. There are no separate meshes for the lips or nasal cartilage. The gums, sockets and oral soft tissues require separate review below. [Published facial depth data](https://pmc.ncbi.nlm.nih.gov/articles/PMC9286276/) provide context for variation across people. The model rays use fixed coordinates and differ from the study's landmark measurements.

The globe and its intrinsic structures move together. The upper cervical cord and lower brainstem share a tapered adjustment that closes the previous gap. Treat the junction as approximate. See [medulla anatomy](https://www.ncbi.nlm.nih.gov/books/NBK551589/).

The source associated all 141 paired brain labels with the opposite side relative to the rest of the atlas. Each left member now lies to anatomical left of its right counterpart. The two round ligaments of the uterus were cross-checked against the adjacent uterine tubes and ovarian ligaments. The corrected geometry pointers preserve IDs, concept membership and original positions. Each part retains its original geometry identifier in `sourceMeshId`. See [round ligament anatomy](https://www.ncbi.nlm.nih.gov/sites/books/NBK499970/).

### Optic canals and eye muscles

The first orbital fit left 249 optic nerve or sheath vertices inside the simplified skull. The second fit uses oblique sections of the [Visible Human Female CT](https://portal.imaging.datacommons.cancer.gov/analysis_results/vhp_wholebody_volumes/) to estimate the two passages. The calibration stores a short path and a small clearance surface for each side. Each nerve and sheath follows the same displacement field. Splitting the long faces at changes in direction keeps the thin surfaces from folding. The two ends of each nerve stay at the optic disc and the chiasm. Seven neighboring muscle surfaces were adjusted, preserving the anterior insertions. See [orbital anatomy](https://pmc.ncbi.nlm.nih.gov/articles/PMC7561454/).

In the intermediate model the nerves and sheaths crossed the skull in 711 noncoplanar triangle pairs. The right lateral rectus contributed another five pairs that a vertex test missed. The revised model has no such crossings across all 76 tested eye, muscle, nerve and vessel surfaces. The tests also check for collisions between the muscles and the optic nerves or sheaths. They run before and after rounding.

The nerve paths and canal boundaries are estimates. The left bony rim remains incomplete near the orbital fissure. The ophthalmic artery does not run through the full canal here. Small vessels overlap some muscle surfaces, and contacts remain between the rectus and oblique muscles at the globe. The left optic nerve retains a non-manifold edge near the disc. These limits preclude using this fit to measure canal size, vessel clearance or attachment dimensions.

### Teeth and oral soft tissues

The jaw scan does not show the same set of teeth as the HRA mouth. In the composite, both HRA rows keep all 14 of their original dental components and the same relative position. A space in the upper left row is present in the source. No additional tooth was synthesized. The two rows remain independently selectable as **Upper teeth** and **Lower teeth**. The scan in **CT skeleton** stays unchanged.

The previous local fit compressed the lower gum independently of the teeth. That exposed roots even though every tooth was close to the jaw somewhere. This revision uses the original HRA gingival margins and root contours to estimate the supporting ridge and the inner and outer gum surfaces. The jaw meshes have socket clearance around the measured teeth. The original tooth meshes are unchanged from the preceding profile adjustment. The socket space is an allowance for this model. It does not represent a segmented periodontal ligament. See [tooth anatomy](https://www.ncbi.nlm.nih.gov/books/NBK557543/) and the [source mouth reference](https://3d.nih.gov/entries/22826?version=1).

The tests separate all 28 connected tooth components. The source does not label the cementoenamel junction. For this regression test, the deepest 40% of each tooth's height is a proxy for its root region. The outer 25% is a proxy for its crown.

| Check | Result in the fitted model |
| --- | --- |
| Maximum root-region vertex distance to the jaw surface | 0.328 mm lower and 0.322 mm upper at source precision |
| Visible deep samples at 0°, ±30°, ±55° and ±85° horizontally | None on either row |
| Crown visibility | Every tooth exposes its outer quarter in at least one view |
| Tooth triangles crossing a jaw or gum | None in either the source or the rounded build |

Each arch must cover its own deep region. Another tooth cannot mask a failure. The height proxy and test views do not establish a natural gumline, exact occlusion or full coverage from every possible angle. Small patches near the cutoff can be seen looking steeply down between the arches. Socket and gum dimensions are estimates for visual orientation.

The labial frenula each comprise two disconnected source patches. The lips are not supplied as separate surfaces. Search for **upper lip frenulum**, **lower lip frenulum** or **inner cheek** to show them. The tongue and papillae share a smooth displacement field. The oral roof was registered to the upper teeth, gingiva and CT plate. The hard palate and CT upper jaw represent some of the same anatomy. The palatal sheets have open margins. Intersections remain near the nasal surface, the soft palate, the tonsils and the cheek lining. See [labial frenulum anatomy](https://pmc.ncbi.nlm.nih.gov/articles/PMC5574632/) and [palatal anatomy](https://www.ncbi.nlm.nih.gov/books/NBK557817/).

### What the head layers show

| View | Visible relationships |
| --- | --- |
| Standard view | Both dental rows sit in the reconstructed sockets. The cheek lining and disconnected labial folds are out of view. |
| Internal organs | Both eyes accompany the optic nerves. The tongue, floor of the mouth, soft palate and salivary glands are visible. The cranium and maxilla share a single mesh, so this view leaves out the skull, hard palate, dental rows, gums, cheek lining and labial folds. |
| Digestive alone | The complete oral group includes the cheek lining and folds. Without the skeleton the roots extend beyond the gums. |
| Native only | The HRA teeth remain. The filter excludes the registered CT jaws and both reconstructed gums, exposing the roots. |

The gums alone cannot cover the extent of the roots. Root exposure when the jaws are deliberately removed is a layer effect. The seven-view geometry test above uses the assembled dental arches. Selecting a structure, opening a focused lesson or using the Parts inventory can reveal surfaces omitted from an overview.

The HRA eye group labels the thin coverings of the two optic nerves as *Dura mater right* and *Dura mater left*. These meshes follow the nerves between the globes and chiasm. The viewer calls them **Right optic nerve sheath** and **Left optic nerve sheath**. Searches for the source names still resolve to the same IDs. See the [anatomy of the dural sheath](https://pubmed.ncbi.nlm.nih.gov/21197611/) and [optic nerve course](https://www.ncbi.nlm.nih.gov/books/NBK507907/).

### Forearms

Corrected on December 29, 2026. The first registration placed hand and forearm separately. Against the donor's own CT it had turned the wrist bones about 60 degrees around the radius (lunate 59, capitate 62, scaphoid 48).

The radius is turned back by about 60 degrees (61 left, 58 right) around the line from its head to the lower end of the ulna. The ulna follows by about 3 degrees (2.9 left, 2.4 right). The hand did not move. The angle comes from the donor's stored CT placement and not from the male model, which would need about 75. The lunate now lies within 5 degrees of its CT position against the radius. The scaphoid stays 25 degrees off, because the hand is bent differently. The move is rigid. Shape, size, humerus, hand and skin are unchanged.

| Closest surfaces, mm | Left | Right |
| --- | ---: | ---: |
| Humerus to radius | 0.8 | 0.7 |
| Humerus to ulna | 0.8 | 0.8 |
| Radius to ulna | 0.9 | 0.7 |
| Radius to scaphoid | 1.0 | 1.1 |
| Radius to lunate | 0.8 | 1.0 |
| Thinnest cover over the radius, before and now | 2.1, 4.5 | 2.2, 2.6 |
| Thinnest cover over the ulna, before and now | 2.0, 3.2 | 2.4, 3.8 |
| Lower end of the ulna moved | 10.8 | 8.5 |

No bone surfaces cross. `register-female-skeleton.py --forearms` replays this step.

### Forearm and hand muscles

Added on December 30, 2026. The 58 meshes are the male model's own surfaces, bent to the female model's bones by [import-female-forearms.py](../scripts/import-female-forearms.py).

- Each arm, hand and finger bone is matched section by section along its length. The space between the bones carries the muscles.
- One smooth field, about a centimeter wide, then moves neighbors together until they clear bone and skin. Fiber relief is much finer than that, so it stays.
- Every muscle keeps at least 0.8 mm under the skin. Attachments sit no deeper in bone than on the male model.
- Palmaris longus is left out. The donor's photographs show no separate tendon for it at the wrist.
- Extensor digitorum, extensor carpi radialis, anconeus and the thumb pad are slimmer than on the male model, because the female model's skin and bones leave less room.
- Position and size are approximate. No anatomist has reviewed them.

### Limbs and chest

The CT field cuts through the right elbow. The composite uses the donor's left humerus, radius and ulna reflected and fitted on the right. The inspector identifies this substitution. [Forearm symmetry research](https://pmc.ncbi.nlm.nih.gov/articles/PMC8494372/) describes both the use and the limitations of contralateral templates. The left elbow was fitted again to separate intersecting surfaces. All ten phalangeal chains follow the open hand pose. Each digit still has a single grouped surface, so its joint angles are estimates. Tests check shoulder, elbow, wrist, knuckle and fingertip landmarks, skin containment, winding and nonadjacent triangle crossings.

The chest adjustment moves the supplemental ribs 2–10 and their cartilage bars around the HRA organs. It leaves the organs, first ribs, floating ribs and shoulder girdle fixed. Noncoplanar triangle pair counts depend on tessellation. Residual crossings include the first ribs, right posterior ribs, cartilage and diaphragm. The first right cartilage bar has a pre-existing self-intersection.

Across the two alignment passes, 26 muscle poses changed. The test checks 24 calf and shin muscles against the tibiae and fibulae. It also checks the two short heads of biceps femoris. The final four surface fits use cubic displacement fields to route both fibularis longus muscles past their fibulae and both short heads past the femora. A doubled triangle on the right fibularis was removed. The short-head muscle bellies stop short of the fibular heads. The original data do not include complete tendons for these muscles or a complete Achilles tendon. See [lateral compartment anatomy](https://www.ncbi.nlm.nih.gov/sites/books/NBK546650/) and [biceps femoris attachments](https://www.ncbi.nlm.nih.gov/sites/books/NBK546688/table/article-36086.table1/).

## Reproduction

The checked-in geometry is ready to use. For an offline rebuild, use the scripts in this revision with a clean copy of the female model assets from `ff9da5b` and the original BoneHub files. Use Node 24 and a Python 3.11 environment with the versions in the dependency block in `scripts/register-female-dentition.py`. The extra mesh libraries are needed only for offline registration of the mouth and optic canals. The application and CI use the checked-in geometry.

Preserve the head registration at that revision. Use a scratch checkout for the rebuild. The source files are rewritten in place and each stage expects the preceding stage's inputs. Start with the original gzip files, without stale uncompressed copies. The following order also restores the mismatched gum and palate data.

```sh
python3 -B scripts/register-female-orbits.py
python3 -B scripts/register-female-skeleton.py --ribs
python3 -B scripts/register-female-profile.py
python3 -B scripts/register-female-dentition.py
python3 -B scripts/register-female-optic.py
node scripts/correct-female-laterality.mjs
python3 -B scripts/register-female-leg-surfaces.py
python3 -B scripts/fit-female.py
npm run plates -- female-upper-limb female-lower-limb female-brain female-neck female-thorax orbital-motility
npm run audit
npm test
npm run build
```

The arm and leg calibration files record the reviewed transforms. The rib solver uses a shared spline and checks shape and volume change. The source and rounded build both run the female fit checks. Original CT geometry, model and lesson IDs, and assessment answers are unchanged. The first orbital spotter uses a new camera angle to keep the lateral rectus selectable on small screens.
