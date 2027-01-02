# Regional gross anatomy course map

In the [Spanish edition](spanish-preview.md), choose **Curso → Filtros → Todas las prácticas** to include both models. The [language guide](languages.md) lists the corresponding filters in the other editions. All languages share lab IDs, question order and progress. You can name a structure in the selected language or in English. Include the patient’s anatomical side when requested.

Open a lab and select **Quiz by typing names** to start before completing the reading. Type the name of the highlighted structure. Some labs also include multiple-choice questions. A block overview names the lab its button opens. Scores use the same history as the lab practical. After a scored attempt, choose **Recall from new angles** to repeat the quiz. **Copy link** starts a fresh lab quiz in the selected answer mode. Answers and scores stay in your browser. An unfinished scored quiz can be resumed for up to 14 days, with its answer mode and graded answers preserved. Unfinished quizzes are stored separately from the progress backup.

In Explore, the inspector offers a scored quiz when a related lab uses a selected mesh as an answer. For example, select the right kidney on the male model and scroll to **Study in a lab**. The quiz covers the full lab. Opening it leaves the saved reading position intact.

In the female [eye movements lab](https://anatomystudio.org/?practical=orbital-motility), the first spotter opens at an oblique angle to keep the lateral rectus selectable on narrow screens. The [female registration notes](female-registration.md) explain the fitted orbit and residual optic canal overlap. Assessment targets and scoring are unchanged.

Explore labels clear when you enter a lab. Moving a structure during a guided lesson identifies the target in the study panel. In Explore, tapping or completing a drag selects the structure. A quiz waits for its complete model before accepting answers.

Saved spotters use the selected model and keep their original structure IDs when shared. Retry all missed removes correct responses from each source lab’s missed list while preserving scores and reading progress.

Course styles load with the first course or study view. Study downloads are grouped by block. Shared meshes are stored once. The course quiz uses the complete study subset for each body. Previously scored labs offer **Recall from new angles**. This changes the question order and 3D viewpoint while keeping each answer linked to its original teaching step.

**Body outline** is on by default. Faint outlines show the body and nearby structures during guided steps and practice. Zoom out or rotate the model to see the surrounding anatomy. The outlines cannot be selected. While a practical question is unanswered, only the body contour is added. Use the person icon to hide or restore the outlines. Your browser remembers this setting independently of your scores.

For 3D questions, **Use the model** accepts the specified parts on the model. **Type the name** asks for the structure they form. Include the side when the field asks for it. After grading, **Review in 3D** opens the teaching view with the accepted answer highlighted. **Return to question** restores the question view without grading it again.

Start an unscored [thorax round with both references](https://anatomystudio.org/?practical=bronchial-tree&practice=block) or use the [male track](https://anatomystudio.org/?practical=bronchial-tree&practice=block&track=male). In the course, choose the **Practice** button on the thorax block overview. The male track has a shorter round. A lab with multiple exercises offers its own shorter round. **Copy link** preserves the current prompt without sharing your answer. Returning to the guided step does not change a score or review date.

Choose **Practice** beside a step in the dissection sequence, or **Practice in 3D** inside the step. Identify a landmark on the model or choose its name from the list. A miss identifies what you selected and lets you try again. These exercises do not change practical scores or review intervals. Try [lateral knee stability](https://anatomystudio.org/?practical=male-knee-stability&step=5) or [renal drainage](https://anatomystudio.org/?practical=renal-drainage&step=3).

**Retry missed** collects each landmark once if you picked a different structure or revealed the answer. A correct first choice during the retry removes that item from the next pass. The retry list stays in this practice session. Leaving the round or reloading clears it. Shared links open the original prompt, without your retry history.

Use **Wider view** on a guided close-up to see nearby landmarks. **Close-up** returns to the teaching angle. In [Mediastinal nerve injury](https://anatomystudio.org/?practical=mediastinal-nerve-routes&step=2), compare the wider views of steps 2 and 3 at the same scale. The wider camera stays active when you move between close-ups in a lab. The fitted nerve and bronchial surfaces intersect higher up. Do not infer contact or clearance from that overlap.

The [learning coverage audit](learning-coverage.md) separates teaching highlights from accepted 3D answers for each block and reference. After editing practicals, run `node scripts/audit-learning-coverage.mjs --write` and review the changes before running `npm test`.

The applied labs combine a 3D localization task and four structure–function comparisons. Trace the five landmarks before testing yourself. The mediastinal nerve lab uses estimated courses for teaching. Its 3D spotter assesses the diaphragm. The spinal labs show the fitted cord and lumbar roots, with the distal sacral roots and dural sac omitted.

Use **Study in a lab** in the structure inspector to open a matching step. A highlighted target takes priority over a background landmark. The mapping covers 628 male and 188 female meshes present in teaching steps. It excludes the optional diagrams. Links preserve the reference body and the explorer scene is restored on exit.

The male neck, lower-limb nerve, cranial nerve, pleural and spine labs now include additional reference landmarks. The lumbar level exercise uses a posterior view containing both iliac crests. Missed questions can be retried from Review. Repeating a perfect test before it is due does not advance the interval again.

For optional thoracic review, open **Regions → Thorax → Inspect in thorax** to locate the reconstructed nerve courses, fitted surfaces and diagram-only topics in context. Use **Open focused teaching diagram** and answer the expandable question before reading each explanation. Trace the cisterna chyli into the thoracic duct, then identify the two veins at the left venous angle. Compare the left recurrent laryngeal loop with the ligamentum arteriosum. In the phrenic source view, identify the four distal branch meshes and explain why the right trunk cannot be reconstructed from them alone.

In the brachial plexus lab, locate the right anterior interosseous nerve beside the median nerve. In [the right hand view](https://anatomystudio.org/?body=male&region=right-hand-nerves), select each digit’s median nerve branches. Compare the extent of the trace with the partial left reference. The separate mirrored cervical diagram is for orientation only.

In the recurrent laryngeal guide, use **Compare BodyParts3D 4.3** and **Return to teaching diagram**. Identify which geometry was deformed around the vessels and why the donor segments alone cannot locate the entire loop.

In the male cranial nerves lab, compare the CN III trunks with the midbrain. Find CN VI and VIII on either side of CN VII in the temporal bone step. For additional ungraded practice, use the [four peripheral nerve views](peripheral-nerves.md). Search for `left CN VI`, `right V3`, `C8 nerve` or `AIN`.

Open **Explore SPARC** under recurrent laryngeal nerves. Compare a virtual path with a donor segment. Identify where the source stops and explain why a complete loop cannot be inferred from that segment alone.

For cardiac conduction, open **SA and AV nodes** under 3D diagrams and rotate the independent SA node histology volume. Compare its shape with the enlarged location marker.

For optional thorax practice, open the [male diagrams](male-guides.md). Compare the vagus nerves with each illustrated route and answer the phrenic and recurrent laryngeal questions before revealing the explanations. These checks are ungraded.

## Undergraduate level

Course opens on [Undergraduate](https://anatomystudio.org/?course=1&level=undergraduate) for new English readers. It follows the order of a two-semester anatomy and physiology course, one body system at a time. Each unit has a plain reading and short labs. Most labs use the male model. The heart artery, lymph node, lung, liver, intestine, kidney and female pelvis labs use the female model. Each lab ends with names to place or type on the model, which is not scored, and then a quiz.

### First semester

**Organization and body cavities**

1. [Positions, planes and movements](https://anatomystudio.org/?practical=body-directions)
2. [The body in eleven systems](https://anatomystudio.org/?practical=ug-body-systems)
3. [Names for the parts of the body](https://anatomystudio.org/?practical=ug-body-regions)
4. [Planes, slices and symmetry](https://anatomystudio.org/?practical=ug-planes)
5. [Body cavities and their linings](https://anatomystudio.org/?practical=ug-cavities)
6. [A map of the belly](https://anatomystudio.org/?practical=ug-belly-map)
7. [Finding your way around the chest](https://anatomystudio.org/?practical=ug-thoracic-map)

**Skeletal system and joints**

8. [A tour of the skeleton](https://anatomystudio.org/?practical=ug-skeleton)
9. [The bones of the skull](https://anatomystudio.org/?practical=ug-skull)
10. [Reading the spine](https://anatomystudio.org/?practical=ug-spinal-column)
11. [How joints move](https://anatomystudio.org/?practical=ug-joints)
12. [The knee joint and its ligaments](https://anatomystudio.org/?practical=ug-knee-joint)

**Muscular system**

13. [The main muscles, front and back](https://anatomystudio.org/?practical=ug-muscles)
14. [The muscles of the back](https://anatomystudio.org/?practical=ug-back)
15. [How the rotator cuff works](https://anatomystudio.org/?practical=ug-rotator-cuff)
16. [Holding the shoulder blade](https://anatomystudio.org/?practical=ug-scapular-winging)
17. [How the forearm moves the hand](https://anatomystudio.org/?practical=ug-forearm)
18. [The tunnel at the wrist](https://anatomystudio.org/?practical=ug-wrist-hand)
19. [The muscles of the belly wall](https://anatomystudio.org/?practical=ug-belly-wall)
20. [How the hip keeps you steady](https://anatomystudio.org/?practical=ug-hip-thigh)
21. [The shin, the calf and the ankle](https://anatomystudio.org/?practical=ug-lower-leg)

**Nervous system and special senses**

22. [A map of the brain](https://anatomystudio.org/?practical=ug-brain-regions)
23. [Deep inside the brain](https://anatomystudio.org/?practical=ug-deep-brain)
24. [The fluid spaces of the brain](https://anatomystudio.org/?practical=ug-csf-pathways)
25. [Nerves that leave the brain](https://anatomystudio.org/?practical=ug-head-nerves)
26. [The spinal cord and reflexes](https://anatomystudio.org/?practical=ug-spinal-cord)
27. [Fight or flight, rest and digest](https://anatomystudio.org/?practical=ug-autonomic)
28. [The nerve network of the arm](https://anatomystudio.org/?practical=ug-arm-network)
29. [Four nerves of the arm](https://anatomystudio.org/?practical=ug-axillary-injury)
30. [Three nerves of the thigh](https://anatomystudio.org/?practical=ug-thigh-compartments)
31. [Why a foot can drop](https://anatomystudio.org/?practical=ug-foot-drop)
32. [Inside the eye](https://anatomystudio.org/?practical=ug-eye)

**Endocrine system**

33. [The glands and their hormones](https://anatomystudio.org/?practical=ug-glands)
34. [How glands give orders](https://anatomystudio.org/?practical=ug-hormone-chain)

### Second semester

**Cardiovascular system**

35. [How blood moves through the heart](https://anatomystudio.org/?practical=ug-cardiac-flow)
36. [How the heart feeds itself](https://anatomystudio.org/?practical=ug-coronary)
37. [The main arteries](https://anatomystudio.org/?practical=ug-arteries)
38. [The main veins](https://anatomystudio.org/?practical=ug-veins)
39. [Follow the pulse down the arm](https://anatomystudio.org/?practical=ug-arm-pulses)

**Lymphatic and immune system**

40. [Lymph nodes, spleen and thymus](https://anatomystudio.org/?practical=ug-lymph)
41. [Inside a lymph node](https://anatomystudio.org/?practical=ug-lymph-node)

**Respiratory system**

42. [The voice box](https://anatomystudio.org/?practical=ug-larynx-neck)
43. [How breathing works](https://anatomystudio.org/?practical=ug-breathing)
44. [Following the airway into the lungs](https://anatomystudio.org/?practical=ug-bronchial-tree)
45. [Inside the lungs and their linings](https://anatomystudio.org/?practical=ug-lungs-pleura)

**Digestive system**

46. [Teeth, tongue and swallowing](https://anatomystudio.org/?practical=ug-mouth)
47. [Follow a meal](https://anatomystudio.org/?practical=ug-digestive-tour)
48. [The stomach, part by part](https://anatomystudio.org/?practical=ug-stomach)
49. [The small and large intestines](https://anatomystudio.org/?practical=ug-intestines)
50. [The liver, gallbladder and bile ducts](https://anatomystudio.org/?practical=ug-liver-biliary)
51. [The pancreas and its neighbors](https://anatomystudio.org/?practical=ug-pancreatic-relations)

**Urinary system**

52. [From the kidneys to the bladder](https://anatomystudio.org/?practical=ug-urinary-tract)
53. [How urine leaves the kidney](https://anatomystudio.org/?practical=ug-renal-drainage)

**Reproductive system**

54. [Male reproductive anatomy](https://anatomystudio.org/?practical=ug-male-reproductive)
55. [Bladder, prostate and the path of sperm](https://anatomystudio.org/?practical=ug-male-pelvic-organs)
56. [The uterus, the ovaries and their neighbors](https://anatomystudio.org/?practical=ug-pelvic-relations)

Undergraduate scores, readings and unfinished quizzes are kept apart from the preclinical ones. The level is in English only and no instructor has reviewed it. It does not cover the skin, tissues under a microscope or embryology.

## Preclinical level

Start with the [first reading](https://anatomystudio.org/?course=1&track=all&block=foundations). Each block has short readings followed by model-based labs. Read the block once, then do one lab at a time. Before turning on a label, name the structure, give one relationship and predict what would change if its function were lost.

The **preclinical level** pairs guided steps with questions. Some ask you to identify a structure on the model, and others ask you to apply a concept. The [male model track](https://anatomystudio.org/?course=1&track=male) covers every block. To include the female labs, choose **Filter → All labs**. The labs below follow the full sequence.

The teaching sequence draws on [Michigan Medicine’s first-year anatomy objectives](https://sites.google.com/a/umich.edu/bluelink/resources/learning-objectives) and Texas Tech’s regional laboratory materials. Each block links the model exercise to a written reference and distinguishes what you can identify in 3D from what you need to infer. The comparisons are educational. Each school sets its own requirements.

## 01 · [Orientation and body cavities](https://anatomystudio.org/?course=1&track=all&block=foundations)

[Cavities and thoracic landmarks](https://anatomystudio.org/?practical=thoracic-map) · [Pleural spaces, pericardium and cardiac septum](https://anatomystudio.org/?practical=pericardium-pleural-spaces)

**On the model** — Start with the patient’s right and left. Locate the sternum, vertebral column and diaphragm. Rotate the view and describe the boundaries of the mediastinum. This establishes the coordinate system used throughout the course.

**Use the reading** — Compare the major body cavities in [OpenStax figures 1.15 and 1.17](https://openstax.org/books/anatomy-and-physiology-2e/pages/1-6-anatomical-terminology) with [Texas Tech’s pleura and pericardium guide](https://anatomy.ttuhscep.edu/cardiovascular_system/thorax_wall_ans.html). The model provides landmarks for the membranes. Use the diagrams to distinguish visceral and parietal layers and explain where air collects in a pneumothorax.

## 02 · [Back and spinal cord](https://anatomystudio.org/?course=1&track=all&block=back)

[Vertebral landmarks and curves](https://anatomystudio.org/?practical=spinal-column) · [Back muscles, suboccipital pivot and lumbar levels](https://anatomystudio.org/?practical=back-muscles-spinal-cord) · [Spinal cord lesion localization](https://anatomystudio.org/?practical=cord-localization) · [Lumbar puncture and root injury](https://anatomystudio.org/?practical=lumbar-access) · [Upper cervical trauma](https://anatomystudio.org/?practical=cervical-trauma)

**On the model** — In Explore, open Deep back and spine and compare the paired female CT muscle groups with the individually labeled male muscles. Identify the atlas and axis, locate a rib articulation and distinguish the vertebral canal from an intervertebral foramen. Compare the usual five lumbar levels with the six labels in the [independent BoneHub reference](https://anatomystudio.org/?body=female&model=bonehub).

**Use the reading** — Follow [Texas Tech’s spinal cord guide](https://anatomy.ttuhscep.edu/schemes/spinalcord_tables.html) from root to mixed spinal nerve. Use the [University at Buffalo disk herniation diagrams](https://ubneuro-ccohan.webapps.buffalo.edu/lectures/DiscHerniation2.pdf#page=2) to compare an exiting root with a traveling root. The skeletal lab tests bony landmarks. Root compression and meningeal layers require the accompanying sectional views.

## 03 · [Shoulder to hand](https://anatomystudio.org/?course=1&track=all&block=upper-limb)

[Rotator cuff and shoulder mechanics](https://anatomystudio.org/?practical=rotator-cuff) · [Brachial plexus and upper limb nerves](https://anatomystudio.org/?practical=brachial-plexus-nerves) · [Elbow, forearm compartments and arterial supply](https://anatomystudio.org/?practical=forearm-elbow) · [Wrist and carpal tunnel](https://anatomystudio.org/?practical=wrist-hand) · [Scapular winging and shoulder elevation](https://anatomystudio.org/?practical=scapular-winging) · [Axillary trauma and arm weakness](https://anatomystudio.org/?practical=axillary-injury) · [Median nerve compression sites](https://anatomystudio.org/?practical=median-compression) · [Upper limb pulse stations](https://anatomystudio.org/?practical=arm-pulses)

**On the model** — Follow the cuff from scapula to humerus and relate each muscle’s position to rotation. At the wrist, use the thumb to find the radial side, then identify the carpal arch and its fibrous roof.

**Use the reading** — Trace the cord and branch relationships in [Michigan Medicine’s shoulder and brachial plexus objectives](https://sites.google.com/a/umich.edu/bluelink/curricula/m1-foundational-anatomy/sequence-7-neuroanatomy/shoulder-brachial-plexus-arm-2021/shoulder-brachial-plexus-arm-2021-written-learning-objectives). Compare the tendons in [Texas Tech’s forearm and wrist guide](https://anatomy.ttuhscep.edu/musculoskeletal_system/forearm_ans.html) with the [American Academy of Family Physicians discussion of sensory sparing](https://www.aafp.org/pubs/afp/issues/2016/1215/p993.html). Explain why compression at the wrist can spare sensation over the base of the thumb. The complete plexus and every cutaneous territory need separate study.

## 04 · [Hip to foot](https://anatomystudio.org/?course=1&track=all&block=lower-limb)

[Hip stability and the thigh](https://anatomystudio.org/?practical=hip-thigh) · [Lumbosacral plexus and lower limb nerves](https://anatomystudio.org/?practical=lower-limb-nerves) · [Knee ligaments, menisci and instability](https://anatomystudio.org/?practical=male-knee-stability) · [Knee restraints and injury patterns](https://anatomystudio.org/?practical=knee-stability) · [Leg compartments, ankle mortise and pulses](https://anatomystudio.org/?practical=leg-ankle-foot) · [Hip mechanics and gait deficits](https://anatomystudio.org/?practical=hip-gait) · [Thigh compartments and nerve lesions](https://anatomystudio.org/?practical=thigh-compartments) · [Foot drop localization](https://anatomystudio.org/?practical=foot-drop) · [Ankle loading and tendon rupture](https://anatomystudio.org/?practical=ankle-load)

**On the model** — Predict which side of the pelvis drops during single-leg stance, then follow muscles across the hip and knee. The female knee lab adds the meniscus, collateral restraints and the directions of tibial translation checked by the cruciate ligaments.

**Use the reading** — Pair [Texas Tech’s gluteal muscle and nerve relationships](https://anatomy.ttuhscep.edu/musculoskeletal_system/gluteal_ans.html) with [its lower-limb nerve tables](https://anatomy.ttuhscep.edu/anatomytables/nerves_lowerlimb.html). Then use [MedlinePlus on common fibular nerve dysfunction](https://medlineplus.gov/ency/article/000791.htm) to account for foot drop. The foot example extends the lesson through nerve function. There is no dedicated ankle or gait laboratory.

## 05 · [Lungs, heart and circulation](https://anatomystudio.org/?course=1&track=all&block=thorax)

Search by side and segment number in Explore. For example, `RS6` or `right S6` finds the superior segment of the right lower lobe. The male reference offers both the fitted surface and a group of branches from another donor. For left S2, the source separates the vessels from the bronchial tree, so each has its own result. The female reference offers the surface. The label identifies the lobe, segment and result type.

Both references separate the left apical and posterior surfaces and the left medial and anterior basal surfaces. Searches for `LS1+2` and `LS7+8` therefore return the corresponding pairs. Numbering follows [Terminologia Anatomica, respiratory system](https://anatomy.elpaso.ttuhsc.edu/AnatomicalTerminology/TA2.pdf#page=75). See also [the paired segment convention, table 1](https://pmc.ncbi.nlm.nih.gov/articles/PMC10157950/).

[Trachea and bronchial branching](https://anatomystudio.org/?practical=bronchial-tree) · [Lung lobes, fissures and bronchopulmonary segments](https://anatomystudio.org/?practical=male-lung-lobes) · [Cardiac inflow and outflow](https://anatomystudio.org/?practical=cardiac-flow) · [Coronary branches and dominance](https://anatomystudio.org/?practical=male-coronary-circulation) · [Coronary circulation and ischemic territories](https://anatomystudio.org/?practical=coronary-circulation) · [Lobes, fissures and lung roots](https://anatomystudio.org/?practical=lung-roots) · [Diaphragmatic hiatuses and posterior mediastinum](https://anatomystudio.org/?practical=posterior-mediastinum) · [Mediastinal nerve injury](https://anatomystudio.org/?practical=mediastinal-nerve-routes) · [Caval obstruction and azygos collaterals](https://anatomystudio.org/?practical=azygos-collaterals) · [Arch branches and cerebral inflow](https://anatomystudio.org/?practical=aortic-arch-branches)

**On the model** — Trace the trachea through successive bronchial branches, then follow inflow and outflow through the heart. The female lung lab adds the lobes and hilar relationships. In Explore, both models have lung surfaces. The male bronchial lab isolates the native branches for clarity. See the [fitted organ notes](organ-sources.md) before comparing donor anatomy.

**Use the reading** — Compare [Michigan Medicine’s ventilation pathway](https://sites.google.com/a/umich.edu/bluelink/curricula/m1-foundational-anatomy/sequence-2-cardiology/pulmonary-anatomy-pleura-lungs-posterior-mediastinum/lungs-and-ventilation-pathway-written-learning-objectives) with [NHLBI’s blood-flow sequence](https://www.nhlbi.nih.gov/health/heart/blood-flow). Follow the path from one pulmonary capillary to the left ventricle. Use [Texas Tech’s thoracic lymphatic tables](https://anatomy.ttuhscep.edu/anatomytables/lymph_thorax.html) to distinguish hilar nodes from vascular structures. Gas exchange, pressure curves and lymph drainage require additional diagrams and physiology.

## 06 · [Gut, liver and kidneys](https://anatomystudio.org/?course=1&track=all&block=abdomen)

[Abdominal wall, inguinal canal and peritoneum](https://anatomystudio.org/?practical=inguinal-abdominal-wall) · [Pancreas and the portal confluence](https://anatomystudio.org/?practical=pancreatic-relations) · [Colonic blood supply and border zones](https://anatomystudio.org/?practical=mesenteric-supply) · [Abdominal aorta, kidneys and retroperitoneal relations](https://anatomystudio.org/?practical=retroperitoneum-aorta) · [From papilla to renal pelvis](https://anatomystudio.org/?practical=renal-drainage) · [Portal flow and collateral circulation](https://anatomystudio.org/?practical=portal-return) · [Biliary obstruction and pancreatic drainage](https://anatomystudio.org/?practical=biliary-obstruction) · [Gut territories and watershed injury](https://anatomystudio.org/?practical=gut-territories) · [Right renal hilum and urinary obstruction](https://anatomystudio.org/?practical=renal-hilum)

**On the model** — Locate the pancreas behind the stomach, then trace the portal confluence. The female bowel lab adds colonic arterial territories and potential border zones. The kidney lab follows one pyramid into the collecting system and down to the ureter.

**Use the reading** — Compare the [Michigan Medicine pancreas objectives](https://sites.google.com/a/umich.edu/bluelink/curricula/m1-foundational-anatomy/sequence-5-gastrointestinal/duodenum-pancreas-and-abdominal-aorta/s10-learning-objectives) with [Texas Tech’s abdominal arteries](https://anatomy.ttuhscep.edu/anatomytables/arteries_abdomen.html) and [OpenStax kidney anatomy](https://openstax.org/books/anatomy-and-physiology-2e/pages/25-3-gross-anatomy-of-the-kidney). Explain how venous drainage, digestive secretions and urine follow three different paths. Nephron transport, liver histology and hormonal feedback require separate study.

## 07 · [Pelvis and perineum](https://anatomystudio.org/?course=1&track=all&block=pelvis)

[Bladder, prostate and seminal tract](https://anatomystudio.org/?practical=male-pelvic-organs) · [Pelvic spaces and the adnexa](https://anatomystudio.org/?practical=pelvic-relations) · [Sperm transport and accessory secretions](https://anatomystudio.org/?practical=seminal-pathway) · [Pelvic support and continence](https://anatomystudio.org/?practical=pelvic-floor)

**On the model** — Trace the male bladder outlet and the relationship of the ductus deferens to the ureter. Reuse the bladder and rectum as landmarks on the female reference to orient the uterus, ovaries and uterine tubes.

**Use the reading** — Use [Michigan Medicine’s pelvic cavity objectives](https://sites.google.com/a/umich.edu/bluelink/curricula/m1-foundational-anatomy/sequence-5-gastrointestinal/pelvic-cavity/learning-objectives) and [Texas Tech’s pelvic floor tables](https://anatomy.ttuhscep.edu/anatomytables/muscles_pelvis_perineum.html) to reconstruct the floor supporting these organs. Compare the [seminal tract](https://anatomy.ttuhscep.edu/schemes/malerepro_ans.html) with the [urinary tract](https://anatomy.ttuhscep.edu/schemes/urinary_tables.html). The labs use neighboring organs to infer peritoneal pouches. They do not display every fascial plane, autonomic pathway or perineal muscle.

## 08 · [Head, neck and brain](https://anatomystudio.org/?course=1&track=all&block=head-neck)

[Larynx and anterior neck](https://anatomystudio.org/?practical=larynx-neck) · [Thyroid, carotid sheath and anterior neck](https://anatomystudio.org/?practical=thyroid-neck) · [Ventricles and CSF flow](https://anatomystudio.org/?practical=csf-pathways) · [Circle of Willis and stroke territories](https://anatomystudio.org/?practical=cerebral-arteries) · [Left orbit and gaze palsies](https://anatomystudio.org/?practical=male-orbital-motility) · [Eye movements and cranial nerves](https://anatomystudio.org/?practical=orbital-motility) · [Brainstem, skull base and cranial nerves](https://anatomystudio.org/?practical=cranial-nerves-brainstem) · [Dural venous drainage](https://anatomystudio.org/?practical=dural-drainage) · [Cavernous sinus and ocular deficits](https://anatomystudio.org/?practical=cavernous-sinus) · [Optical media and visual loss](https://anatomystudio.org/?practical=visual-media)

**On the model** — Reconstruct the laryngeal framework, then trace cerebrospinal fluid through the ventricular spaces. Compare left orbital gaze palsies in the male lab with right eye movements in the female lab.

**Use the reading** — Link [UAMS cranial nerve anatomy](https://medicine.uams.edu/neuroscience/education/medical-school-courses/human-structure-module/anatomy-tables/nerve-tables/nerves-of-the-head-and-neck/) to the aortic arch from Block 05. Compare a blockage of one interventricular foramen with aqueductal obstruction in [UTHealth Houston’s ventricular system lab](https://nba.uth.tmc.edu/neuroanatomy/L4/Lab04p01_index.html). For eye movements, work through [the University of Utah motility examples](https://morancore.utah.edu/basic-ophthalmology-review/the-motility-exam/). Brainstem nuclei, long tracts and a full cranial nerve examination extend beyond these demonstrations.

## Check what transfers

Try the [course quiz](https://anatomystudio.org/?practical=mixed&quiz=1&track=all) after a break. For any missed question, write down the landmark that would distinguish the correct answer from your choice. Return to the relevant lab, rotate the model and make the distinction again. A score measures this question set only.

For a different view of the same anatomy, use [Michigan Medicine’s practice practicals](https://sites.google.com/a/umich.edu/bluelink/resources/practice-practicals). These external resources may include real donor images. For microscopic structure use [Michigan Histology](https://histology.medicine.umich.edu/). For development start with [OpenStax on embryonic development](https://openstax.org/books/anatomy-and-physiology-2e/pages/28-2-embryonic-development). For additional nervous system anatomy use [UTHealth Houston’s Neuroanatomy Online](https://nba.uth.tmc.edu/neuroanatomy/).

## Thorax comparison

Use [male 3D diagrams](male-guides.md) to compare the left and right recurrent laryngeal nerve routes or trace lymphatic drainage. These illustrations are optional and are excluded from practicals.

Open the female thorax and advance from the breast through the rib cage and lungs to the great vessels. Trace the two brachiocephalic veins toward the superior vena cava. The diaphragm and cartilage are inferred surfaces. Pectoral and intercostal muscles remain absent on this reference.

## Verification and model limits

The [block definitions](../app/course-content.ts) contain the reading links. Each of the [practicals](../app/practicals.ts) appears in exactly one block in the [course sequence](../app/curriculum.ts). The mapping identifies source support and model coverage. It does not establish faculty review or medical school credit.

The two body references have different coverage and poses. Use the [source and adaptation record](../public/ATTRIBUTION.md) when interpreting a fitted structure. The separate [BoneHub dataset](https://huggingface.co/datasets/BoneHub/visible-human-3d-models/blob/main/README.md) has incomplete elbow coverage, grouped phalanges and no costal cartilage. The course covers selected regional anatomy. Cadaveric dissection, clinical imaging, normal variation, histology, embryology and comprehensive organ physiology require additional instruction.
