import { hips, leftArm, leftHand, leftLeg, ribs, rightArm, rightHand, rightLeg, skull, spine, sternum } from './basics.ts';
import { across, choose, down, fj, lab, openstax, pair, range, tap, type Box } from './lab-kit.ts';
import { spoken } from './spoken.ts';

// The opening labs of the undergraduate track: the systems, the names of the
// regions, planes and symmetry, the cavities, and a map of the belly.
const rightFoot = [...fj(3360, 3385, 3308, 3364, 3370, 3373, 3377, 3351, 3353, 3355, 3357, 3359, 3310, 3319, 3320, 3321, 3324)];
const leftFoot = [...fj(3256, 3280, 3307, 3258, 3264, 3267, 3271, 3241, 3244, 3247, 3250, 3253, 3329, 3328, 3311, 3312, 3315)];
export const skeleton = [...new Set([...skull, ...spine, ...ribs, ...sternum, ...hips, ...rightArm, ...leftArm, ...rightHand, ...leftHand, ...rightLeg, ...leftLeg, ...rightFoot, ...leftFoot])];
export const legs = [...new Set([...rightLeg, ...leftLeg, ...hips, ...rightFoot, ...leftFoot])];
export const muscles = [...pair(1394, 1397, 1402, 1418, 1419, 1433, 1434, 1437, 1439, 1442, 1443, 1446, 1447, 1452, 1464, 1467, 1468, 1477, 1478, 1486, 1487, 1496, 1512, 1513, 1521, 1554), 'FJ1573', 'FJ1595'];
export const brain = [...range(1833, 1842), ...range(1744, 1747), ...range(1787, 1794), ...fj(1797, 1798, 1800, 1801, 1732, 1733, 1783, 1784, 1785, 1786, 1781, 1830, 1770, 1817, 1774, 1821, 1775, 1822, 1769, 1831)];
const nerves = ['brachial-plexus', 'median', 'ulnar', 'radial', 'femoral', 'sciatic', 'tibial', 'common-fibular'].flatMap((n) => [`ZA:nerve-${n}-r`, `ZA:nerve-${n}-l`]);
const thyroid = 'FIT:thyroid-male', pituitary = 'FJ1796', adrenals = fj(3129, 3130), pancreas = 'FJ2629', testes = fj(3138, 3142);
export const heart = fj(2428, 2438, 2439), aorta = fj(3413, 3411, 1931, 1932);
const arteries = [...aorta, ...fj(3417, 3483, 3564, 3479, 3579, 2216, 2268, 2219, 2271, 2242, 2294, 2258, 2310, 3464, 3565, 3466, 3567, 2074, 2143, 2086, 2170, 2087, 2172, 2065, 2130)];
const spleen = 'FJ2561', thymus = fj(3150, 3151);
const nodes = ['para-aortic', 'mesenteric', 'common-iliac', 'external-iliac-l', 'external-iliac-r', 'inguinal-l', 'inguinal-r'].map((n) => 'ZA:abd-lymph-' + n);
export const lungs = ['FIT:visceral-pleura-r', 'FIT:visceral-pleura-l'], trachea = 'FJ2541';
export const liver = fj(1858, 2409, 2816, 2818, 2819, 2820, 2821, 2822, 2823, 2824);
const esophagus = 'FJ2563', stomach = 'FJ2564', gallbladder = 'FJ2817';
const smallGut = [...range(2574, 2598), ...range(2600, 2628)], colon = fj(2566, 2572, 2567), rectum = 'FJ2571', appendix = 'FJ2565', duodenum = 'FJ2573';
export const kidneys = fj(3147, 3145), ureters = fj(3146, 3144), bladder = 'FJ3149';
const gut = [esophagus, stomach, ...liver, gallbladder, duodenum, ...smallGut, ...colon, rectum];
const control = [...brain, ...nerves, thyroid, pituitary, ...adrenals, pancreas, ...testes];
const transport = [...heart, ...arteries, spleen, ...thymus, ...nodes];
const exchange = [trachea, ...lungs, ...gut, ...kidneys, ...ureters, bladder];

