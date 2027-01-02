import type { Practical, PracticalQuestion, PracticalStep } from '../practicals.ts';
import { spoken } from './spoken.ts';

// Undergraduate part 2, limbs and nerves. The preclinical versions ask for each
// step's title, so these labs have their own questions. Extra bones give the
// nerves and arteries something to be read against.
export type Words = Partial<Omit<Practical, 'id' | 'steps' | 'questions'>> & {
  steps: Partial<PracticalStep>[];
  questions: Partial<PracticalQuestion>[];
};

/** Ask for a part on the model. */
const find = (ids: string[], answer: string, prompt: string, explanation: string, view: Partial<PracticalQuestion> = {}): Partial<PracticalQuestion> => ({
  correctIds: ids, answer, prompt, explanation, options: undefined, correctIndex: undefined, ...view,
});
/** Ask for a choice. The answer is written first and placed at `at`. */
const choose = (prompt: string, [answer, ...rest]: string[], at: number, explanation: string, view: Partial<PracticalQuestion> = {}): Partial<PracticalQuestion> => ({
  prompt, answer, options: [...rest.slice(0, at), answer, ...rest.slice(at)], correctIndex: at, explanation, correctIds: undefined, ...view,
});

const scapula = 'FJ3384', serratus = 'FJ1459', rhomboid = 'FJ1536';
const longThoracic = 'ZA:nerve-long-thoracic-r', accessory = 'ZA:nerve-accessory-r';
const ribs = ['FJ3334', 'FJ3336', 'FJ3338', 'FJ3340', 'FJ3342', 'FJ3344', 'FJ3346', 'FJ3347', 'FJ3348'];
const upperBack = ['FJ3158', 'FJ3160', 'FJ3163', 'FJ3166', 'FJ3169', 'FJ3171', 'FJ3173', 'FJ3174', 'FJ3175'];
const shoulderBlade = { only: [scapula, serratus, longThoracic, rhomboid, accessory, ...ribs, ...upperBack] };

const humerus = 'FJ3368', radius = 'FJ3349', ulna = 'FJ3391', clavicle = 'FJ3362';
const axillaryNerve = 'ZA:nerve-axillary-r', radialNerve = 'ZA:nerve-radial-r';
const musculocutaneous = 'ZA:nerve-musculocutaneous-r', ulnarNerve = 'ZA:nerve-ulnar-r';
const armNerves = { only: [humerus, axillaryNerve, radialNerve, musculocutaneous, ulnarNerve, scapula, radius, ulna] };

const hand = ['FJ3383', 'FJ3374', 'FJ3390', 'FJ3382', 'FJ3388', 'FJ3389', 'FJ3361', 'FJ3367', 'FJ3350', 'FJ3352', 'FJ3354', 'FJ3356', 'FJ3358'];
const axillaryArtery = 'FJ2268', brachial = 'FJ2271', radialArtery = 'FJ2294', ulnarArtery = 'FJ2310';
const armArteries = { only: [clavicle, axillaryArtery, brachial, radialArtery, ulnarArtery, 'FJ3334', humerus, radius, ulna, ...hand] };

const femur = 'FJ3365', gracilis = 'FJ1421';
const femoral = 'ZA:nerve-femoral-r', obturator = 'ZA:nerve-obturator-r', sciatic = 'ZA:nerve-sciatic-r';
const thigh = { only: [femur, femoral, obturator, sciatic, gracilis, 'FJ3152', 'FJ3393', 'FJ3381', 'FJ3387', 'FJ3366', 'FJ1433:patellar-ligament'] };

const fibula = 'FJ3366', tibia = 'FJ3387';
const commonFibular = 'ZA:nerve-common-fibular-r', deepFibular = 'ZA:nerve-deep-fibular-r';
const superficialFibular = 'ZA:nerve-superficial-fibular-r', tibial = 'ZA:nerve-tibial-r';
const foot = ['FJ3360', 'FJ3385', 'FJ3308', 'FJ3364', 'FJ3370', 'FJ3373', 'FJ3377', 'FJ3351', 'FJ3353', 'FJ3355', 'FJ3357', 'FJ3359',
  'FJ3310', 'FJ3319', 'FJ3320', 'FJ3321', 'FJ3324', 'FJ3300', 'FJ3301', 'FJ3302', 'FJ3305', 'FJ3189', 'FJ3190', 'FJ3191', 'FJ3192', 'FJ3195'];
const leg = { only: [fibula, commonFibular, deepFibular, superficialFibular, tibial, tibia, ...foot] };

const scaphoid = 'FJ3383', lunate = 'FJ3374', trapezium = 'FJ3388', pisiform = 'FJ3382', hamate = 'FJ3367';
const median = 'ZA:nerve-median-r';
const digital = ['thumb', 'index', 'middle', 'ring'].map((f) => `ZA:nerve-digital-${f}-r`);

// Wide enough to keep the nearest joints in sight, in model meters. The
// preclinical close-ups show a nerve without saying where in the limb it is.
type Box = [number[], number[]];
const chestSide: Box = [[-0.17, 1.2, -0.11], [-0.02, 1.45, 0.05]], neckBase: Box = [[-0.16, 1.28, -0.11], [0, 1.55, 0.03]];
const shoulder: Box = [[-0.25, 1.25, -0.1], [-0.06, 1.44, 0.01]], upperArm: Box = [[-0.28, 1.05, -0.09], [-0.08, 1.43, 0.02]];
const elbow: Box = [[-0.28, 0.98, -0.06], [-0.12, 1.28, 0.03]], forearm: Box = [[-0.32, 0.78, -0.05], [-0.17, 1.13, 0.07]];
const wholeThigh: Box = [[-0.17, 0.42, -0.06], [0, 1.06, 0.05]];
const belowKnee: Box = [[-0.15, 0.3, -0.09], [-0.02, 0.52, 0.03]];

