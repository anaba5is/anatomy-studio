import { hips, leftArm, ribs, rightArm, rightHand, leftLeg, rightLeg, skull, spine, sternum } from './basics.ts';
import { choose, fj, lab, openstax, pair, tap, type Box } from './lab-kit.ts';
import { spoken } from './spoken.ts';
import { heart, kidneys, legs, liver, muscles, skeleton } from './undergraduate-intro.ts';

// Whole-body labs that follow a two-semester course: bones, muscles, joints, the
// eye, glands, vessels and lymph. Regional labs elsewhere go into more detail.
const axial = [...skull, ...spine, ...ribs, ...sternum];
const limbs = skeleton.filter((id) => !axial.includes(id));
const femur = 'FJ3365', patella = 'FJ3381', humerus = 'FJ3368', scapula = 'FJ3384', clavicle = 'FJ3362', capitate = 'FJ3361', l3 = 'FJ3162', body = 'FJ3178';
const trueRibs = fj(3334, 3336, 3338, 3340, 3342, 3344, 3346, 3228, 3229, 3230, 3231, 3232, 3233, 3234), falseRibs = fj(3347, 3348, 3330, 3331, 3332, 3235, 3236, 3225, 3226, 3227), floating = fj(3331, 3332, 3226, 3227);
const cage: Box = [[-0.16, 1.07, -0.1], [0.16, 1.44, 0.11]];

export const skeletonTour = lab('ug-skeleton', {
  title: 'A tour of the skeleton', region: 'Foundations', minutes: 9,
  summary: 'Sort about 206 bones into two groups and five shapes, then see how the rib cage is built.',
  objectives: ['Tell the axial skeleton from the appendicular skeleton.', 'Match a bone to one of five shapes.', 'Explain how true, false and floating ribs differ.'],
  notes: [
    { ids: ['FJ3200'], name: 'Skull', facts: [['Group', 'Axial skeleton.'], ['Role', 'Protects the brain and frames the face.']] },
    { ids: [humerus], name: 'Humerus', facts: [['Shape', 'Long bone of the upper arm.']] },
    { ids: [clavicle], name: 'Clavicle', facts: [['Group', 'Shoulder girdle.'], ['Common name', 'Collarbone.']] },
    { ids: [scapula], name: 'Scapula', facts: [['Shape', 'Flat.'], ['Group', 'Shoulder girdle; anchors arm muscles.']] },
    { ids: hips, name: 'Hip bone', facts: [['Group', 'Pelvic girdle.'], ['Parts', 'Fused ilium, ischium and pubis.']] },
    { ids: ['FJ3393'], name: 'Sacrum', facts: [['Group', 'Axial skeleton.'], ['Role', 'Joins the spine to the two hip bones.']] },
    { ids: trueRibs, name: 'True rib', facts: [['Pairs', '1 to 7; each joins the sternum by its own cartilage.']] },
    { ids: falseRibs, name: 'False rib', facts: [['Pairs', '8 to 12; reach the sternum indirectly or not at all.']] },
    { ids: floating, name: 'Floating rib', facts: [['Pairs', '11 and 12; front ends stop in the abdominal wall.']] },
    { ids: [femur], name: 'Femur', facts: [['Shape', 'Long.'], ['Record', 'The longest bone in the body.']] },
    { ids: [patella], name: 'Patella', facts: [['Shape', 'Sesamoid. It sits inside a tendon.']] },
    { ids: [body], name: 'Sternum', facts: [['Shape', 'Flat.'], ['Common name', 'Breastbone.']] },
    { ids: [l3], name: 'Vertebra', facts: [['Shape', 'Irregular.']] },
    { ids: [capitate], name: 'Capitate', facts: [['Shape', 'Short, about as wide as it is long.']] },
  ],
  names: [
    { ids: [femur], name: 'Femur', aliases: ['Right femur', 'Thigh bone'], step: 3, hint: 'Find the longest bone.', fact: 'The femur is a long bone with a shaft and two ends.' },
    { ids: [patella], name: 'Patella', aliases: ['Right patella', 'Kneecap'], step: 3, hint: 'Find the small bone in front of the knee.', fact: 'The patella is the largest sesamoid bone.' },
    { ids: [scapula], name: 'Scapula', aliases: ['Right scapula', 'Shoulder blade'], step: 2, hint: 'Find the flat bone behind the upper ribs.', fact: 'The scapula belongs to the appendicular skeleton.' },
    { ids: sternum, name: 'Sternum', aliases: ['Breastbone'], step: 4, hint: 'Find the flat bone at the front of the chest.', fact: 'True ribs reach the sternum through their own cartilage.' },
  ],
  steps: [
    { title: 'Find the central axis', short: 'Axial', only: skeleton, highlight: axial, target: 'Axial skeleton', angle: 0, ...spoken(
      { text: 'An adult has about 206 bones. The axial skeleton runs down the middle: the skull, spine, ribs and sternum.', labels: [['FJ3200', 'Skull'], [body, 'Sternum'], [l3, 'Spine']] },
      { text: 'The axial skeleton has 80 bones. It carries the head and trunk, and it protects the brain, spinal cord, heart and lungs.', labels: [['FJ3200', 'Skull'], [body, 'Sternum']] },
    ), cue: 'Tap your skull, then your breastbone. Both are guarding something soft.' },
    { title: 'Add the limbs', short: 'Appendicular', only: skeleton, highlight: limbs, target: 'Appendicular skeleton', angle: 0, ...spoken(
      { text: 'The appendicular skeleton is everything that hangs from the axis: the limbs and the bones that attach them.', labels: [[humerus, 'Upper limb'], [femur, 'Lower limb']] },
      { text: 'The clavicle and scapula attach the arm. The hip bone attaches the leg. These links are called girdles.', labels: [[clavicle, 'Clavicle'], [scapula, 'Scapula'], [hips[0], 'Hip bone']], highlight: [clavicle, scapula, 'FJ3237', 'FJ3279', ...hips] },
    ), cue: 'Shrug your shoulders, then try to shrug your hips. The shoulder girdle moves much more freely.' },
    { title: 'Sort them by shape', short: 'Shapes', only: skeleton, highlight: [femur, 'FJ3259', humerus, 'FJ3262'], target: 'Long bones', angle: -20, ...spoken(
      { text: 'Long bones, such as the femur and humerus, have a shaft and two ends. They work as levers.', labels: [[femur, 'Femur'], [humerus, 'Humerus']] },
      { text: 'Short bones, such as those of the wrist, are about as wide as they are long. Flat bones, such as the sternum, protect organs and anchor muscles.', labels: [[capitate, 'Capitate (short)'], [body, 'Sternum (flat)']], highlight: [capitate, ...sternum] },
      { text: 'Vertebrae are irregular. The patella is a sesamoid bone, which forms inside a tendon.', labels: [[l3, 'Vertebra (irregular)'], [patella, 'Patella (sesamoid)']], highlight: [...spine, patella, 'FJ3275'] },
    ), cue: 'Shape has little to do with size. The bones of your fingers are small, but they are long bones.' },
    { title: 'Build the rib cage', short: 'Ribs', only: [...ribs, ...sternum, ...spine], focusBounds: cage, highlight: trueRibs, target: 'True ribs', angle: -25, ...spoken(
      { text: 'There are twelve pairs of ribs. Pairs 1 to 7 are true ribs. Each has its own strip of cartilage to the sternum.', labels: [['FJ3340', 'True rib'], [body, 'Sternum'], ['FJ3341', 'Cartilage']] },
      { text: 'Pairs 8 to 12 are false ribs. They reach the sternum only through a neighbor’s cartilage, or not at all.', labels: [['FJ3348', 'False rib']], highlight: falseRibs },
      { text: 'The last two pairs are also called floating ribs. Their front ends stop in the muscle of the wall.', labels: [['FJ3331', 'Floating rib']], highlight: floating, angle: -100 },
    ), cue: 'Slide your hands down your sides to the lowest rib you can feel. Notice that it moves when you breathe.' },
    { title: 'Look at the pelvis', short: 'Pelvis', only: [...hips, ...spine, ...rightLeg, 'FJ3259'], focusBounds: [[-0.18, 0.78, -0.12], [0.18, 1.08, 0.07]], highlight: [...hips, 'FJ3393'], target: 'Pelvis', angle: 0, ...spoken(
      { text: 'Two hip bones and the sacrum form a ring called the pelvis. It passes the weight of the trunk to the legs.', labels: [[hips[0], 'Hip bone'], ['FJ3393', 'Sacrum']] },
      { text: 'Each hip bone starts as three: the ilium, ischium and pubis. They fuse by early adulthood.', labels: [['@-0.115,1.01,0', 'Ilium'], ['@-0.012,0.88,0.03', 'Pubis'], ['@-0.06,0.84,-0.04', 'Ischium']], highlight: hips },
    ), cue: 'Put your hands on your hips. You are holding the top edge of each ilium. When you sit, you sit on the ischium.' },
  ],
  questions: [
    choose('Which of these belongs to the axial skeleton?', ['Clavicle', 'Femur', 'Scapula', 'Sternum'], 3, 'The axial skeleton is the skull, spine, ribs and sternum. The other three belong to the limbs and their girdles.', { only: skeleton }),
    tap('Select the right-sided sesamoid bone in front of the knee.', [patella], 'Right patella', 'The patella forms inside the tendon of the thigh muscles.', { only: legs, focusBounds: [[-0.12, 0.35, -0.1], [0.12, 0.6, 0.1]] }),
    choose('A finger bone is only a few centimeters long. Why is it still called a long bone?', ['It is longer than a rib', 'It has a shaft with two ends', 'It lies inside a tendon', 'It protects an organ'], 1, 'The word describes the shape, not the size. A long bone is longer than it is wide, with a shaft and two ends.', { only: [...rightArm, ...rightHand], focus: rightHand }),
    tap('Select the flat bone that the true ribs reach at the front.', sternum, 'Sternum', 'Ribs 1 to 7 each have their own cartilage that joins the sternum.', { only: [...ribs, ...sternum, ...spine, clavicle, 'FJ3237'], focusBounds: cage }),
    choose('Which ribs have no link to the sternum at all?', ['Pairs 11 and 12', 'Pairs 1 and 2', 'Pairs 5 to 7', 'Pairs 8 to 10'], 0, 'The last two pairs are floating ribs. Their front ends stop in the muscle of the wall.', { only: [...ribs, ...sternum, ...spine], focusBounds: cage, angle: -60 }),
  ],
  sources: [
    openstax('Divisions of the skeletal system', '7-1-divisions-of-the-skeletal-system'),
    openstax('The thoracic cage', '7-4-the-thoracic-cage'),
    openstax('The pectoral girdle', '8-1-the-pectoral-girdle'),
    openstax('The pelvic girdle and pelvis', '8-3-the-pelvic-girdle-and-pelvis'),
  ],
});