export const bodySystems = lab('ug-body-systems', {
  title: 'The body in eleven systems', region: 'Foundations', minutes: 10,
  summary: 'Meet the organ systems one group at a time and learn the main job of each.',
  objectives: [
    'Put cell, tissue, organ and organ system in order of size.',
    'Name the eleven organ systems.',
    'Match each system to its main job.',
  ],
  notes: [
    { ids: ['FJ3200'], name: 'Skeletal system', facts: [['Parts', 'Bones, cartilage and ligaments.'], ['Job', 'Support, protection and movement.']] },
    { ids: ['FJ1464'], name: 'Muscular system', facts: [['Parts', 'Skeletal muscles and their tendons.'], ['Job', 'Movement and heat.']] },
    { ids: [brain[0]], name: 'Nervous system', facts: [['Parts', 'Brain, spinal cord and nerves.'], ['Job', 'Fast control.']] },
    { ids: [thyroid], name: 'Endocrine system', facts: [['Parts', 'Glands that release hormones.'], ['Job', 'Slower, longer control.']] },
    { ids: ['FJ2428'], name: 'Cardiovascular system', facts: [['Parts', 'Heart, blood and vessels.'], ['Job', 'Delivery and pickup.']] },
    { ids: [spleen], name: 'Lymphatic system', facts: [['Parts', 'Lymph vessels, nodes, spleen and thymus.'], ['Job', 'Returns fluid and fights infection.']] },
    { ids: [lungs[1]], name: 'Respiratory system', facts: [['Job', 'Brings in oxygen and removes carbon dioxide.']] },
    { ids: [stomach], name: 'Digestive system', facts: [['Job', 'Breaks down food and takes in nutrients.']] },
    { ids: [kidneys[0]], name: 'Urinary system', facts: [['Job', 'Filters blood and controls water and salt.']] },
    { ids: [bladder], name: 'Urinary bladder', facts: [['System', 'Urinary system.'], ['Job', 'Stores urine made by the kidneys until it leaves the body.']] },
  ],
  names: [
    { ids: ['FJ2428'], name: 'Heart', step: 3, hint: 'Find the pump of the cardiovascular system.', fact: 'The heart belongs to the cardiovascular system.' },
    { ids: [spleen], name: 'Spleen', step: 3, hint: 'Find the lymphatic organ high on the patient’s left side.', fact: 'The spleen filters blood and belongs to the lymphatic system.' },
    { ids: [thyroid], name: 'Thyroid gland', aliases: ['Thyroid'], step: 2, hint: 'Find the gland at the front of the neck.', fact: 'The thyroid belongs to the endocrine system.' },
    { ids: [bladder], name: 'Urinary bladder', aliases: ['Bladder'], step: 4, hint: 'Find the sac low in the pelvis that stores urine.', fact: 'The bladder belongs to the urinary system.' },
  ],
  steps: [
    {
      title: 'Hold the body up and move it', short: 'Support', only: [...skeleton, ...muscles], highlight: skeleton, target: 'Skeletal system', angle: 0,
      ...spoken(
        { text: 'Cells build tissues, tissues build organs, and organs that share a job make an organ system. The body has eleven of them.', labels: [['FJ3200', 'Skeletal system']] },
        { text: 'The skeletal system supports the body and protects soft organs. The muscular system pulls on the bones to move them.', labels: [['FJ1464', 'Muscular system'], ['FJ3200', 'Skeletal system']], highlight: muscles },
        { text: 'The pale outline is the skin. With hair, nails and glands, it forms the integumentary system, which covers and protects everything else.', labels: [['FJ3200', 'Skeletal system'], ['FJ1464', 'Muscular system']] },
      ),
      cue: 'Pinch the skin on your forearm, then bend your elbow. You just used at least three systems.',
    },
    {
      title: 'Keep it under control', short: 'Control', only: control, highlight: [...brain, ...nerves], target: 'Nervous system', angle: 0,
      ...spoken(
        { text: 'The nervous system is the brain, spinal cord and nerves. It sends fast signals and lets you sense, think and react.', labels: [[brain[0], 'Brain'], ['ZA:nerve-sciatic-r', 'Nerve']] },
        { text: 'The endocrine system works more slowly. Its glands release hormones into the blood, which carries them all over the body.', labels: [[thyroid, 'Thyroid gland'], [adrenals[0], 'Adrenal gland'], [pancreas, 'Pancreas']], highlight: [thyroid, pituitary, ...adrenals, pancreas, ...testes] },
      ),
      cue: 'Pull your hand from something hot and then notice your heart race. Nerves act first. Hormones keep it going.',
    },
    {
      title: 'Deliver and defend', short: 'Transport', only: transport, highlight: [...heart, ...arteries], target: 'Heart and arteries', angle: 0,
      ...spoken(
        { text: 'The cardiovascular system is the heart, blood and vessels. It carries oxygen and food to every part and picks up waste.', labels: [['FJ2428', 'Heart'], ['FJ1932', 'Artery']] },
        { text: 'The lymphatic system returns extra fluid to the blood and helps fight infection. The spleen, thymus and lymph nodes belong to it.', labels: [[spleen, 'Spleen'], [thymus[1], 'Thymus'], ['ZA:abd-lymph-inguinal-r', 'Lymph nodes']], highlight: [spleen, ...thymus, ...nodes] },
      ),
      cue: 'Lymph nodes lie under your jaw. They are usually too small and soft to notice, but they can swell when you are sick.',
    },
    {
      title: 'Take in and get rid', short: 'Exchange', only: exchange, highlight: [trachea, ...lungs], target: 'Respiratory system', angle: 0,
      ...spoken(
        { text: 'The respiratory system brings in oxygen and removes carbon dioxide.', labels: [[lungs[1], 'Lung'], [trachea, 'Trachea']] },
        { text: 'The digestive system breaks food down, takes in what the body can use and passes out the rest.', labels: [[stomach, 'Stomach'], [colon[0], 'Large intestine'], [liver[7], 'Liver']], highlight: gut },
        { text: 'The urinary system filters the blood. The kidneys make urine, and the bladder stores it.', labels: [[kidneys[0], 'Kidney'], [bladder, 'Bladder']], highlight: [...kidneys, ...ureters, bladder], angle: 180 },
      ),
      cue: 'Count the ways waste leaves the body: breath, urine, stool and sweat. Each uses a different system.',
    },
    {
      title: 'Make the next generation', short: 'Reproduction', only: [...hips, 'FJ3393', bladder, ...testes, ...fj(3135, 3136, 3137, 3139, 3140, 3141, 3143)], highlight: [...testes, ...fj(3135, 3136, 3137, 3139, 3140, 3141, 3143)], target: 'Male reproductive system', angle: 0,
      ...spoken(
        { text: 'The reproductive system makes sex cells. In males, the testes make sperm and testosterone.', labels: [[testes[1], 'Testis']] },
        { text: 'In females, the ovaries release eggs and make estrogen, and a pregnancy grows in the uterus. That system has its own lab.', labels: [[testes[1], 'Testis']] },
        { text: 'No system works alone. The testes, for example, belong to two: they make sperm, and they release a hormone.', labels: [[testes[1], 'Testis'], ['FJ3139', 'Prostate']] },
      ),
      cue: 'Name another organ that belongs to two systems. The pancreas is a good one to think about.',
    },
  ],
  questions: [
    tap('Select the organ that stores urine.', [bladder], 'Urinary bladder', 'The bladder belongs to the urinary system. The kidneys make the urine that it stores.', { only: [...kidneys, ...ureters, bladder, ...hips, 'FJ3393', stomach, spleen], focusBounds: [[-0.12, 0.84, -0.05], [0.12, 1.1, 0.05]] }),
    choose('Which list goes from smallest to largest?', ['Tissue, cell, organ, organ system', 'Cell, tissue, organ, organ system', 'Cell, organ, tissue, organ system', 'Organ system, organ, tissue, cell'], 1, 'Cells build tissues, tissues build organs, and organs work together as a system.', { only: exchange }),
    choose('Which system controls the body with hormones carried in the blood?', ['Nervous', 'Lymphatic', 'Endocrine', 'Urinary'], 2, 'Endocrine glands release hormones into the blood. Nerves send their own fast signals.', { only: control }),
    tap('Select the lymphatic organ high on the patient’s left side.', [spleen], 'Spleen', 'The spleen filters blood and helps fight infection. It sits under the left ribs.', { only: [...heart, spleen, ...thymus, stomach, ...kidneys, ...spine], focusBounds: [[-0.12, 1.0, -0.1], [0.12, 1.28, 0.1]], angle: 180 }),
    choose('After surgery that removed lymph nodes, a patient’s arm swells. What did those nodes and vessels normally do?', ['Return extra fluid to the blood', 'Pump blood into the arm', 'Carry oxygen to the arm tissues', 'Make red blood cells for the arm'], 0, 'Lymph vessels carry extra fluid from the tissues back to the blood. Without a clear path, it can collect.', { only: transport }),
  ],
  sources: [openstax('Structural organization of the human body', '1-2-structural-organization-of-the-human-body')],
});

