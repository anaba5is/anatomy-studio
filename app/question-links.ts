import { applied } from './lessons/applied.ts';

// One-based review steps in the original question order. Use the source
// question index for retries and mixed rounds, never the displayed ordinal.
// Model reviews show a valid target. Renal step 4 isolates one collecting
// branch and highlights an example of the ten acceptable minor calyces.
export const reviewMap: Record<string, number[]> = {
  // Undergraduate labs that share only their picture with a preclinical lab.
  'ug-knee-joint': [2, 3, 4, 5, 5],
  'ug-coronary': [1, 2, 5, 1, 5],
  'ug-liver-biliary': [1, 2, 3, 4, 5],
  'ug-male-reproductive': [1, 2, 3, 4, 5],
  'ug-autonomic': [2, 2, 3, 4, 5],
  'ug-deep-brain': [1, 2, 3, 2, 4],
  'ug-lungs-pleura': [2, 3, 3, 5, 1],
  'ug-intestines': [1, 2, 3, 3, 5],
  'ug-hormone-chain': [1, 2, 3, 5, 5],
  'ug-lymph-node': [2, 2, 3, 4, 5],
  'ug-urinary-tract': [3, 1, 3, 4, 5],
  ...Object.fromEntries(applied.map(lab=>[lab.id,[1,2,3,4,5]])),
  'body-directions': [3, 3, 5, 4, 6],
  'skull': [2, 5, 3, 4, 4],
  'digestive-tour': [2, 2, 3, 4, 5],
  'brain-regions': [3, 2, 3, 4, 5],
  'arm-network': [2, 4, 5, 1, 2],
  'body-systems': [4, 1, 2, 3, 3],
  'body-regions': [3, 3, 4, 4, 5],
  planes: [1, 2, 4, 4, 5],
  cavities: [3, 2, 4, 2, 3],
  'belly-map': [2, 2, 4, 2, 5],
  skeleton: [1, 3, 3, 4, 4],
  joints: [2, 4, 3, 3, 6],
  muscles: [2, 1, 3, 5, 4],
  eye: [1, 2, 2, 3, 5],
  glands: [2, 1, 3, 4, 1],
  arteries: [1, 1, 3, 4, 5],
  veins: [1, 3, 5, 4, 4],
  lymph: [3, 1, 5, 4, 3],
  breathing: [2, 1, 3, 4, 2],
  mouth: [2, 1, 3, 4, 5],
  forearm: [4, 1, 5, 3, 4],
  stomach: [2, 3, 4, 5, 5],
  back: [1, 4, 2, 3, 4],
  'spinal-cord': [1, 5, 3, 4, 5],
  'lower-leg': [1, 4, 2, 5, 5],
  'belly-wall': [1, 4, 3, 2, 5],
  'head-nerves': [2, 4, 3, 5, 5],
  'thoracic-map': [2, 4, 3, 2, 5],
  'pericardium-pleural-spaces': [1, 4, 5, 3, 4],
  'spinal-column': [2, 2, 5, 3, 1],
  'back-muscles-spinal-cord': [1, 2, 4, 4, 5],
  'rotator-cuff': [3, 4, 5, 4, 4],
  'brachial-plexus-nerves': [1, 3, 2, 1, 3],
  'forearm-elbow': [2, 4, 4, 3, 5],
  'wrist-hand': [2, 3, 4, 3, 5],
  'hip-thigh': [1, 2, 4, 3, 5],
  'lower-limb-nerves': [3, 2, 5, 1, 5],
  'male-knee-stability': [2, 3, 4, 5, 5],
  'knee-stability': [4, 5, 2, 3, 2],
  'leg-ankle-foot': [1, 4, 4, 3, 2],
  'bronchial-tree': [1, 2, 3, 3, 4],
  'male-lung-lobes': [2, 3, 5, 4, 2],
  'cardiac-flow': [1, 2, 4, 4, 5],
  'male-coronary-circulation': [2, 4, 5, 3, 4],
  'male-orbital-motility': [2, 4, 3, 4, 5],
  'coronary-circulation': [1, 2, 5, 4, 4],
  'lung-roots': [2, 3, 4, 5, 1],
  'posterior-mediastinum': [2, 4, 5, 3, 2],
  'inguinal-abdominal-wall': [1, 2, 5, 4, 3],
  'pancreatic-relations': [2, 5, 2, 4, 5],
  'mesenteric-supply': [1, 3, 3, 4, 5],
  'retroperitoneum-aorta': [1, 3, 5, 3, 4],
  'renal-drainage': [2, 2, 4, 5, 5],
  'pelvic-relations': [2, 1, 3, 4, 5],
  'male-pelvic-organs': [2, 4, 1, 3, 2],
  'csf-pathways': [1, 3, 5, 4, 5],
  'cerebral-arteries': [3, 2, 4, 4, 5],
  'orbital-motility': [2, 3, 4, 5, 4],
  'larynx-neck': [3, 1, 2, 4, 5],
  'thyroid-neck': [1, 2, 3, 4, 4],
  'cranial-nerves-brainstem': [2, 3, 5, 3, 4],
};