const pec = fj(1446, 1447, 1464), delt = fj(1467, 1468, 1513), bicep = fj(1478, 1512), tricep = fj(1477, 1479, 1480), trap = fj(1520, 1521, 1554), glute = 'FJ1418', scm = 'FJ1595';
const quads = fj(1433, 1441, 1442, 1443), hams = fj(1395, 1435, 1436, 1444), calf = fj(1394, 1397), tib = 'FJ1439';
const lats = ['ZA:muscle-latissimus-dorsi-r', 'ZA:muscle-latissimus-dorsi-l'];
const muscleBody = [...new Set([...skeleton, ...muscles, ...pair(1435, 1436, 1395, 1444, 1441, 1520, 1479, 1480, 1459, 1500, 1507, 1508, 1536), 'ZA:abd-rectus-abdominis-r', 'ZA:abd-rectus-abdominis-l', ...lats, 'FJ1433:patellar-ligament', 'FJ1433M:patellar-ligament'])];

export const muscleTour = lab('ug-muscles', {
  title: 'The main muscles, front and back', region: 'Foundations', minutes: 10,
  summary: 'Learn the big muscles you can feel on yourself, how they work in pairs, and how their names describe them.',
  objectives: ['Find ten large muscles on the body.', 'Explain why muscles work in opposing pairs.', 'Use a muscle’s name to guess its place, shape or number of heads.'],
  notes: [
    { ids: bicep, name: 'Biceps', facts: [['Action', 'Bends the elbow and turns the palm up.'], ['Name', 'Two heads.']] },
    { ids: tricep, name: 'Triceps', facts: [['Action', 'Straightens the elbow.'], ['Name', 'Three heads.']] },
    { ids: pec, name: 'Pectoralis major', facts: [['Action', 'Pulls the arm in and across the chest.']] },
    { ids: delt, name: 'Deltoid', facts: [['Action', 'Lifts the arm out to the side.'], ['Name', 'Shaped like the Greek letter delta, a triangle.']] },
    { ids: [scm], name: 'Sternocleidomastoid', facts: [['Action', 'Turns the head to the opposite side and flexes the neck.'], ['Name', 'Runs from sternum and clavicle to the mastoid process.']] },
    { ids: trap, name: 'Trapezius', facts: [['Action', 'Moves and steadies the shoulder blade.']] },
    { ids: lats, name: 'Latissimus dorsi', facts: [['Action', 'Pulls the arm down and back.'], ['Name', 'The broadest muscle of the back.']] },
    { ids: quads, name: 'Quadriceps', facts: [['Action', 'Straightens the knee.'], ['Name', 'Four heads.']] },
    { ids: hams, name: 'Hamstrings', facts: [['Action', 'Bend the knee and extend the hip.']] },
    { ids: [glute], name: 'Gluteus maximus', facts: [['Action', 'Extends the hip, as in climbing stairs.']] },
    { ids: calf, name: 'Gastrocnemius', facts: [['Action', 'Points the foot down (plantar flexion) and helps bend the knee.'], ['Location', 'Superficial calf muscle.']] },
    { ids: [tib], name: 'Tibialis anterior', facts: [['Action', 'Lifts the foot up (dorsiflexion) and turns the sole inward.'], ['Location', 'Front of the shin beside the tibia.']] },
  ],
  names: [
    { ids: pec, name: 'Pectoralis major', aliases: ['Pec', 'Pecs', 'Pectoral'], step: 2, hint: 'Find the large fan-shaped muscle of the chest.', fact: 'You use pectoralis major in a push-up.' },
    { ids: trap, name: 'Trapezius', aliases: ['Trap', 'Traps'], step: 3, hint: 'Find the broad muscle from the neck to the middle of the back.', fact: 'The upper part of trapezius shrugs the shoulder.' },
    { ids: [glute], name: 'Gluteus maximus', aliases: ['Glute', 'Glutes'], step: 3, hint: 'Find the largest muscle of the buttock.', fact: 'Gluteus maximus lifts you out of a chair.' },
    { ids: quads, name: 'Quadriceps', aliases: ['Quadriceps femoris', 'Quads'], step: 4, hint: 'Find the group on the front of the thigh.', fact: 'The quadriceps straightens the knee.' },
  ],
  steps: [
    { title: 'See how a muscle pulls', short: 'Pairs', only: [...rightArm, ...rightHand, ...bicep, ...tricep], highlight: bicep, target: 'Biceps', angle: 20, ...spoken(
      { text: 'A muscle can only pull. It shortens and draws two bones closer together. The biceps bends the elbow this way.', labels: [[bicep[0], 'Biceps']] },
      { text: 'To straighten the elbow, a different muscle has to pull from the other side. That is the triceps.', labels: [[tricep[1], 'Triceps']], highlight: tricep, angle: 150 },
      { text: 'The muscle that makes a movement is the agonist, or prime mover. The one that opposes it is the antagonist.', labels: [[tricep[1], 'Triceps']], highlight: tricep },
    ), cue: 'Bend your elbow against your other hand and feel both sides of your arm. Which side is hard?' },
    { title: 'Look at the front', short: 'Front', only: muscleBody, focusBounds: [[-0.3, 0.85, -0.1], [0.3, 1.6, 0.12]], highlight: pec, target: 'Pectoralis major', angle: 0, ...spoken(
      { text: 'Pectoralis major covers the chest. It pulls the arm in and across, as in a push-up or a hug.', labels: [[pec[2], 'Pectoralis major']] },
      { text: 'The deltoid caps the shoulder and lifts the arm to the side.', labels: [[delt[0], 'Deltoid']], highlight: delt },
      { text: 'In the neck, sternocleidomastoid turns the head to the opposite side. It stands out when you look over your shoulder.', labels: [[scm, 'Sternocleidomastoid']], highlight: [scm] },
    ), cue: 'Turn your head to the left and feel the cord on the right side of your neck. That is sternocleidomastoid.' },
    { title: 'Look at the back', short: 'Back', only: muscleBody, focusBounds: [[-0.3, 0.8, -0.13], [0.3, 1.6, 0.1]], highlight: trap, target: 'Trapezius', angle: 180, ...spoken(
      { text: 'Trapezius spreads from the skull and spine to the shoulder. It shrugs the shoulder and pulls the shoulder blade back.', labels: [[trap[2], 'Trapezius']] },
      { text: 'Below it, latissimus dorsi covers most of the lower back. It pulls the arm down and back, as in a pull-up.', labels: [[trap[2], 'Trapezius'], [lats[0], 'Latissimus dorsi']], highlight: lats },
      { text: 'Gluteus maximus shapes the buttock. It extends the hip when you stand up, run or climb stairs.', labels: [[glute, 'Gluteus maximus']], highlight: [glute] },
    ), cue: 'Stand up slowly from a chair with a hand on each buttock. Feel gluteus maximus tighten.' },
    { title: 'Work down the leg', short: 'Leg', only: muscleBody, focusBounds: [[-0.19, 0.02, -0.1], [0.05, 0.98, 0.1]], highlight: quads, target: 'Quadriceps', angle: -20, ...spoken(
      { text: 'The quadriceps fills the front of the thigh. It straightens the knee, as in a kick.', labels: [[quads[2], 'Quadriceps']] },
      { text: 'The hamstrings run down the back of the thigh. They bend the knee and pull the hip back.', labels: [[hams[2], 'Hamstrings']], highlight: hams, angle: 180 },
      { text: 'Below the knee, gastrocnemius in the calf points the foot down. Tibialis anterior on the shin lifts it.', labels: [[calf[0], 'Gastrocnemius'], [tib, 'Tibialis anterior']], highlight: [...calf, tib], angle: -95 },
    ), cue: 'Name the pair for the knee, then the pair for the ankle. Each has a muscle in front and one behind.' },
    { title: 'Read the names', short: 'Names', only: muscleBody, highlight: [...bicep, ...quads], target: 'Biceps and quadriceps', angle: -15, ...spoken(
      { text: 'Muscle names are descriptions. Some count heads: biceps has two, triceps three and quadriceps four.', labels: [[bicep[0], 'Biceps'], [quads[2], 'Quadriceps']] },
      { text: 'Some give the shape, such as deltoid, a triangle. Some give size: maximus is the largest, and minimus is the smallest.', labels: [[delt[0], 'Deltoid']], highlight: delt },
      { text: 'Others list where the muscle attaches. Sternocleidomastoid runs from the sternum and clavicle to the mastoid bump behind the ear.', labels: [[scm, 'Sternocleidomastoid']], highlight: [scm] },
    ), cue: 'Flexor carpi radialis is new to you. Flexor bends, carpi is the wrist and radialis is the radius side. Now you know what it does.' },
  ],
  questions: [
    tap('Select the muscle on the patient’s right that you would feel working in a push-up, across the chest.', pec, 'Right pectoralis major', 'Pectoralis major pulls the arm in and across the chest.', { only: muscleBody, focusBounds: [[-0.3, 0.85, -0.1], [0.3, 1.6, 0.1]] }),
    choose('When you bend your elbow, the biceps shortens. What is the triceps called in that movement?', ['Prime mover', 'Tendon', 'Antagonist', 'Ligament'], 2, 'The antagonist is the muscle that would make the opposite movement. It relaxes to let the elbow bend.', { only: [...rightArm, ...rightHand, ...bicep, ...tricep], angle: 60 }),
    tap('Select the right-sided muscle that lifts you out of a deep chair, seen from behind.', [glute], 'Gluteus maximus', 'Gluteus maximus extends the hip.', { only: muscleBody, focusBounds: [[-0.25, 0.5, -0.1], [0.25, 1.35, 0.1]], angle: 180 }),
    choose('What does the name quadriceps tell you?', ['It has four heads', 'It is square', 'It bends four joints', 'It is the fourth largest muscle'], 0, 'Ceps refers to heads. Biceps has two, triceps three and quadriceps four.', { only: muscleBody, focusBounds: [[-0.19, 0.4, -0.1], [0.05, 1.0, 0.1]] }),
    choose('A sprinter feels a sudden pain in the back of the thigh. Which group is most likely torn?', ['Quadriceps', 'Hamstrings', 'Deltoid', 'Trapezius'], 1, 'The hamstrings fill the back of the thigh and work hard in a sprint.', { only: muscleBody, focusBounds: [[-0.19, 0.4, -0.1], [0.05, 1.0, 0.1]], angle: 180 }),
  ],
  sources: [openstax('Naming skeletal muscles', '11-2-naming-skeletal-muscles'), openstax('Interactions of skeletal muscles', '11-1-interactions-of-skeletal-muscles-their-fascicle-arrangement-and-their-lever-systems')],
});