const front = 0.13;
export const bodyRegions = lab('ug-body-regions', {
  title: 'Names for the parts of the body', region: 'Foundations', minutes: 10,
  summary: 'Learn the anatomical names for places you already know, from the forehead to the foot. Many later names are built from them.',
  objectives: [
    'Use the anatomical names for the main regions.',
    'Tell arm from forearm and thigh from leg.',
    'Work out where a muscle, nerve or artery is from its name.',
  ],
  notes: [
    { ids: ['FJ3368'], name: 'Arm', facts: [['Name', 'Brachium. The adjective is brachial.'], ['Runs', 'From the shoulder to the elbow only.']] },
    { ids: ['FJ3349'], name: 'Forearm', facts: [['Name', 'Antebrachium. The adjective is antebrachial.']] },
    { ids: ['FJ3365'], name: 'Thigh', facts: [['Adjective', 'Femoral.'], ['Runs', 'From the hip to the knee.']] },
    { ids: ['FJ3387'], name: 'Leg', facts: [['Adjective', 'Crural.'], ['Runs', 'From the knee to the ankle only.']] },
    { ids: ['FJ3381'], name: 'Kneecap', facts: [['Region', 'Patellar, at the front of the knee.'], ['Behind it', 'The popliteal region.']] },
    { ids: [...fj(3157, 3159, 3162, 3165, 3168)], name: 'Lumbar region', facts: [['Location', 'The lower back, between the ribs and the pelvis.'], ['Landmark', 'Five large lumbar vertebrae support the trunk here.']] },
  ],
  names: [
    { ids: ['FJ3368'], name: 'Brachial region', aliases: ['Brachial', 'Brachium', 'Arm'], step: 3, hint: 'Find the part between the shoulder and the elbow.', fact: 'The brachial artery runs through this region.' },
    { ids: ['FJ3365'], name: 'Femoral region', aliases: ['Femoral', 'Thigh'], step: 4, hint: 'Find the part between the hip and the knee.', fact: 'The femoral artery and nerve are named for this region.' },
    { ids: ['FJ3381'], name: 'Patellar region', aliases: ['Patellar', 'Kneecap', 'Patella'], step: 4, hint: 'Find the front of the knee.', fact: 'A tap just below the patella tests the knee reflex.' },
    { ids: [...fj(3157, 3159, 3162, 3165, 3168)], name: 'Lumbar region', aliases: ['Lumbar', 'Lower back', 'Loin'], step: 5, hint: 'Find the lower back, between the ribs and the pelvis.', fact: 'A lumbar puncture is done in this region.' },
  ],
  steps: [
    {
      title: 'Start at the head and neck', short: 'Head', only: skeleton, focusBounds: [[-0.13, 1.4, -0.1], [0.13, 1.74, 0.12]], highlight: skull, target: 'Head', angle: 20,
      ...spoken(
        { text: 'Anatomy has a name for each region. Cephalic means the head, and cervical means the neck.', labels: [['FJ3200', 'Cephalic (head)'], ['FJ3167', 'Cervical (neck)']] },
        { text: 'The face has its own set: frontal for the forehead, orbital for the eye, nasal for the nose, and mental for the chin.', labels: [['FJ3200', 'Frontal (forehead)'], ['@-0.03,1.595,0.07', 'Orbital (eye)'], ['FJ3289', 'Mental (chin)']] },
      ),
      cue: 'Touch each place on your own head as you say its name.',
    },
    {
      title: 'Work down the trunk', short: 'Trunk', only: skeleton, focusBounds: [[-0.2, 0.8, -0.1], [0.2, 1.45, 0.12]], highlight: [...ribs, ...sternum], target: 'Thorax', angle: 0,
      ...spoken(
        { text: 'The trunk has three parts: thoracic for the chest, abdominal for the belly, and pelvic for the area between the hip bones.', labels: [['FJ3178', 'Thoracic (chest)'], [`@0,1.06,${front}`, 'Abdominal (belly)'], ['@0,0.91,0.09', 'Pelvic']] },
        { text: 'Axillary means the armpit, and inguinal means the groin, the crease where the trunk meets the thigh.', labels: [['@-0.155,1.31,0.02', 'Axillary (armpit)'], ['@-0.07,0.9,0.08', 'Inguinal (groin)']], highlight: hips },
      ),
      cue: 'You now know where to find axillary and inguinal lymph nodes, just from their names.',
    },
    {
      title: 'Go down the arm', short: 'Arm', only: skeleton, focusBounds: [[-0.33, 0.68, -0.08], [-0.05, 1.46, 0.1]], highlight: ['FJ3368'], target: 'Brachial region', angle: 0,
      ...spoken(
        { text: 'In everyday speech, the arm is the whole limb. In anatomy, the arm, or brachial region, stops at the elbow.', labels: [['FJ3368', 'Brachial (arm)']] },
        { text: 'Next is the antebrachial region, the forearm. Ante means before. The front of the elbow, where blood is often drawn, is the antecubital region.', labels: [['FJ3349', 'Antebrachial (forearm)'], ['@-0.205,1.115,0.03', 'Antecubital']], highlight: fj(3349, 3391) },
        { text: 'Then come the carpal region, the wrist, and the palmar surface of the hand. The fingers are digits.', labels: [['FJ3361', 'Carpal (wrist)'], ['FJ3354', 'Palmar (palm)'], ['FJ3325', 'Digital (fingers)']], highlight: rightHand },
      ),
      cue: 'Biceps brachii is a muscle of the arm. Which part of its name tells you that?',
    },
    {
      title: 'Go down the leg', short: 'Leg', only: skeleton, focusBounds: [[-0.2, 0, -0.1], [0.05, 1.03, 0.15]], highlight: ['FJ3365'], target: 'Femoral region', angle: -20,
      ...spoken(
        { text: 'The femoral region is the thigh. In anatomy, the leg is only the part below the knee.', labels: [['FJ3365', 'Femoral (thigh)']] },
        { text: 'Patellar means the front of the knee. Crural means the leg, and tarsal means the ankle.', labels: [['FJ3381', 'Patellar (kneecap)'], ['FJ3387', 'Crural (leg)'], ['FJ3385', 'Tarsal (ankle)']], highlight: fj(3381, 3387, 3366) },
        { text: 'Pedal means the foot. The top of the foot is dorsal, and the sole is plantar.', labels: [['FJ3355', 'Pedal (foot)']], highlight: rightFoot },
      ),
      cue: 'Plantar fasciitis is a sore foot. From the name, which side of the foot hurts?',
    },
    {
      title: 'Turn around', short: 'Back', only: skeleton, highlight: spine, target: 'Back', angle: 180,
      ...spoken(
        { text: 'From behind, the lower back is the lumbar region. Below it is the sacral region, and the buttock is gluteal.', labels: [['FJ3162', 'Lumbar (lower back)'], ['FJ3393', 'Sacral'], ['@-0.08,0.92,-0.12', 'Gluteal (buttock)']] },
        { text: 'The back of the elbow is olecranal. The back of the knee is popliteal, the calf is sural, and the heel is calcaneal.', labels: [['@-0.08,0.46,-0.05', 'Popliteal'], ['@-0.09,0.32,-0.09', 'Sural (calf)'], ['FJ3360', 'Calcaneal (heel)']], highlight: [...rightLeg, 'FJ3360'] },
      ),
      cue: 'Bend your knee and feel the soft hollow behind it. That is the popliteal region.',
    },
  ],
  questions: [
    tap('Select the bone of the brachial region on the patient’s right.', ['FJ3368'], 'Right humerus', 'Brachial means the arm, from the shoulder to the elbow. Its only bone is the humerus.', { only: [...rightArm, ...leftArm, ...rightHand, ...leftHand, ...ribs, ...sternum], focusBounds: [[-0.22, 1.1, -0.1], [0.22, 1.42, 0.1]] }),
    choose('A nurse draws blood from the antecubital region. Where is the needle?', ['The back of the hand', 'The armpit', 'The side of the neck', 'The front of the elbow'], 3, 'Antecubital means in front of the elbow. Large veins run close to the skin there.', { only: skeleton }),
    choose('A patient has a cut in the crural region. Which part is hurt?', ['The thigh', 'The leg below the knee', 'The groin', 'The foot'], 1, 'Crural means the leg, which in anatomy runs only from the knee to the ankle.', { only: legs }),
    tap('Select the bone of the femoral region on the patient’s right.', ['FJ3365'], 'Right femur', 'Femoral means the thigh. The femur is its only bone.', { only: legs, focusBounds: [[-0.16, 0.33, -0.1], [0.16, 0.75, 0.1]] }),
    choose('The popliteal artery is named for its region. Where would you find it?', ['Behind the knee', 'In the armpit', 'At the wrist', 'In front of the ear'], 0, 'Popliteal means the hollow behind the knee.', { only: skeleton, angle: 180 }),
  ],
  sources: [openstax('Anatomical terminology', '1-6-anatomical-terminology')],
});

