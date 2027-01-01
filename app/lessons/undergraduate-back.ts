import { hips, leftArm, ribs, rightArm, skull, spine } from './basics.ts';
import { choose, lab, openstax, pair, tap, type Box } from './lab-kit.ts';
import { spoken } from './spoken.ts';

// Peeled from the surface down, right and left together. The smallest deep muscles are hidden, and multifidus is not in this model.
const trapezius = pair(1521, 1554, 1520), latissimus = ['ZA:muscle-latissimus-dorsi-r', 'ZA:muscle-latissimus-dorsi-l'];
const levator = pair(1532), rhomboids = pair(1537, 1536), splenius = pair(1545, 1546);
const iliocostalis = pair(1527, 1528, 1526), longissimus = pair(1535, 1534, 1533), spinalis = pair(1544, 1543);
const erector = [...iliocostalis, ...longissimus, ...spinalis], semispinalis = pair(1538, 1539, 1540);
const bones = [...skull, ...spine, ...ribs, ...hips, ...rightArm.slice(0, 3), ...leftArm.slice(0, 3)];
const back: Box = [[-0.2, 0.9, -0.14], [0.2, 1.62, 0.06]], shoulders: Box = [[-0.18, 1.22, -0.14], [0.18, 1.62, 0.06]];
const lower: Box = [[-0.13, 0.94, -0.13], [0.13, 1.3, 0.02]], neck: Box = [[-0.12, 1.32, -0.13], [0.12, 1.66, 0.06]];