const elbowBones = fj(3368, 3349, 3391), atlas = 'FJ3176', axis = 'FJ3177', trapezium = 'FJ3388', thumb = 'FJ3350', disc = 'FJ3214', lumbar = fj(3157, 3159, 3162, 3165, 3168), discs = fj(3212, 3214, 3215, 3216, 3217);
const kneePart = (name: string) => `ZA:knee-${name}-r`;
const menisci = ['medial-meniscus', 'lateral-meniscus'].map(kneePart), cruciates = ['acl', 'pcl'].map(kneePart), collaterals = ['superficial-mcl', 'lcl'].map(kneePart);
const knee = [femur, 'FJ3387', 'FJ3366', ...menisci, ...cruciates, ...collaterals];
const kneeBox: Box = [[-0.14, 0.38, -0.06], [-0.03, 0.52, 0.04]];

export const jointTour = lab('ug-joints', {
  title: 'How joints move', region: 'Foundations', minutes: 10,
  summary: 'Compare joints that barely move with ones that swing freely, and see what keeps them from slipping.',
  objectives: ['Sort joints by how much they move.', 'Match hinge, ball-and-socket, pivot and saddle joints to an example.', 'Say what cartilage, menisci and ligaments do in a joint.'],
  notes: [
    { ids: discs, name: 'Intervertebral disc', facts: [['Type', 'Cartilaginous joint.'], ['Allows', 'A little movement at each level.']] },
    { ids: [l3], name: 'Vertebra', facts: [['Joint', 'Stacked with discs between bodies to allow gradual bending.']] },
    { ids: ['FJ3391'], name: 'Ulna', facts: [['Joint', 'Forms a hinge with the humerus at the elbow.']] },
    { ids: [humerus], name: 'Humerus', facts: [['Joint', 'Meets the ulna in a one-plane hinge at the elbow.']] },
    { ids: [femur], name: 'Femur', facts: [['Joint', 'Its round head turns inside the hip socket (ball-and-socket).']] },
    { ids: hips, name: 'Hip bone', facts: [['Joint', 'Holds the deep socket for the head of the femur.']] },
    { ids: [trapezium], name: 'Trapezium', facts: [['Joint', 'Forms a saddle joint with the base of the thumb.']] },
    { ids: [thumb], name: 'First metacarpal', facts: [['Joint', 'Rocks in two planes on the trapezium so the thumb can oppose the fingers.']] },
    { ids: menisci, name: 'Menisci', facts: [['Role', 'Two C-shaped cushions between the femur and tibia.']] },
    { ids: [cruciates[0]], name: 'Anterior cruciate ligament', facts: [['Role', 'Keeps the tibia from sliding forward.'], ['Short name', 'ACL.']] },
    { ids: [atlas], name: 'Atlas', facts: [['Level', 'C1, the first neck vertebra.']] },
    { ids: [axis], name: 'Axis', facts: [['Level', 'C2. A peg on it, the dens, fits inside the atlas.']] },
  ],
  names: [
    { ids: [atlas], name: 'Atlas', aliases: ['C1'], step: 4, hint: 'Find the ring that carries the skull.', fact: 'The atlas turns around the peg of the axis.' },
    { ids: [disc], name: 'Intervertebral disc', aliases: ['Disc', 'Disk', 'Intervertebral disk'], step: 1, hint: 'Find the cushion between two vertebrae.', fact: 'Discs let the spine bend a little at each level.' },
    { ids: [kneePart('medial-meniscus')], name: 'Medial meniscus', aliases: ['Meniscus'], step: 6, hint: 'Find the C-shaped cushion on the inner side of the knee.', fact: 'A sudden twist on a bent knee can tear it.' },
    { ids: [trapezium], name: 'Trapezium', aliases: ['Right trapezium'], step: 5, hint: 'Find the wrist bone at the base of the thumb.', fact: 'The trapezium forms a saddle joint with the thumb.' },
  ],
  steps: [
    { title: 'Compare tight and loose', short: 'Movement', only: [...lumbar, ...discs, 'FJ3393'], highlight: discs, target: 'Intervertebral discs', angle: 40, ...spoken(
      { text: 'A joint is where two bones meet. Some hardly move. The seams of an adult skull are locked by tight fibers.', labels: [[disc, 'Joint']] },
      { text: 'Others give a little. Between these vertebrae, discs of cartilage let the spine bend a few degrees at each level.', labels: [[disc, 'Disc'], [l3, 'Vertebra']] },
      { text: 'Most limb joints move freely. A small space holds slippery fluid between the bones. These are synovial joints.', labels: [[disc, 'Disc']] },
    ), cue: 'Bend forward slowly. No single level moves far, but the small movements add up.' },
    { title: 'Swing like a door', short: 'Hinge', only: rightArm, focusBounds: [[-0.27, 1.02, -0.07], [-0.15, 1.24, 0.05]], highlight: elbowBones, target: 'Elbow', angle: 160, ...spoken(
      { text: 'A hinge joint moves in one plane, like a door. At the elbow, the ulna grips the end of the humerus.', labels: [['FJ3391', 'Ulna'], [humerus, 'Humerus']] },
      { text: 'The elbow bends and straightens but cannot swing sideways. The joints within your fingers are hinges too.', labels: [['FJ3391', 'Ulna'], [humerus, 'Humerus']] },
    ), cue: 'Bend a fingertip. Now try to move it sideways without moving the rest of the finger.' },
    { title: 'Roll in a socket', short: 'Ball and socket', only: [...hips, 'FJ3393', femur, 'FJ3259'], focusBounds: [[-0.18, 0.78, -0.08], [0.02, 1.02, 0.06]], highlight: [femur], target: 'Femur', angle: -15, ...spoken(
      { text: 'In a ball-and-socket joint, a round head fits into a cup. At the hip, the head of the femur sits in a deep socket.', labels: [[femur, 'Femur'], [hips[0], 'Hip bone']] },
      { text: 'The hip moves in every direction: forward, back, sideways and around. The shoulder is the same type, with a shallower cup.', labels: [[femur, 'Femur'], [hips[0], 'Hip bone']] },
      { text: 'A shallow cup allows more movement but slips more easily. That is why shoulders dislocate far more often than hips.', labels: [[femur, 'Femur'], [hips[0], 'Hip bone']] },
    ), cue: 'Draw a big circle with your arm, then with your leg. Which circle is larger?' },
    { title: 'Turn on a peg', short: 'Pivot', only: [atlas, axis, ...fj(3161, 3164)], highlight: [atlas], angle: 25, ...spoken(
      { text: 'A pivot joint turns around a peg. The atlas, the top vertebra, spins around a peg on the axis below when you shake your head no.', labels: [[atlas, 'Atlas'], [axis, 'Axis']] },
      { text: 'Another pivot sits in the forearm. The radius rolls over the ulna each time you turn your palm down.', labels: [[atlas, 'Atlas'], [axis, 'Axis']] },
    ), cue: 'Shake your head no, then nod yes. The no is mostly the atlas on the axis. The yes is the skull on the atlas.' },
    { title: 'Ride a saddle', short: 'Saddle', only: [...rightHand, ...fj(3349, 3391)], focusBounds: [[-0.32, 0.77, -0.02], [-0.21, 0.92, 0.07]], highlight: [thumb, trapezium], target: 'Base of the thumb', angle: -25, ...spoken(
      { text: 'At the base of the thumb, two bones fit together like a rider on a saddle. The one in the wrist is the trapezium.', labels: [[thumb, 'First metacarpal'], [trapezium, 'Trapezium']] },
      { text: 'This joint lets the thumb cross the palm and meet each fingertip. The other fingers cannot do that.', labels: [[thumb, 'First metacarpal'], [trapezium, 'Trapezium']] },
    ), cue: 'Touch your thumb to your little finger. That same movement lets you hold a pen.' },
    { title: 'Keep it from slipping', short: 'Knee', only: knee, focusBounds: kneeBox, highlight: menisci, target: 'Menisci', angle: 20, ...spoken(
      { text: 'The knee joins a rounded femur to a flat tibia. Two C-shaped pads, the menisci, deepen the surface and soften the load.', labels: [[menisci[0], 'Medial meniscus'], [menisci[1], 'Lateral meniscus']] },
      { text: 'Ligaments tie bone to bone. The collateral ligaments guard the sides of the knee.', labels: [[collaterals[0], 'Medial collateral ligament'], [collaterals[1], 'Lateral collateral ligament']], highlight: collaterals, angle: 0 },
      { text: 'Two cruciate ligaments cross inside. The anterior one, the ACL, keeps the tibia from sliding forward. A sudden stop or twist can tear it.', labels: [[cruciates[0], 'Anterior cruciate ligament']], highlight: cruciates, angle: 0 },
    ), cue: 'Sit with your foot flat on the floor and feel for the soft gap on each side, just below your kneecap. The menisci are at about that level.' },
  ],
  questions: [
    choose('Which joint is a hinge?', ['Hip', 'Shoulder', 'Elbow', 'Atlas and axis'], 2, 'The elbow bends and straightens in one plane. The hip and shoulder are ball-and-socket joints, and the atlas turns on a pivot.', { only: rightArm, angle: 160 }),
    tap('Select the vertebra that turns with the skull when you shake your head no.', [atlas], 'Atlas', 'The atlas carries the skull and spins around the peg of the axis.', { only: [atlas, axis, ...fj(3161, 3164, 3167)], angle: 30 }),
    choose('Why does the shoulder dislocate more often than the hip?', ['It has no ligaments', 'It bears more weight', 'It is a hinge', 'Its socket is shallower'], 3, 'A shallow socket allows a wide range of movement but holds the head less firmly.', { only: [scapula, clavicle, humerus, ...ribs] , focus: [scapula, humerus] }),
    tap('Select the right-sided bone whose round head fits into the hip socket.', [femur], 'Right femur', 'The head of the femur sits deep in the socket of the hip bone.', { only: [...hips, 'FJ3393', ...rightLeg, ...leftLeg], focusBounds: [[-0.16, 0.33, -0.1], [0.16, 0.75, 0.1]] }),
    choose('After a sudden twist, a player’s tibia slides too far forward. Which structure has likely torn?', ['Anterior cruciate ligament', 'Medial meniscus', 'Patella', 'Calcaneal tendon'], 0, 'The anterior cruciate ligament holds the tibia back. When it tears, the tibia can slide forward.', { only: knee, focusBounds: kneeBox }),
  ],
  sources: [openstax('Classification of joints', '9-1-classification-of-joints'), openstax('Synovial joints', '9-4-synovial-joints')],
});