const midline: Box = [[0, 0, -0.18], [0, 1.76, 0.18]], coronal: Box = [[-0.34, 0, -0.01], [0.34, 1.76, -0.01]], transverse: Box = [[-0.3, 1.15, -0.2], [0.3, 1.15, 0.2]];
const trunkOrgans = [...lungs, ...heart, ...liver, stomach, spleen, ...kidneys];
const planeBody = [...skull, ...spine, ...ribs, ...sternum, ...hips, ...rightArm, ...leftArm, ...rightLeg, ...leftLeg];
export const planes = lab('ug-planes', {
  title: 'Planes, slices and symmetry', region: 'Foundations', minutes: 9,
  summary: 'Pass a sheet through the body in each direction, see which halves match, and learn to read a slice.',
  objectives: [
    'Name the plane that makes a given cut.',
    'Say which organs come in matching pairs and which do not.',
    'Explain why one tube can look round in one slice and long in another.',
  ],
  notes: [
    { ids: ['FJ1932'], name: 'Aorta', facts: [['Shape', 'A tube that runs down in front of the spine.'], ['In a transverse slice', 'It looks round.']] },
    { ids: ['FJ2428'], name: 'Heart', facts: [['Position', 'About two thirds of it lies left of the midline.']] },
    { ids: [kidneys[0]], name: 'Right kidney', facts: [['Position', 'Usually a little lower than the left.']] },
  ],
  names: [
    { ids: spine, name: 'Midsagittal plane', aliases: ['Midsagittal', 'Median plane', 'Median'], step: 1, prompt: 'Which plane is this?', at: '@0,1.5,0.18', sheets: [midline], hint: 'It passes exactly through the middle and leaves matching halves.', fact: 'The midsagittal, or median, plane leaves two matching halves.' },
    { ids: spine, name: 'Parasagittal plane', aliases: ['Parasagittal'], step: 1, prompt: 'Which plane is this?', at: '@-0.09,1.5,0.18', sheets: [[[-0.09, 0, -0.18], [-0.09, 1.76, 0.18]]], hint: 'It separates right from left, but it lies to one side of the middle.', fact: 'A parasagittal plane lies beside the middle, so its two parts do not match.' },
    { ids: spine, name: 'Coronal plane', aliases: ['Coronal', 'Frontal plane', 'Frontal'], step: 2, prompt: 'Which plane is this?', at: '@0.3,1.5,-0.01', sheets: [coronal], hint: 'It runs from side to side, like a hair band.', fact: 'A coronal plane separates front from back.' },
    { ids: spine, name: 'Transverse plane', aliases: ['Transverse', 'Horizontal plane', 'Axial plane', 'Axial'], step: 3, prompt: 'Which plane is this?', at: '@0.3,1.15,0.15', sheets: [transverse], hint: 'It goes straight across, like a belt.', fact: 'A transverse plane separates upper from lower. CT scans often use it.' },
  ],
  steps: [
    {
      title: 'Split right from left', short: 'Sagittal', only: planeBody, highlight: spine, target: 'Midline of the body', angle: 35, sheets: [midline],
      ...spoken(
        { text: 'A plane is an imaginary flat sheet. A sagittal plane runs from front to back and separates right from left.', labels: [['@0,1.5,0.18', 'Sagittal plane']] },
        { text: 'If it passes exactly through the middle, it is the midsagittal, or median, plane. Anywhere to the side, it is parasagittal.', labels: [['@0,1.5,0.18', 'Midsagittal'], ['@-0.09,1.5,0.18', 'Parasagittal']], sheets: [midline, [[-0.09, 0, -0.18], [-0.09, 1.76, 0.18]]] },
      ),
      cue: 'Hold your hand flat like a blade in front of your nose, thumb toward you. That is the midsagittal plane.',
    },
    {
      title: 'Split front from back', short: 'Coronal', only: planeBody, highlight: spine, target: 'Spine', angle: 60, sheets: [coronal],
      ...spoken(
        { text: 'A coronal plane, also called frontal, runs from side to side. It separates front from back.', labels: [['@0.3,1.5,-0.01', 'Coronal plane']] },
        { text: 'A hair band worn over the top of the head sits in this plane. The word coronal comes from crown.', labels: [['@0.3,1.5,-0.01', 'Coronal plane'], ['FJ3200', 'Front'], ['FJ3309', 'Back']], highlight: skull },
      ),
      cue: 'Run a finger from one ear, over the top of your head, to the other ear. You traced a coronal plane.',
    },
    {
      title: 'Split top from bottom', short: 'Transverse', only: planeBody, highlight: ribs, target: 'Rib cage', angle: 30, sheets: [transverse],
      ...spoken(
        { text: 'A transverse plane, also called horizontal, goes straight across. It separates upper from lower.', labels: [['@0.3,1.15,0.15', 'Transverse plane']] },
        { text: 'CT scans are often shown this way. You look up from the feet, so the patient’s right is on your left.', labels: [['@0.3,1.15,0.15', 'Transverse plane']] },
        { text: 'A cut at a slant is an oblique section. It can make a normal organ look stretched.', labels: [['@0.3,1.15,0.15', 'Transverse plane']] },
      ),
      cue: 'A belt lies in a transverse plane. So does a slice of a carrot cut straight across.',
    },
    {
      title: 'Look for symmetry', short: 'Symmetry', only: [...trunkOrgans, ...spine], highlight: [...lungs, ...kidneys], target: 'Paired organs', angle: 0, sheets: [[[0, 0.95, 0.12], [0, 1.5, 0.12]]],
      ...spoken(
        { text: 'From the outside, the right and left halves mirror each other. This is bilateral symmetry, and only the midsagittal plane shows it.', labels: [['@0,1.48,0.12', 'Midline']] },
        { text: 'Inside, some organs come in pairs, such as the lungs and kidneys. Even these are not exact copies.', labels: [[lungs[0], 'Right lung'], [lungs[1], 'Left lung']] },
        { text: 'Others break the pattern. The liver is mostly on the right. The stomach and spleen are on the left, and the heart leans left.', labels: [[liver[7], 'Liver'], [stomach, 'Stomach'], ['FJ2428', 'Heart']], highlight: [...liver, stomach, spleen, ...heart] },
      ),
      cue: 'Place your hand where you feel your heartbeat most. Is it exactly in the middle?',
    },
    {
      title: 'Read a slice', short: 'Slices', only: [...aorta, ...spine, ...kidneys], highlight: ['FJ1931', 'FJ1932'], target: 'Aorta', angle: 35, sheets: [[[-0.14, 1.12, -0.12], [0.14, 1.12, 0.12]]],
      ...spoken(
        { text: 'The aorta is a long tube. A transverse cut goes across it, so in the slice it looks like a circle.', labels: [['FJ1932', 'Aorta'], ['@0.14,1.12,0.1', 'Transverse cut']] },
        { text: 'A sagittal cut runs along it, so the same tube looks like a long stripe. The shape in a slice depends on the direction of the cut.', labels: [['FJ1932', 'Aorta'], ['@0.005,1.35,0.12', 'Sagittal cut']], sheets: [[[0.005, 0.95, -0.12], [0.005, 1.42, 0.12]]] },
      ),
      cue: 'Slice a banana across, then another one lengthwise. Compare the two cut faces.',
    },
  ],
  questions: [
    choose('A cut separates the body into two mirror-image halves. Which plane is it?', ['Transverse', 'Coronal', 'Midsagittal', 'Parasagittal'], 2, 'Only the midsagittal plane passes exactly through the middle and leaves matching halves.', { only: planeBody, angle: 30, sheets: [midline] }),
    choose('What does this sheet separate?', ['Front from back', 'Upper from lower', 'Right from left', 'Inside from outside'], 0, 'The sheet runs from side to side. It is a coronal plane, so it separates front from back.', { only: planeBody, angle: 60, sheets: [coronal] }),
    tap('Select the large organ that lies mostly on the patient’s right.', liver, 'Liver', 'The liver fills the upper right of the belly. It has no partner on the left.', { only: [...trunkOrgans, ...spine], focus: [...liver, stomach, spleen] }),
    tap('Select the organ on the far left that has no partner on the right.', [spleen], 'Spleen', 'The spleen sits under the left ribs. The kidneys and lungs come in pairs, but the spleen does not.', { only: [...lungs, spleen, ...kidneys, ...spine], focus: [spleen, ...kidneys] }),
    choose('In one CT slice, a blood vessel looks like a small circle. What does that tell you?', ['The slice ran along the vessel', 'The vessel is blocked', 'The slice cut the vessel at a slant', 'The slice cut across the vessel'], 3, 'A tube cut straight across looks round. Cut along its length, it would look like a stripe.', { only: [...aorta, ...spine, ...kidneys], angle: 35, sheets: [[[-0.14, 1.12, -0.12], [0.14, 1.12, 0.12]]] }),
  ],
  sources: [openstax('Anatomical terminology', '1-6-anatomical-terminology'), openstax('Medical imaging', '1-7-medical-imaging')],
});