export const scapularWinging: Words = {
  title: 'Holding the shoulder blade',
  summary: 'The shoulder blade is held against the ribs by muscle. Meet two of those muscles, and see what happens when a nerve fails.',
  objectives: [
    'Find the edge of the shoulder blade that lifts in winging.',
    'Tell the muscle that pulls the shoulder blade forward from the one that pulls it back.',
    'Match a weak push or a weak shrug to the nerve behind it.',
  ],
  notes: [
    { ids: [scapula], name: 'Right scapula', facts: [['Joints', 'Meets the clavicle and the humerus. It has no true joint with the ribs.']] },
    { ids: [serratus], name: 'Serratus anterior', facts: [['Attachment', 'From the upper ribs to the medial border of the scapula.'], ['Nerve', 'Long thoracic nerve.']] },
    { ids: [longThoracic], name: 'Long thoracic nerve', facts: [['Roots', 'Usually C5, C6 and C7.']] },
    { ids: [rhomboid], name: 'Rhomboid major', facts: [['Attachment', 'From the upper thoracic spine to the medial border of the scapula.'], ['Nerve', 'Dorsal scapular nerve.']] },
    { ids: [accessory], name: 'Accessory nerve', facts: [['Also called', 'Cranial nerve XI.'], ['Supplies', 'Trapezius and sternocleidomastoid.']] },
  ],
  names: [
    { ids: [scapula], name: 'Scapula', aliases: ['Right scapula', 'Shoulder blade', 'Right shoulder blade'], step: 1, hint: 'Find the flat, triangular bone behind the ribs.', fact: 'Muscles hold the scapula against the ribs.' },
    { ids: [serratus], name: 'Serratus anterior', aliases: ['Right serratus anterior'], step: 2, hint: 'Find the muscle that wraps around the side of the ribs.', fact: 'Serratus anterior keeps the medial border flat when you push.' },
    { ids: [longThoracic], name: 'Long thoracic nerve', aliases: ['Right long thoracic nerve'], step: 3, hint: 'Look for the nerve running down the side of the chest.', fact: 'The long thoracic nerve lies on the outer surface of serratus anterior.' },
    { ids: [rhomboid], name: 'Rhomboid major', aliases: ['Right rhomboid major', 'Rhomboid'], step: 4, hint: 'Find the muscle between the spine and the shoulder blade.', fact: 'Rhomboid major pulls the scapula toward the spine.' },
  ],
  steps: [
    {
      title: 'Find the edge that lifts', short: 'Scapula', ...shoulderBlade, angle: 180,
      ...spoken(
        { text: 'The shoulder blade, or scapula, lies against the back of the ribs. It has no true joint with them. Muscles hold it there.', labels: [[scapula, 'Scapula']] },
        { text: 'The edge nearest the spine is the medial border. If a key muscle fails, this edge lifts away from the ribs. That is called winging.', labels: [[scapula, 'Scapula']] },
      ),
      cue: 'Follow the edge nearest the spine down to the bottom corner of the bone.',
    },
    {
      title: 'Push against a wall', short: 'Serratus', ...shoulderBlade, angle: -80,
      ...spoken(
        { text: 'Serratus anterior starts on the side of the ribs. It runs back under the shoulder blade to reach the medial border.', labels: [[serratus, 'Serratus anterior']] },
        { text: 'It pulls the shoulder blade forward and keeps it flat on the ribs. You use it to push on a wall or throw a punch.', labels: [[serratus, 'Serratus anterior'], [scapula, 'Scapula']], highlight: [serratus, scapula] },
        { text: 'It also helps turn the shoulder socket upward, so your arm can reach above your head.', labels: [[serratus, 'Serratus anterior']] },
      ),
      cue: 'Turn from the side to the back and see how the muscle passes under the shoulder blade.',
    },
    {
      title: 'Find the nerve that is easy to injure', short: 'Nerve', focusBounds: chestSide, ...shoulderBlade, angle: -80,
      ...spoken(
        { text: 'The long thoracic nerve supplies serratus anterior. It runs down the outer surface of the muscle, along the side of the chest.', labels: [[longThoracic, 'Long thoracic nerve']] },
        { text: 'Out there, the nerve is easy to injure during surgery near the armpit. Serratus weakens, and the medial border can wing.', labels: [[longThoracic, 'Long thoracic nerve'], [serratus, 'Serratus anterior']], highlight: [longThoracic, serratus] },
      ),
      cue: 'Trace the nerve downward and notice that it stays on the outside of the muscle.',
    },
    {
      title: 'Pull the shoulder blade back', short: 'Rhomboid', ...shoulderBlade, angle: 180,
      ...spoken(
        { text: 'Rhomboid major runs from the upper spine down to the medial border. It pulls the shoulder blade back toward the spine.', labels: [[rhomboid, 'Rhomboid major']] },
        { text: 'Squeeze your shoulder blades together and you are using it. Its nerve is the dorsal scapular nerve, which is not shown here.', labels: [[rhomboid, 'Rhomboid major']] },
      ),
      cue: 'Squeeze your own shoulder blades together, then find the muscle on the model.',
    },
    {
      title: 'Shrug your shoulders', short: 'Shrug', focusBounds: neckBase, ...shoulderBlade, angle: 180,
      ...spoken(
        { text: 'The accessory nerve runs down the side of the neck. It supplies trapezius, the broad muscle of the upper back, which is hidden here.', labels: [[accessory, 'Accessory nerve']] },
        { text: 'Trapezius lifts the shoulder in a shrug. If this nerve is injured in the neck, the shoulder droops and the shrug is weak.', labels: [[accessory, 'Accessory nerve']] },
      ),
      cue: 'Follow the nerve from the neck toward the top of the shoulder blade.',
    },
  ],
  questions: [
    find([scapula], 'Right scapula', 'Select the bone that sticks out from the back in winging.', 'The scapula, or shoulder blade, relies on muscles to stay flat on the ribs. Its medial border is the edge that lifts.', { ...shoulderBlade, angle: 180 }),
    find([serratus], 'Right serratus anterior', 'Someone is pushing a heavy door. Select the muscle that keeps the shoulder blade flat on the ribs.', 'Serratus anterior pulls the shoulder blade forward around the ribs and holds its medial border down.', { ...shoulderBlade, angle: -80 }),
    choose('After surgery near the right armpit, a patient pushes on a wall and the right shoulder blade sticks out. Which nerve was most likely injured?', ['Long thoracic nerve', 'Accessory nerve', 'Dorsal scapular nerve', 'Axillary nerve'], 2, 'The long thoracic nerve supplies serratus anterior and lies exposed on the side of the chest.', { ...shoulderBlade, angle: -80 }),
    find([rhomboid], 'Right rhomboid major', 'Select the muscle that pulls the shoulder blade toward the spine.', 'Rhomboid major runs from the spine to the medial border. Serratus anterior reaches the same border from the ribs and pulls the other way.', { only: [scapula, serratus, rhomboid, ...upperBack], angle: 180 }),
    choose('After surgery on the right side of the neck, a patient’s shoulder droops and the shrug is weak. Which muscle has lost its nerve?', ['Trapezius', 'Serratus anterior', 'Rhomboid major', 'Deltoid'], 1, 'The accessory nerve crosses the side of the neck to reach trapezius, which lifts the shoulder.', { ...shoulderBlade, angle: 180 }),
  ],
};