const sclera = 'FJ1317', cornea = 'FJ1289', iris = 'FJ1297', lens = 'FJ1305', retina = 'FJ1316', vitreous = 'FJ1331', ciliary = 'FJ1287', optic = 'FJ1313';
// The iris and the dark choroid show through the clear cornea.
const wholeEye = [sclera, cornea, iris, ...fj(1285, 1286)];
const tearGland = 'FJ1299', tearSac = 'FJ1309', tearDuct = 'FJ1302', canals = 'FJ1298', lids = fj(1324, 1328);
const eyeMuscles = fj(1304, 1308, 1323, 1295, 1322, 1294);
const eyeball: Box = [[0.012, 1.578, 0.034], [0.05, 1.614, 0.072]];

export const eyeTour = lab('ug-eye', {
  title: 'Inside the eye', region: 'Head and neck', minutes: 9,
  summary: 'Follow light through the eye to the retina, then see what moves the eye and where tears go.',
  objectives: ['Put the parts that light passes through in order.', 'Say what the iris, lens and retina each do.', 'Trace a tear from its gland to the nose.'],
  notes: [
    { ids: [cornea], name: 'Cornea', facts: [['Role', 'The clear front window. It does most of the bending of light.']] },
    { ids: [iris], name: 'Iris', facts: [['Role', 'Changes the size of the pupil, the opening in its center.']] },
    { ids: [lens], name: 'Lens', facts: [['Role', 'Fine focus.'], ['With age', 'It can turn cloudy. That is a cataract.']] },
    { ids: [retina], name: 'Retina', facts: [['Role', 'Turns light into nerve signals.']] },
    { ids: [sclera], name: 'Sclera', facts: [['Role', 'The tough white coat of the eye.']] },
    { ids: [tearGland], name: 'Lacrimal gland', facts: [['Role', 'Makes tears.']] },
    { ids: [optic], name: 'Optic nerve', facts: [['Role', 'Carries visual signals from the retina to the brain.'], ['Landmark', 'Where it leaves the retina, there is a blind spot.']] },
  ],
  names: [
    { ids: [cornea], name: 'Cornea', aliases: ['Left cornea'], step: 1, hint: 'Find the clear window at the very front.', fact: 'The cornea has no blood vessels of its own.' },
    { ids: [lens], name: 'Lens', aliases: ['Left lens'], step: 2, hint: 'Find the small disc just behind the colored part.', fact: 'The lens changes shape to focus on near things.' },
    { ids: [optic], name: 'Optic nerve', aliases: ['Left optic nerve'], step: 3, hint: 'Find the cable that leaves the back of the eye.', fact: 'Where this nerve leaves the eye, there is a blind spot.' },
    { ids: [tearGland], name: 'Lacrimal gland', aliases: ['Tear gland'], step: 5, hint: 'Find the gland above the outer corner of the eye.', fact: 'Blinking spreads its tears over the eye.' },
  ],
  steps: [
    { title: 'Start with the outer coat', short: 'Outside', only: [...wholeEye, optic], focusBounds: eyeball, highlight: [sclera], target: 'Sclera', angle: 50, ...spoken(
      { text: 'This is the left eye. The white of the eye is the sclera, a tough coat that holds the shape.', labels: [[sclera, 'Sclera'], [cornea, 'Cornea']] },
      { text: 'At the front, the coat becomes clear. This window, the cornea, does most of the work of bending light.', labels: [[cornea, 'Cornea']], highlight: [cornea] },
    ), cue: 'Look at someone’s eye from the side. The clear bulge at the front is the cornea.' },
    { title: 'Let the light in', short: 'Iris and lens', only: [iris, lens, ciliary], focusBounds: eyeball, highlight: [iris], target: 'Iris', angle: 35, ...spoken(
      { text: 'With the outer coat removed, you can see the iris, the colored ring. The hole in its center is the pupil.', labels: [[iris, 'Iris']] },
      { text: 'In bright light, the iris narrows the pupil. In the dark, it opens wide.', labels: [[iris, 'Iris']] },
      { text: 'From behind, you can see the lens. A ring of muscle around the lens changes its shape so that you can focus on near things.', labels: [[lens, 'Lens'], [ciliary, 'Ciliary body']], highlight: [lens], angle: 145 },
    ), cue: 'Close both eyes for ten seconds, then open them in front of a bright mirror. Watch the pupils shrink.' },
    { title: 'Catch the image', short: 'Retina', only: [retina, lens, iris, optic], focusBounds: eyeball, highlight: [retina], angle: 120, ...spoken(
      { text: 'Light crosses the clear gel in the middle and lands on the retina, a thin layer lining the back of the eye.', labels: [[retina, 'Retina']] },
      { text: 'Cells in the retina turn light into nerve signals. Rods work in dim light. Cones need brighter light and see color.', labels: [[retina, 'Retina']] },
      { text: 'The signals leave through the optic nerve. No light is sensed at that spot, so each eye has a blind spot.', labels: [[optic, 'Optic nerve'], [retina, 'Retina']], highlight: [optic] },
    ), cue: 'Say the path in order: cornea, pupil, lens, gel, retina, optic nerve.' },
    { title: 'Aim the eye', short: 'Muscles', only: [...wholeEye, optic, ...eyeMuscles], highlight: eyeMuscles, target: 'Eye muscles', angle: 60, ...spoken(
      { text: 'Six small muscles move each eye. Four run straight, one on each side. Two run at a slant and also roll the eye.', labels: [['FJ1304', 'Lateral rectus'], ['FJ1323', 'Superior rectus'], ['FJ1294', 'Inferior oblique']] },
      { text: 'Both eyes have to aim at the same point. If one muscle is weak, the eyes point in different directions and you see double.', labels: [['FJ1304', 'Lateral rectus']], highlight: ['FJ1304'] },
    ), cue: 'Keep your head still and look left. The left eye used its outer muscle. The right eye used its inner one.' },
    { title: 'Follow a tear', short: 'Tears', only: [...wholeEye, tearGland, tearSac, tearDuct, canals, ...lids], highlight: [tearGland], target: 'Lacrimal gland', angle: 15, ...spoken(
      { text: 'The lacrimal gland sits above the outer corner of the eye. It makes tears, and each blink spreads them across the cornea.', labels: [[tearGland, 'Lacrimal gland']] },
      { text: 'Tears drain at the inner corner into a small sac, then down a duct into the nose. That is why your nose runs when you cry.', labels: [[tearSac, 'Lacrimal sac'], [tearDuct, 'Nasolacrimal duct']], highlight: [tearSac, tearDuct, canals] },
    ), cue: 'Look in a mirror at the inner corner of your lower lid. The tiny hole there is where tears drain.' },
  ],
  questions: [
    tap('Select the clear window at the front of the left eye.', [cornea], 'Left cornea', 'The cornea is the clear front of the outer coat. It does most of the bending of light.', { only: [...wholeEye, optic], focusBounds: eyeball, angle: 25 }),
    choose('You walk from bright sun into a dark room. What does the iris do?', ['It narrows the pupil', 'It widens the pupil', 'It thickens the lens', 'It flattens the cornea'], 1, 'A wider pupil lets in more light.', { only: [iris, lens, ciliary, vitreous, optic], focusBounds: eyeball, angle: 35 }),
    choose('An older patient has a cloudy spot in the part that fine-tunes focus. What is it called?', ['Glaucoma', 'Color blindness', 'A blind spot', 'A cataract'], 3, 'A cataract is a cloudy lens. It can be replaced with a clear plastic one.', { only: [iris, lens, ciliary, optic], focusBounds: eyeball, angle: 80 }),
    choose('Which order does light follow?', ['Cornea, lens, retina', 'Retina, lens, cornea', 'Lens, cornea, retina', 'Cornea, retina, lens'], 0, 'Light passes the cornea, then the pupil and the lens, and lands on the retina.', { only: [retina, lens, iris, optic], focusBounds: eyeball, angle: 100 }),
    choose('Why does your nose run when you cry?', ['Aqueous humor overflows', 'The sinuses make tears', 'Tears drain into the nose', 'The lacrimal sac swells shut'], 2, 'Tears drain from the inner corner of the eye through a duct into the nose.', { only: [...wholeEye, tearGland, tearSac, tearDuct, canals], angle: 15 }),
  ],
  sources: [openstax('Sensory perception', '14-1-sensory-perception')],
});

const pituitary = 'FJ1796', hypothalamus = fj(1760, 1808), pineal = 'FJ1795', thyroid = 'FIT:thyroid-male', thymusGland = fj(3150, 3151), trachea = 'FJ2541', adrenals = fj(3130, 3129), pancreas = 'FJ2629', duodenum = 'FJ2573', testes = fj(3142, 3138), voiceBox = 'FJ2808';
const stem = fj(1770, 1817, 1774, 1821, 1775, 1822, 1769, 1831);
const glands = [pituitary, ...hypothalamus, pineal, thyroid, ...thymusGland, ...adrenals, pancreas, ...testes];
const allGlands = [...glands, ...stem, ...kidneys, trachea, ...spine, ...hips];