const pericardium = 'FIT:fibrous-pericardium', diaphragm = 'FJ3131', omentum = 'ZA:abd-greater-omentum';
// The left ribs stand in for the chest wall, with the left lung out of the way.
const leftRibs = range(3225, 3236);
// A point on the parietal pleura mesh (ZA:pleura), against the left ribs.
const wallLining = '@0.112,1.324,0.005';
const chest = [...spine, ...lungs, pericardium, ...heart, trachea, esophagus, diaphragm];
const bellyOrgans = [stomach, ...liver, gallbladder, spleen, duodenum, ...smallGut, ...colon, rectum, appendix];
export const cavities = lab('ug-cavities', {
  title: 'Body cavities and their linings', region: 'Foundations', minutes: 10,
  summary: 'Find the spaces that hold the organs, then see how a thin double layer lets the heart, lungs and gut slide.',
  objectives: [
    'Name the main cavities and an organ in each.',
    'Say what separates the chest from the belly.',
    'Tell the parietal layer of a lining from the visceral layer.',
  ],
  notes: [
    { ids: [diaphragm], name: 'Diaphragm', facts: [['Separates', 'The thoracic cavity from the abdominopelvic cavity.']] },
    { ids: lungs, name: 'Visceral pleura', facts: [['Covers', 'The surface of the lung itself.'], ['Its partner', 'The parietal pleura, which lines the chest wall.']] },
    { ids: [pericardium], name: 'Pericardium', facts: [['Encloses', 'The heart and the roots of the great vessels.']] },
    { ids: [omentum], name: 'Greater omentum', facts: [['Is', 'A fold of peritoneum that hangs from the stomach like an apron.']] },
    { ids: [bladder], name: 'Urinary bladder', facts: [['Cavity', 'Pelvic cavity, between the hip bones.'], ['Neighbors', 'The rectum and most reproductive organs share this space.']] },
  ],
  names: [
    { ids: [diaphragm], name: 'Diaphragm', step: 3, hint: 'Find the dome of muscle between the chest and the belly.', fact: 'The diaphragm is the floor of the chest and the roof of the belly.' },
    { ids: [pericardium], name: 'Pericardium', aliases: ['Fibrous pericardium', 'Pericardial sac'], step: 2, hint: 'Find the sac around the heart.', fact: 'A little fluid inside the sac lets the heart beat without friction.' },
    { ids: [omentum], name: 'Greater omentum', aliases: ['Omentum'], step: 5, hint: 'Find the apron that hangs in front of the intestines.', fact: 'The greater omentum is a fold of peritoneum that stores fat.' },
    { ids: [bladder], name: 'Urinary bladder', aliases: ['Bladder'], step: 3, hint: 'Find the organ low in the pelvic cavity.', fact: 'The pelvic cavity also holds the rectum and most reproductive organs.' },
  ],
  steps: [
    {
      title: 'The space at the back', short: 'Dorsal', only: [...brain, ...spine], highlight: brain, target: 'Brain', angle: 70,
      ...spoken(
        { text: 'The cranial cavity is inside the skull and holds the brain. The skull is hidden here so that you can see it.', labels: [[brain[0], 'Brain (cranial cavity)']] },
        { text: 'The cranial cavity continues down through the vertebral canal, which holds the spinal cord. Together, they form the dorsal, or posterior, cavity.', labels: [['FJ3170', 'Vertebral canal'], [brain[0], 'Cranial cavity']], highlight: spine },
      ),
      cue: 'Run a finger down the bumps along your spine. The canal lies just in front of them.',
    },
    {
      title: 'The chest', short: 'Thoracic', only: chest, highlight: [pericardium], angle: 0,
      ...spoken(
        { text: 'The front of the body has a larger space, the ventral cavity. Its upper part is the thoracic cavity, inside the ribs.', labels: [[lungs[0], 'Right lung'], [lungs[1], 'Left lung'], [pericardium, 'Heart in its sac']] },
        { text: 'Each lung has its own pleural cavity. Between the lungs is the mediastinum, which holds the heart, trachea and esophagus.', labels: [[pericardium, 'Pericardium'], [trachea, 'Trachea']], highlight: [pericardium, trachea, esophagus] },
      ),
      cue: 'If one lung collapses, the other can keep working. Its pleural cavity is separate.',
    },
    {
      title: 'The belly and pelvis', short: 'Abdominopelvic', only: [diaphragm, ...bellyOrgans, bladder, ...hips, ...spine], highlight: [diaphragm], angle: 0, 
      ...spoken(
        { text: 'The diaphragm is a dome of muscle. It is the floor of the chest and the roof of the abdominopelvic cavity.', labels: [[diaphragm, 'Diaphragm']] },
        { text: 'No wall divides that lower space. The abdominal part holds the stomach, liver and most of the intestines.', labels: [[stomach, 'Stomach'], [liver[7], 'Liver']], highlight: [stomach, ...liver, gallbladder, spleen, ...smallGut, ...colon] },
        { text: 'The pelvic part sits between the hip bones. It holds the bladder, the rectum and most reproductive organs.', labels: [[bladder, 'Bladder'], ['FJ3152', 'Hip bone']], highlight: [bladder, rectum] },
      ),
      cue: 'Take a deep breath and watch your belly rise. The diaphragm moved down and pushed the organs below it.',
    },
    {
      title: 'Two layers that slide', short: 'Linings', only: [...spine, ...leftRibs, lungs[0], pericardium], highlight: [lungs[0]], target: 'Right lung in its pleura', angle: 0,
      ...spoken(
        { text: 'A thin double lining wraps the lungs, heart and many belly organs. It is called a serous membrane. The left lung is hidden so that you can see the chest wall.', labels: [[lungs[0], 'Right lung'], [pericardium, 'Heart in its sac']] },
        { text: 'The visceral layer clings to the organ. The parietal layer lines the wall. They are one sheet, folded back on itself.', labels: [[lungs[0], 'Visceral pleura (on the lung)'], [wallLining, 'Parietal pleura (chest wall)']] },
        { text: 'A little fluid between them lets the organ move without rubbing. If the pleura is inflamed, each breath can hurt.', labels: [[lungs[0], 'Visceral pleura (on the lung)'], [wallLining, 'Parietal pleura (chest wall)']] },
      ),
      cue: 'Rub two wet glass slides together, then try to pull them apart. The pleura works in much the same way.',
    },
    {
      title: 'The lining of the belly', short: 'Peritoneum', only: [...spine, ...hips, stomach, ...liver, ...kidneys, omentum], highlight: [omentum], angle: 0,
      ...spoken(
        { text: 'The serous membrane of the belly is the peritoneum. This fold of it, the greater omentum, hangs like an apron over the intestines, which are hidden here.', labels: [[omentum, 'Greater omentum']] },
        { text: 'The kidneys lie behind the peritoneum, against the back wall. That position is called retroperitoneal.', labels: [[kidneys[0], 'Right kidney'], [kidneys[1], 'Left kidney']], highlight: kidneys, angle: 180 },
      ),
      cue: 'A surgeon can reach a kidney through the back without opening the peritoneum. Look from behind to see why.',
    },
  ],
  questions: [
    tap('Select the muscle that separates the thoracic cavity from the abdominopelvic cavity.', [diaphragm], 'Diaphragm', 'The diaphragm is the floor of the chest and the roof of the belly.', { only: [...lungs, pericardium, diaphragm, trachea, ...spine], focus: [...lungs, diaphragm] }),
    choose('Which organ lies in the mediastinum?', ['The liver', 'The heart', 'The right lung', 'The bladder'], 1, 'The mediastinum is the space between the lungs. It holds the heart, trachea and esophagus. Each lung has its own cavity.', { only: chest }),
    choose('Which layer clings to the surface of the lung?', ['Parietal pleura', 'Peritoneum', 'Visceral pleura', 'Pericardium'], 2, 'Visceral means belonging to the organ. The parietal layer lines the wall.', { only: [...spine, ...lungs, pericardium] }),
    choose('A knife wound lets air into the right pleural cavity, and that lung collapses. Why can the left lung still work?', ['Its pleural cavity is separate', 'It has no pleura', 'It sits below the diaphragm', 'It is held open by the heart'], 0, 'The mediastinum separates the two pleural cavities, so air on one side does not enter the other.', { only: chest }),
    tap('Select the organ in the pelvic cavity that stores urine.', [bladder], 'Urinary bladder', 'The bladder sits low, between the hip bones, in the pelvic part of the abdominopelvic cavity.', { only: [stomach, ...liver, ...kidneys, bladder, rectum, ...hips, ...spine], focus: [...hips, bladder] }),
  ],
  sources: [openstax('Anatomical terminology', '1-6-anatomical-terminology')],
});

