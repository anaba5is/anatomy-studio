import { PRACTICALS, type Practical } from '../practicals.ts';
import { bodyDirections } from './basics.ts';
import { bellyMap, bodyRegions, bodySystems, cavities, planes } from './undergraduate-intro.ts';
import { arteryTour, eyeTour, glandTour, jointTour, lymphTour, muscleTour, skeletonTour, veinTour } from './undergraduate-systems.ts';
import { breathing, mouthTour } from './undergraduate-breath-mouth.ts';
import { forearm } from './undergraduate-forearm.ts';
import { stomachTour } from './undergraduate-stomach.ts';
import { backMuscles } from './undergraduate-back.ts';
import { spinalCord } from './undergraduate-cord.ts';
import { openstax } from './lab-kit.ts';
import { spoken } from './spoken.ts';
import { armNetwork, bellyWall, brainRegions, digestiveTour, headNervesLab, lowerLeg, skull } from './undergraduate-new.ts';
import { armPulses, axillaryInjury, footDrop, scapularWinging, thighCompartments, wristHand, type Words } from './undergraduate-limbs.ts';
import { hormoneChain, lymphNode, urinaryTract } from './undergraduate-single-units.ts';
import { autonomicLab, coronaryLab, deepBrainLab, intestinesLab, kneeJointLab, liverBiliaryLab, lungsPleuraLab, maleReproductiveLab } from './undergraduate-ap-additions.ts';

/** Blocks for the labs that have no preclinical version. */
export const HOME: Record<string, string> = {
  'body-directions': 'foundations', 'ug-digestive-tour': 'abdomen', 'ug-skull': 'head-neck', 'ug-brain-regions': 'head-neck',
  'ug-body-systems': 'foundations', 'ug-body-regions': 'foundations', 'ug-planes': 'foundations', 'ug-cavities': 'foundations', 'ug-belly-map': 'foundations', 'ug-skeleton': 'foundations', 'ug-joints': 'foundations', 'ug-muscles': 'foundations',
  'ug-arteries': 'thorax', 'ug-veins': 'thorax', 'ug-lymph': 'thorax', 'ug-breathing': 'thorax', 'ug-mouth': 'abdomen', 'ug-stomach': 'abdomen', 'ug-eye': 'head-neck', 'ug-glands': 'head-neck',
  'ug-back': 'back', 'ug-spinal-cord': 'back', 'ug-arm-network': 'upper-limb', 'ug-forearm': 'upper-limb', 'ug-lower-leg': 'lower-limb', 'ug-belly-wall': 'abdomen', 'ug-head-nerves': 'head-neck',
  'ug-knee-joint': 'lower-limb', 'ug-coronary': 'thorax', 'ug-liver-biliary': 'abdomen', 'ug-male-reproductive': 'pelvis',
  'ug-hormone-chain': 'head-neck', 'ug-lymph-node': 'thorax', 'ug-urinary-tract': 'abdomen',
  'ug-autonomic': 'thorax', 'ug-deep-brain': 'head-neck', 'ug-lungs-pleura': 'thorax', 'ug-intestines': 'abdomen',
};

// The undergraduate labs. Most show the same structures and ask for the same
// answers as their preclinical lab, in plainer words. The limb labs also have
// their own questions. All have their own IDs, so scores and unfinished quizzes
// at one level never touch the other.
const reworded = (id: string, words: Words): Practical => {
  const lab = PRACTICALS.find((l) => l.id === id)!;
  return {
    ...lab,
    ...words,
    id: 'ug-' + id,
    // These captions are written by hand, so the cuts made for the preclinical text do not apply.
    steps: lab.steps.map((s, i) => ({ ...s, sizes: undefined, beats: undefined, ...words.steps[i] })),
    questions: lab.questions.map((q, i) => ({ ...q, ...words.questions[i] })),
  };
};
const SHARED_LAB: Record<string, string> = {
  'ug-hormone-chain': 'glands',
  'ug-lymph-node': 'lymph',
  'ug-urinary-tract': 'renal-drainage',
  'ug-knee-joint': 'male-knee-stability',
  'ug-coronary': 'coronary-circulation',
  'ug-liver-biliary': 'biliary-obstruction',
  'ug-male-reproductive': 'seminal-pathway',
  'ug-autonomic': 'mediastinal-nerve-routes',
  'ug-deep-brain': 'brain-regions',
  'ug-lungs-pleura': 'lung-roots',
  'ug-intestines': 'mesenteric-supply',
};

/** The preclinical lab that supplies a lab's picture and review links. */
export const sharedLab = (id: string) => SHARED_LAB[id] ?? id.replace(/^ug-/, '');