export const axillaryInjury: Words = {
  title: 'Four nerves of the arm',
  summary: 'Four nerves pass the upper arm bone in four different places. Learn where each one runs and what it lets you do.',
  objectives: [
    'Find where each of the four nerves passes the humerus.',
    'Name one movement that each nerve makes possible.',
    'Use a weak movement to work out which nerve is injured.',
  ],
  notes: [
    { ids: [humerus], name: 'Right humerus', facts: [['Surgical neck', 'The narrow part just below the head and its two bumps.']] },
    { ids: [axillaryNerve], name: 'Axillary nerve', facts: [['Muscles', 'Deltoid and teres minor.'], ['Skin', 'A patch over the outer shoulder.']] },
    { ids: [radialNerve], name: 'Radial nerve', facts: [['Muscles', 'Triceps and the muscles on the back of the forearm.']] },
    { ids: [musculocutaneous], name: 'Musculocutaneous nerve', facts: [['Muscles', 'Biceps, brachialis and coracobrachialis.'], ['Skin', 'The thumb side of the forearm.']] },
    { ids: [ulnarNerve], name: 'Ulnar nerve', facts: [['Muscles', 'Most of the small muscles of the hand.'], ['Skin', 'The little finger and half of the ring finger.']] },
  ],
  names: [
    { ids: [axillaryNerve], name: 'Axillary nerve', aliases: ['Right axillary nerve', 'Axillary'], step: 2, hint: 'Find the short nerve that wraps around the bone near the shoulder.', fact: 'The axillary nerve supplies the deltoid.' },
    { ids: [radialNerve], name: 'Radial nerve', aliases: ['Right radial nerve', 'Radial'], step: 3, hint: 'Find the nerve that winds behind the shaft.', fact: 'The radial nerve supplies the muscles that straighten the wrist.' },
    { ids: [musculocutaneous], name: 'Musculocutaneous nerve', aliases: ['Right musculocutaneous nerve', 'Musculocutaneous'], step: 4, hint: 'Find the nerve on the front of the arm that helps you bend your elbow.', fact: 'The musculocutaneous nerve supplies biceps and brachialis.' },
    { ids: [ulnarNerve], name: 'Ulnar nerve', aliases: ['Right ulnar nerve', 'Ulnar'], step: 5, hint: 'Find the nerve that passes behind the inner side of the elbow.', fact: 'The ulnar nerve is the one you hit when you bump your funny bone.' },
  ],
  steps: [
    {
      title: 'Start with the bone', short: 'Humerus', ...armNerves, angle: 0,
      ...spoken(
        { text: 'The upper arm has one bone, the humerus. Four large nerves pass it on their way to the forearm and hand, or to the shoulder.', labels: [[humerus, 'Humerus']] },
        { text: 'Just below its rounded head is the surgical neck, a common place for a break. Below that is the long shaft.', labels: [[humerus, 'Humerus']] },
      ),
      cue: 'Turn the arm all the way around and count the places where a nerve comes close to the bone.',
    },
    {
      title: 'Lift the arm to the side', short: 'Axillary', focusBounds: shoulder, ...armNerves,
      ...spoken(
        { text: 'The axillary nerve wraps around the surgical neck. It supplies the deltoid, the muscle that lifts your arm out to the side.', labels: [[axillaryNerve, 'Axillary nerve']] },
        { text: 'A break here, or a dislocated shoulder, can injure it. Lifting the arm gets weak, and the skin over the outer shoulder can go numb.', labels: [[axillaryNerve, 'Axillary nerve'], [humerus, 'Humerus']], highlight: [axillaryNerve, humerus] },
      ),
      cue: 'Follow the nerve around the back of the bone to the outer side of the shoulder.',
    },
    {
      title: 'Straighten the wrist', short: 'Radial', focusBounds: upperArm, ...armNerves,
      ...spoken(
        { text: 'The radial nerve winds around the back of the shaft. In the forearm, it supplies the muscles that straighten the wrist and fingers.', labels: [[radialNerve, 'Radial nerve']] },
        { text: 'If a broken shaft injures it, the hand hangs down. This is called wrist drop.', labels: [[radialNerve, 'Radial nerve'], [humerus, 'Humerus']], highlight: [radialNerve, humerus] },
        { text: 'The elbow can often still straighten, because most of the branches to the triceps leave the nerve higher up.', labels: [[radialNerve, 'Radial nerve']] },
      ),
      cue: 'Start at the armpit and follow the nerve behind the bone to the outer side of the elbow.',
    },
    {
      title: 'Bend the elbow', short: 'Musculocut.', focusBounds: upperArm, ...armNerves, angle: 20,
      ...spoken(
        { text: 'The musculocutaneous nerve runs down the front of the arm. It supplies the biceps and brachialis, which bend the elbow.', labels: [[musculocutaneous, 'Musculocutaneous nerve']] },
        { text: 'It then continues to the skin on the thumb side of the forearm. An injury can weaken the elbow and numb that skin.', labels: [[musculocutaneous, 'Musculocutaneous nerve']] },
      ),
      cue: 'Trace the nerve down the front of the arm toward the outer side of the forearm.',
    },
    {
      title: 'Bump your funny bone', short: 'Ulnar', focusBounds: elbow, ...armNerves,
      ...spoken(
        { text: 'The ulnar nerve passes behind the bump on the inner side of your elbow. That bump is the medial epicondyle.', labels: [[ulnarNerve, 'Ulnar nerve']] },
        { text: 'Hit it there and your little finger tingles. We call it the funny bone, but you are feeling a nerve.', labels: [[ulnarNerve, 'Ulnar nerve']] },
        { text: 'It goes on to supply most of the small muscles of the hand, including the ones that spread your fingers.', labels: [[ulnarNerve, 'Ulnar nerve']] },
      ),
      cue: 'Find the bump on the inner side of your own elbow. The groove just behind it holds this nerve.',
    },
  ],
  questions: [
    find([humerus], 'Right humerus', 'Select the bone that has a surgical neck.', 'The surgical neck is the narrow part of the humerus just below its head. The axillary nerve wraps around it.', { ...armNerves, angle: 0 }),
    choose('A patient breaks the humerus just below its head. Which movement would you check for nerve damage?', ['Lifting the arm out to the side', 'Straightening the wrist', 'Bending the elbow', 'Spreading the fingers'], 1, 'The axillary nerve wraps around the bone at this level and supplies the deltoid.', { ...armNerves, angle: -120 }),
    choose('A patient breaks the middle of the humerus. Afterward, the hand hangs down and cannot be lifted at the wrist. Which nerve is injured?', ['Radial nerve', 'Axillary nerve', 'Ulnar nerve', 'Musculocutaneous nerve'], 3, 'The radial nerve winds behind the shaft before it reaches the muscles that straighten the wrist.', { ...armNerves, angle: 180 }),
    choose('A patient has numb skin on the thumb side of the forearm. The musculocutaneous nerve is injured. What else would you expect?', ['Weak bending at the elbow', 'A weak shrug', 'A hand that hangs down', 'Weak spreading of the fingers'], 2, 'The same nerve supplies the biceps and brachialis before it reaches the skin of the forearm.', { ...armNerves, angle: 20 }),
    choose('Someone hits the inner side of the elbow on a table, and the little finger tingles. What was hit?', ['The ulnar nerve', 'The radial nerve', 'The biceps tendon', 'The axillary nerve'], 0, 'The ulnar nerve lies just under the skin behind the bump on the inner side of the elbow. It gives feeling to the little finger.', { ...armNerves, angle: 150 }),
  ],
};