const navel = 1.052, ribLine = 1.098, hipLine = 1.012, side = 0.072;
const cross: Box[] = [across(navel, 0.14, front), down(0, 0.88, 1.24, front)];
const grid: Box[] = [across(ribLine, 0.14, front), across(hipLine, 0.14, front), down(-side, 0.88, 1.24, front), down(side, 0.88, 1.24, front)];
const map = [...spine, ...hips, ...ribs, ...sternum, ...bellyOrgans, ...kidneys, bladder];
const softMap = map.filter((id) => !ribs.includes(id) && !sternum.includes(id));
const at = (x: number, y: number) => `@${x},${y},${front}`;
const bellyBox: Box = [[-0.17, 0.84, -0.1], [0.17, 1.27, 0.13]];
export const bellyMap = lab('ug-belly-map', {
  title: 'A map of the belly', region: 'Foundations', minutes: 10,
  summary: 'Divide the belly into four quadrants and nine regions, then use the map to guess which organ hurts.',
  objectives: [
    'Name the four quadrants and an organ in each.',
    'Name the nine regions and the lines between them.',
    'Use the place of a pain to suggest an organ.',
  ],
  notes: [
    { ids: liver, name: 'Liver', facts: [['Quadrant', 'Mostly right upper.']] },
    { ids: [stomach], name: 'Stomach', facts: [['Quadrant', 'Left upper.'], ['Regions', 'Epigastric and left hypochondriac.']] },
    { ids: [appendix], name: 'Appendix', facts: [['Quadrant', 'Right lower.'], ['Region', 'Usually right iliac.']] },
    { ids: ['FJ2567'], name: 'Descending and sigmoid colon', facts: [['Quadrant', 'Left upper, then left lower.']] },
    { ids: [bladder], name: 'Bladder', facts: [['Region', 'Hypogastric, when it is full.']] },
  ],
  names: [
    { ids: liver, name: 'Liver', step: 2, hint: 'Find the largest organ in the right upper quadrant.', fact: 'Pain from the gallbladder is also felt in this quadrant.' },
    { ids: [stomach], name: 'Stomach', step: 2, hint: 'Find the organ in the left upper quadrant that receives food.', fact: 'The spleen sits just behind it, in the same quadrant.' },
    { ids: [appendix], name: 'Appendix', step: 3, hint: 'Find the thin tube in the right lower quadrant.', fact: 'Appendicitis usually ends up hurting most in this quadrant.' },
    { ids: [bladder], name: 'Urinary bladder', aliases: ['Bladder'], step: 5, hint: 'Find the organ low in the middle, behind the pubic bones.', fact: 'A full bladder rises into the hypogastric region.' },
  ],
  steps: [
    {
      title: 'Draw a cross', short: 'Quadrants', only: map, focusBounds: bellyBox, highlight: [...liver, stomach], target: 'Upper belly organs', angle: 0, sheets: cross,
      ...spoken(
        { text: 'Two lines through the navel divide the belly into four quadrants. Right and left belong to the patient.', labels: [[at(-0.12, 1.13), 'Right upper'], [at(0.12, 1.13), 'Left upper'], [at(-0.12, 0.98), 'Right lower'], [at(0.12, 0.98), 'Left lower']] },
        { text: 'Hospital staff use this map every day. They often write only the initials, such as RLQ for right lower quadrant.', labels: [[at(-0.12, 1.13), 'RUQ'], [at(0.12, 1.13), 'LUQ'], [at(-0.12, 0.98), 'RLQ'], [at(0.12, 0.98), 'LLQ']] },
      ),
      cue: 'Put a finger on your navel and sweep out the four quadrants on your own belly.',
    },
    {
      title: 'Look in the upper two', short: 'Upper', only: softMap, focusBounds: bellyBox, highlight: [...liver, gallbladder], target: 'Liver and gallbladder', angle: 0, sheets: cross,
      ...spoken(
        { text: 'With the ribs hidden, the right upper quadrant shows most of the liver, with the gallbladder beneath it.', labels: [[liver[7], 'Liver'], [gallbladder, 'Gallbladder']] },
        { text: 'The left upper quadrant holds the stomach and the spleen. The ribs cover much of both sides.', labels: [[stomach, 'Stomach'], [spleen, 'Spleen']], highlight: [stomach, spleen], angle: 25 },
      ),
      cue: 'Slide your fingers under your right ribs. A sore gallbladder hurts about there.',
    },
    {
      title: 'Look in the lower two', short: 'Lower', only: [...spine, ...hips, ...colon, rectum, appendix, bladder], focusBounds: bellyBox, highlight: [appendix, 'FJ2566'], target: 'Start of the large intestine', angle: 0, sheets: cross,
      ...spoken(
        { text: 'The small intestine is hidden here. The right lower quadrant holds the start of the large intestine and the appendix.', labels: [['FJ2566', 'Ascending colon'], [appendix, 'Appendix']] },
        { text: 'The left lower quadrant holds the last bends of the colon, called the sigmoid colon, on the way to the rectum.', labels: [['@0.055,0.937,0.042', 'Sigmoid colon']], highlight: ['FJ2567'] },
      ),
      cue: 'Find the front corner of your right hip bone. The appendix usually lies between it and your navel.',
    },
    {
      title: 'Draw a grid', short: 'Nine regions', only: map, focusBounds: bellyBox, highlight: hips, target: 'Hip bones', angle: 0, sheets: grid,
      ...spoken(
        { text: 'For more detail, draw four lines. Two run down from the middle of each collarbone, one crosses below the ribs, and one crosses at the hip bones.', labels: [[at(-side, 1.22), 'Mid-collarbone line'], [at(0.13, ribLine), 'Below the ribs'], [at(0.13, hipLine), 'At the hip bones']] },
        { text: 'The middle column has the epigastric region on top, the umbilical region around the navel, and the hypogastric region at the bottom.', labels: [[at(0, 1.15), 'Epigastric'], [at(0, 1.055), 'Umbilical'], [at(0, 0.95), 'Hypogastric']] },
        { text: 'Each side has three more: hypochondriac under the ribs, lumbar at the waist, and iliac, also called inguinal, by the hip bone.', labels: [[at(-0.11, 1.15), 'Hypochondriac'], [at(-0.11, 1.055), 'Lumbar'], [at(-0.11, 0.97), 'Iliac']] },
      ),
      cue: 'Gastric means stomach. Epi means above and hypo means below. Now the middle column names itself.',
    },
    {
      title: 'Use the map', short: 'Pain', only: softMap.filter((id) => !smallGut.includes(id)), focusBounds: bellyBox, highlight: [stomach, duodenum], target: 'Stomach and duodenum', angle: 0, sheets: grid,
      ...spoken(
        { text: 'Pain in the epigastric region often comes from the stomach or the duodenum. But a heart attack can also hurt there.', labels: [[stomach, 'Stomach'], [at(0, 1.2), 'Epigastric']] },
        { text: 'Appendicitis often starts as a dull pain around the navel. Later it moves to the right iliac region, as the wall of the belly becomes irritated.', labels: [[appendix, 'Appendix'], [at(0, 1.055), 'Umbilical']], highlight: [appendix] },
        { text: 'The map is a clue, not an answer. Organs move, and people differ.', labels: [[bladder, 'Bladder'], ['FJ2566', 'Ascending colon']], highlight: [bladder] },
      ),
      cue: 'Where would you expect pain from a very full bladder? Name the quadrant line and the region.',
    },
  ],
  questions: [
    choose('A patient has pain in the right upper quadrant after a greasy meal. Which organ would you think of first?', ['Appendix', 'Spleen', 'Gallbladder', 'Bladder'], 2, 'The gallbladder sits under the liver in the right upper quadrant. It squeezes out bile after a fatty meal.', { only: softMap, focusBounds: bellyBox, sheets: cross }),
    tap('Select the organ that fills most of the right upper quadrant.', liver, 'Liver', 'Most of the liver lies in the right upper quadrant, under the ribs.', { only: softMap, focusBounds: bellyBox, sheets: cross }),
    choose('Which region is at the center of the nine?', ['Umbilical', 'Epigastric', 'Hypogastric', 'Left lumbar'], 0, 'The umbilicus is the navel. The umbilical region surrounds it.', { only: map, focusBounds: bellyBox, sheets: grid }),
    tap('Select the organ in the left upper quadrant that churns food.', [stomach], 'Stomach', 'The stomach lies mostly in the left upper quadrant.', { only: softMap, focusBounds: bellyBox, sheets: cross }),
    choose('Pain started around the navel and is now sharp in the right lower quadrant. Which organ is the likely cause?', ['Liver', 'Stomach', 'Left kidney', 'Appendix'], 3, 'The appendix usually lies in the right lower quadrant. The move from the navel to that spot is typical of appendicitis.', { only: [...spine, ...hips, ...colon, rectum, appendix, bladder], focusBounds: bellyBox, sheets: cross }),
  ],
  sources: [openstax('Anatomical terminology', '1-6-anatomical-terminology')],
});