// Each prompt draws on the corresponding lab and its linked course reading.
export const connections: Record<string, string> = {
  ...Object.fromEntries(applied.map(lab=>[lab.id,lab.summary])),
  'thoracic-map':
    'In a right pneumothorax, trace a path from a rib to the lung surface and infer where air separates the two pleural layers.',
  'pericardium-pleural-spaces':
    'Where does pleural fluid collect in an upright patient? Compare this recess with the pericardial cavity and explain why a rapid pericardial effusion can impair cardiac filling.',
  'spinal-column':
    'On a scan showing loss of disc height, compare adjacent intervertebral foramina to explain how an exiting nerve can lose space.',
  'back-muscles-spinal-cord':
    'Use the iliac crests to estimate the lumbar level. Which nerve root would a typical posterolateral disc herniation affect at L4–L5, and how would that differ at L5–S1?',
  'rotator-cuff':
    'After a fracture at the surgical neck of the humerus, use the axillary nerve’s course to predict which shoulder movements could weaken together.',
  'brachial-plexus-nerves':
    'Compare a surgical neck fracture with a midshaft humeral spiral groove fracture to separate axillary nerve deltoid weakness from radial nerve wrist drop.',
  'forearm-elbow':
    'Compare the insertions of biceps brachii on the radius and brachialis on the ulna to explain why a distal biceps rupture weakens supination more than flexion.',
  'wrist-hand':
    'If the index fingertip and the skin over the thumb base are both numb, explain why compression may lie proximal to the carpal tunnel.',
  'hip-thigh':
    'When the right side of the pelvis drops as the left foot bears weight, identify the muscles that normally keep the pelvis level.',
  'lower-limb-nerves':
    'Contrast a posterior hip dislocation compressing the sciatic nerve with a fibular neck fracture compressing the common fibular nerve to explain which ankle movements remain intact.',
  'male-knee-stability':
    'Contrast a valgus blow stressing the deep MCL and medial meniscus with a varus blow stressing the LCL beside the common fibular nerve to predict which joint line opens and which distal deficit can follow.',
  'knee-stability':
    'If a direct blow drives the upper tibia backward, trace the ligament that normally resists that shift from its tibial attachment to the femur.',
  'leg-ankle-foot':
    'Trace the common fibular nerve around the fibular neck into its deep and superficial branches to explain why a single injury causes both foot drop and lost eversion.',
  'bronchial-tree':
    'Move an imagined mucus plug from a segmental bronchus to its parent lobar bronchus and predict which additional territories lose their direct air supply.',
  'male-lung-lobes':
    'Compare the horizontal and oblique fissures on the right with the single oblique fissure and lingula on the left to explain why right middle lobe and lingular consolidations obscure opposite heart borders.',
  'cardiac-flow':
    'Trace pressure backward from a narrowed mitral valve to the lung capillaries to explain why a person might become short of breath during exertion.',
  'male-coronary-circulation':
    'Follow the posterior interventricular branch to its origin, then predict which territories share that supply.',
  'male-orbital-motility':
    'Use the trochlea to orient the eye and predict which vertical movement reveals a fourth nerve lesion.',
  'coronary-circulation':
    'Compare right-dominant and left-dominant coronary trees to predict which proximal occlusion puts both the inferior wall and the AV node at risk.',
  'lung-roots':
    'On an isolated lung, use the cardiac notch and the projection below it to work out which side of the chest it occupied.',
  'posterior-mediastinum':
    'Trace venous blood from the lower body when the inferior vena cava is obstructed to explain how the azygos and hemiazygos veins restore return to the heart.',
  'inguinal-abdominal-wall':
    'Use the inferior epigastric vessels and the inguinal ligament to separate a direct inguinal hernia inside Hesselbach triangle from an indirect inguinal hernia entering the deep ring or a femoral hernia below the ligament.',
  'pancreatic-relations':
    'Compare equally sized masses in the pancreatic head and tail to explain which is more likely to obstruct bile flow and cause jaundice.',
  'mesenteric-supply':
    'Trace a route around a blocked colic branch, then explain why that route may offer less protection when blood flow falls in both mesenteric arteries.',
  'retroperitoneum-aorta':
    'Use the right-sided position of the inferior vena cava to explain why the left renal vein is vulnerable beneath the superior mesenteric artery and why varicoceles favor the left side.',
  'renal-drainage':
    'If a stone blocks one major calyx, trace the smaller cups that drain into it and predict which spaces could enlarge upstream.',
  'pelvic-relations':
    'Follow the ureter from the pelvic wall to the bladder to explain why surgery near the uterine artery can affect urine drainage.',
  'male-pelvic-organs':
    'Trace urine from the bladder neck through the prostate to explain how an enlarging gland can weaken the urinary stream.',
  'csf-pathways':
    'If only the left lateral ventricle is enlarged, explain why a blocked left interventricular foramen could spare the right lateral ventricle.',
  'cerebral-arteries':
    'Use the homunculus along the medial and lateral cerebral cortex to explain why an anterior cerebral artery stroke spares language and face strength.',
  'orbital-motility':
    'Compare looking down and in with looking down and out to distinguish superior oblique weakness from inferior rectus weakness.',
  'larynx-neck':
    'Trace the left recurrent laryngeal nerve from the aortic arch to the vocal folds to explain how a problem in the chest can cause hoarseness.',
  'thyroid-neck':
    'Follow the inferior thyroid artery behind the common carotid to the lower thyroid pole to explain why thyroidectomy puts both the recurrent laryngeal nerve and parathyroid glands at risk.',
  'cranial-nerves-brainstem':
    'Follow CN VII through the temporal bone and CN IX, X and XI through the jugular foramen to separate lower motor neuron Bell palsy from jugular foramen syndrome and hypoglossal tongue deviation.',
  // Undergraduate labs
  'body-directions':
    'A note says a cut is on the anterior side of the left forearm, just proximal to the wrist. Point to that spot on your own arm.',
  'ug-thoracic-map':
    'Air has leaked in around someone’s right lung. Starting at a rib and moving inward, which layers would you cross, and where would the air be?',
  'ug-spinal-column':
    'A scan shows that the disc between two vertebrae has become thin. What happens to the opening beside it, and why might a nerve feel it?',
  'ug-rotator-cuff':
    'Someone breaks the upper arm bone just below its head, at the surgical neck. The axillary nerve wraps around the bone right there. Which shoulder movements might become weak?',
  'ug-scapular-winging':
    'Two people have trouble with the right shoulder blade. One cannot push well. The other cannot shrug. Which nerve would you suspect in each?',
  'ug-body-systems':
    'You run up a flight of stairs. Name at least four systems that help, and say what each one does.',
  'ug-body-regions':
    'A report describes a bruise in the right femoral region and a cut in the left antebrachial region. Point to each on your own body.',
  'ug-planes':
    'You cut one apple in half from the stem down, and another straight across. Which cut leaves two matching halves? Which plane of your own body does the same?',
  'ug-cavities':
    'A needle passes through the chest wall to drain fluid from around the lung. Which layer does it cross, and which layer must it not touch?',
  'ug-belly-map':
    'Three patients have belly pain: one under the right ribs, one just below the breastbone, one near the right hip bone. Which organ would you suspect in each?',
  'ug-skeleton':
    'An X-ray shows a broken bone that is long, belongs to the appendicular skeleton and meets the hip. Which bone is it?',
  'ug-joints':
    'Design a robot arm that can throw a ball. Which type of joint would you use at the shoulder, the elbow and the base of the thumb?',
  'ug-muscles':
    'Watch someone climb a step. Which muscles straighten the hip and the knee, and which ones have to relax?',
  'ug-eye':
    'One person sees nothing with the left eye. Another sees with both eyes but sees two of everything. Which parts would you check in each?',
  'ug-glands':
    'A student is startled just before an exam, after skipping breakfast. Which glands respond, and what does each release?',
  'ug-arteries':
    'Trace a red blood cell from the left ventricle to the right thumb. Name each artery on the way.',
  'ug-veins':
    'A pill is swallowed and a drug is injected into an arm vein. Which one passes through the liver before it reaches the heart?',
  'ug-lymph':
    'A thorn in the left foot becomes infected. Which nodes swell first, and which organ checks the germs that reach the blood?',
  'ug-breathing':
    'Someone with weak belly muscles breathes well at rest but cannot cough hard. Which part of breathing depends on those muscles?',
  'ug-mouth':
    'After a stroke, someone coughs every time they drink. Which parts of a swallow might be failing, and where is the water going?',
  'ug-back':
    'Someone strains their back lifting a heavy box with straight legs. Which back muscles worked hardest, and why does holding the box close to the body help?',
  'ug-spinal-cord':
    'After a car crash, someone can shrug and bend the elbows but cannot move the fingers or legs. Roughly where is the cord injured, and how do you know?',
  'ug-stomach':
    'Someone takes a drug that blocks stomach acid. Which part of digestion slows down, and why does their heartburn improve?',
  'ug-forearm':
    'A nerve injury leaves someone with a hand that hangs down at the wrist. Which side of the forearm has lost its nerve, and why is the grip weak too?',
  'ug-arm-network':
    'Two people have a weak arm after an accident. One cannot lift the arm but has a firm grip. The other lifts it well but drops things. Where in the network would you look in each?',
  'ug-axillary-injury':
    'Someone wakes up after sleeping with one arm over the back of a chair. The hand hangs down at the wrist. Which nerve was squeezed, and where?',
  'ug-arm-pulses':
    'You can feel a strong pulse at the front of the elbow but none on the thumb side of the wrist. Between which two points would you look for a blockage?',
  'ug-wrist-hand':
    'Someone’s little finger tingles at night, but the thumb and index finger feel normal. Would you blame the carpal tunnel? Why or why not?',
  'ug-thigh-compartments':
    'After an injury, someone can bend the knee but cannot straighten it. Which part of the thigh, and which nerve, would you check first?',
  'ug-lower-leg':
    'A runner can walk on the heels but not on the toes. Which group of muscles, or which tendon, would you check?',
  'ug-foot-drop':
    'After weeks in a leg cast that was too tight near the knee, someone’s toes catch on the rug. Which nerve was pressed, and against which bone?',
  'ug-hip-thigh':
    'Someone lifts the right foot to take a step, and the right side of the pelvis sinks. Which hip has the weak muscles?',
  'ug-bronchial-tree':
    'A plug of mucus blocks one small branch. Now imagine it sitting one branch higher. How much more of the lung loses its air?',
  'ug-cardiac-flow':
    'The valve between the left atrium and left ventricle has become narrow. Follow the blood backward from there. Why might this person get short of breath climbing stairs?',
  'ug-belly-wall':
    'After belly surgery, a patient is told not to lift anything heavy for weeks. What happens inside the belly when you lift, and why does a healing wall need time?',
  'ug-digestive-tour':
    'Someone has had the gallbladder removed and feels fine after most meals, but not after fried food. What changed, and why does only that meal cause trouble?',
  'ug-pancreatic-relations':
    'Two people each have a lump of the same size in the pancreas, one in the head and one in the tail. Who is more likely to turn yellow, and why?',
  'ug-renal-drainage':
    'A stone blocks one major calyx. Which cups drain into it, and which parts of the kidney would swell?',
  'ug-pelvic-relations':
    'A surgeon is about to tie off the uterine artery during a hysterectomy. Which nearby tube must be found first, and what would happen if it were tied by mistake?',
  'ug-male-pelvic-organs':
    'As men get older, the prostate often grows. Follow urine out of the bladder. Why might the stream get weaker?',
  'ug-skull':
    'A cyclist without a helmet falls and hits the side of the head. They seem fine at first. Which spot would worry you most, and what might be happening inside?',
  'ug-brain-regions':
    'Someone wakes up with a weak left arm and numb skin on the same arm. Which side of the brain would you suspect, and which two neighboring ridges?',
  'ug-head-nerves':
    'Someone’s face is numb on the right, but the smile is even and the tongue points straight. Which nerve would you suspect, and which two are working?',
  'ug-csf-pathways':
    'A scan shows that only the left lateral ventricle is enlarged. Where could the blockage be, and why is the right side spared?',
  'ug-larynx-neck':
    'After neck surgery, a singer can speak and breathe normally but can no longer reach high notes. Which small muscle would you suspect, and which nerve?',
  'ug-knee-joint':
    'A player plants one foot and gets hit from the outside of the knee. Why can one blow injure the medial collateral ligament, medial meniscus and ACL together?',
  'ug-coronary':
    'A clot blocks the start of the left anterior descending artery. Which part of the heart wall loses oxygen, and why cannot blood inside the ventricle save it?',
  'ug-liver-biliary':
    'Compare a gallstone stuck in the cystic duct with one stuck in the common bile duct. Which one turns the skin yellow, and why?',
  'ug-male-reproductive':
    'Follow sperm from the testis to the tip of the penis, and explain what changes and what stays the same after a vasectomy.',
  'ug-autonomic':
    'You hear a loud bang while eating dinner. How do the sympathetic trunk and the vagus nerve shift blood flow, heart rate and stomach activity at the same time?',
  'ug-deep-brain':
    'A person can still move and speak after a small deep stroke, yet cannot form new memories or regulate body temperature. Which two deep brain structures would you suspect?',
  'ug-lungs-pleura':
    'An object falls down the windpipe and enters one main bronchus. Why does it land on the right side more often, and how many lobes does that lung have?',
  'ug-hormone-chain':
    'A blood test shows high TSH and low thyroid hormone. Which gland is failing, and why is the other one working so hard?',
  'ug-lymph-node':
    'A cut on your foot gets infected. Trace a germ from the skin to the first lymph nodes it meets, and say what happens there.',
  'ug-urinary-tract':
    'A stone leaves the kidney and gets stuck halfway down. Which parts above it swell, and where might the person feel pain?',
  'ug-intestines':
    'Compare a blockage at the end of the small intestine with one in the sigmoid colon. Which regions swell upstream in each case, and which main artery feeds each section?',
};