export const glandTour = lab('ug-glands', {
  title: 'The glands and their hormones', region: 'Head and neck', minutes: 9,
  summary: 'Find the endocrine glands from the brain to the pelvis, and learn one key job for each.',
  objectives: ['Explain what a hormone is.', 'Find six endocrine glands.', 'Match each gland to one hormone and one effect.'],
  notes: [
    { ids: [pituitary], name: 'Pituitary gland', facts: [['Releases', 'Growth hormone, and hormones that direct other glands.'], ['Size', 'About as big as a pea.']] },
    { ids: hypothalamus, name: 'Hypothalamus', facts: [['Location', 'Brain region directly above the pituitary.'], ['Role', 'Directs pituitary hormone release.']] },
    { ids: [pineal], name: 'Pineal gland', facts: [['Releases', 'Melatonin, mostly at night.']] },
    { ids: [thyroid], name: 'Thyroid gland', facts: [['Releases', 'Thyroid hormone.'], ['Needs', 'Iodine from food.']] },
    { ids: thymusGland, name: 'Thymus', facts: [['Location', 'Upper chest behind the sternum.'], ['Role', 'Releases thymosin to help T cells mature.']] },
    { ids: adrenals, name: 'Adrenal glands', facts: [['Release', 'Cortisol, aldosterone and adrenaline.']] },
    { ids: [pancreas], name: 'Pancreas', facts: [['Releases', 'Insulin and glucagon.'], ['Also', 'Makes digestive juice.']] },
  ],
  names: [
    { ids: [pituitary], name: 'Pituitary gland', aliases: ['Pituitary'], step: 1, hint: 'Find the pea-sized gland under the brain.', fact: 'It directs several other glands.' },
    { ids: [thyroid], name: 'Thyroid gland', aliases: ['Thyroid'], step: 2, hint: 'Find the butterfly-shaped gland in the neck.', fact: 'Its hormone sets how fast the body uses energy.' },
    { ids: adrenals, name: 'Adrenal glands', aliases: ['Adrenal gland', 'Adrenals', 'Suprarenal glands'], step: 3, hint: 'Find the caps on top of the kidneys.', fact: 'They release adrenaline when you are startled.' },
    { ids: [pancreas], name: 'Pancreas', step: 4, hint: 'Find the long gland tucked into the curve of the duodenum.', fact: 'Its insulin lowers blood sugar.' },
  ],
  steps: [
    { title: 'Meet the director', short: 'Pituitary', only: [pituitary, ...hypothalamus, pineal, ...stem, ...fj(1781, 1830)], highlight: [pituitary], angle: 60, ...spoken(
      { text: 'A hormone is a chemical message. A gland releases it into the blood, and it acts on cells that can recognize it.', labels: [[pituitary, 'Pituitary gland']] },
      { text: 'The pituitary hangs under the brain. It is small, but its hormones direct growth, the thyroid, the adrenals, and the ovaries or testes.', labels: [[pituitary, 'Pituitary gland']] },
      { text: 'The pituitary takes its own orders from the hypothalamus directly above it. Behind the brainstem, the tiny pineal gland releases melatonin at night.', labels: [[hypothalamus[0], 'Hypothalamus'], [pineal, 'Pineal gland']], highlight: [...hypothalamus, pineal], angle: 105 },
    ), cue: 'Point between your eyes, then straight in toward the middle of your head. The pituitary sits just beneath the hypothalamus.' },
    { title: 'Set the pace', short: 'Thyroid', only: [thyroid, trachea, voiceBox, 'FJ2769', ...fj(3161, 3164, 3167, 3170, 3172, 3158, 3160)], focusBounds: [[-0.06, 1.4, -0.04], [0.06, 1.53, 0.05]], highlight: [thyroid], angle: 20, ...spoken(
      { text: 'The thyroid wraps the front of the windpipe, just below the voice box. Its hormone sets how fast your cells use energy.', labels: [[thyroid, 'Thyroid gland'], [voiceBox, 'Voice box']] },
      { text: 'Too much, and you feel hot, restless and lose weight. Too little, and you feel cold, tired and slow.', labels: [[thyroid, 'Thyroid gland']] },
      { text: 'Usually four tiny parathyroid glands sit on its back surface. They raise calcium in the blood. This model does not show them.', labels: [[thyroid, 'Thyroid gland'], [trachea, 'Trachea']] },
    ), cue: 'Put two fingers low on the front of your neck and swallow. The thyroid moves up with the voice box.' },
    { title: 'Handle stress', short: 'Adrenals', only: [...adrenals, ...kidneys, ...spine.slice(17)], highlight: adrenals, target: 'Adrenal glands', angle: 0, ...spoken(
      { text: 'An adrenal gland sits on top of each kidney. The kidney makes urine. The adrenal makes hormones.', labels: [[adrenals[0], 'Adrenal gland'], [kidneys[0], 'Kidney']] },
      { text: 'The core releases adrenaline when you are startled. Your heart speeds up, and more blood goes to your muscles.', labels: [[adrenals[0], 'Adrenal gland']] },
      { text: 'The outer layer makes cortisol, which helps the body through longer stress, and aldosterone, which saves salt and water.', labels: [[adrenals[0], 'Adrenal gland'], [adrenals[1], 'Adrenal gland']] },
    ), cue: 'Ad means next to, and renal means kidney. The name is a map.' },
    { title: 'Balance the sugar', short: 'Pancreas', only: [pancreas, duodenum, 'FJ2561', ...kidneys, ...spine.slice(17)], highlight: [pancreas], angle: 0, ...spoken(
      { text: 'The pancreas has two jobs. Most of it makes digestive juice. Small groups of cells, the islets, make hormones.', labels: [[pancreas, 'Pancreas'], [duodenum, 'Duodenum']] },
      { text: 'After a meal, blood sugar rises and the islets release insulin. Cells take in the sugar, and the level falls.', labels: [[pancreas, 'Pancreas']] },
      { text: 'If the body makes too little insulin or responds poorly to it, sugar stays in the blood. That is diabetes.', labels: [[pancreas, 'Pancreas']] },
    ), cue: 'Between meals, a partner hormone, glucagon, raises blood sugar again. Which gland makes it?' },
    { title: 'See the whole set', short: 'All glands', only: allGlands, highlight: glands, target: 'Endocrine glands', angle: 0, ...spoken(
      { text: 'In the upper chest, the thymus releases hormones that help immune cells mature. Lower down, testes and ovaries make sex hormones.', labels: [[thymusGland[0], 'Thymus'], [testes[0], 'Testis']] },
      { text: 'Together with the pituitary, hypothalamus, pineal, thyroid, adrenals and pancreas, these glands steer growth, sleep, stress and reproduction.', labels: [[thyroid, 'Thyroid gland'], [adrenals[0], 'Adrenal gland'], [pancreas, 'Pancreas']] },
      { text: 'Glands are far apart, yet they work as one system, because the blood carries their messages everywhere.', labels: [[thymusGland[0], 'Thymus'], [pancreas, 'Pancreas'], [testes[0], 'Testis']] },
    ), cue: 'Go from head to pelvis and name one hormone at each stop.' },
  ],
  questions: [
    tap('Select the gland that sets how fast the body uses energy.', [thyroid], 'Thyroid gland', 'Thyroid hormone sets the pace at which cells use energy.', { only: [thyroid, trachea, voiceBox, 'FJ2769', ...fj(3161, 3164, 3167, 3170, 3172, 3158, 3160)], focusBounds: [[-0.06, 1.4, -0.04], [0.06, 1.53, 0.05]] }),
    choose('How does a hormone reach the cells it acts on?', ['Through a nerve', 'Through a duct to the skin', 'In the blood', 'Along a tendon'], 2, 'Endocrine glands release hormones into the blood, which carries them everywhere.', { only: allGlands }),
    tap('Select the two glands that release adrenaline.', adrenals, 'Adrenal gland', 'The adrenal glands cap the kidneys. Their core releases adrenaline.', { only: [...adrenals, ...kidneys, pancreas, ...spine.slice(17)], focusBounds: [[-0.1, 1.05, -0.05], [0.1, 1.2, 0.04]] }),
    choose('You have just eaten a bowl of rice. Which hormone rises to bring your blood sugar down?', ['Glucagon', 'Melatonin', 'Cortisol', 'Insulin'], 3, 'The pancreas releases insulin after a meal. Cells then take sugar out of the blood.', { only: [pancreas, duodenum, 'FJ2561', ...kidneys] }),
    choose('A tumor under the brain makes too much growth hormone. Which gland is it in?', ['Pituitary', 'Pineal', 'Thyroid', 'Adrenal'], 0, 'The pituitary hangs under the brain and releases growth hormone.', { only: [pituitary, ...hypothalamus, pineal, ...stem], angle: 60 }),
  ],
  sources: [
    openstax('An overview of the endocrine system', '17-1-an-overview-of-the-endocrine-system'),
    openstax('The pituitary gland and hypothalamus', '17-3-the-pituitary-gland-and-hypothalamus'),
    openstax('The thyroid gland', '17-4-the-thyroid-gland'),
    openstax('The adrenal glands', '17-6-the-adrenal-glands'),
    openstax('The endocrine pancreas', '17-9-the-endocrine-pancreas'),
  ],
});

const arch = 'FJ3411', brachioceph = 'FJ3417', carotidL = 'FJ3483', carotidR = 'FJ3564', subL = 'FJ3479', subR = 'FJ3579', chestAorta = 'FJ1931', bellyAorta = 'FJ1932', aortaAll = ['FJ3413', arch, chestAorta, bellyAorta];
const neck = (vessel: string) => ['r', 'l'].map((side) => `ZA:neck-${vessel}-${side}`);
const neckCarotids = [...neck('common-carotid'), ...neck('internal-carotid'), ...neck('external-carotid')];
const internalCarotid = ['FJ1682', 'FJ1682M'], vertebral = ['FJ1725', 'FJ1725M'];
const armVessels = fj(3579, 2268, 2271, 2294, 2310), celiac = 'FJ3421', sma = fj(1928, 2011), ima = 'FJ3442', renal = fj(2038, 2046), iliacs = fj(3565, 3464);
const legVessels = fj(3565, 3567, 2143, 2170, 2130, 2172, 2055);
const headVessels = [carotidR, carotidL, ...neckCarotids, ...internalCarotid, ...vertebral];
const allArteries = [...new Set([...aortaAll, brachioceph, subL, ...headVessels, ...armVessels, celiac, ...sma, ima, ...renal, ...iliacs, ...legVessels, ...fj(2216, 2219, 2242, 2258, 3466, 2074, 2086, 2087, 2065)])];
const chestBox: Box = [[-0.1, 1.22, -0.06], [0.1, 1.47, 0.09]];
const bodyFrame = [...spine, ...hips, ...rightArm, ...leftArm, ...legs.filter((id) => !hips.includes(id))];