export const UNDERGRADUATE: Practical[] = [
  { ...bodyDirections, blockId: bodyDirections.id },
  bodySystems,
  bodyRegions,
  planes,
  cavities,
  bellyMap,
  skeletonTour,
  jointTour,
  kneeJointLab,
  muscleTour,
  coronaryLab,
  liverBiliaryLab,
  maleReproductiveLab,
  autonomicLab,
  deepBrainLab,
  lungsPleuraLab,
  intestinesLab,
  hormoneChain,
  lymphNode,
  urinaryTract,
  reworded('thoracic-map', {
    title: 'Finding your way around the chest',
    summary: 'Learn the few landmarks that keep you oriented in the chest, then use them to work out what sits where.',
    objectives: [
      'Tell front from back and right from left, even after the model has turned.',
      'Find the sternal angle and use it to divide the chest.',
      'Tell an organ apart from its covering and from the space around it.',
    ],
    notes: [
      { ids: ['FJ3334'], name: 'Right first rib', facts: [['Attachment', 'Its head meets the first thoracic vertebra.']] },
      { ids: ['FJ3178'], name: 'Body of sternum', facts: [['Landmark', 'The upper border meets the manubrium at the sternal angle.']] },
      { ids: ['FJ3290'], name: 'Manubrium', facts: [['Position', 'This broad upper part of the sternum meets both clavicles.']] },
      { ids: ['FJ3335', 'FJ3242'], name: 'Second costal cartilage', facts: [['Landmark', 'It joins the second rib to the sternum at the sternal angle.']] },
      { ids: ['FJ2563'], name: 'Esophagus', facts: [['Course', 'It passes behind the heart and through the diaphragm to reach the stomach.']] },
      { ids: ['FJ2428'], name: 'Ventricular wall', facts: [['Function', 'The ventricles pump blood out of the heart.']] },
      { ids: ['FJ3131'], name: 'Diaphragm', facts: [['Breathing', 'As the diaphragm contracts, its domes descend and the chest cavity expands.']] },
    ],
    names: [
      { ids: ['FJ3334'], name: 'First rib', aliases: ['Right first rib', '1st rib', 'Right 1st rib'], step: 1, hint: 'Start at the top of the rib cage on the patient’s right.', fact: 'The first rib joins the manubrium through its costal cartilage.' },
      { ids: ['FJ3290'], name: 'Manubrium', step: 2, hint: 'Find the broad part of the breastbone above the sternal angle.', fact: 'The manubrium meets the body of the sternum at the level of the second costal cartilages.' },
      { ids: ['FJ2563'], name: 'Esophagus', aliases: ['Food pipe'], step: 3, hint: 'Find the tube behind the heart that carries food to the stomach.', fact: 'The esophagus lies in front of the vertebral column.' },
      { ids: ['FJ3131'], name: 'Diaphragm', step: 4, hint: 'Trace the dome beneath the heart and above the abdomen.', fact: 'The diaphragm descends when it contracts during inhalation.' },
    ],
    steps: [
      {
        title: 'Get your bearings',
        short: 'Chest wall',
        ...spoken(
          { text: 'In this front view, the patient’s right first rib appears on your left. Follow it forward from the thoracic spine.', labels: [['FJ3334', 'Right first rib']] },
          { text: 'The sternum forms the front of the rib cage. The first rib stops short of it here because the cartilage is hidden.', labels: [['FJ3178', 'Sternum'], ['FJ3334', 'Right first rib']], highlight: ['FJ3178'] },
        ),
        cue: 'Turn to the back and follow the patient’s right first rib toward the sternum. Notice where the bone stops short of the sternum. Its cartilage is hidden here.',
      },
      {
        title: 'Find the bump on the breastbone',
        target: 'Second rib cartilages',
        short: 'Sternal angle',
        ...spoken(
          { text: 'Follow the second costal cartilages inward. They meet the sternum at a ridge called the sternal angle.', labels: [['FJ3335', 'Second costal cartilage']] },
          { text: 'At this ridge, the manubrium meets the body of the sternum. The second rib gives you a starting point for counting the ribs below.', labels: [['FJ3290', 'Manubrium'], ['FJ3178', 'Body of sternum']], highlight: ['FJ3290', 'FJ3178'] },
          { text: 'A plane from this joint to the disc between T4 and T5 divides the mediastinum, the region between the lungs, into superior and inferior parts.', labels: [['FJ3290', 'Manubrium'], ['FJ3178', 'Body of sternum']], highlight: ['FJ3290', 'FJ3178'] },
        ),
        cue: 'Trace either second costal cartilage inward to the ridge between the manubrium and the body of the sternum.',
      },
      {
        title: 'Find the space between the lungs',
        short: 'Mediastinum',
        ...spoken(
          { text: 'The esophagus carries food to the stomach. In this side view, it lies behind the heart and in front of the spine.', labels: [['FJ2563', 'Esophagus'], ['FJ2428', 'Heart']] },
          { text: 'Each lung occupies its own pleural sac. With the lungs removed, you can see the heart in the mediastinum between them.', labels: [['FJ2428', 'Heart']], highlight: ['FJ2428'] },
        ),
        cue: 'Look from the side. Going from front to back, name what you pass: sternum, heart, esophagus, spine.',
      },
      {
        title: 'See where the chest ends',
        short: 'Diaphragm',
        ...spoken(
          { text: 'The diaphragm forms the floor of the chest and the roof of the abdomen. The sac around the heart attaches to its upper surface.', labels: [['FJ3131', 'Diaphragm'], ['FJ2428', 'Heart']] },
          { text: 'The dome rises above the lower ribs. Those ribs also protect abdominal organs, including the liver on the right.', labels: [['FJ3131', 'Diaphragm']] },
        ),
        cue: 'Trace the dome under the heart, then compare its height with the lowest ribs.',
      },
      {
        title: 'Tell the covering from the space',
        target: 'Heart',
        short: 'Pericardium',
        ...spoken(
          { text: 'The model shows the heart without its sac, the pericardium. The visceral layer of the serous pericardium covers the heart itself.', labels: [['FJ2428', 'Heart']] },
          { text: 'The parietal layer lines the sac. A thin film of fluid between the two layers reduces friction as the heart beats.', labels: [['FJ2428', 'Heart']] },
        ),
        clinical: 'If too much fluid collects in that gap, it is called a pericardial effusion. The sac does not stretch quickly, so enough pressure can keep the heart from filling.',
        cue: 'Imagine starting on the surface of the heart and moving outward. Which layer comes first?',
      },
    ],
    questions: [
      {
        prompt: 'Select the upper piece of the breastbone, the one that ends at the sternal angle.',
        explanation: 'This is the manubrium. It meets the body of the sternum at the ridge beside the second ribs. The small tip at the other end is the xiphoid process.',
      },
      {
        prompt: 'Select the dome-shaped muscle that separates the chest from the abdomen.',
        explanation: 'The diaphragm arches up under the heart. The lower ribs hang down past the top of the dome, so a wound at a low rib can still reach the abdomen.',
      },
      {
        prompt: 'Select the tube that runs behind the heart and carries food to the stomach.',
        explanation: 'This is the esophagus. Higher up it lies behind the trachea, and lower down it lies behind the heart. The trachea carries air and splits before it reaches this level.',
      },
      {
        prompt: 'You make a flat, horizontal cut through the sternal angle. About which level of the spine do you reach at the back?',
        sheets: [[[-0.14, 1.362, -0.12], [0.14, 1.362, 0.12]]],
        angle: 50,
        explanation: 'The sternal angle lines up with the disc between T4 and T5. That imaginary line separates the upper mediastinum from the lower.',
      },
      {
        prompt: 'Extra fluid has collected around the heart, inside its sac. Which two layers is the fluid pushing apart?',
        explanation: 'The fluid sits between the layer on the heart (visceral) and the layer lining the sac (parietal). The pleura is the matching pair around each lung.',
      },
    ],
    sources: [openstax('Anatomical terminology', '1-6-anatomical-terminology'), openstax('The thoracic cage', '7-4-the-thoracic-cage')],
  }),
  reworded('spinal-column', {
    title: 'Reading the spine',
    summary: 'See why the spine curves, meet the two unusual bones at the top, and learn to work out which level you are looking at.',
    objectives: [
      'Name the four curves and say which ones appear after birth.',
      'Tell the first two neck vertebrae apart from the rest.',
      'Use the ribs and the sacrum to work out a level.',
    ],
    notes: [
      { ids: ['FJ3162'], name: 'Third lumbar vertebra', facts: [['Orientation', 'The large body faces forward. The spinous process points back.']] },
      { ids: ['FJ3393'], name: 'Sacrum', facts: [['Load', 'The sacrum transfers weight from the spine to the hip bones.']] },
      { ids: ['FJ3176'], name: 'Atlas', facts: [['Shape', 'C1 has a ring of bone in place of a vertebral body.']] },
      { ids: ['FJ3177'], name: 'Axis', facts: [['Pivot', 'The dens projects upward from C2 inside the ring of C1.']] },
      { ids: ['FJ3202'], name: 'C2–C3 disc', facts: [['Level', 'This is the highest intervertebral disc in the neck.']] },
      { ids: ['FJ3342', 'FJ3232'], name: 'Fifth rib', facts: [['Joints', 'Its head meets T4 and T5. Its tubercle meets the transverse process of T5.']] },
      { ids: ['FJ3169'], name: 'T5', facts: [['Rib joint', 'The transverse process on each side meets the fifth rib.']] },
      { ids: ['FJ3156'], name: 'T12', facts: [['Landmark', 'The last pair of ribs attaches here.']] },
      { ids: ['FJ3157'], name: 'L1', facts: [['Level', 'The first lumbar vertebra lies just below the last thoracic vertebra.']] },
    ],
    names: [
      { ids: ['FJ3176'], name: 'Atlas', step: 2, hint: 'Find the ring that supports the skull.', fact: 'The skull rocks on the atlas when you nod.' },
      { ids: ['FJ3177'], name: 'Axis', step: 2, hint: 'Find the vertebra with a peg that projects into the ring above.', fact: 'The dens of the axis forms a pivot for rotation of the head.' },
      { ids: ['FJ3342'], name: 'Fifth rib', aliases: ['Right fifth rib', '5th rib', 'Right 5th rib'], step: 3, hint: 'Follow the curved bone that meets the transverse process of T5.', fact: 'The head of the fifth rib meets the bodies of T4 and T5.' },
      { ids: ['FJ3393'], name: 'Sacrum', step: 5, hint: 'Look for the broad triangular bone between the hip bones.', fact: 'Five fused vertebrae form the sacrum in this model.' },
    ],
    steps: [
      {
        title: 'See the four curves',
        target: 'Lumbar spine',
        short: 'Curves',
        ...spoken(
          { text: 'The highlighted lumbar vertebrae curve forward. This curve develops as a child stands and walks. The neck curves forward earlier, as a baby lifts the head.', labels: [['FJ3162', 'L3']] },
          { text: 'The thoracic and sacral curves bow backward. Both are present at birth.', labels: [['FJ3393', 'Sacrum']], highlight: ['FJ3393'] },
        ),
        cue: 'Find the lumbar vertebrae just above the sacrum. Compare their thick bodies at the front with the bony points at the back.',
      },
      {
        title: 'Meet the ring and the pivot',
        short: 'Atlas and axis',
        ...spoken(
          { text: 'The atlas, or C1, is a ring that supports the skull. When you nod, the skull rocks on the atlas.', labels: [['FJ3176', 'Atlas']] },
          { text: 'The dens projects up from the axis, or C2. When you turn your head, the skull and atlas rotate together around this peg.', labels: [['FJ3176', 'Atlas'], ['FJ3177', 'Axis']] },
          { text: 'There is no disc between the atlas and axis. The first disc lies between C2 and C3.', labels: [['FJ3202', 'C2–C3 disc']], highlight: ['FJ3202'] },
        ),
        cue: 'Turn the ring of the atlas to see the peg of the axis inside it. Look below C2 for the first disc. There is no disc between C1 and C2.',
      },
      {
        title: 'See how a rib joins the spine',
        target: 'Fifth ribs',
        short: 'Rib joints',
        ...spoken(
          { text: 'Rib joints distinguish the thoracic vertebrae. Follow the fifth rib to its head, where it meets the bodies of T4 and T5.', labels: [['FJ3342', 'Fifth rib'], ['FJ3169', 'T5']] },
          { text: 'A little farther along the rib, its tubercle meets the transverse process of T5. This is the second joint.', labels: [['FJ3342', 'Fifth rib'], ['FJ3169', 'T5']] },
        ),
        cue: 'Follow the highlighted fifth ribs back to the spine and turn the model until you can see both joints.',
      },
      {
        title: 'Find where a nerve leaves',
        short: 'Nerve exits',
        ...spoken(
          { text: 'The central openings of the vertebrae line up to form the spinal canal. The spinal cord runs through it down to about L1 or L2. Below that, the canal holds nerve roots.', labels: [['FJ3162', 'L3']] },
          { text: 'Beside L3, the gap between neighboring vertebrae is an intervertebral foramen. A spinal nerve passes through it. The nerves are not shown.', labels: [['FJ3162', 'L3']] },
        ),
        cue: 'Look at the gap beside the highlighted L3 vertebra from the side, then compare it with the large central canal.',
        clinical: 'Discs hold neighboring vertebrae apart. When a disc loses height, this side opening gets smaller, and the nerve passing through has less room.',
      },
      {
        title: 'Count from the last rib',
        short: 'Counting levels',
        ...spoken(
          { text: 'Find the sacrum between the hip bones. Five fused vertebrae form this bone, which transfers weight from the spine to the pelvis.', labels: [['FJ3393', 'Sacrum']] },
          { text: 'The last rib leads to T12. Count down from L1, just below T12, to the sacrum. This spine has five lumbar vertebrae.', labels: [['FJ3156', 'T12'], ['FJ3157', 'L1']], highlight: ['FJ3156', 'FJ3157'] },
        ),
        cue: 'Count down from T12 to the sacrum. Most people have five lumbar vertebrae, though a few have four or six.',
      },
    ],
    questions: [
      {
        prompt: 'Select the ring-shaped vertebra that holds up the skull.',
        explanation: 'This is the atlas, C1. It has no body, only a ring with two smooth cups on top for the base of the skull. Nodding happens at this joint.',
      },
      {
        prompt: 'Select the vertebra with the peg that the head turns around.',
        explanation: 'This is the axis, C2. Its peg, the dens, fits behind the front of the atlas. Shaking your head no happens mostly between these two bones.',
      },
      {
        prompt: 'Select the fused bone that passes the weight of the spine to the hip bones.',
        explanation: 'This is the sacrum. It sits below L5 and joins a hip bone on each side.',
      },
      {
        prompt: 'The head of the fifth rib rests against T4 and T5. What does the bump on the rib, its tubercle, touch?',
        explanation: 'The tubercle meets the transverse process of the vertebra with the same number, so rib 5 goes with T5.',
      },
      {
        prompt: 'Which two curves of the spine develop after birth?',
        explanation: 'The neck curve comes with lifting the head, and the lower back curve comes with standing and walking. The other two are there from the start.',
      },
    ],
    sources: [openstax('The vertebral column', '7-3-the-vertebral-column')],
  }),
  backMuscles,
  spinalCord,
  reworded('rotator-cuff', {
    title: 'How the rotator cuff works',
    summary: 'Take off the big shoulder muscle and find the four small ones underneath that hold the joint together and turn the arm.',
    objectives: [
      'Find your way around the shoulder blade.',
      'Say what each of the four cuff muscles does and where it attaches.',
      'Use weak muscles to work out which nerve is hurt.',
    ],
    notes: [
      { ids: ['FJ3384'], name: 'Scapula', facts: [['Socket', 'The glenoid, on its outer corner'], ['Feel it', 'The acromion is the hard point on top of your shoulder']] },
      { ids: ['FJ3362'], name: 'Clavicle', facts: [['Job', 'Props the shoulder out from the chest'], ['Feel it', 'The bar between your neck and shoulder']] },
      { ids: ['FJ3368'], name: 'Humerus', facts: [['Cuff attaches to', 'Two bumps beside the ball, the greater and lesser tubercles']] },
      { ids: ['FJ1467', 'FJ1468', 'FJ1513'], name: 'Deltoid', facts: [['Attaches to', 'The outer side of the humerus, about halfway down'], ['Nerve', 'Axillary']] },
      { ids: ['FJ1506'], name: 'Supraspinatus', facts: [['Attaches to', 'Greater tubercle of the humerus'], ['Nerve', 'Suprascapular']] },
      { ids: ['FJ1500'], name: 'Infraspinatus', facts: [['Attaches to', 'Greater tubercle of the humerus'], ['Nerve', 'Suprascapular']] },
      { ids: ['FJ1508'], name: 'Teres minor', facts: [['Attaches to', 'Greater tubercle of the humerus'], ['Nerve', 'Axillary']] },
      { ids: ['FJ1507'], name: 'Teres major', facts: [['Attaches to', 'Front of the humerus, near the top'], ['Nerve', 'Lower subscapular']] },
      { ids: ['FJ1504'], name: 'Subscapularis', facts: [['Attaches to', 'Lesser tubercle of the humerus'], ['Nerve', 'Upper and lower subscapular']] },
    ],
    names: [
      { ids: ['FJ1506'], name: 'Supraspinatus', step: 3, hint: 'It runs under the bony shelf at the top of the shoulder.', fact: 'It helps start the lift when you raise your arm to the side.' },
      { ids: ['FJ1500'], name: 'Infraspinatus', step: 4, hint: 'It is the wide muscle on the back, just below the ridge.', fact: 'It turns your arm outward.' },
      { ids: ['FJ1508'], name: 'Teres minor', step: 4, hint: 'It is the thin muscle along the lower edge of infraspinatus.', fact: 'It also turns your arm outward, but it shares its nerve with the deltoid.' },
      { ids: ['FJ1504'], name: 'Subscapularis', step: 5, hint: 'You are looking at the front of the shoulder blade now.', fact: 'It turns your arm inward.' },
    ],
    steps: [
      {
        title: 'Get to know the shoulder blade',
        short: 'Bones',
        ...spoken(
          { text: 'Three bones meet at your shoulder: the shoulder blade, the collarbone and the upper arm bone.', labels: [['FJ3384', 'Shoulder blade (scapula)'], ['FJ3362', 'Collarbone (clavicle)'], ['FJ3368', 'Arm bone (humerus)']] },
          { text: 'A ridge runs across the back of the shoulder blade and ends in a bony shelf, the acromion. It is the hard point on top of your own shoulder.', labels: [['FJ3384', 'Scapula']] },
          { text: 'The arm bone ends in a ball, but its socket is very shallow. Muscles have to hold the ball in place.', labels: [['FJ3368', 'Humerus'], ['FJ3384', 'Scapula']], highlight: ['FJ3368'], angle: -40 },
        ),
        cue: 'Turn the highlighted scapula until its shallow socket faces you. This is the glenoid. Notice how small it is next to the round head of the arm bone.',
      },
      {
        title: 'Start with the big muscle on top',
        short: 'Deltoid',
        target: 'Right deltoid',
        ...spoken(
          { text: 'The deltoid gives your shoulder its round shape. It lifts your arm out to the side, which is called abduction.', labels: [['FJ1467', 'Deltoid']] },
          { text: 'On its own, that pull would let the ball slide in its shallow socket. Four small muscles underneath keep it centered. They are the rotator cuff.', labels: [['FJ1467', 'Deltoid']] },
        ),
        cue: 'Follow the highlighted fibers down to the arm bone, the humerus. Which muscle do you expect to find just under the bony shelf?',
      },
      {
        title: 'Find the muscle under the shelf',
        short: 'Supraspinatus',
        ...spoken(
          { text: 'Supraspinatus runs under the bony shelf to the top of the arm bone. It helps start the lift.', labels: [['FJ1506', 'Supraspinatus']] },
          { text: 'The space under the shelf is tight. An irritated supraspinatus tendon can hurt when you raise your arm.', labels: [['FJ1506', 'Supraspinatus']] },
        ),
        cue: 'Trace the highlighted muscle over the top of the joint.',
        clinical: 'The space under the shelf is tight. That is one reason an irritated supraspinatus tendon can hurt when you raise your arm.',
      },
      {
        title: 'Find the two that turn the arm out',
        short: 'Outward pair',
        ...spoken(
          { text: 'Two cuff muscles on the back turn your arm outward.', labels: [['FJ1500', 'Infraspinatus'], ['FJ1508', 'Teres minor']] },
          { text: 'Teres major sounds like part of the set, but it is not in the cuff. It turns your arm inward.', labels: [['FJ1507', 'Teres major'], ['FJ1508', 'Teres minor']], highlight: ['FJ1507'] },
          { text: 'Supraspinatus and infraspinatus share one nerve, the suprascapular. Teres minor and the deltoid share another, the axillary.', labels: [['FJ1506', 'Supraspinatus'], ['FJ1500', 'Infraspinatus'], ['FJ1508', 'Teres minor']], highlight: ['FJ1506', 'FJ1500'] },
        ),
        cue: 'Look at the two highlighted muscles. Which one has the same nerve as supraspinatus?',
        clinical: 'Neighbors do not always share a nerve. The suprascapular nerve supplies infraspinatus, while the axillary nerve supplies teres minor and the deltoid. That difference helps you find an injured nerve.',
      },
      {
        title: 'Turn to the front',
        short: 'Subscapularis',
        ...spoken(
          { text: 'The fourth cuff muscle is on the front of the shoulder blade, against the ribs. It turns your arm inward.', labels: [['FJ1504', 'Subscapularis']] },
          { text: 'Together, the four cuff muscles hold the ball from the front, the top and the back.', labels: [['FJ1504', 'Subscapularis'], ['FJ1506', 'Supraspinatus'], ['FJ1500', 'Infraspinatus'], ['FJ1508', 'Teres minor']], highlight: ['FJ1504', 'FJ1506', 'FJ1500', 'FJ1508'], angle: -75 },
        ),
        cue: 'Turn from front to back. If you can see the ridge, you are looking at the back.',
      },
    ],
    questions: [
      {
        prompt: 'Which cuff muscle helps you start lifting your arm to the side?',
        explanation: 'It is supraspinatus. It runs under the bony shelf to the top of the arm bone.',
      },
      {
        prompt: 'The suprascapular nerve is injured. Which muscle on the back can no longer turn the arm outward?',
        explanation: 'It is infraspinatus. Teres minor still works, because it runs on the axillary nerve.',
      },
      {
        prompt: 'Which cuff muscle turns your arm inward?',
        explanation: 'It is subscapularis, on the front of the shoulder blade. Teres major also turns the arm inward, but it is not in the cuff.',
      },
      {
        prompt: 'The deltoid and teres minor are weak, but infraspinatus is fine. Which nerve is hurt?',
        explanation: 'The axillary nerve runs both of the weak muscles. Infraspinatus runs on the suprascapular nerve.',
      },
      {
        prompt: 'Which two neighbors turn the arm in opposite directions?',
        explanation: 'Teres minor turns the arm outward. Teres major turns it inward.',
      },
    ],
    sources: [openstax('Muscles of the pectoral girdle and upper limbs', '11-5-muscles-of-the-pectoral-girdle-and-upper-limbs')],
  }),
  reworded('scapular-winging', { ...scapularWinging, sources: [openstax('Muscles of the pectoral girdle and upper limbs', '11-5-muscles-of-the-pectoral-girdle-and-upper-limbs'), openstax('The peripheral nervous system', '13-4-the-peripheral-nervous-system')] }),
  armNetwork,
  reworded('axillary-injury', { ...axillaryInjury, sources: [openstax('The peripheral nervous system', '13-4-the-peripheral-nervous-system'), openstax('Muscles of the pectoral girdle and upper limbs', '11-5-muscles-of-the-pectoral-girdle-and-upper-limbs')] }),
  reworded('arm-pulses', { ...armPulses, sources: [openstax('Circulatory pathways', '20-5-circulatory-pathways')] }),
  forearm,
  reworded('wrist-hand', { ...wristHand, sources: [openstax('Bones of the upper limb', '8-2-bones-of-the-upper-limb'), openstax('The peripheral nervous system', '13-4-the-peripheral-nervous-system')] }),
  reworded('hip-thigh', {
    title: 'How the hip keeps you steady',
    summary: 'Find the muscles that lift you from a chair, keep your pelvis level when you walk, and move your knee.',
    objectives: [
      'Find the three gluteal muscles, from the surface down.',
      'Explain why the pelvis can drop on the side opposite a weak muscle.',
      'Tell the front of the thigh from the inner thigh by what the muscles do.',
    ],
    notes: [
      { ids: ['FJ1418'], name: 'Gluteus maximus', facts: [['Action', 'Extends the hip and helps rotate the thigh outward.'], ['Nerve', 'Inferior gluteal nerve.']] },
      { ids: ['FJ1419'], name: 'Gluteus medius', facts: [['Attachment', 'The greater trochanter on the outer side of the femur.'], ['Nerve', 'Superior gluteal nerve.']] },
      { ids: ['FJ1420'], name: 'Gluteus minimus', facts: [['Depth', 'The deepest of the three gluteal muscles.'], ['Nerve', 'Superior gluteal nerve.']] },
      { ids: ['FJ3288'], name: 'Left hip bone', facts: [['During gait', 'When the left foot lifts, muscles at the right hip help keep this side level.']] },
      { ids: ['FJ3365'], name: 'Femur', facts: [['Landmark', 'The greater trochanter projects laterally near the upper end of the femur.']] },
      { ids: ['FJ1433'], name: 'Rectus femoris', facts: [['Actions', 'Flexes the hip and extends the knee.'], ['Nerve', 'Femoral nerve.']] },
      { ids: ['FJ1434'], name: 'Sartorius', facts: [['Course', 'Runs from the front of the pelvis to the medial side of the tibia.']] },
      { ids: ['FJ1402'], name: 'Adductor longus', facts: [['Action', 'Draws the thigh toward the midline.'], ['Nerve', 'Obturator nerve.']] },
    ],
    names: [
      { ids: ['FJ1418'], name: 'Gluteus maximus', aliases: ['Right gluteus maximus'], step: 1, hint: 'Find the large superficial muscle that helps you rise from a chair.', fact: 'Gluteus maximus extends the hip as you stand up.' },
      { ids: ['FJ1419'], name: 'Gluteus medius', aliases: ['Right gluteus medius'], step: 2, hint: 'Look for the broad fan exposed just beneath the largest buttock muscle.', fact: 'Gluteus medius helps keep the pelvis level when the opposite foot lifts.' },
      { ids: ['FJ1433'], name: 'Rectus femoris', aliases: ['Right rectus femoris'], step: 4, hint: 'Which part of the quadriceps reaches up across the hip joint?', fact: 'Rectus femoris can flex the hip as well as straighten the knee.' },
      { ids: ['FJ1402'], name: 'Adductor longus', aliases: ['Right adductor longus'], step: 5, hint: 'Find the shorter muscle medial to the diagonal strap of sartorius.', fact: 'The obturator nerve supplies adductor longus on the inner thigh.' },
    ],
    steps: [
      {
        title: 'Find the muscle that gets you out of a chair',
        short: 'Hip extension',
        ...spoken(
          { text: 'Gluteus maximus straightens the hip as you rise from a chair. This movement is hip extension.', labels: [['FJ1418', 'Gluteus maximus']] },
          { text: 'Climbing stairs and running also recruit this muscle. It helps turn the thigh outward and receives the inferior gluteal nerve.', labels: [['FJ1418', 'Gluteus maximus']] },
        ),
        cue: 'Turn the right hip to the side and picture the pull needed to rise from a low chair.',
      },
      {
        title: 'Look underneath',
        short: 'Abductors',
        ...spoken(
          { text: 'Beneath gluteus maximus, the fibers of gluteus medius converge on the greater trochanter, the bony prominence on the outer side of the femur.', labels: [['FJ1419', 'Gluteus medius'], ['FJ3365', 'Femur']] },
          { text: 'Gluteus minimus lies deep to medius. Both abduct the thigh, moving it away from the midline. The superior gluteal nerve supplies both.', labels: [['FJ1419', 'Gluteus medius']] },
        ),
        cue: 'Follow the highlighted muscle down to the bump at the top of the thigh bone.',
      },
      {
        title: 'Stand on one leg',
        short: 'One-leg stance',
        ...spoken(
          { text: 'Imagine standing on your right foot. Gluteus medius has been removed to show gluteus minimus on the weight-bearing side.', labels: [['FJ1420', 'Gluteus minimus']] },
          { text: 'As your left foot lifts, the left side of your pelvis tends to drop. The right gluteus medius and minimus help keep it level.', labels: [['FJ3288', 'Left hip bone'], ['FJ1420', 'Gluteus minimus']], highlight: ['FJ3288', 'FJ1420'] },
        ),
        clinical: 'If the left side of the pelvis drops when someone stands on the right foot, suspect the right hip muscles. An injured right superior gluteal nerve is one possible cause.',
        cue: 'Imagine standing on your right foot. Which side of the pelvis would drop if the right hip abductors could not hold it level?',
      },
      {
        title: 'Count the joints a muscle crosses',
        short: 'Quadriceps',
        ...spoken(
          { text: 'Rectus femoris is one of four parts of the quadriceps. Together they pull through the kneecap to straighten the knee.', labels: [['FJ1433', 'Rectus femoris']] },
          { text: 'Three parts start on the femur and cross only the knee. Rectus femoris starts on the pelvis and also crosses the hip, so it can flex the hip to lift the thigh.', labels: [['FJ3365', 'Femur'], ['FJ1433', 'Rectus femoris']], highlight: ['FJ3365'] },
        ),
        cue: 'Trace rectus femoris up to the pelvis. Compare its origin with the three parts of the quadriceps that arise from the femur.',
      },
      {
        title: 'Cross to the inner thigh',
        short: 'Inner thigh',
        ...spoken(
          { text: 'Adductor longus draws the thigh toward the midline. This movement is adduction. The obturator nerve supplies the muscle.', labels: [['FJ1402', 'Adductor longus']] },
          { text: 'Sartorius runs diagonally from the front of the pelvis to the inner knee. It passes lateral to adductor longus and shares the femoral nerve with the quadriceps.', labels: [['FJ1434', 'Sartorius'], ['FJ1402', 'Adductor longus']], highlight: ['FJ1434'] },
        ),
        cue: 'Follow sartorius across the thigh, then compare it with the shorter adductor longus.',
      },
    ],
    questions: [
      {
        prompt: 'Select the large surface muscle that helps you stand up from a chair.',
        explanation: 'Gluteus maximus is the strongest muscle for straightening the hip. The two smaller gluteal muscles under it matter more for keeping the pelvis level.',
      },
      {
        prompt: 'The largest gluteal muscle has been removed. Select the fan-shaped muscle that now lies on top.',
        explanation: 'This is gluteus medius. It covers gluteus minimus. Both attach to the greater trochanter and keep the pelvis level when you stand on one leg.',
      },
      {
        prompt: 'Select the front thigh muscle that can lift the thigh as well as straighten the knee.',
        explanation: 'Rectus femoris starts on the pelvis, so it crosses both the hip and the knee. The other three quadriceps start on the thigh bone and cross only the knee.',
      },
      {
        prompt: 'Someone stands on the right foot, and the left side of the pelvis drops. Which nerve is most likely not working?',
        explanation: 'The standing side does the work. The right gluteus medius and minimus should hold the pelvis level, and their nerve is the right superior gluteal nerve.',
      },
      {
        prompt: 'Someone can straighten the knee normally but has trouble pulling the thighs together. Which muscle and nerve fit best?',
        explanation: 'Pulling the thighs together is the job of the inner thigh muscles, including adductor longus, and most of them use the obturator nerve. Straightening the knee still works, so the femoral nerve is probably fine.',
      },
    ],
    sources: [openstax('Appendicular muscles of the pelvic girdle and lower limbs', '11-6-appendicular-muscles-of-the-pelvic-girdle-and-lower-limbs')],
  }),
  reworded('thigh-compartments', { ...thighCompartments, sources: [openstax('Appendicular muscles of the pelvic girdle and lower limbs', '11-6-appendicular-muscles-of-the-pelvic-girdle-and-lower-limbs'), openstax('The peripheral nervous system', '13-4-the-peripheral-nervous-system')] }),
  lowerLeg,
  reworded('foot-drop', { ...footDrop, sources: [openstax('Appendicular muscles of the pelvic girdle and lower limbs', '11-6-appendicular-muscles-of-the-pelvic-girdle-and-lower-limbs'), openstax('The peripheral nervous system', '13-4-the-peripheral-nervous-system')] }),
  reworded('bronchial-tree', {
    title: 'Following the airway into the lungs',
    summary: 'Follow one breath from the windpipe into smaller and smaller branches, then work out what a blockage would cut off.',
    objectives: [
      'Tell the windpipe from the food pipe.',
      'Compare the right and left main airways.',
      'Work out which part of a lung loses air when a branch is blocked.',
    ],
    notes: [
      { ids: ['FJ2541'], name: 'Trachea', facts: [['Extent', 'From the larynx to the two main bronchi'], ['Landmark', 'The carina lies inside the fork']] },
      { ids: ['FJ2563'], name: 'Esophagus', facts: [['Position', 'Behind the trachea'], ['Destination', 'Stomach']] },
      { ids: ['FJ2539'], name: 'Right main bronchus', facts: [['Course', 'Shorter and more vertical than the left'], ['First branch', 'Right upper lobar bronchus']] },
      { ids: ['FJ2450'], name: 'Left main bronchus', facts: [['Relation', 'Passes beneath the aortic arch'], ['Supply', 'Upper and lower lobes of the left lung']] },
      { ids: ['FJ3411'], name: 'Aortic arch', facts: [['Origin', 'Continues the ascending aorta'], ['Relation', 'Arches over the left main bronchus']] },
      { ids: ['FJ2454'], name: 'Apical bronchus', facts: [['Lobe', 'Right upper lobe'], ['Direction', 'Toward the apex of the lung']] },
      { ids: ['FJ2449'], name: 'Lateral bronchus', facts: [['Lobe', 'Right middle lobe'], ['Supply', 'Lateral segment']] },
      { ids: ['FJ2451'], name: 'Medial bronchus', facts: [['Lobe', 'Right middle lobe'], ['Supply', 'Medial segment']] },
      { ids: ['FJ2441'], name: 'Inferior lingular bronchus', facts: [['Lobe', 'Left upper lobe'], ['Supply', 'Lower part of the lingula']] },
    ],
    names: [
      { ids: ['FJ2541'], name: 'Trachea', aliases: ['Windpipe'], step: 1, hint: 'Follow the airway down from the larynx to its first division.', fact: 'The trachea divides near the level of the sternal angle.' },
      { ids: ['FJ2539'], name: 'Right main bronchus', aliases: ['Right mainstem bronchus', 'Right main stem bronchus', 'Right main bronchus proper'], step: 2, hint: 'Choose the shorter, steeper airway just below the fork.', fact: 'The right main bronchus gives off the upper lobar bronchus first.' },
      { ids: ['FJ2450'], name: 'Left main bronchus', aliases: ['Left mainstem bronchus', 'Left main stem bronchus'], step: 2, hint: 'Find the airway that passes beneath the aortic arch.', fact: 'The left main bronchus supplies two lobes.' },
      { ids: ['FJ3411'], name: 'Aortic arch', aliases: ['Arch of aorta'], step: 2, hint: 'Look for the vessel curving above the airway on the patient’s left.', fact: 'The aortic arch passes over the left main bronchus.' },
    ],
    steps: [
      {
        title: 'Start at the windpipe',
        short: 'Trachea',
        ...spoken(
          { text: 'The trachea, or windpipe, begins below the larynx. The esophagus runs behind it and continues past the airway fork.', labels: [['FJ2541', 'Trachea'], ['FJ2563', 'Esophagus']] },
          { text: 'Near the sternal angle, the trachea divides into two main bronchi. The ridge inside the fork, the carina, is not a separate part here.', labels: [['FJ2541', 'Trachea']] },
        ),
        cue: 'Follow the highlighted trachea down to the split. The esophagus keeps going behind it.',
      },
      {
        title: 'Compare the two main branches',
        short: 'Main bronchi',
        ...spoken(
          { text: 'The right main bronchus is usually shorter, wider and more vertical. An inhaled object often enters it, although body position matters.', labels: [['FJ2539', 'Right main bronchus'], ['FJ2450', 'Left main bronchus']] },
          { text: 'The longer left main bronchus passes under the aortic arch. Each main bronchus here includes the beginnings of smaller branches.', labels: [['FJ2450', 'Left main bronchus'], ['FJ3411', 'Aortic arch']] },
        ),
        clinical: 'Because the right bronchus runs more nearly straight down, food or a small object that is breathed in often ends up on the right. Body position matters too.',
        cue: 'Trace the highlighted left bronchus under the arch. Then turn the model and check which side is the patient’s right.',
      },
      {
        title: 'Find the first branch on the right',
        target: 'Right upper lobe branches',
        short: 'Upper lobe',
        ...spoken(
          { text: 'Of the three right lobes, the upper lobe receives its branch first. Follow the apical branch toward the top of the lung.', labels: [['FJ2454', 'Apical bronchus']] },
          { text: 'Trace the right main bronchus to the upper lobe branch. Beyond that branch, a blockage in the bronchus intermedius can spare the upper lobe but affect both remaining lobes.', labels: [['FJ2539', 'Right main bronchus']], highlight: ['FJ2539'] },
        ),
        cue: 'Follow the three branches of the right upper lobe back to where they meet. Which branch runs toward the top of the lung?',
      },
      {
        title: 'Go one size smaller',
        target: 'Right middle lobe branches',
        short: 'Segments',
        ...spoken(
          { text: 'Each lobar bronchus supplies a whole lobe. Its segmental bronchi each supply a smaller region called a bronchopulmonary segment.', labels: [['FJ2449', 'Lateral bronchus'], ['FJ2451', 'Medial bronchus']] },
          { text: 'In the right middle lobe, one branch runs medially toward the heart. The other runs laterally toward the chest wall.', labels: [['FJ2451', 'Medial bronchus'], ['FJ2449', 'Lateral bronchus']] },
        ),
        cue: 'Compare these two branches, which point forward, with the ones heading down toward the diaphragm.',
      },
      {
        title: 'Compare the left lung',
        target: 'Lingula branches',
        short: 'Lingula',
        ...spoken(
          { text: 'Only the airways are shown. The highlighted branches supply the lingula, a tongue-shaped part of the left upper lobe beside the heart.', labels: [['FJ2441', 'Inferior lingular bronchus']] },
          { text: 'Trace these branches back to the left main bronchus. It supplies two lobes. The lingula occupies a position similar to the right middle lobe.', labels: [['FJ2450', 'Left main bronchus']], highlight: ['FJ2450'] },
        ),
        cue: 'Follow the lingular branches back to the left upper lobe bronchus. Compare their position with the middle lobe branches on the right.',
      },
    ],
    questions: [
      {
        prompt: 'Select the airway just above the split, before air goes to the right or left lung.',
        explanation: 'This is the trachea. The carina is the ridge inside its lower end, where it splits. The esophagus runs behind it.',
      },
      {
        prompt: 'Select the main airway that passes under the arch of the aorta to reach its lung.',
        explanation: 'This is the left main bronchus. You are looking from behind here, so the patient’s left is on your left.',
      },
      {
        prompt: 'Select the main airway that sends off a branch to the upper lobe before it continues as the bronchus intermedius.',
        explanation: 'This is the right main bronchus. The upper lobe branch comes off first, and what continues feeds the middle and lower lobes.',
      },
      {
        prompt: 'Something blocks the bronchus intermedius, just past the upper lobe branch. Which part of the right lung still gets air directly?',
        explanation: 'The upper lobe branch comes off before the blockage, so it stays open. The middle and lower lobes both depend on the airway that is blocked.',
      },
      {
        prompt: 'Only the medial branch of the right middle lobe is blocked. Which neighbor still gets air from the same parent airway?',
        explanation: 'The middle lobe bronchus splits into a medial and a lateral branch. The blockage is past the split, so the lateral segment keeps its own branch.',
      },
    ],
    sources: [openstax('Organs and structures of the respiratory system', '22-1-organs-and-structures-of-the-respiratory-system'), openstax('The lungs', '22-2-the-lungs')],
  }),
  breathing,
  reworded('cardiac-flow', {
    title: 'How blood moves through the heart',
    objectives: [
      'Name the four chambers and find them on a heart in the body.',
      'Put the four valves in order along the path of the blood.',
      'Predict where blood backs up when a valve is narrow or leaky.',
    ],
    summary: 'Follow blood through four chambers and four valves, then work out what happens when a valve does not open or close properly.',
    notes: [
      { ids: ['FJ2423'], name: 'Right ventricle', facts: [['Position', 'Forms most of the front of the heart'], ['Outlet', 'Pulmonary valve']] },
      { ids: ['FJ2422'], name: 'Left ventricle', facts: [['Landmark', 'Forms the apex'], ['Outlet', 'Aortic valve']] },
      { ids: ['FJ2425'], name: 'Left atrium', facts: [['Inflow', 'Pulmonary veins'], ['Outlet', 'Mitral valve']] },
      { ids: ['FJ2424'], name: 'Right atrium', facts: [['Inflow', 'Superior and inferior venae cavae'], ['Outlet', 'Tricuspid valve']] },
      { ids: ['FJ2966'], name: 'Pulmonary trunk', facts: [['Origin', 'Right ventricle'], ['Branches', 'Right and left pulmonary arteries']] },
      { ids: ['FJ2417', 'FJ2427', 'FJ2434'], name: 'Pulmonary valve', facts: [['Location', 'At the origin of the pulmonary trunk'], ['Closure', 'Prevents backflow into the right ventricle']] },
      { ids: ['FJ2420', 'FJ2432'], name: 'Mitral valve', facts: [['Leaflets', 'Anterior and posterior'], ['Closure', 'Prevents backflow into the left atrium']] },
      { ids: ['FJ3413'], name: 'Ascending aorta', facts: [['Origin', 'Left ventricle'], ['Continuation', 'Aortic arch']] },
      { ids: ['FJ3040'], name: 'Right inferior pulmonary vein', facts: [['Source', 'Right lower lobe'], ['Destination', 'Left atrium']] },
    ],
    names: [
      { ids: ['FJ2423'], name: 'Right ventricle', aliases: ['Cavity of right ventricle'], step: 1, hint: 'Find the chamber that faces the sternum and pumps blood to the lungs.', fact: 'The right ventricle ejects blood through the pulmonary valve.' },
      { ids: ['FJ2422'], name: 'Left ventricle', aliases: ['Cavity of left ventricle'], step: 1, hint: 'Find the chamber that tapers to the apex of the heart.', fact: 'The left ventricle pumps blood into the aorta.' },
      { ids: ['FJ2425'], name: 'Left atrium', aliases: ['Cavity of left atrium'], step: 2, hint: 'Find the posterior chamber that receives blood from both lungs.', fact: 'The left atrium empties through the mitral valve.' },
      { ids: ['FJ2424'], name: 'Right atrium', aliases: ['Cavity of right atrium'], step: 2, hint: 'Trace the venae cavae to the chamber they enter.', fact: 'The right atrium receives most of the blood returning from the body.' },
    ],
    steps: [
      {
        title: 'Look at the heart from the front',
        short: 'Front',
        ...spoken(
          { text: 'These casts show the spaces that fill with blood, not the heart muscle. The right ventricle forms most of the surface facing the sternum.', labels: [['FJ2423', 'Right ventricle']] },
          { text: 'Blood enters the right ventricle through the tricuspid valve. The left ventricle forms the apex, which points down and to the patient’s left.', labels: [['FJ2422', 'Left ventricle'], ['FJ2423', 'Right ventricle']] },
        ),
        cue: 'Turn the heart toward the patient’s left and watch the tip come into view.',
      },
      {
        title: 'Look at it from behind',
        short: 'Back',
        ...spoken(
          { text: 'The left atrium forms most of the back of the heart. Usually four pulmonary veins bring it oxygenated blood from the lungs.', labels: [['FJ2425', 'Left atrium']] },
          { text: 'The two venae cavae return blood from the body to the right atrium. Veins carry blood toward the heart regardless of oxygen content.', labels: [['FJ2424', 'Right atrium'], ['FJ2425', 'Left atrium']] },
        ),
        cue: 'Count the pulmonary veins. Trace one from each side to the left atrium.',
      },
      {
        title: 'Follow the right side out to the lungs',
        target: 'Pulmonary valve',
        short: 'To the lungs',
        ...spoken(
          { text: 'With the chambers hidden, trace the right heart valves. Blood enters through the tricuspid valve and leaves through the pulmonary valve.', labels: [['FJ2417', 'Pulmonary valve']] },
          { text: 'As the right ventricle contracts, blood passes into the pulmonary trunk. Follow the trunk to its two branches, one for each lung.', labels: [['FJ2966', 'Pulmonary trunk']], highlight: ['FJ2966'] },
        ),
        cue: 'Start at the fork and trace backward until you reach the valve.',
      },
      {
        title: 'Follow the left side out to the body',
        target: 'Mitral valve',
        short: 'To the body',
        ...spoken(
          { text: 'During filling, or diastole, the mitral valve opens between the left atrium and left ventricle.', labels: [['FJ2420', 'Mitral valve']] },
          { text: 'During contraction, or systole, the mitral valve closes. When ventricular pressure exceeds aortic pressure, the aortic valve opens and blood enters the ascending aorta.', labels: [['FJ3413', 'Ascending aorta']], highlight: ['FJ3413'] },
        ),
        cue: 'Find the two leaflets of the mitral valve. Then trace the ascending aorta back to the aortic valve.',
      },
      {
        title: 'Work backward from a stuck valve',
        target: 'Pulmonary veins',
        clinical: 'A narrow valve is called stenosis, and a leaky one is called regurgitation. In the mitral valve, either one can raise the pressure in the left atrium.',
        short: 'Back pressure',
        ...spoken(
          { text: 'Follow the highlighted pulmonary veins into the left atrium. In mitral stenosis, pressure rises first in this chamber, then in the veins and lungs.', labels: [['FJ3040', 'Right inferior pulmonary vein'], ['FJ2425', 'Left atrium']] },
          { text: 'Stenosis narrows the outlet of the left atrium. In mitral regurgitation, blood leaks back into this chamber during systole. The model shows a normal heart.', labels: [['FJ2425', 'Left atrium']], highlight: ['FJ2425'] },
        ),
        cue: 'Find the left atrium and left ventricle. If the mitral valve leaked, which way would blood flow between them during contraction?',
      },
    ],
    questions: [
      {
        prompt: 'A red blood cell has just passed through the tricuspid valve. Select the chamber it enters.',
        explanation: 'It is now in the right ventricle, the chamber just behind the sternum. Next it goes through the pulmonary valve toward the lungs.',
      },
      {
        prompt: 'The mitral valve is too narrow. Select the chamber where blood backs up first.',
        explanation: 'Blood waits in the left atrium, the chamber just before the mitral valve. From there the pressure can spread back into the pulmonary veins.',
      },
      {
        prompt: 'Select the valve that stops blood in the body’s largest artery from falling back into the heart.',
        recallPrompt: 'Name the valve that stops blood in the body’s largest artery from falling back into the left ventricle.',
        explanation: 'This is the aortic valve. When the left ventricle relaxes, the pressure in the aorta is higher, and that pushes the valve shut.',
      },
      {
        prompt: 'The ventricles are squeezing and blood is leaving the heart. Which two valves are open?',
        explanation: 'The pulmonary and aortic valves are the two ways out, so they are open. The tricuspid and mitral valves are closed to keep blood from going back into the atria.',
      },
      {
        prompt: 'While the ventricles squeeze, some blood leaks into the chamber at the back of the heart. Which way is it going?',
        explanation: 'The chamber at the back is the left atrium. Blood gets into it from the left ventricle when the mitral valve does not close fully. A leaky aortic valve would let blood back in while the heart relaxes, not while it squeezes.',
      },
    ],
    sources: [openstax('Heart anatomy', '19-1-heart-anatomy')],
  }),
  arteryTour,
  veinTour,
  lymphTour,
  bellyWall,
  mouthTour,
  digestiveTour,
  stomachTour,
  reworded('pancreatic-relations', {
    title: 'The pancreas and its neighbors',
    summary: 'Look behind the stomach, find the pancreas, and see why a small problem in the wrong spot can block two ducts at once.',
    objectives: [
      'Find the head and tail of the pancreas from the organs beside them.',
      'Show where two veins join to form the portal vein.',
      'Explain why a lump in the head of the pancreas can cause jaundice.',
    ],
    notes: [
      { ids: ['FJ2564'], name: 'Stomach', facts: [['Outlet', 'The pylorus opens into the duodenum'], ['Behind it', 'A space behind the stomach separates it from the pancreas']] },
      { ids: ['FJ2561'], name: 'Spleen', facts: [['Position', 'To the left of the stomach'], ['Hilum', 'Vessels enter and leave near the pancreatic tail']] },
      { ids: ['FJ2573'], name: 'Duodenum', facts: [['Origin', 'Begins at the pylorus'], ['Relation', 'Curves around the pancreatic head']] },
      { ids: ['FJ1895'], name: 'Pancreas', facts: [['Head', 'Within the duodenal curve'], ['Tail', 'Extends toward the splenic hilum']] },
      { ids: ['FJ3640'], name: 'Splenic artery', facts: [['Origin', 'Celiac trunk'], ['Course', 'Usually winds along the upper pancreatic border']] },
      { ids: ['FJ3641'], name: 'Splenic vein', facts: [['Course', 'Behind the pancreas'], ['Union', 'Joins the superior mesenteric vein']] },
      { ids: ['FJ3647'], name: 'Superior mesenteric vein', facts: [['Drainage', 'Small intestine and part of the colon'], ['Union', 'Meets the splenic vein behind the pancreatic neck']] },
      { ids: ['FJ1853'], name: 'Portal vein', facts: [['Formation', 'Union of the splenic and superior mesenteric veins'], ['Destination', 'Liver']] },
      { ids: ['FJ1896'], name: 'Pancreatic duct', facts: [['Contents', 'Pancreatic secretions'], ['Outlet', 'Usually the major duodenal papilla']] },
    ],
    names: [
      { ids: ['FJ2564'], name: 'Stomach', step: 1, hint: 'Find the hollow organ that empties through the pylorus.', fact: 'The stomach lies directly in front of the space that separates it from the pancreas.' },
      { ids: ['FJ2573'], name: 'Duodenum', step: 2, hint: 'Trace the first part of the small intestine around the head of the gland.', fact: 'The duodenum receives bile and pancreatic secretions.' },
      { ids: ['FJ1895'], name: 'Pancreas', step: 2, hint: 'Follow the gland from the intestinal curve toward the spleen.', fact: 'The neck of the pancreas lies in front of the origin of the portal vein.' },
      { ids: ['FJ2561'], name: 'Spleen', step: 2, hint: 'Find the organ beside the tail of the gland on the patient’s left.', fact: 'The splenic vessels enter and leave the spleen at its hilum.' },
    ],
    steps: [
      {
        short: 'Stomach',
        ...spoken(
          { text: 'The stomach lies in front of the pancreas. A narrow space behind the stomach separates them.', labels: [['FJ2564', 'Stomach']] },
          { text: 'On the patient’s left, the spleen lies near the narrow end of the pancreas. Use it to locate the tail.', labels: [['FJ2561', 'Spleen']], highlight: ['FJ2561'] },
        ),
        cue: 'Follow the stomach to the pylorus, where it empties into the duodenum. Turn the model to see what lies behind the stomach.',
      },
      {
        title: 'Use the duodenum to find the head',
        short: 'Head and tail',
        ...spoken(
          { text: 'The duodenum begins at the pylorus. Its C-shaped curve surrounds the head of the pancreas on the patient’s right.', labels: [['FJ2573', 'Duodenum'], ['FJ1895', 'Pancreas']] },
          { text: 'Trace the neck and body toward the tail at the splenic hilum, where vessels enter and leave. Surgery near the spleen can injure the tail.', labels: [['FJ1895', 'Pancreas'], ['FJ2561', 'Spleen']] },
        ),
        cue: 'Trace the pancreas from the curve of the duodenum all the way to the spleen.',
        clinical: 'The tail and the spleen are so close that disease or surgery at one can affect the other.',
      },
      {
        title: 'Tell the artery from the vein',
        short: 'Splenic vessels',
        ...spoken(
          { text: 'From behind, follow the splenic vein from the spleen toward the midline. It runs along the back of the pancreas.', labels: [['FJ3641', 'Splenic vein']] },
          { text: 'Compare the straighter vein with the splenic artery. The artery arises from the celiac trunk, a branch of the aorta, and usually winds along the upper pancreatic border.', labels: [['FJ3640', 'Splenic artery']], highlight: ['FJ3640'] },
        ),
        cue: 'You are looking from behind. Follow the vein away from the spleen, toward the middle.',
      },
      {
        title: 'Watch two veins become one',
        short: 'Portal vein',
        ...spoken(
          { text: 'The pancreas is hidden. Trace the portal vein back to its origin behind the pancreatic neck. It carries absorbed nutrients from the gut to the liver.', labels: [['FJ1853', 'Portal vein']] },
          { text: 'Follow the superior mesenteric vein (SMV) up from the intestines. Where it meets the splenic vein, the portal vein begins.', labels: [['FJ3647', 'Superior mesenteric vein'], ['FJ3641', 'Splenic vein']], highlight: ['FJ3647', 'FJ3641'] },
        ),
        cue: 'Trace the splenic and superior mesenteric veins to their junction. Which vessel carries blood away from it?',
      },
      {
        title: 'Follow the digestive juice',
        short: 'Duct',
        ...spoken(
          { text: 'Pancreatic juice travels toward the head through the main pancreatic duct. It usually joins the bile duct before opening at the major duodenal papilla.', labels: [['FJ1896', 'Pancreatic duct']] },
          { text: 'The ducts can open separately. Only the pancreatic duct is shown. A mass in the head can compress both ducts and obstruct bile flow.', labels: [['FJ1896', 'Pancreatic duct'], ['FJ2573', 'Duodenum']] },
          { text: 'When bile cannot drain, bilirubin can accumulate in the blood. The resulting yellow discoloration of the eyes and skin is called jaundice.', labels: [['FJ1896', 'Pancreatic duct']] },
        ),
        cue: 'Follow the highlighted duct from the tail toward the duodenum.',
        clinical: 'A lump in the head can squeeze both ducts. If bile cannot drain, a yellow pigment called bilirubin builds up in the blood and turns the skin and eyes yellow. That is jaundice.',
      },
    ],
    questions: [
      {
        prompt: 'Select the gland whose neck lies in front of the spot where the splenic vein and the superior mesenteric vein join.',
        explanation: 'This is the pancreas. The portal vein forms right behind its neck. The duodenum wraps around the head, and the tail reaches the spleen.',
      },
      {
        prompt: 'Select the part of the intestine where bile and pancreatic juice usually empty.',
        explanation: 'This is the duodenum. The opening, the major papilla, is on its inner wall, beside the head of the pancreas.',
      },
      {
        prompt: 'Select the organ that sits at the tail end of the pancreas.',
        explanation: 'This is the spleen. The tail reaches toward its hilum, where the splenic vessels enter and leave.',
      },
      {
        prompt: 'A lump lies right behind the neck of the pancreas. Which two veins join at that spot?',
        explanation: 'The splenic vein and the superior mesenteric vein join behind the neck to form the portal vein.',
      },
      {
        prompt: 'The pancreatic duct and the bile duct are both swollen because one lump is blocking them. Where is the lump most likely to be?',
        explanation: 'The two ducts come together in the head, just before the duodenum. A lump in the tail would be too far away to block the bile duct.',
      },
    ],
    sources: [openstax('Accessory organs in digestion: the liver, pancreas, and gallbladder', '23-6-accessory-organs-in-digestion-the-liver-pancreas-and-gallbladder')],
  }),
  reworded('renal-drainage', {
    title: 'How urine leaves the kidney',
    objectives: [
      'Tell the outer part of the kidney from the inner part.',
      'Follow urine through the kidney in the right order.',
      'Use the swollen parts to work out where a blockage sits.',
    ],
    summary: 'Open up a kidney, follow urine from where it drips out to the tube that carries it away, and learn to spot where a blockage is.',
    notes: [
      { ids: ['HRAF0556'], name: 'Renal cortex', facts: [['Position', 'Outer tissue beneath the capsule'], ['Extensions', 'Columns between the pyramids']] },
      { ids: ['HRAF0592'], name: 'Ureter', facts: [['Origin', 'Renal pelvis'], ['Destination', 'Urinary bladder']] },
      { ids: ['HRAF0557'], name: 'Renal column', facts: [['Tissue', 'An extension of cortex'], ['Location', 'Between medullary pyramids']] },
      { ids: ['HRAF0574'], name: 'Renal pyramid', facts: [['Base', 'Faces the cortex'], ['Apex', 'Forms the renal papilla']] },
      { ids: ['HRAF0564'], name: 'Renal papilla', facts: [['Location', 'Tip of a pyramid'], ['Drainage', 'Into a minor calyx']] },
      { ids: ['HRAF0584'], name: 'Minor calyx', facts: [['Shape', 'A cup around a papilla'], ['Drainage', 'Into a major calyx']] },
      { ids: ['HRAF0590'], name: 'Major calyx', facts: [['Inflow', 'Several minor calyces'], ['Drainage', 'Into the renal pelvis']] },
      { ids: ['HRAF0591'], name: 'Renal pelvis', facts: [['Inflow', 'Major calyces'], ['Outlet', 'Ureter']] },
    ],
    names: [
      { ids: ['HRAF0556'], name: 'Renal cortex', aliases: ['Cortex of kidney', 'Right renal cortex', 'Outer cortex of kidney (right)'], step: 1, hint: 'Find the outer layer exposed by removing the capsule.', fact: 'The renal cortex extends between the pyramids as columns.' },
      { ids: ['HRAF0574'], name: 'Renal pyramid', aliases: ['Medullary pyramid', 'Right renal pyramid', 'Renal pyramid g (right)'], step: 3, hint: 'Identify the cone of medullary tissue with its broad base facing outward.', fact: 'The collecting ducts converge toward the tip of the renal pyramid.' },
      { ids: ['HRAF0584'], name: 'Minor calyx', aliases: ['Minor renal calyx', 'Right minor calyx', 'Minor calyx g (right)'], step: 4, hint: 'Look for the small cup that fits over one papilla.', fact: 'Several minor calyces drain into a major calyx.' },
      { ids: ['HRAF0591'], name: 'Renal pelvis', aliases: ['Right renal pelvis', 'Renal pelvis (right)'], step: 5, hint: 'Find the funnel where the three largest branches meet.', fact: 'The renal pelvis narrows into the ureter at the ureteropelvic junction.' },
    ],
    steps: [
      {
        title: 'Open the kidney',
        short: 'Cortex',
        ...spoken(
          { text: 'The capsule has been removed from this right kidney. The cortex is the outer layer of tissue, and the medulla lies deeper.', labels: [['HRAF0556', 'Renal cortex']] },
          { text: 'Find the hilum, the notch facing the spine. Vessels pass through it, and urine leaves the kidney on its way to the bladder through the ureter.', labels: [['HRAF0592', 'Ureter']], highlight: ['HRAF0592'] },
        ),
        cue: 'Find the notch, then follow the ureter, the tube that carries urine to the bladder, back up to it.',
      },
      {
        title: 'Look between the pyramids',
        short: 'Columns',
        ...spoken(
          { text: 'Most of the cortex is hidden. The tissue extending between the cone-shaped pyramids of the medulla is also cortex.', labels: [['HRAF0557', 'Renal column']] },
          { text: 'These extensions are renal columns. One pyramid and its surrounding cortex form a renal lobe.', labels: [['HRAF0557', 'Renal column']] },
        ),
        cue: 'Trace a highlighted column down between two pyramids.',
      },
      {
        title: 'Find where urine drips out',
        short: 'Papilla',
        ...spoken(
          { text: 'The broad base of this renal pyramid faces the cortex. Its highlighted tip, the renal papilla, points toward the collecting system.', labels: [['HRAF0564', 'Renal papilla']] },
          { text: 'Collecting ducts run through the pyramid and deliver urine through tiny openings at the papilla. The cup that receives it is hidden.', labels: [['HRAF0574', 'Renal pyramid']], highlight: ['HRAF0574'] },
        ),
        cue: 'Turn the pyramid until you can see the tip. The cup has been moved away.',
      },
      {
        title: 'Put the cup back',
        short: 'Calyces',
        ...spoken(
          { text: 'A minor calyx fits over a papilla and receives its urine. The plural of calyx is calyces.', labels: [['HRAF0584', 'Minor calyx']] },
          { text: 'Several minor calyces join to form a major calyx. Follow the larger branch to the funnel called the renal pelvis.', labels: [['HRAF0590', 'Major calyx'], ['HRAF0591', 'Renal pelvis']], highlight: ['HRAF0590', 'HRAF0591'] },
        ),
        cue: 'Start at a small cup, the minor calyx. Follow its branch through a major calyx to the renal pelvis.',
      },
      {
        title: 'Follow the funnel into the tube',
        clinical: 'On a scan, look for the place where a wide space turns normal again. The blockage is usually right there.',
        short: 'Outflow',
        ...spoken(
          { text: 'Three major calyces drain into this renal pelvis. The funnel narrows into the ureter at the ureteropelvic junction.', labels: [['HRAF0591', 'Renal pelvis'], ['HRAF0592', 'Ureter']] },
          { text: 'Trace the funnel to its narrow outlet. If this junction is blocked, urine backs up and can dilate the renal pelvis and calyces above it.', labels: [['HRAF0591', 'Renal pelvis']] },
        ),
        cue: 'What would swell if only one major calyx were blocked?',
      },
    ],
    questions: [
      {
        prompt: 'The outer cortex is hidden. Select a part of the cortex that dips down between the pyramids.',
        explanation: 'These are the renal columns. They are part of the cortex, even though they reach deep between the pyramids.',
      },
      {
        prompt: 'You are holding one pyramid with the cortex that surrounds it. What is this piece called?',
        options: ['Renal lobe', 'Renal column', 'Major calyx', 'Renal pelvis'],
        explanation: 'One pyramid plus its cortex is a renal lobe. A renal column is only the cortex between two pyramids, and the renal pelvis is the funnel that collects urine.',
      },
      {
        prompt: 'Select any of the small cups that catch urine straight from the tip of a pyramid.',
        recallPrompt: 'Name the type of small cup that catches urine straight from the tip of a pyramid.',
        explanation: 'These are the minor calyces. Several of them join to form each major calyx.',
      },
      {
        prompt: 'Select the funnel that all the larger cups empty into, just before the ureter.',
        explanation: 'This is the renal pelvis. It narrows at the junction between the renal pelvis and ureter, where the ureter begins.',
      },
      {
        prompt: 'The funnel and all the cups in the right kidney are swollen, but the ureter below looks normal. Where is the blockage?',
        explanation: 'Everything above the junction between the renal pelvis and ureter is swollen and the ureter below is normal, so the blockage sits at that junction. If only one calyx were blocked, only the part that drains into it would swell.',
      },
    ],
    sources: [openstax('Gross anatomy of the kidney', '25-3-gross-anatomy-of-the-kidney')],
  }),
  reworded('male-pelvic-organs', {
    title: 'Bladder, prostate and the path of sperm',
    summary: 'See how the bladder, prostate and rectum fit together, and find the place where the paths for urine and sperm meet.',
    objectives: [
      'Place the bladder, prostate and rectum from front to back.',
      'Tell the tube that carries urine from the one that carries sperm.',
      'Explain why a larger prostate can make it hard to urinate.',
    ],
    notes: [
      { ids: ['FJ3149'], name: 'Urinary bladder', facts: [['Role', 'Stores urine'], ['Outlet', 'The urethra begins at the bladder neck.']] },
      { ids: ['FJ3139'], name: 'Prostate', facts: [['Base', 'Against the bladder neck'], ['Apex', 'The narrower lower end']] },
      { ids: ['FJ2571'], name: 'Rectum', facts: [['Position', 'Behind the prostate'], ['Contents', 'Stool before defecation']] },
      { ids: ['FJ3148'], name: 'Urethra', facts: [['Origin', 'Bladder neck'], ['Course', 'Passes through the prostate']] },
      { ids: ['FJ3146'], name: 'Right ureter', facts: [['From', 'Right kidney'], ['To', 'Urinary bladder']] },
      { ids: ['FJ3140'], name: 'Right ductus deferens', facts: [['Also called', 'Vas deferens'], ['Contents', 'Sperm from the epididymis']] },
      { ids: ['FJ3143'], name: 'Right seminal vesicle', facts: [['Position', 'Behind the bladder'], ['Product', 'Fluid that contributes to semen']] },
    ],
    names: [
      { ids: ['FJ3149'], name: 'Urinary bladder', step: 1, hint: 'Find the reservoir above the gland at the outlet.', fact: 'The urinary bladder empties through the urethra at its neck.' },
      { ids: ['FJ3139'], name: 'Prostate', aliases: ['Prostate gland'], step: 2, hint: 'Look for the gland with a broad base just below the bladder.', fact: 'The prostate surrounds the first part of the urethra.' },
      { ids: ['FJ3148'], name: 'Urethra', step: 2, hint: 'Find the single tube emerging below the gland at the bladder outlet.', fact: 'The urethra carries urine from the bladder through the prostate.' },
      { ids: ['FJ3143'], name: 'Right seminal vesicle', step: 4, hint: 'Look for the lobulated gland behind the bladder on the patient’s right.', fact: 'The right seminal vesicle lies lateral to the expanded end of the ductus deferens.' },
    ],
    steps: [
      {
        title: 'See what sits where',
        short: 'Pelvic organs',
        ...spoken(
          { text: 'Use the bladder to identify the front of the pelvis. The rectum lies behind it.', labels: [['FJ3149', 'Urinary bladder'], ['FJ2571', 'Rectum']] },
          { text: 'Look below the bladder, in front of the rectum. The urethra carries urine through the prostate and out of the body.', labels: [['FJ3139', 'Prostate'], ['FJ3148', 'Urethra']], highlight: ['FJ3139', 'FJ3148'] },
        ),
        cue: 'Find the prostate just below the bladder. Turn the model to locate the rectum behind them.',
      },
      {
        title: 'Look at the way out of the bladder',
        short: 'Bladder outlet',
        ...spoken(
          { text: 'Trace the prostate from its broad base against the bladder to its narrower apex below.', labels: [['FJ3139', 'Prostate'], ['FJ3149', 'Urinary bladder']] },
          { text: 'Find the urethra emerging below the gland. Inside, the transition zone surrounds the upper urethra. The model shows the prostate as one piece.', labels: [['FJ3148', 'Urethra']], highlight: ['FJ3148'] },
          { text: 'Benign enlargement often begins in the transition zone. Growth here can compress the urethra and slow urine flow.', labels: [['FJ3139', 'Prostate']] },
        ),
        clinical: 'Noncancerous growth of the prostate usually starts in the transition zone. It surrounds the urethra, so the growth can squeeze the tube and slow the flow of urine.',
        cue: 'Trace the urethra up to the lower edge of the prostate. Picture the part hidden within the gland.',
      },
      {
        title: 'Tell two tubes apart',
        target: 'Ureters',
        short: 'Crossing ducts',
        ...spoken(
          { text: 'With the rectum removed, trace the two highlighted ureters down to the back of the bladder. They carry urine from the kidneys.', labels: [['FJ3146', 'Right ureter'], ['FJ3149', 'Urinary bladder']] },
          { text: 'Each ductus deferens carries sperm from the epididymis. Near the bladder it crosses over the ureter and turns toward the midline.', labels: [['FJ3140', 'Right ductus deferens'], ['FJ3146', 'Right ureter']], highlight: ['FJ3140'] },
        ),
        cue: 'Trace both ureters to the bladder. Which tubes cross over them?',
      },
      {
        title: 'Find the glands behind the bladder',
        target: 'Seminal vesicles',
        short: 'Seminal vesicles',
        ...spoken(
          { text: 'Find the paired seminal vesicles behind the bladder and above the prostate. They produce much of the fluid in semen.', labels: [['FJ3143', 'Right seminal vesicle'], ['FJ3139', 'Prostate']] },
          { text: 'Follow the right ductus deferens toward its widened end, the ampulla. The seminal vesicle lies lateral to the ampulla.', labels: [['FJ3140', 'Right ductus deferens'], ['FJ3143', 'Right seminal vesicle']] },
        ),
        cue: 'Trace the two tubes toward the middle, then find a highlighted gland on the outer side of each.',
      },
      {
        title: 'Find where the two paths meet',
        short: 'Shared outlet',
        ...spoken(
          { text: 'Above the prostate, the duct of each seminal vesicle joins the ductus deferens to form an ejaculatory duct. These short ducts are not shown.', labels: [['FJ3143', 'Right seminal vesicle'], ['FJ3139', 'Prostate']] },
          { text: 'Both ejaculatory ducts pass through the prostate and open into the urethra. Beyond these openings, urine and semen share the same passage.', labels: [['FJ3139', 'Prostate']] },
        ),
        cue: 'Use the two glands and the highlighted prostate to picture where the two paths join.',
      },
    ],
    questions: [
      {
        prompt: 'Select the gland that sits just under the bladder, in front of the rectum.',
        explanation: 'This is the prostate. The urethra runs through it. Its back surface lies against the front of the rectum, which is why a doctor can feel it with a rectal exam.',
      },
      {
        prompt: 'Select one of the two glands behind the bladder that add fluid to semen.',
        recallPrompt: 'Name the paired glands behind the bladder that add fluid to semen.',
        explanation: 'These are the seminal vesicles. Each lies on the outer side of the ductus deferens. Its duct joins the ductus to form an ejaculatory duct.',
      },
      {
        prompt: 'Select the hollow organ that empties into the urethra.',
        explanation: 'This is the bladder. Two ureters bring urine in, and one urethra takes it out.',
      },
      {
        prompt: 'At the back of the bladder, which tube crosses over the ureter before turning toward the middle?',
        explanation: 'The ductus deferens crosses above the ureter on its way to the prostate. The ejaculatory duct forms after that crossing.',
      },
      {
        prompt: 'Why can growth in the transition zone make it hard to empty the bladder?',
        explanation: 'The transition zone wraps around the first part of the urethra inside the prostate. When it grows, it can narrow the tube that urine has to pass through.',
      },
    ],
    sources: [openstax('Anatomy and physiology of the testicular reproductive system', '27-1-anatomy-and-physiology-of-the-testicular-reproductive-system')],
  }),
  reworded('pelvic-relations', {
    title: 'The uterus, the ovaries and their neighbors',
    objectives: [
      'Place the bladder, uterus and rectum, and find the low spaces between them.',
      'Show where the ureter passes under the uterine artery.',
      'Follow the path from the ovary to the uterus.',
    ],
    summary: 'Place the organs of the female pelvis from front to back, follow a tube that surgeons watch closely, and trace the path of an egg.',
    notes: [
      { ids: ['HRAF0441'], name: 'Cervix', facts: [['Position', 'Lower end of the uterus'], ['Canal', 'Connects the uterine cavity and vagina']] },
      { ids: ['HRAF0406'], name: 'Vagina', facts: [['Upper end', 'Surrounds the projecting cervix'], ['Neighbor', 'Rectum behind it']] },
      { ids: ['HRAF0609'], name: 'Bladder dome', facts: [['Organ', 'Urinary bladder'], ['Position', 'In front of the uterus']] },
      { ids: ['HRAF0435'], name: 'Body of uterus', facts: [['Location', 'Above the cervix'], ['Inside', 'The uterine cavity']] },
      { ids: ['HRAF0524'], name: 'Rectum', facts: [['Position', 'Behind the uterus and vagina'], ['Anterior recess', 'Rectouterine pouch']] },
      { ids: ['HRAF0608'], name: 'Left ureter', facts: [['Function', 'Carries urine to the bladder'], ['Crossing', 'Beneath the left uterine artery']] },
      { ids: ['HRAF0629'], name: 'Left uterine artery', facts: [['Supply', 'Uterus'], ['Crossing', 'Above the ureter near the cervix']] },
      { ids: ['HRAF0432'], name: 'Left ovary', facts: [['Function', 'Releases an egg at ovulation'], ['Medial attachment', 'Ovarian ligament']] },
      { ids: ['HRAF0425'], name: 'Left ovarian ligament', facts: [['From', 'Ovary'], ['To', 'Uterus']] },
      { ids: ['HRAF0424'], name: 'Left suspensory ligament', facts: [['Attachment', 'Lateral pelvic wall'], ['Contents', 'Ovarian vessels']] },
      { ids: ['HRAF0413'], name: 'Left fimbriae', facts: [['Shape', 'Fringes at the end of the uterine tube'], ['Role', 'Help guide the egg into the tube']] },
      { ids: ['HRAF0415'], name: 'Left tubal ampulla', facts: [['Organ', 'Uterine tube'], ['Location', 'Between the infundibulum and isthmus']] },
      { ids: ['HRAF0414'], name: 'Left tubal isthmus', facts: [['Shape', 'Narrow segment of the uterine tube'], ['Direction', 'Leads toward the uterus']] },
    ],
    names: [
      { ids: ['HRAF0441'], name: 'Cervix', step: 1, hint: 'Find the lower end of the uterus projecting into the vagina.', fact: 'The cervical canal connects the uterine cavity with the vagina.' },
      { ids: ['HRAF0608'], name: 'Left ureter', step: 3, hint: 'Trace the tube passing beneath the artery near the left side of the cervix.', fact: 'The left ureter carries urine past the cervix to the bladder.' },
      { ids: ['HRAF0432'], name: 'Left ovary', step: 4, hint: 'Find the left gonad between its uterine and pelvic wall attachments.', fact: 'The left ovary releases an egg near the fringed end of the uterine tube.' },
      { ids: ['HRAF0415'], name: 'Left tubal ampulla', aliases: ['Ampulla of left uterine tube', 'Left uterine tube ampulla', 'Ampulla of uterine tube (left)'], step: 5, hint: 'Identify the wide segment of the uterine tube on the patient’s left.', fact: 'The ampulla is the usual site of fertilization.' },
    ],
    steps: [
      {
        title: 'See what sits where',
        short: 'Cervix',
        ...spoken(
          { text: 'Find the cervix, the lower end of the uterus. The bladder lies in front of it and the rectum lies behind it.', labels: [['HRAF0441', 'Cervix'], ['HRAF0609', 'Bladder dome']] },
          { text: 'The cervix projects into the upper vagina. The cervical canal opens into the uterus at the internal os and into the vagina at the external os.', labels: [['HRAF0441', 'Cervix'], ['HRAF0406', 'Vagina']], highlight: ['HRAF0441', 'HRAF0406'] },
        ),
        cue: 'Turn to the other side. Use the bladder to work out which way is front.',
      },
      {
        clinical: 'Fluid runs to the lowest point. When someone is upright, blood or other fluid in the abdomen can collect in the rectouterine pouch.',
        title: 'Find the two low spaces',
        target: 'Uterus',
        short: 'Pelvic recesses',
        ...spoken(
          { text: 'The peritoneum folds between the bladder and uterus to form the vesicouterine pouch. Use the organs as landmarks. The lining is not shown.', labels: [['HRAF0435', 'Body of uterus'], ['HRAF0609', 'Bladder dome']] },
          { text: 'The deeper rectouterine pouch, or pouch of Douglas, lies between the uterus and rectum, just behind the upper vagina.', labels: [['HRAF0435', 'Body of uterus'], ['HRAF0524', 'Rectum']] },
          { text: 'When a person stands upright, fluid in the peritoneal cavity can collect in the low recess between the uterus and rectum.', labels: [['HRAF0435', 'Body of uterus'], ['HRAF0524', 'Rectum']], highlight: ['HRAF0435', 'HRAF0524'] },
        ),
        cue: 'The peritoneum is not shown. Use the uterus to locate the space in front of it and the space behind it.',
      },
      {
        clinical: 'Because the two are so close, the ureter can be injured when the uterine artery is tied during surgery.',
        title: 'Follow the ureter past the uterus',
        short: 'Ureter',
        ...spoken(
          { text: 'Trace the left ureter toward the bladder. It carries urine from the kidney and passes beside the cervix.', labels: [['HRAF0608', 'Left ureter']] },
          { text: 'The uterine artery crosses over the ureter to reach the uterus. A surgeon tying the artery here must avoid injuring the ureter below.', labels: [['HRAF0629', 'Left uterine artery'], ['HRAF0608', 'Left ureter']] },
        ),
        cue: 'Trace the highlighted left ureter to the bladder. Turn the model to separate it from the artery.',
      },
      {
        title: 'See what holds the ovary',
        short: 'Ovary',
        ...spoken(
          { text: 'Follow the highlighted suspensory ligament from the left ovary toward the pelvic wall. This fold of peritoneum carries the ovarian vessels, which are not shown.', labels: [['HRAF0432', 'Left ovary'], ['HRAF0424', 'Left suspensory ligament']] },
          { text: 'Now trace the shorter ovarian ligament in the opposite direction, from the left ovary to the uterus.', labels: [['HRAF0432', 'Left ovary'], ['HRAF0425', 'Left ovarian ligament']], highlight: ['HRAF0425'] },
        ),
        cue: 'Find the left ovary, then follow each attachment away from it.',
      },
      {
        title: 'Trace the path of an egg',
        clinical: 'A fertilized egg normally settles in the lining of the uterus. If it settles somewhere else, that is an ectopic pregnancy, and the ampulla is the most common place.',
        short: 'Uterine tube',
        ...spoken(
          { text: 'Find the ampulla, the widest part of the uterine tube. Follow it toward the left ovary to locate the fringed end of the tube.', labels: [['HRAF0415', 'Left tubal ampulla'], ['HRAF0432', 'Left ovary']] },
          { text: 'After ovulation, the fimbriae guide the egg into the funnel-shaped infundibulum. The egg then reaches the ampulla, where fertilization usually occurs.', labels: [['HRAF0413', 'Left fimbriae'], ['HRAF0415', 'Left tubal ampulla']], highlight: ['HRAF0413', 'HRAF0415'] },
          { text: 'Implantation normally occurs in the uterine lining. Implantation outside the uterine cavity is ectopic, most often in the ampulla.', labels: [['HRAF0415', 'Left tubal ampulla'], ['HRAF0435', 'Body of uterus']] },
          { text: 'Follow the narrow isthmus toward the uterus. The final segment, the intramural part, passes inside the uterine wall and is hidden here.', labels: [['HRAF0414', 'Left tubal isthmus'], ['HRAF0435', 'Body of uterus']], highlight: ['HRAF0414'] },
        ),
        cue: 'Follow the left tube back to the corner of the uterus. The last piece is hidden inside the wall.',
      },
    ],
    questions: [
      {
        prompt: 'One of the two low spaces sits right behind the top of the vagina. Select the organ that forms its back wall.',
        explanation: 'This is the rectum. The rectouterine pouch lies between the uterus and the rectum. The other pouch is in front of the uterus, next to the bladder.',
      },
      {
        prompt: 'The rectum has been removed. Select the lower end of the uterus, the part that dips into the vagina.',
        explanation: 'This is the cervix. Its canal connects the inside of the uterus with the vagina.',
      },
      {
        prompt: 'Near the cervix, which structure passes directly under the uterine artery?',
        explanation: 'The ureter passes under the uterine artery on its way to the bladder. The ovarian artery takes a different route, inside the suspensory ligament.',
      },
      {
        prompt: 'Select the organ that is tied to the uterus by a short cord and to the wall of the pelvis by a fold carrying its blood vessels.',
        explanation: 'This is the left ovary. The ovarian ligament ties it to the uterus, and the suspensory ligament carries its vessels from the pelvic wall.',
      },
      {
        prompt: 'An egg has been fertilized in the usual place and is moving toward the uterus. Which part of the tube does it enter next?',
        explanation: 'Fertilization usually happens in the ampulla. The next part is the isthmus, then the short piece inside the wall of the uterus.',
      },
    ],
    sources: [openstax('Anatomy and physiology of the ovarian reproductive system', '27-2-anatomy-and-physiology-of-the-ovarian-reproductive-system')],
  }),
  skull,
  reworded('larynx-neck', {
    title: 'The voice box',
    summary: 'Build the voice box piece by piece and see how small muscles open it to breathe and tighten it to raise your pitch.',
    objectives: [
      'Name the main cartilages of the voice box and point out front and back.',
      'Explain how two small cartilages move the vocal folds.',
      'Match opening the airway and raising the pitch with the right nerves.',
    ],
    notes: [
      { ids: ['FJ2808'], name: 'Thyroid cartilage', facts: [['Front', 'Two plates meet at the laryngeal prominence.'], ['Back', 'Open between the plates']] },
      { ids: ['FJ2769'], name: 'Cricoid cartilage', facts: [['Shape', 'A complete ring with a broad posterior plate'], ['Below', 'Trachea']] },
      { ids: ['FJ2772'], name: 'Hyoid bone', facts: [['Shape', 'U-shaped'], ['Position', 'Above the thyroid cartilage']] },
      { ids: ['FJ2770'], name: 'Epiglottis', facts: [['Position', 'Behind the hyoid'], ['Action', 'Folds back during swallowing']] },
      { ids: ['FJ2792'], name: 'Right arytenoid', facts: [['Support', 'Posterior plate of the cricoid'], ['Attachment', 'Right vocal ligament']] },
      { ids: ['FJ2805'], name: 'Right vocal ligament', facts: [['Back', 'Arytenoid cartilage'], ['Front', 'Inner surface of the thyroid cartilage']] },
      { ids: ['FJ2800'], name: 'Right posterior cricoarytenoid', facts: [['Action', 'Opens the gap between the vocal folds'], ['Nerve', 'Recurrent laryngeal']] },
      { ids: ['FJ2796'], name: 'Right lateral cricoarytenoid', facts: [['Action', 'Helps bring the vocal folds together'], ['Nerve', 'Recurrent laryngeal']] },
      { ids: ['FJ2801'], name: 'Right cricothyroid', facts: [['Marker', 'Straight part of the muscle'], ['Nerve', 'External branch of the superior laryngeal nerve']] },
    ],
    names: [
      { ids: ['FJ2808'], name: 'Thyroid cartilage', step: 1, hint: 'Look for the two plates that meet in front but remain open behind.', fact: 'The thyroid cartilage forms the prominence at the front of the larynx.' },
      { ids: ['FJ2769'], name: 'Cricoid cartilage', step: 1, hint: 'Find the complete ring between the shield-shaped cartilage and the trachea.', fact: 'The cricoid cartilage supports the arytenoids on its broad posterior plate.' },
      { ids: ['FJ2770'], name: 'Epiglottis', step: 2, hint: 'Look for the leaf-shaped flap behind the hyoid bone.', fact: 'The epiglottis folds backward during swallowing to help protect the airway.' },
      { ids: ['FJ2792'], name: 'Right arytenoid', aliases: ['Right arytenoid cartilage'], step: 3, hint: 'Find the small movable cartilage on the patient’s right above the back of the ring.', fact: 'The right arytenoid moves the posterior end of the right vocal fold.' },
    ],
    steps: [
      {
        title: 'Build the frame',
        short: 'Framework',
        ...spoken(
          { text: 'The larynx sits at the top of the trachea. The two plates of the thyroid cartilage meet in front at the laryngeal prominence, or Adam’s apple.', labels: [['FJ2808', 'Thyroid cartilage']] },
          { text: 'Turn the model. The thyroid cartilage is open behind. Below it, the cricoid is the only laryngeal cartilage that forms a complete ring.', labels: [['FJ2808', 'Thyroid cartilage'], ['FJ2769', 'Cricoid cartilage']] },
          { text: 'Locate the U-shaped hyoid bone above both cartilages.', labels: [['FJ2772', 'Hyoid bone']], highlight: ['FJ2772'] },
        ),
        cue: 'Turn the thyroid cartilage to see its open back. Compare it with the complete ring of the cricoid below.',
      },
      {
        title: 'Find the lid',
        short: 'Swallowing',
        ...spoken(
          { text: 'The leaf-shaped epiglottis stands behind the hyoid bone at the front of the laryngeal inlet.', labels: [['FJ2770', 'Epiglottis'], ['FJ2772', 'Hyoid bone']] },
          { text: 'During swallowing, the larynx rises and the epiglottis folds back over the inlet. This helps keep food out of the airway.', labels: [['FJ2770', 'Epiglottis']] },
        ),
        cue: 'Turn to the side and find the highlighted epiglottis. Check where it sits compared with the hyoid and the cricoid.',
      },
      {
        title: 'Find the parts that move',
        target: 'Arytenoid cartilages',
        short: 'Vocal folds',
        ...spoken(
          { text: 'The cricoid is taller behind. The paired arytenoid cartilages slide and rotate on its broad posterior plate.', labels: [['FJ2769', 'Cricoid cartilage'], ['FJ2792', 'Right arytenoid']] },
          { text: 'Follow the right vocal ligament forward from the arytenoid. It attaches inside the thyroid cartilage, which is hidden here.', labels: [['FJ2805', 'Right vocal ligament']], highlight: ['FJ2805'] },
          { text: 'Each vocal ligament forms part of the core of a vocal fold, or vocal cord. Moving the arytenoid changes the position of that fold.', labels: [['FJ2792', 'Right arytenoid']] },
        ),
        cue: 'With the thyroid cartilage removed, trace each vocal ligament forward from its arytenoid cartilage.',
      },
      {
        title: 'Open the airway',
        target: 'Posterior cricoarytenoids',
        short: 'Breathing',
        ...spoken(
          { text: 'Trace the posterior cricoarytenoids from the back of the cricoid to the arytenoids. During inhalation these muscles rotate the arytenoids to separate the vocal folds.', labels: [['FJ2800', 'Right posterior cricoarytenoid']] },
          { text: 'The lateral cricoarytenoids help bring the folds together. The recurrent laryngeal nerve supplies both muscle groups on its side.', labels: [['FJ2796', 'Right lateral cricoarytenoid']], highlight: ['FJ2796'] },
          { text: 'Only the posterior cricoarytenoids pull the folds apart. Loss of nerve supply on both sides can severely narrow the airway.', labels: [['FJ2800', 'Right posterior cricoarytenoid']] },
        ),
        cue: 'Trace the posterior cricoarytenoid muscles from the back of the cricoid to the arytenoids. Imagine how they turn the cartilages.',
        clinical: 'No other muscle opens the vocal folds. If the nerves on both sides stop working, the airway can become dangerously narrow.',
      },
      {
        title: 'Raise the pitch',
        target: 'Cricothyroid muscles',
        short: 'Pitch',
        ...spoken(
          { text: 'At the front of the larynx, the cricothyroid muscles tilt the thyroid cartilage relative to the cricoid. This stretches the vocal folds and raises pitch.', labels: [['FJ2801', 'Right cricothyroid'], ['FJ2808', 'Thyroid cartilage']] },
          { text: 'The external branch of the superior laryngeal nerve supplies the cricothyroid. The internal branch carries sensation from the lining above the vocal folds.', labels: [['FJ2801', 'Right cricothyroid']] },
        ),
        cue: 'Compare the cricothyroid muscles here with the posterior cricoarytenoids in the previous step. Which nerve supplies each group?',
      },
    ],
    questions: [
      {
        prompt: 'Select the only cartilage that makes a full ring around the airway.',
        explanation: 'This is the cricoid. It is narrow in front and tall at the back, where the arytenoids sit.',
      },
      {
        prompt: 'Select the large cartilage at the front that forms the Adam’s apple.',
        explanation: 'This is the thyroid cartilage. The vocal ligaments attach to the inside of it, near the middle, and run back to the arytenoids.',
      },
      {
        prompt: 'Select the leaf-shaped flap that helps cover the airway when you swallow.',
        explanation: 'This is the epiglottis. It stands behind the hyoid and marks the front of the opening into the voice box.',
      },
      {
        prompt: 'You take a deep breath in. Which muscle pulls the vocal folds apart?',
        explanation: 'The posterior cricoarytenoid turns the arytenoid so that the fold swings outward. The lateral cricoarytenoid and transverse arytenoid help close the folds.',
      },
      {
        prompt: 'Someone’s vocal folds open normally, but they can’t raise the pitch of their voice. Which nerve is most likely the problem?',
        explanation: 'Raising the pitch depends on cricothyroid, and its nerve is the external branch of the superior laryngeal nerve. The folds still open, so the recurrent laryngeal nerve is probably working.',
      },
    ],
    sources: [openstax('Organs and structures of the respiratory system', '22-1-organs-and-structures-of-the-respiratory-system')],
  }),
  brainRegions,
  headNervesLab,
  eyeTour,
  glandTour,
  reworded('csf-pathways', {
    title: 'The fluid spaces of the brain',
    summary: 'Follow the clear fluid inside the brain from one space to the next, then use what is swollen to find where the flow is blocked.',
    objectives: [
      'Put the fluid spaces of the brain in order.',
      'Find the third and fourth ventricles from the brain parts around them.',
      'Use the enlarged spaces to locate a blockage.',
    ],
    notes: [
      { ids: ['FJ1814'], name: 'Right lateral ventricle', facts: [['Location', 'Right cerebral hemisphere'], ['Outlet', 'Right interventricular foramen']] },
      { ids: ['FJ1767'], name: 'Left lateral ventricle', facts: [['Location', 'Left cerebral hemisphere'], ['Outlet', 'Left interventricular foramen']] },
      { ids: ['FJ1752'], name: 'Interventricular foramina', facts: [['Also called', 'Foramina of Monro'], ['Model', 'Both openings share one cast.']] },
      { ids: ['FJ1730'], name: 'Third ventricle', facts: [['Location', 'Midline between the thalami'], ['Outlet', 'Cerebral aqueduct']] },
      { ids: ['FJ1827'], name: 'Right thalamus', facts: [['Position', 'Beside the third ventricle'], ['Function', 'Relays signals to the cerebral cortex']] },
      { ids: ['FJ1738'], name: 'Cerebral aqueduct', facts: [['Location', 'Midbrain'], ['Flow', 'Third to fourth ventricle']] },
      { ids: ['FJ1770'], name: 'Midbrain', facts: [['Position', 'Upper part of the brainstem'], ['Channel', 'Cerebral aqueduct']] },
      { ids: ['FJ1731'], name: 'Fourth ventricle', facts: [['Behind', 'Cerebellum'], ['Outlets', 'One median and two lateral apertures']] },
      { ids: ['FJ1781'], name: 'Cerebellum', facts: [['Position', 'Behind the fourth ventricle'], ['Landmark', 'The brainstem lies in front of the ventricle.']] },
    ],
    names: [
      { ids: ['FJ1814'], name: 'Right lateral ventricle', step: 1, hint: 'Look for the C-shaped cavity in the patient’s right cerebral hemisphere.', fact: 'The right lateral ventricle drains through its own interventricular foramen.' },
      { ids: ['FJ1730'], name: 'Third ventricle', aliases: ['3rd ventricle'], step: 3, hint: 'Find the narrow midline space between the two thalami.', fact: 'The third ventricle receives cerebrospinal fluid from both lateral ventricles.' },
      { ids: ['FJ1738'], name: 'Cerebral aqueduct', step: 4, hint: 'Trace the narrow channel that passes through the midbrain.', fact: 'The cerebral aqueduct carries fluid from the third ventricle to the fourth.' },
      { ids: ['FJ1731'], name: 'Fourth ventricle', aliases: ['4th ventricle'], step: 5, hint: 'Find the cavity behind the brainstem and in front of the cerebellum.', fact: 'The fourth ventricle drains through three apertures into the subarachnoid space.' },
    ],
    steps: [
      {
        title: 'Meet the largest spaces',
        short: 'Lateral ventricles',
        ...spoken(
          { text: 'The ventricles contain cerebrospinal fluid (CSF), which cushions the brain. The model shows casts of the cavities themselves.', labels: [['FJ1814', 'Right lateral ventricle'], ['FJ1767', 'Left lateral ventricle']] },
          { text: 'The two largest ventricles lie one in each cerebral hemisphere. Trace the C-shaped right lateral ventricle from front to back and then downward.', labels: [['FJ1814', 'Right lateral ventricle']] },
        ),
        cue: 'Follow the highlighted right lateral ventricle from the front, around the back and down into the side of the brain.',
      },
      {
        title: 'Find the way out',
        short: 'Paired outlets',
        ...spoken(
          { text: 'Near the front, each lateral ventricle drains through its own interventricular foramen, or foramen of Monro. The model combines both openings in one cast.', labels: [['FJ1752', 'Interventricular foramina']] },
          { text: 'Both openings lead to the third ventricle. If one opening is blocked, the lateral ventricle on that side can enlarge while the other still drains.', labels: [['FJ1730', 'Third ventricle']], highlight: ['FJ1730'] },
        ),
        cue: 'Find the short passage from each lateral ventricle to the third ventricle. The two openings share a single cast.',
        clinical: 'If only one of these openings is blocked, only the lateral ventricle on that side fills up. The other side can still drain.',
      },
      {
        title: 'Find the narrow space in the middle',
        short: 'Third ventricle',
        ...spoken(
          { text: 'Face the model. The third ventricle is a narrow midline space. The two thalami form much of its side walls and relay signals to the cerebral cortex.', labels: [['FJ1730', 'Third ventricle'], ['FJ1827', 'Right thalamus']] },
          { text: 'Follow the third ventricle toward the back, where the fluid enters a narrow channel.', labels: [['FJ1730', 'Third ventricle']] },
        ),
        cue: 'Turn the model to face you and find the highlighted slit between the two thalami.',
      },
      {
        title: 'Follow the narrow channel',
        short: 'Aqueduct',
        ...spoken(
          { text: 'Half of the brainstem is hidden. The cerebral aqueduct runs through the midbrain, the upper part of the brainstem.', labels: [['FJ1738', 'Cerebral aqueduct'], ['FJ1770', 'Midbrain']] },
          { text: 'Follow the aqueduct from the third ventricle to the fourth. A blockage here can prevent drainage from the third ventricle and both lateral ventricles.', labels: [['FJ1738', 'Cerebral aqueduct']] },
        ),
        cue: 'Trace the highlighted channel downward. Which spaces have to drain through it?',
      },
      {
        title: 'Reach the last space',
        short: 'Fourth ventricle',
        ...spoken(
          { text: 'Find the fourth ventricle between the brainstem in front and the cerebellum behind.', labels: [['FJ1731', 'Fourth ventricle'], ['FJ1781', 'Cerebellum']] },
          { text: 'CSF leaves through one median and two lateral apertures. These openings are not shown. The fluid enters the subarachnoid space around the brain and spinal cord.', labels: [['FJ1731', 'Fourth ventricle']] },
          { text: 'If both lateral ventricles and the third enlarge while the fourth remains normal, suspect a blockage in the cerebral aqueduct.', labels: [['FJ1738', 'Cerebral aqueduct']], highlight: ['FJ1738'] },
        ),
        cue: 'Find the brainstem in front of the space, then follow the space back up to the aqueduct.',
        clinical: 'Suppose the two lateral ventricles and the third are enlarged, but the fourth is normal. The blockage is probably between the third and the fourth, in the aqueduct.',
      },
    ],
    questions: [
      {
        prompt: 'The right foramen of Monro is blocked. Select the space that will fill up first.',
        explanation: 'The right lateral ventricle has only that one way out, so fluid backs up there. The left side drains through its own opening.',
      },
      {
        prompt: 'Select the thin space in the middle that has a thalamus on each side.',
        explanation: 'This is the third ventricle. One thalamus is hidden here so you can see it. Fluid reaches it from both lateral ventricles.',
      },
      {
        prompt: 'Select the space between the brainstem and the cerebellum.',
        explanation: 'This is the fourth ventricle. The back of the brainstem, at the pons and upper medulla, forms its floor.',
      },
      {
        prompt: 'A scan shows large lateral and third ventricles but a normal fourth ventricle. Where is the blockage?',
        explanation: 'Look for the spot between the last swollen space and the first normal one. That is the cerebral aqueduct, between the third and fourth ventricles.',
      },
      {
        prompt: 'Fluid has reached the fourth ventricle. How does it get out to the space around the brain?',
        explanation: 'It leaves through the median aperture and the two lateral apertures. Later, much of it returns to the blood through structures that include the arachnoid granulations.',
      },
    ],
    sources: [openstax('Circulation and the central nervous system', '13-3-circulation-and-the-central-nervous-system')],
  }),
];