export const wristHand: Words = {
  title: 'The tunnel at the wrist',
  summary: 'Build the carpal tunnel from its bones and its roof, then see why a tight tunnel makes some fingers tingle and not others.',
  objectives: [
    'Tell the thumb side of the wrist from the little-finger side.',
    'Name what forms the walls and the roof of the carpal tunnel.',
    'Explain which fingers tingle when the median nerve is squeezed.',
  ],
  notes: [
    { ids: [scaphoid], name: 'Right scaphoid', facts: [['Joint', 'Meets the end of the radius.'], ['Injury', 'The carpal bone that breaks most often.']] },
    { ids: [trapezium], name: 'Right trapezium', facts: [['Joint', 'Meets the first metacarpal at the base of the thumb.']] },
    { ids: [pisiform], name: 'Right pisiform', facts: [['Position', 'Sits on the palm side of the triquetrum.']] },
    { ids: [hamate], name: 'Right hamate', facts: [['Shape', 'Has a small hook that points toward the palm.']] },
    { ids: ['FJ1471'], name: 'Flexor retinaculum', facts: [['Role', 'Forms the roof of the carpal tunnel.']] },
    { ids: ['FJ1498'], name: 'Flexor pollicis longus', facts: [['Action', 'Bends the tip of the thumb.']] },
    { ids: [median], name: 'Median nerve', facts: [['Skin', 'Thumb, index, middle and half of the ring finger, on the palm side.']] },
  ],
  names: [
    { ids: [scaphoid], name: 'Scaphoid', aliases: ['Right scaphoid', 'Scaphoid bone'], step: 2, hint: 'Find the bone in the first row on the thumb side.', fact: 'The scaphoid often breaks in a fall on an outstretched hand.' },
    { ids: [pisiform], name: 'Pisiform', aliases: ['Right pisiform', 'Pisiform bone'], step: 2, hint: 'Find the small, round bone on the palm side.', fact: 'You can feel the pisiform at the base of your palm, below the little finger.' },
    { ids: ['FJ1471'], name: 'Flexor retinaculum', aliases: ['Flexor retinaculum of right wrist', 'Transverse carpal ligament'], step: 4, hint: 'Find the band that closes the groove.', fact: 'The flexor retinaculum is the roof of the carpal tunnel.' },
    { ids: [median], name: 'Median nerve', aliases: ['Right median nerve'], step: 5, hint: 'Find the nerve that runs through the tunnel beside the tendons.', fact: 'The median nerve is squeezed in carpal tunnel syndrome.' },
  ],
  steps: [
    {
      title: 'Start at the thumb', short: 'Thumb side',
      ...spoken(
        { text: 'This is the first metacarpal, the bone at the base of your thumb. It sits on a small wrist bone called the trapezium.', labels: [['FJ3350', 'First metacarpal']] },
        { text: 'Now you have your bearings. The radius is the forearm bone on the thumb side. The ulna is on the little-finger side.', labels: [[radius, 'Radius'], [ulna, 'Ulna']], highlight: [radius, ulna] },
      ),
      cue: 'Hold up your own right hand and match the thumb side to the model.',
    },
    {
      title: 'Meet the first row', target: 'First row of wrist bones', short: 'First row',
      ...spoken(
        { text: 'The wrist has eight small bones called carpals, in two rows. These four make up the row nearest the forearm.', labels: [[scaphoid, 'Scaphoid'], [lunate, 'Lunate'], [pisiform, 'Pisiform']] },
        { text: 'The scaphoid is on the thumb side. It often breaks when someone falls on an outstretched hand.', labels: [[scaphoid, 'Scaphoid']], highlight: [scaphoid] },
        { text: 'The pisiform is small and round, on the palm side. Feel for it at the base of your palm, below the little finger.', labels: [[pisiform, 'Pisiform']], highlight: [pisiform] },
      ),
      cue: 'Turn the wrist until you can see the pisiform. That side is the palm.',
    },
    {
      title: 'Find the two walls', target: 'Walls of the tunnel', short: 'Walls',
      ...spoken(
        { text: 'On the palm side, the carpal bones form a groove. The scaphoid and trapezium make the wall on the thumb side.', labels: [[scaphoid, 'Scaphoid'], [trapezium, 'Trapezium']] },
        { text: 'The pisiform and hamate make the other wall. The hamate has a small hook that points toward the palm.', labels: [[pisiform, 'Pisiform'], [hamate, 'Hamate']], highlight: [pisiform, hamate] },
      ),
      cue: 'Look along the groove and compare the two sides.',
    },
    {
      title: 'Put the roof on', short: 'Roof',
      ...spoken(
        { text: 'A strong band, the flexor retinaculum, stretches from wall to wall. It turns the groove into a tunnel.', labels: [['FJ1471', 'Flexor retinaculum']] },
        { text: 'This is the carpal tunnel. Nine tendons and one nerve, the median nerve, pass through it. Bone and tight band leave little room to spare.', labels: [['FJ1471', 'Flexor retinaculum']] },
      ),
      cue: 'Look at the tunnel from the end. Find the bony floor and the soft roof.',
    },
    {
      title: 'Follow what runs through it', short: 'Inside',
      ...spoken(
        { text: 'Here the roof is hidden. The tendon to the thumb and the tendons to the fingers run through the tunnel. They bend the digits.', labels: [['FJ1498', 'Flexor pollicis longus']] },
        { text: 'The median nerve runs beside them. It gives feeling to the thumb, index and middle fingers, and half of the ring finger.', labels: [[median, 'Median nerve']], highlight: [median, ...digital] },
        { text: 'If the tunnel gets tight, those fingers can tingle. Skin over the base of the thumb is often spared, because its branch leaves above the tunnel.', labels: [[median, 'Median nerve']], highlight: [median, ...digital] },
      ),
      clinical: undefined,
      cue: 'Trace the median nerve from the forearm to the tip of the index finger.',
    },
  ],
  questions: [
    find([scaphoid], 'Scaphoid', 'Someone falls on an outstretched hand. Select the wrist bone on the thumb side that often breaks.', 'The scaphoid is in the first row, next to the radius. The trapezium is also on the thumb side, but it sits farther out, under the thumb.'),
    find([trapezium], 'Trapezium', 'Select the wrist bone that the thumb sits on.', 'The trapezium meets the first metacarpal. This joint lets the thumb reach across to the other fingers.'),
    find(['FJ1471'], 'Flexor retinaculum', 'Select the roof of the carpal tunnel.', 'The flexor retinaculum is a band that joins the two walls of the groove.'),
    choose('Which two bones make the wall of the tunnel on the little-finger side?', ['Pisiform and hamate', 'Scaphoid and trapezium', 'Radius and ulna', 'Lunate and scaphoid'], 2, 'The pisiform and the hook of the hamate are on the little-finger side. The scaphoid and trapezium are on the thumb side.'),
    choose('A tight carpal tunnel makes the index finger tingle. Why can the skin over the base of the thumb still feel normal?', ['Its branch leaves the nerve above the tunnel', 'It is supplied by the ulnar nerve', 'The median nerve goes around the tunnel', 'Tendons protect it inside the tunnel'], 0, 'The small branch to that skin leaves the median nerve in the forearm, so it is not squeezed.'),
  ],
};