export const arteryTour = lab('ug-arteries', {
  title: 'The main arteries', region: 'Thorax', minutes: 10,
  summary: 'Follow blood from the heart along the aorta to the head, arm, belly and leg, and find where you can feel a pulse.',
  objectives: ['Name the parts of the aorta in order.', 'Name the three branches of the aortic arch.', 'Explain why one artery changes its name along the way.'],
  notes: [
    { ids: [arch], name: 'Arch of the aorta', facts: [['Branches', 'Brachiocephalic, left common carotid and left subclavian.']] },
    { ids: [brachioceph], name: 'Brachiocephalic trunk', facts: [['Side', 'Only one, on the right.'], ['Splits into', 'Right common carotid and right subclavian arteries.']] },
    { ids: [subR, subL], name: 'Subclavian artery', facts: [['Course', 'Passes under the clavicle toward the arm.'], ['Becomes', 'The axillary artery as it enters the armpit.']] },
    { ids: [carotidR, carotidL, ...neck('common-carotid')], name: 'Common carotid artery', facts: [['Supplies', 'The head and neck.'], ['Pulse', 'Beside the windpipe.']] },
    { ids: ['FJ2271'], name: 'Brachial artery', facts: [['Use', 'Blood pressure is usually taken here.']] },
    { ids: [celiac], name: 'Celiac trunk', facts: [['Origin', 'First single front branch of the abdominal aorta.'], ['Supplies', 'The stomach, liver and spleen.']] },
    { ids: sma, name: 'Superior mesenteric artery', facts: [['Supplies', 'Most of the small intestine and part of the colon.']] },
    { ids: renal, name: 'Renal artery', facts: [['Supplies', 'A kidney.']] },
    { ids: [bellyAorta], name: 'Abdominal aorta', facts: [['Course', 'Runs down in front of the lower spine below the diaphragm.'], ['Ends', 'Splits into the two common iliac arteries near the navel.']] },
    { ids: iliacs, name: 'Common iliac artery', facts: [['Origin', 'Terminal branches of the abdominal aorta near the navel.'], ['Supplies', 'The pelvis and lower limb.']] },
    { ids: ['FJ2143'], name: 'Femoral artery', facts: [['Pulse', 'At the groin.']] },
  ],
  names: [
    { ids: [arch], name: 'Arch of the aorta', aliases: ['Aortic arch', 'Arch of aorta'], step: 1, hint: 'Find the curve just above the heart.', fact: 'Three large arteries branch from the arch.' },
    { ids: ['FJ2271'], name: 'Brachial artery', aliases: ['Right brachial artery'], step: 3, hint: 'Find the main vessel of the upper arm.', fact: 'It divides into the radial and ulnar arteries near the elbow.' },
    { ids: ['FJ2143'], name: 'Femoral artery', aliases: ['Right femoral artery'], step: 5, hint: 'Find the main vessel of the thigh.', fact: 'It becomes the popliteal artery behind the knee.' },
    { ids: [bellyAorta], name: 'Abdominal aorta', aliases: ['Aorta'], step: 4, hint: 'Find the large vessel in front of the lower spine.', fact: 'It ends by splitting into two common iliac arteries.' },
  ],
  steps: [
    { title: 'Leave the heart', short: 'Aorta', only: [...heart, ...aortaAll, brachioceph, carotidL, carotidR, subL, subR, ...spine], focusBounds: chestBox, highlight: aortaAll, target: 'Aorta', angle: 20, ...spoken(
      { text: 'Arteries carry blood away from the heart. The largest, the aorta, rises from the left ventricle, curves over and runs down in front of the spine.', labels: [[arch, 'Arch of the aorta'], ['FJ2428', 'Heart']] },
      { text: 'Three branches leave the top of the arch: the brachiocephalic trunk, the left common carotid and the left subclavian.', labels: [[brachioceph, 'Brachiocephalic trunk'], [carotidL, 'Left common carotid'], [subL, 'Left subclavian']], highlight: [brachioceph, carotidL, subL] },
      { text: 'The brachiocephalic trunk soon splits to serve the right side of the head and the right arm. There is only one, on the right.', labels: [[brachioceph, 'Brachiocephalic trunk'], [carotidR, 'Right common carotid']], highlight: [brachioceph, carotidR, subR] },
    ), cue: 'Count the branches from the patient’s right to left. Most people have these three, in this order.' },
    { title: 'Go up to the head', short: 'Head', only: [...aortaAll.slice(0, 2), brachioceph, ...headVessels, subL, subR, ...spine.slice(0, 10), ...stem], focusBounds: [[-0.09, 1.36, -0.08], [0.09, 1.64, 0.06]], highlight: headVessels, target: 'Arteries to the head', angle: 35, ...spoken(
      { text: 'A common carotid artery runs up each side of the neck. It splits into one branch for the brain and one for the face and scalp.', labels: [[neck('common-carotid')[1], 'Common carotid'], [internalCarotid[1], 'Internal carotid'], [neck('external-carotid')[1], 'External carotid']] },
      { text: 'Two vertebral arteries climb through holes in the neck bones and feed the back of the brain.', labels: [[vertebral[1], 'Vertebral artery']], highlight: vertebral },
    ), cue: 'Feel gently beside your windpipe for the carotid pulse. Press on one side only.' },
    { title: 'Go down the arm', short: 'Arm', only: [...aortaAll.slice(0, 2), brachioceph, ...armVessels, ...rightArm, ...rightHand], focusBounds: [[-0.32, 0.8, -0.07], [0.02, 1.46, 0.06]], highlight: armVessels, target: 'Arteries of the arm', angle: 0, ...spoken(
      { text: 'One long vessel supplies the arm. It takes a new name in each region: subclavian, axillary, then brachial.', labels: [['FJ3579', 'Subclavian'], ['FJ2268', 'Axillary'], ['FJ2271', 'Brachial']] },
      { text: 'Near the elbow, the brachial artery splits into the radial and ulnar arteries, named for the bones beside them.', labels: [['FJ2294', 'Radial artery'], ['FJ2310', 'Ulnar artery']], highlight: fj(2294, 2310) },
    ), cue: 'Find the pulse below the base of your thumb. That is the radial artery against the radius.' },
    { title: 'Feed the belly', short: 'Belly', only: [chestAorta, bellyAorta, celiac, ...sma, ima, ...renal, ...iliacs, ...kidneys, ...spine, ...hips], focusBounds: [[-0.13, 0.95, -0.06], [0.13, 1.23, 0.06]], highlight: [bellyAorta], target: 'Abdominal aorta', angle: 20, ...spoken(
      { text: 'Below the diaphragm, the vessel is called the abdominal aorta. A renal artery leaves on each side for a kidney.', labels: [[bellyAorta, 'Abdominal aorta'], [renal[0], 'Renal artery']] },
      { text: 'Three single branches leave the front for the gut: the celiac trunk, then the superior and the inferior mesenteric arteries.', labels: [[celiac, 'Celiac trunk'], [sma[0], 'Superior mesenteric'], [ima, 'Inferior mesenteric']], highlight: [celiac, ...sma, ima] },
      { text: 'Near the navel, the aorta ends by splitting into two common iliac arteries, one for each side.', labels: [[iliacs[0], 'Common iliac'], [bellyAorta, 'Abdominal aorta']], highlight: iliacs },
    ), cue: 'Paired organs, such as the kidneys, get a pair of arteries. The gut gets single ones from the front.' },
    { title: 'Reach the foot', short: 'Leg', only: [bellyAorta, ...legVessels, ...hips, ...legs.filter((id) => !hips.includes(id))], focusBounds: [[-0.17, 0.02, -0.08], [0.05, 1.05, 0.08]], highlight: legVessels, target: 'Arteries of the leg', angle: 0, ...spoken(
      { text: 'The names change again on the way down: external iliac in the pelvis, femoral in the thigh, and popliteal behind the knee.', labels: [['FJ3567', 'External iliac'], ['FJ2143', 'Femoral']] },
      { text: 'Below the knee, tibial arteries run in front and behind. You can feel a pulse behind the inner ankle and another on top of the foot.', labels: [['FJ2170', 'Popliteal'], ['FJ2172', 'Posterior tibial']], highlight: fj(2170, 2172, 2130, 2055), angle: 180 },
    ), cue: 'A cold foot with no pulse is an emergency. Trace back up and name every vessel that could be blocked.' },
  ],
  questions: [
    tap('Select the part of the aorta that curves over the heart and gives off three branches.', [arch], 'Arch of aorta', 'The arch gives off the brachiocephalic trunk, the left common carotid and the left subclavian.', { only: [...heart, ...aortaAll, ...spine], focusBounds: [[-0.06, 1.27, -0.05], [0.08, 1.43, 0.07]], angle: 30 }),
    choose('Which artery is there only one of?', ['Subclavian', 'Common carotid', 'Renal', 'Brachiocephalic trunk'], 3, 'The brachiocephalic trunk is found only on the right. On the left, the carotid and subclavian arise directly from the arch.', { only: [...heart, ...aortaAll, brachioceph, carotidL, carotidR, subL, subR], focusBounds: chestBox }),
    choose('Going down the arm, what is the correct order?', ['Brachial, axillary, subclavian, radial', 'Subclavian, axillary, brachial, radial', 'Axillary, subclavian, radial, brachial', 'Radial, brachial, axillary, subclavian'], 1, 'The vessel is subclavian, then axillary, then brachial. It splits into the radial and ulnar arteries near the elbow.', { only: [...armVessels, ...rightArm, ...rightHand] }),
    choose('A blockage in the superior mesenteric artery would threaten which organ first?', ['The small intestine', 'The brain', 'The left kidney', 'The right hand'], 0, 'The superior mesenteric artery supplies most of the small intestine and part of the colon.', { only: [chestAorta, bellyAorta, celiac, ...sma, ima, ...renal, ...iliacs, ...kidneys, ...spine], focusBounds: [[-0.13, 0.95, -0.06], [0.13, 1.23, 0.06]], angle: 20 }),
    choose('A doctor feels for the femoral pulse. Where are the fingers?', ['At the wrist', 'Behind the ear', 'At the groin', 'In the armpit'], 2, 'The femoral artery enters the thigh at the groin, just below the inguinal ligament.', { only: [...allArteries, ...bodyFrame] }),
  ],
  sources: [openstax('Circulatory pathways', '20-5-circulatory-pathways')],
});

