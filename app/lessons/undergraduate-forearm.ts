import { rightHand } from './basics.ts';
import { choose, fj, lab, openstax, tap, type Box } from './lab-kit.ts';
import { spoken } from './spoken.ts';

// The muscles that move the wrist, the fingers and the thumb.
const humerus = 'FJ3368', radius = 'FJ3349', ulna = 'FJ3391';
const bones = [humerus, radius, ulna, ...rightHand];
const pronatorTeres = fj(1474, 1516), carpiRadialis = fj(1496), palmaris = fj(1502), carpiUlnaris = fj(1473, 1518);
const surface = [...pronatorTeres, ...carpiRadialis, ...palmaris, ...carpiUlnaris];
const superficialis = fj(1475, 1499), profundus = fj(1497), thumbFlexor = fj(1498);
const fingers = fj(1492), wristBack = fj(1489, 1490, 1472, 1517), thumbBack = fj(1494, 1495), others = fj(1491, 1493);
const back = [...fingers, ...wristBack, ...thumbBack, ...others];
const supinator = fj(1505), quadratus = fj(1503);
const thumbPad = fj(1483, 1501, 1514), adductor = fj(1481, 1515), littlePad = fj(1466, 1470, 1482), between = fj(1509, 1511);
const armBox: Box = [[-0.32, 0.75, -0.07], [-0.17, 1.17, 0.09]], handBox: Box = [[-0.32, 0.75, 0], [-0.2, 0.9, 0.08]], backBox: Box = [[-0.28, 0.95, -0.06], [-0.2, 1.09, 0.03]], wristBox: Box = [[-0.29, 0.86, -0.04], [-0.2, 1.0, 0.05]];