export const armPulses: Words = {
  title: 'Follow the pulse down the arm',
  summary: 'Follow one artery from the collarbone to the wrist, and find the spot where you take a pulse.',
  objectives: [
    'Follow the main artery of the arm and say where its name changes.',
    'Find the place where the artery splits.',
    'Find the two arteries at the wrist and the one you use to take a pulse.',
  ],
  notes: [
    { ids: [clavicle], name: 'Right clavicle', facts: [['Joints', 'Meets the sternum at one end and the scapula at the other.']] },
    { ids: [axillaryArtery], name: 'Axillary artery', facts: [['Starts', 'At the outer edge of the first rib.'], ['Ends', 'At the lower edge of teres major, a muscle at the back of the armpit.']] },
    { ids: [brachial], name: 'Brachial artery', facts: [['Pulse', 'Felt on the front of the elbow, toward the inner side.']] },
    { ids: [radialArtery], name: 'Radial artery', facts: [['Pulse', 'Felt at the wrist, on the thumb side.']] },
    { ids: [ulnarArtery], name: 'Ulnar artery', facts: [['Course', 'Enters the hand beside the pisiform.']] },
  ],
  names: [
    { ids: [axillaryArtery], name: 'Axillary artery', aliases: ['Right axillary artery'], step: 2, hint: 'Find the part that crosses the armpit.', fact: 'The axillary artery starts at the outer edge of the first rib.' },
    { ids: [brachial], name: 'Brachial artery', aliases: ['Right brachial artery'], step: 3, hint: 'Find the part that runs beside the upper arm bone.', fact: 'A blood pressure cuff squeezes the brachial artery.' },
    { ids: [radialArtery], name: 'Radial artery', aliases: ['Right radial artery'], step: 4, hint: 'Find the branch on the thumb side of the forearm.', fact: 'You take a wrist pulse on the radial artery.' },
    { ids: [ulnarArtery], name: 'Ulnar artery', aliases: ['Right ulnar artery'], step: 5, hint: 'Find the branch on the little-finger side of the forearm.', fact: 'The ulnar artery passes over the carpal tunnel, not through it.' },
  ],
  steps: [
    {
      title: 'Start under the collarbone', short: 'Clavicle', ...armArteries, angle: 0,
      ...spoken(
        { text: 'The main artery to your arm crosses the first rib and passes under the collarbone, or clavicle.', labels: [[clavicle, 'Clavicle']] },
        { text: 'It is one long tube, but its name changes along the way. After the first rib, it is the axillary artery.', labels: [[axillaryArtery, 'Axillary artery']], highlight: [axillaryArtery] },
      ),
      cue: 'Feel your own collarbone, then picture the artery running below it into the armpit.',
    },
    {
      title: 'Cross the armpit', short: 'Axillary', ...armArteries, angle: 0,
      ...spoken(
        { text: 'The axillary artery crosses the armpit. Axilla is the anatomical word for armpit.', labels: [[axillaryArtery, 'Axillary artery']] },
        { text: 'At the lower edge of the armpit, it becomes the brachial artery. The blood keeps going. Only the name is new.', labels: [[axillaryArtery, 'Axillary artery'], [brachial, 'Brachial artery']], highlight: [axillaryArtery, brachial] },
      ),
      cue: 'Trace the artery down and look for a break between the two names. There is no gap in the body.',
    },
    {
      title: 'Reach the elbow', short: 'Brachial', ...armArteries, angle: 0,
      ...spoken(
        { text: 'The brachial artery runs down the inner side of the arm to the front of the elbow. A blood pressure cuff squeezes it.', labels: [[brachial, 'Brachial artery']] },
        { text: 'Near the elbow, the brachial artery usually splits in two. One branch follows the thumb side, and the other follows the little-finger side.', labels: [[radialArtery, 'Radial artery'], [ulnarArtery, 'Ulnar artery']], highlight: [radialArtery, ulnarArtery] },
        { text: 'A break just above the elbow can damage the artery. That is why the wrist pulse is checked after this injury.', labels: [[brachial, 'Brachial artery'], [humerus, 'Humerus']], highlight: [brachial, humerus] },
      ),
      cue: 'Follow the artery to the front of the elbow and find where it splits.',
    },
    {
      title: 'Take a pulse', short: 'Radial', focusBounds: forearm, ...armArteries, angle: 0,
      ...spoken(
        { text: 'The radial artery runs down the thumb side of the forearm. Near the wrist, it lies just under the skin.', labels: [[radialArtery, 'Radial artery']] },
        { text: 'Here you can press it gently against the radius. The beat you feel is your pulse.', labels: [[radialArtery, 'Radial artery'], [radius, 'Radius']], highlight: [radialArtery, radius] },
      ),
      cue: 'Rest two fingers on the thumb side of your own wrist and find the beat.',
    },
    {
      title: 'Compare the other side', short: 'Ulnar', focusBounds: forearm, ...armArteries, angle: 0,
      ...spoken(
        { text: 'The ulnar artery runs down the little-finger side. Its pulse is usually harder to feel.', labels: [[ulnarArtery, 'Ulnar artery']] },
        { text: 'At the wrist, it passes over the roof of the carpal tunnel, not through it. In the hand, it usually connects with the radial artery.', labels: [[ulnarArtery, 'Ulnar artery'], [radialArtery, 'Radial artery']], highlight: [ulnarArtery, radialArtery] },
      ),
      cue: 'Try to find a pulse on the little-finger side of your wrist. Notice how much fainter it is.',
    },
  ],
  questions: [
    find([clavicle], 'Right clavicle', 'Select the bone that the main artery to the arm passes under.', 'The artery crosses the first rib and runs below the clavicle to reach the armpit.', { ...armArteries, angle: 0 }),
    choose('The axillary artery becomes the brachial artery. What changes at that point?', ['Only the name', 'The direction of the blood', 'The amount of oxygen in the blood', 'It splits into two arteries'], 3, 'It is the same tube carrying the same blood. Anatomists rename it as it leaves the armpit. The split comes later, near the elbow.', { ...armArteries, angle: 0 }),
    choose('A child breaks the humerus just above the elbow. Which artery runs right in front of the break?', ['Brachial artery', 'Axillary artery', 'Radial artery', 'Ulnar artery'], 1, 'The brachial artery passes the front of the elbow before it splits, so the wrist pulse is checked after this injury.', { ...armArteries, angle: 0 }),
    choose('Why is the pulse at the thumb side of the wrist so easy to feel?', ['The artery lies just under the skin, over a bone', 'It is the largest artery in the arm', 'It carries blood back from the hand', 'It runs inside the carpal tunnel'], 2, 'You can press the radial artery against the radius, so each beat pushes against your fingers.', { ...armArteries, angle: 0 }),
    choose('A tight carpal tunnel squeezes whatever runs through it. Why is the ulnar artery spared?', ['It passes over the roof of the tunnel', 'It ends at the elbow', 'It runs down the thumb side', 'It lies behind the ulna'], 0, 'The ulnar artery enters the hand on top of the flexor retinaculum, on the little-finger side.', { ...armArteries, angle: 0 }),
  ],
};