const svc = 'FJ3645', ivc = fj(3441, 3659), atrium = 'FJ2439', jugulars = [...fj(3585, 3485), ...neck('internal-jugular')], brachiocephalicVeins = fj(3583, 3482), subclavianVeins = fj(3587, 3486);
const cephalic = 'FJ2272', basilic = 'FJ2270', cubital = 'FJ2287', axillaryVein = 'FJ2269', femoralVein = 'FJ2144', saphenous = 'FJ2145', poplitealVein = 'FJ2171', smallSaphenous = 'FJ2176', iliacVeins = fj(3566, 3465), externalIliac = 'FJ3568';
const portal = 'FJ1853', splenic = 'FJ3641', smv = 'FJ3647', renalVeins = fj(3577, 3578, 3477);
const allVeins = [svc, ...ivc, ...jugulars, ...brachiocephalicVeins, ...subclavianVeins, cephalic, basilic, cubital, axillaryVein, femoralVein, saphenous, poplitealVein, smallSaphenous, ...iliacVeins, externalIliac, ...renalVeins,
  ...fj(2220, 2218, 2235, 2217, 2102, 2103, 2117, 2121, 3484)];

export const veinTour = lab('ug-veins', {
  title: 'The main veins', region: 'Thorax', minutes: 9,
  summary: 'Follow blood back to the heart, find the vein used for blood tests, and see why the gut’s blood visits the liver first.',
  objectives: ['Name the two large veins that enter the heart.', 'Tell deep veins from superficial ones.', 'Explain what the portal vein does.'],
  notes: [
    { ids: [svc], name: 'Superior vena cava', facts: [['Drains', 'The head, neck, arms and chest wall.']] },
    { ids: ivc, name: 'Inferior vena cava', facts: [['Drains', 'Everything below the diaphragm.']] },
    { ids: jugulars, name: 'Internal jugular vein', facts: [['Drains', 'The brain, face and neck.'], ['Joins', 'The subclavian vein to form a brachiocephalic vein.']] },
    { ids: brachiocephalicVeins, name: 'Brachiocephalic veins', facts: [['Number', 'Two, right and left.'], ['Join to form', 'The superior vena cava.']] },
    { ids: [cubital], name: 'Median cubital vein', facts: [['Use', 'The usual place to draw blood.']] },
    { ids: [cephalic], name: 'Cephalic vein', facts: [['Course', 'Runs under the skin along the thumb side of the arm.'], ['Link', 'Joined to the basilic vein at the elbow by the median cubital vein.']] },
    { ids: [femoralVein], name: 'Femoral vein', facts: [['Depth', 'Deep vein of the thigh, beside the femoral artery.'], ['Flow', 'Relies on muscle squeezing and one-way valves.']] },
    { ids: [saphenous], name: 'Great saphenous vein', facts: [['Record', 'The longest vein in the body.']] },
    { ids: [splenic], name: 'Splenic vein', facts: [['Drains', 'The spleen, pancreas and part of the stomach.'], ['Joins', 'The superior mesenteric vein to form the portal vein.']] },
    { ids: [smv], name: 'Superior mesenteric vein', facts: [['Drains', 'The small intestine and part of the colon.'], ['Joins', 'The splenic vein behind the pancreas to form the portal vein.']] },
    { ids: [portal], name: 'Portal vein', facts: [['Carries', 'Blood from the gut and spleen to the liver.']] },
  ],
  names: [
    { ids: [svc], name: 'Superior vena cava', aliases: ['SVC'], step: 1, hint: 'Find the large vein that enters the heart from above.', fact: 'It empties into the right atrium.' },
    { ids: ivc, name: 'Inferior vena cava', aliases: ['IVC'], step: 1, hint: 'Find the large vein that enters the heart from below.', fact: 'It runs up the right side of the spine.' },
    { ids: [cephalic], name: 'Cephalic vein', aliases: ['Right cephalic vein'], step: 3, hint: 'Find the vein on the thumb side of the arm.', fact: 'It lies just under the skin.' },
    { ids: [saphenous], name: 'Great saphenous vein', aliases: ['Right great saphenous vein', 'Saphenous vein'], step: 4, hint: 'Find the long vein on the inner side of the leg.', fact: 'Surgeons can use a piece of it to bypass a blocked heart artery.' },
  ],
  steps: [
    { title: 'Return to the heart', short: 'Venae cavae', only: [...heart, svc, ...ivc, ...brachiocephalicVeins, ...spine], focusBounds: [[-0.12, 1.12, -0.06], [0.12, 1.46, 0.08]], highlight: [svc, ...ivc], target: 'Venae cavae', angle: -25, ...spoken(
      { text: 'Veins carry blood toward the heart. Two large ones, the venae cavae, empty into the right atrium.', labels: [[svc, 'Superior vena cava'], [ivc[1], 'Inferior vena cava'], [atrium, 'Right atrium']] },
      { text: 'The superior one drains the head and arms. The inferior one drains everything below the diaphragm.', labels: [[svc, 'Superior vena cava'], [ivc[1], 'Inferior vena cava']] },
      { text: 'The veins from the lungs are the exception. They bring oxygen-rich blood to the left atrium.', labels: [[svc, 'Superior vena cava'], [atrium, 'Right atrium']] },
    ), cue: 'An artery is defined by direction, not by color. Which way does blood flow in a vein?' },
    { title: 'Drain the head', short: 'Neck', only: [svc, ...brachiocephalicVeins, ...jugulars, ...subclavianVeins, atrium, 'FJ2428', ...spine], focusBounds: [[-0.12, 1.3, -0.06], [0.12, 1.53, 0.06]], highlight: jugulars, target: 'Internal jugular veins', angle: 0, ...spoken(
      { text: 'An internal jugular vein runs down each side of the neck and drains the brain.', labels: [[jugulars[0], 'Internal jugular'], [subclavianVeins[0], 'Subclavian']] },
      { text: 'The jugular vein joins the subclavian vein from the arm to form a brachiocephalic vein. The two brachiocephalic veins form the superior vena cava.', labels: [[brachiocephalicVeins[1], 'Left brachiocephalic'], [svc, 'Superior vena cava']], highlight: [...brachiocephalicVeins, svc] },
    ), cue: 'Arteries have one brachiocephalic trunk. Count how many brachiocephalic veins there are.' },
    { title: 'Find the blood-test vein', short: 'Arm', only: [cephalic, basilic, cubital, axillaryVein, subclavianVeins[0], ...rightArm, ...rightHand], focusBounds: [[-0.32, 0.8, -0.07], [-0.04, 1.46, 0.06]], highlight: [cephalic, basilic, cubital], target: 'Superficial veins of the arm', angle: 0, ...spoken(
      { text: 'Superficial veins lie just under the skin. The cephalic vein runs up the thumb side, and the basilic up the other.', labels: [[cephalic, 'Cephalic vein'], [basilic, 'Basilic vein']] },
      { text: 'The median cubital vein links them at the front of the elbow. It is large and close to the skin, so blood is often drawn there.', labels: [[cubital, 'Median cubital vein']], highlight: [cubital] },
    ), cue: 'Straighten your arm and look at the crease of your elbow. You may see a blue line crossing it.' },
    { title: 'Climb from the foot', short: 'Leg', only: [femoralVein, saphenous, poplitealVein, externalIliac, ...iliacVeins, ivc[1], ...rightLeg, ...hips], focusBounds: [[-0.17, 0.03, -0.08], [0.05, 1.05, 0.08]], highlight: [saphenous], angle: 25, ...spoken(
      { text: 'The great saphenous vein runs under the skin from the ankle to the groin. It is the longest vein in the body.', labels: [[saphenous, 'Great saphenous vein']] },
      { text: 'The femoral vein lies deep, beside its artery. Muscles squeeze deep veins as you walk, and valves stop the blood from falling back.', labels: [[femoralVein, 'Femoral vein']], highlight: [femoralVein, poplitealVein] },
      { text: 'After long sitting, a clot can form in a deep vein. If it breaks loose, it travels through the heart and lodges in a lung.', labels: [[femoralVein, 'Femoral vein'], [ivc[1], 'Inferior vena cava']], highlight: [femoralVein, externalIliac, iliacVeins[0], ivc[1]] },
    ), cue: 'On a long trip, move your feet up and down. Your calf muscles are pumping blood up to your heart.' },
    { title: 'Take a detour', short: 'Portal vein', only: [portal, splenic, smv, 'FJ2561', ...liver], highlight: [portal, splenic, smv], target: 'Portal vein and its sources', angle: 180, ...spoken(
      { text: 'Blood from the gut does not go straight to the heart. The portal vein takes it to the liver first. This view is from behind.', labels: [[portal, 'Portal vein'], [liver[1], 'Liver']] },
      { text: 'The superior mesenteric vein and the splenic vein join to form it. The liver then stores nutrients and breaks down toxins.', labels: [[splenic, 'Splenic vein'], [smv, 'Superior mesenteric vein']] },
      { text: 'This is why a swallowed drug can lose strength before it reaches the rest of the body. The liver sees it first.', labels: [[splenic, 'Splenic vein'], [liver[1], 'Liver']] },
    ), cue: 'Trace a sugar molecule from the small intestine to the heart. It has to cross the liver on the way.' },
  ],
  questions: [
    tap('Select the large vein that drains the head and arms into the heart.', [svc], 'Superior vena cava', 'The superior vena cava enters the right atrium from above.', { only: [svc, ivc[0], ...fj(2438, 2439, 2428), arch, 'FJ3413'], focusBounds: [[-0.06, 1.3, -0.03], [0.04, 1.4, 0.06]], angle: -35 }),
    choose('Which vein do nurses most often use to draw blood?', ['Femoral', 'Median cubital', 'Internal jugular', 'Portal'], 1, 'The median cubital vein is large, steady and close to the skin at the front of the elbow.', { only: [cephalic, basilic, cubital, axillaryVein, ...rightArm, ...rightHand] }),
    choose('Where does the portal vein take blood?', ['To the right atrium', 'To the lungs', 'To the spleen', 'To the liver'], 3, 'The portal vein carries blood from the gut and spleen to the liver before it returns to the heart.', { only: [portal, splenic, smv, 'FJ2561', ...liver, ...ivc], angle: 160 }),
    choose('A clot from a deep leg vein breaks loose. Where is it most likely to get stuck?', ['In a lung artery', 'In the brain', 'In the foot', 'In a kidney'], 0, 'It travels up the inferior vena cava, through the right side of the heart, and into the arteries of the lungs.', { only: [...allVeins, ...heart] }),
    choose('What keeps blood from falling back down the veins of the leg when you stand?', ['Thick walls that beat', 'High pressure from the capillaries', 'Valves', 'Elastic recoil of the vein wall'], 2, 'Valves open toward the heart and close behind the blood. Muscles squeeze it from one valve to the next.', { only: [femoralVein, saphenous, poplitealVein, ...rightLeg] }),
  ],
  sources: [openstax('Circulatory pathways', '20-5-circulatory-pathways')],
});