export const forearm = lab('ug-forearm', {
  title: 'How the forearm moves the hand', region: 'Upper limb', minutes: 10,
  summary: 'Find the muscles that bend, straighten and turn your hand, and see why most of them are nowhere near your fingers.',
  objectives: [
    'Say where the muscles that move the fingers sit.',
    'Tell the front of the forearm from the back by what the muscles do.',
    'Explain how the forearm turns the palm.',
  ],
  notes: [
    { ids: carpiRadialis, name: 'Flexor carpi radialis', facts: [['Action', 'Bends the wrist, and tilts it toward the thumb side.'], ['Nerve', 'Median.']] },
    { ids: carpiUlnaris, name: 'Flexor carpi ulnaris', facts: [['Action', 'Bends the wrist, and tilts it toward the little finger.'], ['Nerve', 'Ulnar.']] },
    { ids: superficialis, name: 'Flexor digitorum superficialis', facts: [['Action', 'Bends the middle joints of the four fingers.'], ['Nerve', 'Median.']] },
    { ids: profundus, name: 'Flexor digitorum profundus', facts: [['Action', 'Bends the fingertips.'], ['Nerves', 'Median and ulnar share it.']] },
    { ids: fingers, name: 'Extensor digitorum', facts: [['Action', 'Straightens the four fingers.'], ['Nerve', 'Radial, through its deep branch.']] },
    { ids: quadratus, name: 'Pronator quadratus', facts: [['Action', 'Turns the palm to face back.'], ['Nerve', 'Anterior interosseous, from the median.']] },
    { ids: supinator, name: 'Supinator', facts: [['Action', 'Turns the palm to face forward.'], ['Nerve', 'Radial, through its deep branch.']] },
    { ids: adductor, name: 'Adductor pollicis', facts: [['Action', 'Pulls the thumb toward the palm.'], ['Nerve', 'Ulnar.']] },
  ],
  names: [
    { ids: carpiUlnaris, name: 'Flexor carpi ulnaris', aliases: ['FCU', 'Right flexor carpi ulnaris'], step: 2, hint: 'Find the surface muscle on the little finger side of the front.', fact: 'It bends the wrist and tilts it toward the little finger.' },
    { ids: fingers, name: 'Extensor digitorum', aliases: ['Right extensor digitorum', 'Extensor digitorum communis'], step: 4, hint: 'Find the muscle on the back whose tendons fan out to the four fingers.', fact: 'It straightens the four fingers.' },
    { ids: quadratus, name: 'Pronator quadratus', aliases: ['Right pronator quadratus'], step: 5, hint: 'Find the small square muscle just above the wrist.', fact: 'It turns the palm to face back.' },
    { ids: adductor, name: 'Adductor pollicis', aliases: ['Right adductor pollicis'], step: 6, hint: 'Find the fan that runs from the middle of the palm to the thumb.', fact: 'It pulls the thumb toward the palm, as when you hold a key.' },
  ],
  steps: [
    { title: 'Look up the arm', short: 'Strings', only: [...bones, ...superficialis, ...profundus, ...thumbFlexor], focusBounds: armBox, highlight: superficialis, target: 'Finger flexors', angle: 0, ...spoken(
      { text: 'Most of the muscle that moves your fingers is not in your hand. It sits in the forearm.', labels: [['FJ1475', 'Finger flexor']] },
      { text: 'Long tendons cross the wrist and pull on the finger bones, like the strings of a puppet. That keeps the fingers thin.', labels: [['FJ1475', 'Finger flexor'], [radius, 'Radius'], [ulna, 'Ulna']] },
    ), cue: 'Hold your forearm and wiggle your fingers. You can feel the muscles move under your hand.' },
    { title: 'Bend the wrist', short: 'Wrist', only: [...bones, ...surface], focusBounds: armBox, highlight: surface, target: 'Surface muscles of the front', angle: 0, ...spoken(
      { text: 'Four muscles form the surface layer of the front. They share a starting point, the bump on the inner side of your elbow.', labels: [['FJ1474', 'Pronator teres'], ['FJ1502', 'Palmaris longus'], [humerus, 'Humerus']] },
      { text: 'Flexor carpi radialis runs to the thumb side of the wrist, and flexor carpi ulnaris to the little finger side.', labels: [['FJ1496', 'Flexor carpi radialis'], ['FJ1473', 'Flexor carpi ulnaris']], highlight: [...carpiRadialis, ...carpiUlnaris] },
      { text: 'Together they flex the wrist. Alone, each one also tilts the hand toward its own side.', labels: [['FJ1496', 'Flexor carpi radialis'], ['FJ1473', 'Flexor carpi ulnaris']], highlight: [...carpiRadialis, ...carpiUlnaris] },
    ), cue: 'Touch your thumb to your little finger and bend your wrist a little. If a thin tendon stands up in the middle, that is palmaris longus. Some people do not have one.' },
    { title: 'Make a fist', short: 'Fist', only: [...bones, ...superficialis, ...profundus, ...thumbFlexor], focusBounds: armBox, highlight: superficialis, target: 'Flexor digitorum superficialis', angle: 0, ...spoken(
      { text: 'Under the surface layer lies flexor digitorum superficialis. It bends the middle joints of the four fingers.', labels: [['FJ1475', 'Flexor digitorum superficialis']] },
      { text: 'Deeper still is flexor digitorum profundus. Its tendons go all the way to the fingertips.', labels: [['FJ1497', 'Flexor digitorum profundus']], highlight: profundus },
      { text: 'The thumb has a long flexor of its own, flexor pollicis longus.', labels: [['FJ1498', 'Flexor pollicis longus']], highlight: thumbFlexor },
    ), cue: 'Hold the middle part of one finger straight and bend only the tip. That is profundus at work.' },
    { title: 'Open the hand', short: 'Back', only: [...bones, ...back], focusBounds: armBox, highlight: fingers, target: 'Extensor digitorum', angle: 180, ...spoken(
      { text: 'Now look from behind. The muscles here straighten the wrist and fingers. Extensor digitorum sends a tendon to each of the four fingers.', labels: [['FJ1492', 'Extensor digitorum']] },
      { text: 'Beside it, the wrist extensors pull the hand back. They also hold the wrist steady while you grip.', labels: [['FJ1490', 'Wrist extensor, thumb side'], ['FJ1472', 'Wrist extensor, little finger side']], highlight: wristBack },
      { text: 'One nerve, the radial, supplies every muscle on the back of the forearm.', labels: [['FJ1492', 'Extensor digitorum']] },
    ), cue: 'Make a tight fist and feel the back of your forearm. It hardens too, because it keeps your wrist from folding.' },
    { title: 'Turn the palm', short: 'Turning', only: [...bones, ...pronatorTeres, ...quadratus, ...supinator], focusBounds: armBox, highlight: [...pronatorTeres, ...quadratus], target: 'Pronators', angle: 0, ...spoken(
      { text: 'Two muscles turn the palm to face back. This is pronation. Pronator teres pulls near the elbow, and pronator quadratus near the wrist.', labels: [['FJ1474', 'Pronator teres'], ['FJ1503', 'Pronator quadratus']] },
      { text: 'As they pull, the radius rolls over the ulna, and the hand goes with it.', labels: [[radius, 'Radius'], [ulna, 'Ulna']], highlight: [radius] },
      { text: 'Turning the palm forward again is supination. Supinator does it, and the biceps helps when you need force.', labels: [['FJ1505', 'Supinator']], highlight: supinator },
    ), cue: 'Hold your hand out as if you were carrying a bowl of soup, then tip it over. You went from supination to pronation.' },
    { title: 'The small muscles of the hand', short: 'Hand', only: [...rightHand, radius, ulna, ...thumbPad, ...adductor, ...littlePad, ...between], focusBounds: handBox, highlight: thumbPad, target: 'Muscles of the thumb pad', angle: 0, ...spoken(
      { text: 'The hand has small muscles for fine work. Three of them form the pad at the base of the thumb.', labels: [['FJ1483', 'Muscles of the thumb pad']] },
      { text: 'They swing the thumb across to meet the fingertips. This movement is opposition, and it lets you hold a pen.', labels: [['FJ1483', 'Muscles of the thumb pad']] },
      { text: 'Adductor pollicis pulls the thumb toward the palm. The interossei, between the hand bones, spread the fingers and close them.', labels: [['FJ1515', 'Adductor pollicis'], ['FJ1509', 'Interossei']], highlight: [...adductor, ...between] },
    ), cue: 'Hold a sheet of paper between two straight fingers and pull it with your other hand. The interossei resist.' },
  ],
  questions: [
    tap('Select the muscle that straightens the four fingers.', fingers, 'Extensor digitorum', 'Extensor digitorum lies on the back of the forearm and sends a tendon to each of the four fingers.', { only: [...bones, ...back], focusBounds: backBox, angle: 180 }),
    choose('Why can the fingers be thin and still have a strong grip?', ['Small muscles inside the fingers do most of the pulling', 'The muscles that bend them sit mostly in the forearm', 'Tendons contract like muscles', 'Thick ligaments in the palm pull the fingers shut'], 1, 'The strong finger flexors are in the forearm. Only their tendons reach the fingers.', { only: [...bones, ...superficialis, ...profundus], focusBounds: armBox }),
    tap('Select the square muscle near the wrist that turns the palm to face back.', quadratus, 'Pronator quadratus', 'Pronator quadratus joins the radius and ulna just above the wrist. It pulls the radius over the ulna.', { only: [...bones, ...pronatorTeres, ...quadratus, ...supinator], focusBounds: wristBox, angle: 0 }),
    choose('After a cut at the wrist, someone can bend the middle joint of a finger but not its tip. Which muscle has lost its tendon there?', ['Flexor digitorum superficialis', 'Extensor digitorum', 'Flexor carpi radialis', 'Flexor digitorum profundus'], 3, 'Only profundus reaches the fingertip. Superficialis still bends the middle joint.', { only: [...bones, ...superficialis, ...profundus], focusBounds: armBox }),
    choose('The wrist extensors stop working. What happens to the grip?', ['It gets weaker, because the wrist folds forward', 'It gets stronger, because nothing pulls back', 'It stays the same', 'The fingers cannot bend at all'], 0, 'The wrist extensors hold the wrist steady. When it folds forward, the finger flexors are too slack to grip well.', { only: [...bones, ...back], focusBounds: armBox, angle: 180 }),
  ],
  sources: [openstax('Muscles of the pectoral girdle and upper limbs', '11-5-muscles-of-the-pectoral-girdle-and-upper-limbs')],
});