export const thighCompartments: Words = {
  title: 'Three nerves of the thigh',
  summary: 'The thigh has a front, an inner side and a back. Each has its own job and its own main nerve.',
  objectives: [
    'Name the main nerve for the front, inner side and back of the thigh.',
    'Match each nerve to a movement.',
    'Use a weak movement to work out which nerve is injured.',
  ],
  notes: [
    { ids: [femur], name: 'Right femur', facts: [['Joints', 'Meets the hip bone above and the tibia below.']] },
    { ids: [femoral], name: 'Femoral nerve', facts: [['Muscles', 'Quadriceps and sartorius.'], ['Roots', 'L2, L3 and L4.']] },
    { ids: [obturator], name: 'Obturator nerve', facts: [['Muscles', 'Most of the adductors.'], ['Roots', 'L2, L3 and L4.']] },
    { ids: [sciatic], name: 'Sciatic nerve', facts: [['Muscles', 'Hamstrings, then the leg and foot through its branches.'], ['Roots', 'L4 to S3.']] },
    { ids: [gracilis], name: 'Gracilis', facts: [['Attachment', 'From the pubis to the inner side of the tibia, just below the knee.'], ['Nerve', 'Obturator nerve.']] },
  ],
  names: [
    { ids: [femoral], name: 'Femoral nerve', aliases: ['Right femoral nerve'], step: 2, hint: 'Find the nerve that enters the front of the thigh.', fact: 'The femoral nerve supplies the quadriceps.' },
    { ids: [obturator], name: 'Obturator nerve', aliases: ['Right obturator nerve'], step: 3, hint: 'Find the nerve that passes through an opening in the hip bone.', fact: 'The obturator nerve supplies most of the adductors.' },
    { ids: [sciatic], name: 'Sciatic nerve', aliases: ['Right sciatic nerve'], step: 4, hint: 'Find the thick nerve down the back of the thigh.', fact: 'The sciatic nerve is the largest nerve in the body.' },
    { ids: [gracilis], name: 'Gracilis', aliases: ['Right gracilis', 'Gracilis muscle'], step: 5, hint: 'Find the long, thin muscle on the inner thigh.', fact: 'Gracilis crosses both the hip and the knee.' },
  ],
  steps: [
    {
      title: 'Picture three groups around one bone', short: 'Femur', ...thigh, angle: 0,
      ...spoken(
        { text: 'The thigh has one long bone, the femur. Muscles surround it in three groups: front, inner side and back.', labels: [[femur, 'Femur']] },
        { text: 'Each group has its own job and its own main nerve. If you know which job is weak, you can guess the nerve.', labels: [[femur, 'Femur']] },
      ),
      cue: 'Place a hand on the front, the inner side and the back of your own thigh.',
    },
    {
      title: 'The front straightens the knee', short: 'Femoral', focusBounds: wholeThigh, ...thigh, angle: 0,
      ...spoken(
        { text: 'The femoral nerve comes down the front of the hip. It supplies the quadriceps, which straightens the knee.', labels: [[femoral, 'Femoral nerve']] },
        { text: 'A tap below the kneecap makes the leg kick. That reflex uses this nerve. If the nerve is injured, the kick is weak and stairs are hard.', labels: [[femoral, 'Femoral nerve'], ['FJ3381', 'Kneecap (patella)'], ['FJ1433:patellar-ligament', 'Patellar ligament']], highlight: [femoral, 'FJ1433:patellar-ligament'] },
      ),
      cue: 'Straighten your knee and feel the front of your thigh tighten.',
    },
    {
      title: 'The inner side pulls the legs together', short: 'Obturator', focusBounds: wholeThigh, ...thigh, angle: 0,
      ...spoken(
        { text: 'The obturator nerve leaves the pelvis through an opening in the hip bone to reach the inner thigh.', labels: [[obturator, 'Obturator nerve']] },
        { text: 'It supplies most of the adductors, which pull the legs together. It runs along the wall of the pelvis, so surgery there can injure it.', labels: [[obturator, 'Obturator nerve'], ['FJ3152', 'Hip bone']], highlight: [obturator, 'FJ3152'] },
      ),
      cue: 'Squeeze your knees together and feel your inner thighs work.',
    },
    {
      title: 'The back bends the knee', short: 'Sciatic', ...thigh, angle: 180,
      ...spoken(
        { text: 'The sciatic nerve is the largest nerve in the body. It passes under gluteus maximus and runs down the back of the thigh.', labels: [[sciatic, 'Sciatic nerve']] },
        { text: 'It supplies the hamstrings, which bend the knee. Above the knee, it usually splits into two nerves for the leg and foot.', labels: [[sciatic, 'Sciatic nerve']] },
      ),
      cue: 'Follow the nerve from the pelvis down to the back of the knee.',
    },
    {
      title: 'One muscle, two joints', short: 'Gracilis', ...thigh, angle: 0,
      ...spoken(
        { text: 'Gracilis is a long, thin muscle on the inner thigh. It starts on the hip bone and ends just below the knee.', labels: [[gracilis, 'Gracilis']] },
        { text: 'Because it crosses both joints, it can pull the thigh inward and help bend the knee. The obturator nerve supplies it.', labels: [[gracilis, 'Gracilis'], [obturator, 'Obturator nerve']], highlight: [gracilis, obturator] },
      ),
      cue: 'Trace the muscle from top to bottom and count the joints it passes.',
    },
  ],
  questions: [
    find([femur], 'Right femur', 'Select the long bone at the center of the thigh.', 'The femur runs from the hip to the knee, with the three muscle groups around it.', { only: [femur, femoral, obturator, sciatic, gracilis], angle: 0 }),
    choose('A patient has trouble climbing stairs, and the right knee-jerk reflex is weak. Which nerve would you check?', ['Femoral nerve', 'Obturator nerve', 'Sciatic nerve', 'Long thoracic nerve'], 2, 'The femoral nerve supplies the quadriceps. That muscle straightens the knee on each stair and in the reflex.', { ...thigh, angle: 0 }),
    choose('The right obturator nerve is injured during pelvic surgery. Which movement becomes weak?', ['Pulling the thigh inward', 'Straightening the knee', 'Lifting the toes', 'Pointing the foot down'], 1, 'The obturator nerve supplies most of the adductors, the muscles that pull the legs together.', { ...thigh, angle: 0 }),
    choose('After a deep injury to the right buttock, a patient has trouble bending the knee and moving the foot. Which nerve explains both?', ['Sciatic nerve', 'Femoral nerve', 'Obturator nerve', 'Common fibular nerve'], 0, 'The sciatic nerve supplies the hamstrings, then splits into the nerves of the leg and foot.', { ...thigh, angle: 180 }),
    choose('Gracilis crosses the hip and the knee. What does that let it do?', ['Pull the thigh inward and help bend the knee', 'Straighten the hip and the knee together', 'Bend the knee only', 'Lift the foot'], 3, 'A muscle can act on every joint it crosses. Gracilis pulls the thigh inward at the hip and helps bend the knee.', { ...thigh, angle: 0 }),
  ],
};