const spleen = 'FJ2561', thymus = fj(3151, 3150);
const groin = ['ZA:abd-lymph-inguinal-r', 'ZA:abd-lymph-inguinal-l'], pelvicNodes = ['ZA:abd-lymph-external-iliac-r', 'ZA:abd-lymph-external-iliac-l', 'ZA:abd-lymph-common-iliac'], aorticNodes = 'ZA:abd-lymph-para-aortic', gutNodes = 'ZA:abd-lymph-mesenteric';
const airwayNodes = ['ZA:lymph-tracheobronchial-inf', 'ZA:lymph-tracheobronchial-sup', 'ZA:lymph-paratracheal'];
const nodes = [...groin, ...pelvicNodes, aorticNodes, gutNodes, ...airwayNodes];
const bronchi = [trachea, 'FJ2539', 'FJ2450'];

export const lymphTour = lab('ug-lymph', {
  title: 'Lymph nodes, spleen and thymus', region: 'Thorax', minutes: 9,
  summary: 'See where the body collects stray fluid, checks it for germs and trains its defenders.',
  objectives: ['Explain what lymph is and where it goes.', 'Say what lymph nodes, the spleen and the thymus each do.', 'Use a swollen node to guess where an infection is.'],
  notes: [
    { ids: groin, name: 'Inguinal lymph nodes', facts: [['Drain', 'The leg, the lower belly wall and the outer genitals.']] },
    { ids: pelvicNodes, name: 'Iliac lymph nodes', facts: [['Position', 'Along the iliac vessels in the pelvis.'], ['Receive', 'Lymph from the inguinal nodes and pelvic organs.']] },
    { ids: [aorticNodes], name: 'Para-aortic lymph nodes', facts: [['Position', 'Along the abdominal aorta.'], ['Receive', 'Lymph moving upward from the pelvic and iliac nodes.']] },
    { ids: airwayNodes, name: 'Nodes around the airway', facts: [['Drain', 'The lungs.']] },
    { ids: [spleen], name: 'Spleen', facts: [['Filters', 'Blood, not lymph.'], ['Position', 'Under left ribs 9 to 11.']] },
    { ids: thymus, name: 'Thymus', facts: [['Role', 'T cells mature here.'], ['With age', 'Shrinks after puberty.']] },
    { ids: [gutNodes], name: 'Mesenteric lymph nodes', facts: [['Drain', 'The intestines.']] },
  ],
  names: [
    { ids: [spleen], name: 'Spleen', step: 3, hint: 'Find the organ behind the stomach on the left.', fact: 'The spleen filters blood and removes old red cells.' },
    { ids: thymus, name: 'Thymus', step: 4, hint: 'Find the organ in front of the great vessels, behind the breastbone.', fact: 'It is largest in childhood.' },
    { ids: [groin[0]], name: 'Inguinal lymph nodes', aliases: ['Inguinal nodes', 'Groin nodes', 'Right inguinal lymph nodes'], step: 5, hint: 'Find the cluster in the crease of the groin.', fact: 'An infected toe can make them swell.' },
    { ids: [gutNodes], name: 'Mesenteric lymph nodes', aliases: ['Mesenteric nodes'], step: 2, hint: 'Find the nodes that serve the intestines.', fact: 'They check fluid that comes from the gut.' },
  ],
  steps: [
    { title: 'Collect the leak', short: 'Lymph', only: [...nodes, spleen, ...thymus, ...aortaAll, ...spine, ...hips], highlight: nodes, target: 'Lymph nodes', angle: 0, ...spoken(
      { text: 'Fluid leaks out of small blood vessels all day. Most returns by itself. Lymph vessels collect the rest, now called lymph.', labels: [[aorticNodes, 'Lymph nodes'], [groin[0], 'Lymph nodes']] },
      { text: 'Lymph passes through nodes and returns to the blood in veins near the neck. The vessels are too fine to show on this model.', labels: [[aorticNodes, 'Lymph nodes']] },
    ), cue: 'Press a thumb into your shin after a long day on your feet. A dent that stays means extra fluid.' },
    { title: 'Check it for germs', short: 'Nodes', only: [gutNodes, aorticNodes, ...pelvicNodes, bellyAorta, ...iliacs, ...spine, ...hips], focusBounds: [[-0.13, 0.87, -0.05], [0.13, 1.2, 0.08]], highlight: [gutNodes], target: 'Mesenteric lymph nodes', angle: 20, ...spoken(
      { text: 'A lymph node is a small filter packed with white blood cells. These nodes check the lymph that comes from the intestines.', labels: [[gutNodes, 'Mesenteric nodes']] },
      { text: 'If the cells find germs, they multiply, and the node swells. A tender lump often means the node is doing its job.', labels: [[gutNodes, 'Mesenteric nodes'], [aorticNodes, 'Aortic nodes']] },
    ), cue: 'Doctors feel for nodes in three places: the neck, the armpits and the groin.' },
    { title: 'Filter the blood', short: 'Spleen', only: [spleen, 'FJ2564', ...kidneys, ...ribs.filter((id) => floating.includes(id) || falseRibs.includes(id)), ...spine], focusBounds: [[-0.03, 1.05, -0.09], [0.14, 1.27, 0.07]], highlight: [spleen], angle: 110, ...spoken(
      { text: 'The spleen does for blood what a node does for lymph. It catches germs and removes worn-out red blood cells.', labels: [[spleen, 'Spleen']] },
      { text: 'It sits high on the left, under the lower ribs. A broken rib there can tear it, and it bleeds heavily.', labels: [[spleen, 'Spleen'], ['FJ3236', 'Ninth rib']] },
      { text: 'People can live without a spleen. They do need extra vaccines, because some infections become more dangerous.', labels: [[spleen, 'Spleen']] },
    ), cue: 'Put your left hand on the side of your lower ribs. The spleen is about the size of your fist, just inside.' },
    { title: 'Train the defenders', short: 'Thymus', only: [...thymus, ...heart, ...bronchi, arch, svc, ...spine], focusBounds: [[-0.09, 1.24, -0.05], [0.09, 1.45, 0.09]], highlight: thymus, target: 'Thymus', angle: 0, ...spoken(
      { text: 'The thymus lies behind the breastbone, in front of the great vessels. White cells called T cells mature here.', labels: [[thymus[0], 'Thymus'], ['FJ2428', 'Heart']] },
      { text: 'It is busiest in childhood. After puberty, it slowly shrinks and is replaced by fat.', labels: [[thymus[0], 'Thymus']] },
    ), cue: 'The T in T cell stands for thymus.' },
    { title: 'Read a swollen node', short: 'Clues', only: [...groin, ...pelvicNodes, 'FJ2143', 'FJ2074', ...iliacs, ...fj(3567, 3466), ...hips, ...legs.filter((id) => !hips.includes(id))], focusBounds: [[-0.18, 0.7, -0.08], [0.18, 1.06, 0.1]], highlight: groin, target: 'Inguinal lymph nodes', angle: 0, ...spoken(
      { text: 'Each group of nodes drains its own area. These, in the groin, drain the leg. An infected toe can make them swell.', labels: [[groin[0], 'Inguinal nodes']] },
      { text: 'From here, lymph moves up to nodes in the pelvis, then along the aorta.', labels: [[groin[0], 'Inguinal nodes'], [pelvicNodes[0], 'Iliac nodes']], highlight: pelvicNodes },
      { text: 'Cancer cells can travel the same road. That is why surgeons often check the nearest nodes.', labels: [[groin[0], 'Inguinal nodes'], [pelvicNodes[0], 'Iliac nodes']], highlight: [...groin, ...pelvicNodes] },
    ), cue: 'A sore throat makes nodes swell under the jaw. Which nodes would react to a cut on the hand?' },
  ],
  questions: [
    tap('Select the organ that filters blood and removes old red cells.', [spleen], 'Spleen', 'The spleen filters blood. Lymph nodes filter lymph.', { only: [spleen, ...kidneys, ...thymus, ...heart, ...spine], focusBounds: [[-0.14, 0.95, -0.1], [0.14, 1.3, 0.1]] }),
    choose('What is lymph?', ['Blood without oxygen', 'A digestive juice', 'Extra fluid collected from the tissues', 'A hormone'], 2, 'Fluid that leaks from small blood vessels and is picked up by lymph vessels is called lymph.', { only: [...nodes, spleen, ...thymus, ...aortaAll, ...spine, ...hips] }),
    choose('A patient has tender, swollen nodes in the right groin. Where should you look for an infection first?', ['The right foot and leg', 'The left hand', 'The scalp', 'The right ear'], 0, 'The inguinal nodes drain the leg on the same side.', { only: [...groin, ...pelvicNodes, ...hips, ...legs.filter((id) => !hips.includes(id))] }),
    choose('Which organ is large in a child and mostly fat in an older adult?', ['Spleen', 'Thymus', 'Lymph node', 'Palatine tonsil'], 1, 'The thymus trains T cells early in life and shrinks after puberty.', { only: [...thymus, ...heart, ...bronchi, arch, svc, spleen] }),
    choose('After a fall onto the left lower ribs, a patient is pale with a fast pulse. Which organ may be bleeding?', ['Thymus', 'Appendix', 'Thyroid', 'Spleen'], 3, 'The spleen lies under the left lower ribs and bleeds heavily when it is torn.', { only: [spleen, 'FJ2564', ...kidneys, ...ribs, ...spine], focus: [spleen, 'FJ2564'], angle: 100 }),
  ],
  sources: [openstax('Anatomy of the lymphatic and immune systems', '21-1-anatomy-of-the-lymphatic-and-immune-systems')],
});