export const backMuscles = lab('ug-back', {
  title: 'The muscles of the back', region: 'Back', minutes: 9,
  summary: 'Peel the back layer by layer. The outer muscles move your arms, and the deep ones hold you upright.',
  objectives: [
    'Tell the outer back muscles from the deep ones by what they move.',
    'Name the muscles that move the shoulder blade.',
    'Name the three columns of the erector spinae.',
  ],
  notes: [
    { ids: trapezius, name: 'Trapezius', facts: [['Attaches to', 'Skull and spine, then the clavicle and scapula.'], ['Nerve', 'Accessory nerve (XI).']] },
    { ids: latissimus, name: 'Latissimus dorsi', facts: [['Attaches to', 'Lower back and hip bone, then the humerus.'], ['Nerve', 'Thoracodorsal nerve.']] },
    { ids: levator, name: 'Levator scapulae', facts: [['Attaches to', 'Upper neck, then the top of the scapula.'], ['Action', 'Lifts the scapula.']] },
    { ids: rhomboids, name: 'Rhomboids', facts: [['Attach to', 'Spine, then the inner edge of the scapula.'], ['Nerve', 'Dorsal scapular nerve.']] },
    { ids: splenius, name: 'Splenius muscles', facts: [['Together', 'Tip the head back.'], ['One side', 'Turns and tilts the head to that side.']] },
    { ids: erector, name: 'Erector spinae', facts: [['Action', 'Straightens the spine and holds it up.'], ['Nerves', 'Back branches of the spinal nerves.']] },
    { ids: semispinalis, name: 'Semispinalis', facts: [['Lies', 'Deep to the erector spinae.'], ['Action', 'Holds the head and upper spine up.']] },
  ],
  names: [
    { ids: trapezius, name: 'Trapezius', aliases: ['Trap', 'Traps'], step: 1, hint: 'It runs from the skull to the middle of the back.', fact: 'The left and right sides together form a kite shape.' },
    { ids: latissimus, name: 'Latissimus dorsi', aliases: ['Lat', 'Lats', 'Latissimus'], step: 1, hint: 'It is the broad muscle of the lower back.', fact: 'It reaches all the way to the humerus.' },
    { ids: rhomboids, name: 'Rhomboids', aliases: ['Rhomboid', 'Rhomboid major', 'Rhomboid muscles'], step: 2, hint: 'They join the spine to the shoulder blade.', fact: 'They pull the shoulder blades together.' },
    { ids: iliocostalis, name: 'Iliocostalis', step: 4, hint: 'It is the outermost column.', fact: 'Its name joins ilium, part of the hip bone, and costa, a rib.' },
    { ids: longissimus, name: 'Longissimus', step: 4, hint: 'It is the middle column.', fact: 'It is the longest of the three and reaches the skull.' },
  ],
  steps: [
    { title: 'Start at the surface', short: 'Surface', only: [...bones, ...trapezius, ...latissimus], focusBounds: back, highlight: trapezius, angle: 180, ...spoken(
      { text: 'Two broad muscles cover most of the back. Trapezius runs from the skull to the middle of the back and moves the shoulder blades.', labels: [[trapezius[4], 'Trapezius']] },
      { text: 'Latissimus dorsi covers the lower back. It reaches forward to the arm bone, so it pulls the arm down and back.', labels: [[latissimus[0], 'Latissimus dorsi']], highlight: latissimus },
    ), cue: 'Shrug, then pretend to pull a rope down. The shrug uses trapezius, and the pull uses latissimus dorsi.' },
    { title: 'Lift the first layer', short: 'Shoulder blade', only: [...bones, ...levator, ...rhomboids], focusBounds: shoulders, highlight: rhomboids, angle: 180, ...spoken(
      { text: 'With trapezius gone, you can see the rhomboids. They pull the shoulder blades toward the spine.', labels: [['FJ1536', 'Rhomboid major'], ['FJ1537', 'Rhomboid minor']] },
      { text: 'Levator scapulae runs up to the neck. Its name says what it does: it lifts the scapula.', labels: [['FJ1532', 'Levator scapulae']], highlight: levator },
      { text: 'All the muscles so far lie on the back, but they work for the arm and shoulder.', labels: [['FJ1536', 'Rhomboid major'], ['FJ1532', 'Levator scapulae']], highlight: [...rhomboids, ...levator] },
    ), cue: 'Squeeze your shoulder blades together. The rhomboids and the middle of trapezius are doing that.' },
    { title: 'Turn the head', short: 'Neck', only: [...bones, ...splenius], focusBounds: neck, highlight: splenius, angle: 180, ...spoken(
      { text: 'Under trapezius and the rhomboids, the splenius muscles wrap the back of the neck like a bandage.', labels: [['FJ1545', 'Splenius capitis']] },
      { text: 'When both sides pull, the head tips back. When one side pulls, the head turns toward that side.', labels: [['FJ1545', 'Right side'], ['FJ1545M', 'Left side']] },
    ), cue: 'Look over your right shoulder. Your right splenius muscles help turn your head that way.' },
    { title: 'Find the long columns', short: 'Columns', only: [...bones, ...erector], focusBounds: back, highlight: erector, angle: 180, ...spoken(
      { text: 'Along the spine runs the erector spinae. It straightens your back and keeps you from falling forward.', labels: [['FJ1535', 'Erector spinae']] },
      { text: 'The erector spinae has three columns. The outermost, iliocostalis, runs along the ribs.', labels: [['FJ1528', 'Iliocostalis']], highlight: iliocostalis },
      { text: 'Longissimus is the middle column and reaches the skull. Spinalis is thin and lies right beside the spine.', labels: [['FJ1535', 'Longissimus'], ['FJ1544', 'Spinalis']], highlight: longissimus },
      { text: 'These are true back muscles. They move the spine itself, and the back branches of the spinal nerves supply them.', labels: [['FJ1535', 'Erector spinae']] },
    ), cue: 'Put your hands beside your lower spine and lean forward a little. The two firm ridges are your erector spinae.' },
    { title: 'Go to the deepest layer', short: 'Deep', only: [...bones, ...semispinalis], focusBounds: shoulders, highlight: semispinalis, angle: 180, ...spoken(
      { text: 'Deeper still, shorter muscles climb from one vertebra to another. Semispinalis is the largest here, and its top part reaches the skull.', labels: [['FJ1538', 'Semispinalis capitis'], ['FJ1540', 'Semispinalis thoracis']] },
      { text: 'Your head tends to tip forward, so these muscles work whenever you sit or stand. Other small, deep ones are hidden here.', labels: [['FJ1538', 'Semispinalis capitis']] },
    ), cue: 'Nod slowly forward and stop halfway. The back of your neck is now holding up your head.' },
  ],
  questions: [
    tap('Select the muscle that pulls the arm down and back, as in a pull-up.', latissimus, 'Latissimus dorsi', 'Latissimus dorsi runs from the lower back to the humerus, so it can pull the arm.', { only: [...bones, ...trapezius, ...latissimus], focusBounds: back, angle: 180 }),
    choose('What sets the erector spinae apart from trapezius?', ['It moves the arm', 'Its main job is to move the spine', 'It lies closer to the skin', 'It attaches only to the skull'], 1, 'The erector spinae moves and holds up the spine. Trapezius lies on the back but moves the shoulder blade.', { only: [...bones, ...erector], focusBounds: back, angle: 180 }),
    tap('Select a muscle that joins the spine to the inner edge of the shoulder blade and pulls it inward.', rhomboids, 'Rhomboids', 'The rhomboids run from the spine down to the inner edge of the scapula. They pull it toward the spine.', { only: [...bones, ...rhomboids, ...latissimus, ...splenius], focusBounds: shoulders, angle: 180 }),
    choose('Someone’s right splenius capitis tightens on its own. Which way does the head turn?', ['To the left', 'It nods forward', 'To the right', 'It does not move'], 2, 'One splenius turns the head to its own side. Both together tip the head back.', { only: [...bones, ...splenius], focusBounds: neck, angle: 180 }),
    tap('Select the outermost column of the erector spinae.', iliocostalis, 'Iliocostalis', 'Iliocostalis lies farthest from the midline. Longissimus is in the middle, and spinalis lies beside the spine.', { only: [...bones, ...erector], focusBounds: lower, angle: 180 }),
  ],
  sources: [openstax('Axial muscles of the head, neck and back', '11-3-axial-muscles-of-the-head-neck-and-back'), openstax('Muscles of the pectoral girdle and upper limbs', '11-5-muscles-of-the-pectoral-girdle-and-upper-limbs'), { title: 'Texas Tech · Back', url: 'https://anatomy.ttuhscep.edu/schemes/back_ans.html' }],
});