export const footDrop: Words = {
  title: 'Why a foot can drop',
  summary: 'One nerve wraps around a bone just below the knee, close to the skin. See what stops working when it is injured there.',
  objectives: [
    'Find where the common fibular nerve is easy to injure.',
    'Match each nerve of the leg to a movement of the foot.',
    'Compare which movements are weak and which still work to find the injured nerve.',
  ],
  notes: [
    { ids: [fibula], name: 'Right fibula', facts: [['Position', 'The outer bone of the leg. Its lower end forms the bump on the outside of the ankle.']] },
    { ids: [tibia], name: 'Right tibia', facts: [['Role', 'Carries most of the body’s weight through the leg.']] },
    { ids: [commonFibular], name: 'Common fibular nerve', facts: [['Also called', 'Common peroneal nerve.'], ['Comes from', 'The sciatic nerve.']] },
    { ids: [deepFibular], name: 'Deep fibular nerve', facts: [['Muscles', 'Tibialis anterior and the muscles that lift the toes.'], ['Skin', 'Between the first two toes.']] },
    { ids: [superficialFibular], name: 'Superficial fibular nerve', facts: [['Muscles', 'Fibularis longus and brevis.'], ['Skin', 'Most of the top of the foot.']] },
    { ids: [tibial], name: 'Tibial nerve', facts: [['Muscles', 'The calf and most of the sole.'], ['Skin', 'The sole.']] },
  ],
  names: [
    { ids: [commonFibular], name: 'Common fibular nerve', aliases: ['Right common fibular nerve', 'Common peroneal nerve'], step: 2, hint: 'Find the nerve that wraps around the bone just below the knee.', fact: 'The common fibular nerve is close to the skin at the neck of the fibula.' },
    { ids: [deepFibular], name: 'Deep fibular nerve', aliases: ['Right deep fibular nerve', 'Deep peroneal nerve'], step: 3, hint: 'Find the branch that runs down the front of the leg.', fact: 'The deep fibular nerve supplies the muscles that lift the foot.' },
    { ids: [superficialFibular], name: 'Superficial fibular nerve', aliases: ['Right superficial fibular nerve', 'Superficial peroneal nerve'], step: 4, hint: 'Find the branch on the outer side of the leg.', fact: 'The superficial fibular nerve supplies the muscles that turn the sole outward.' },
    { ids: [tibial], name: 'Tibial nerve', aliases: ['Right tibial nerve'], step: 5, hint: 'Find the nerve on the back of the leg.', fact: 'The tibial nerve supplies the calf muscles.' },
  ],
  steps: [
    {
      title: 'Find the thin bone', short: 'Fibula', focusBounds: belowKnee, ...leg,
      ...spoken(
        { text: 'The leg has two bones. The fibula is the thin one on the outside. The thicker tibia carries most of your weight.', labels: [[fibula, 'Fibula'], [tibia, 'Tibia']] },
        { text: 'Feel for a bump on the outside of your leg, just below the knee. That is the head of the fibula. The neck is just under it.', labels: [[fibula, 'Fibula']] },
      ),
      cue: 'Find the head of the fibula on your own leg, then on the model.',
    },
    {
      title: 'See where the nerve is exposed', short: 'Common', focusBounds: belowKnee, ...leg,
      ...spoken(
        { text: 'The common fibular nerve wraps around the neck of the fibula. Here it lies just under the skin, with little to protect it.', labels: [[commonFibular, 'Common fibular nerve']] },
        { text: 'A tight cast, a broken bone or long pressure can injure it here. Just past this point, it splits into a deep and a superficial branch.', labels: [[deepFibular, 'Deep fibular nerve'], [superficialFibular, 'Superficial fibular nerve']], highlight: [deepFibular, superficialFibular] },
      ),
      cue: 'Follow the nerve from the back of the knee around to the outside of the leg.',
    },
    {
      title: 'Lift the foot', short: 'Deep', focusBounds: undefined, only: leg.only.filter((id) => id !== tibia), angle: 60,
      ...spoken(
        { text: 'The deep fibular nerve runs down the front of the leg. It supplies the muscles that lift the foot and toes.', labels: [[deepFibular, 'Deep fibular nerve']] },
        { text: 'Without those muscles, the toes drag with each step. This is called foot drop.', labels: [[deepFibular, 'Deep fibular nerve']] },
        { text: 'This nerve also gives feeling to a small patch of skin between the first two toes.', labels: [[deepFibular, 'Deep fibular nerve']] },
      ),
      cue: 'Lift your toes off the floor and feel the front of your leg tighten.',
    },
    {
      title: 'Turn the sole outward', short: 'Superficial', focusBounds: undefined, ...leg, angle: -135,
      ...spoken(
        { text: 'The superficial fibular nerve runs down the outer side of the leg. It supplies the muscles that turn the sole outward.', labels: [[superficialFibular, 'Superficial fibular nerve']] },
        { text: 'It also gives feeling to most of the top of the foot.', labels: [[superficialFibular, 'Superficial fibular nerve']] },
      ),
      cue: 'Turn the sole of your foot outward and feel the outer side of your leg.',
    },
    {
      title: 'Stand on tiptoe', short: 'Tibial', focusBounds: undefined, ...leg,
      ...spoken(
        { text: 'The tibial nerve runs down the back of the leg. It supplies the calf muscles, which point the foot down.', labels: [[tibial, 'Tibial nerve']] },
        { text: 'The tibial nerve does not pass the neck of the fibula. So a person with an injury there can have foot drop and still stand on tiptoe.', labels: [[tibial, 'Tibial nerve'], [commonFibular, 'Common fibular nerve']], highlight: [tibial, commonFibular] },
      ),
      cue: 'Rise onto your toes and feel your calf work.',
    },
  ],
  questions: [
    find([fibula], 'Right fibula', 'Select the bone that the common fibular nerve wraps around.', 'The nerve curves around the neck of the fibula, just below the knee on the outer side.', { ...leg, angle: -45 }),
    choose('A patient cannot lift the right foot or turn the sole outward but can stand on tiptoe. Which nerve is injured?', ['Common fibular nerve', 'Deep fibular nerve', 'Superficial fibular nerve', 'Tibial nerve'], 2, 'Both weak movements depend on branches of the common fibular nerve. Standing on tiptoe uses the tibial nerve, which still works.', { ...leg, angle: -100 }),
    choose('Another patient cannot lift the foot, but turning the sole outward is normal. Which nerve is injured?', ['Deep fibular nerve', 'Common fibular nerve', 'Superficial fibular nerve', 'Tibial nerve'], 3, 'Only the lifting muscles are weak, so the injury is in the deep branch, after the nerve has split.', { ...leg, angle: 60 }),
    choose('The superficial fibular nerve is cut. What would be hard to do?', ['Turn the sole outward', 'Lift the toes', 'Stand on tiptoe', 'Straighten the knee'], 1, 'This branch supplies the muscles on the outer side of the leg, which turn the sole outward.', { ...leg, angle: -135 }),
    choose('Someone has foot drop from an injury at the neck of the fibula. What can they still do normally?', ['Stand on tiptoe', 'Lift the toes', 'Lift the foot at the ankle', 'Turn the sole outward'], 0, 'Standing on tiptoe uses the calf muscles and the tibial nerve, which does not pass the neck of the fibula.', { ...leg, angle: 180 }),
  ],
};
