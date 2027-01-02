import { hips, ribs, spine, sternum } from './basics.ts';
import { choose, fj, lab, openstax, pair, tap, type Box } from './lab-kit.ts';
import { spoken } from './spoken.ts';
import { heart, lungs, trachea } from './undergraduate-intro.ts';

// How air is moved, and what happens to food before the stomach.
const diaphragm = 'FJ3131', phrenic = ['FIT:phrenic-r', 'FIT:phrenic-l'];
const outer = pair(1451), inner = pair(1455);
const scalenes = fj(1592, 1593, 1594, 1570, 1571, 1572), scm = fj(1595, 1573);
const belly = ['ZA:abd-rectus-abdominis-r', 'ZA:abd-rectus-abdominis-l', ...pair(1452)];
const cage = [...ribs, ...sternum, ...spine];
const chestBox: Box = [[-0.15, 1.05, -0.1], [0.15, 1.47, 0.12]], neckBox: Box = [[-0.13, 1.3, -0.08], [0.13, 1.6, 0.1]];

export const breathing = lab('ug-breathing', {
  title: 'How breathing works', region: 'Thorax', minutes: 9,
  summary: 'See which muscles make the chest bigger, why air follows, and what changes when you are out of breath.',
  objectives: [
    'Explain why air flows into the lungs.',
    'Say what the diaphragm and the external intercostal muscles do.',
    'Tell quiet breathing from hard breathing.',
  ],
  notes: [
    { ids: lungs, name: 'Lungs', facts: [['Expansion', 'Have no muscle of their own; they follow the chest wall.'], ['Recoil', 'Spring back passively during quiet exhalation.']] },
    { ids: [trachea], name: 'Trachea', facts: [['Role', 'Carries air from the larynx down to the main bronchi.'], ['Common name', 'Windpipe.']] },
    { ids: [diaphragm], name: 'Diaphragm', facts: [['Nerve', 'The phrenic nerve, from C3 to C5.'], ['When it contracts', 'It flattens and moves down.']] },
    { ids: outer, name: 'External intercostal muscles', facts: [['Action', 'Lift the ribs when you breathe in.']] },
    { ids: inner, name: 'Internal intercostal muscles', facts: [['Action', 'Pull the ribs down when you breathe out hard.']] },
    { ids: scalenes, name: 'Scalene muscles', facts: [['Action', 'Lift the first two ribs.']] },
    { ids: scm, name: 'Sternocleidomastoid', facts: [['Action', 'Turns the head, and lifts the sternum in hard breathing.']] },
    { ids: phrenic, name: 'Phrenic nerve', facts: [['Starts', 'C3, C4 and C5 in the neck.'], ['Supplies', 'The diaphragm.']] },
  ],
  names: [
    { ids: [diaphragm], name: 'Diaphragm', step: 2, hint: 'Find the dome under the lungs.', fact: 'It does most of the work in quiet breathing.' },
    { ids: outer, name: 'External intercostal muscles', aliases: ['External intercostals', 'External intercostal muscle', 'External intercostal'], step: 3, hint: 'Find the outer layer of muscle between the ribs.', fact: 'They lift the ribs when you breathe in.' },
    { ids: phrenic, name: 'Phrenic nerve', aliases: ['Phrenic', 'Right phrenic nerve', 'Left phrenic nerve'], step: 2, hint: 'Find the nerve that runs from the neck to the diaphragm.', fact: 'It comes from C3, C4 and C5.' },
    { ids: scm, name: 'Sternocleidomastoid', aliases: ['SCM', 'Sternocleidomastoid muscle'], step: 6, hint: 'Find the strap muscle from the breastbone to the skull, just behind the ear.', fact: 'It helps lift the sternum when you are out of breath.' },
  ],
  steps: [
    { title: 'Make room for air', short: 'Pressure', only: [...lungs, trachea, ...cage], focusBounds: chestBox, highlight: lungs, target: 'Lungs', angle: 0, ...spoken(
      { text: 'Air moves from high pressure to low. When the chest gets bigger, the pressure inside drops, and air flows in through the trachea.', labels: [[trachea, 'Trachea'], [lungs[1], 'Left lung']] },
      { text: 'The lungs have no muscle to pull themselves open. They follow the chest wall, held to it by a thin film of fluid.', labels: [[lungs[0], 'Right lung'], [lungs[1], 'Left lung']] },
    ), cue: 'Put your hands on the sides of your ribs and breathe in. Your hands move apart as the air comes in.' },
    { title: 'Pull the floor down', short: 'Diaphragm', only: [diaphragm, ...phrenic, ...heart, ...spine], focusBounds: [[-0.14, 1.04, -0.1], [0.14, 1.5, 0.12]], highlight: [diaphragm], angle: 25, ...spoken(
      { text: 'The diaphragm does most of the work in quiet breathing. At rest, it is a dome that bulges up into the chest.', labels: [[diaphragm, 'Diaphragm']] },
      { text: 'When it contracts, the dome flattens and moves down. The chest gets taller, and the belly rises a little.', labels: [[diaphragm, 'Diaphragm']] },
      { text: 'The phrenic nerves carry its orders. They start at C3, C4 and C5 in the neck and pass beside the heart.', labels: [[phrenic[1], 'Left phrenic nerve'], [diaphragm, 'Diaphragm']], highlight: phrenic },
    ), cue: 'Students remember it this way: C3, 4 and 5 keep the diaphragm alive.' },
    { title: 'Lift the ribs', short: 'Ribs', only: [...outer, ...cage], focusBounds: chestBox, highlight: outer, target: 'External intercostal muscles', angle: 50, ...spoken(
      { text: 'Muscles fill the gaps between the ribs. The outer layer, the external intercostals, lifts the ribs up and out.', labels: [[outer[1], 'External intercostals'], ['FJ3234', 'Seventh rib']] },
      { text: 'Each rib swings like the handle of a bucket. The chest gets wider and deeper, so even more air comes in.', labels: [['FJ3234', 'Seventh rib'], ['FJ3178', 'Sternum']], highlight: ribs },
    ), cue: 'Slide a finger into the gap between two ribs, then take a deep breath. The gap moves up and out.' },
    { title: 'Let the air out', short: 'Out', only: [diaphragm, ...lungs, trachea, ...spine], focusBounds: chestBox, highlight: [diaphragm], angle: 0, ...spoken(
      { text: 'Breathing out quietly takes no effort. The diaphragm relaxes, and the stretched lungs spring back like a balloon.', labels: [[diaphragm, 'Diaphragm'], [lungs[1], 'Left lung']] },
      { text: 'Now the chest is smaller, and the pressure inside rises. Air flows back out.', labels: [[trachea, 'Trachea'], [lungs[1], 'Left lung']], highlight: lungs },
    ), cue: 'Let out a normal breath and stop. You could still push out much more air.' },
    { title: 'Push it out', short: 'Push', only: [...belly, ...inner, ...cage, ...hips], focusBounds: [[-0.17, 0.86, -0.1], [0.17, 1.42, 0.13]], highlight: belly, target: 'Belly muscles', angle: 0, ...spoken(
      { text: 'To cough or blow out a candle, you push. The belly muscles squeeze the organs up against the diaphragm.', labels: [[belly[0], 'Rectus abdominis'], ['FJ1452M', 'External oblique']] },
      { text: 'The internal intercostals help by pulling the ribs down.', labels: [['FJ1455M', 'Internal intercostals']], highlight: inner },
    ), cue: 'Put a hand on your belly and cough. You can feel the wall go hard.' },
    { title: 'Call for help', short: 'Hard work', only: [...scalenes, ...scm, ...cage, ...fj(3200, 3309, 3386, 3281, 3289, 3362, 3237)], focusBounds: neckBox, highlight: scalenes, target: 'Scalene muscles', angle: 25, ...spoken(
      { text: 'After a sprint, neck muscles join in. The scalenes lift the first two ribs.', labels: [['FJ1570', 'Scalenes'], ['FJ3228', 'First rib']] },
      { text: 'The sternocleidomastoid lifts the sternum. You can see it stand out in the neck of someone who is short of breath.', labels: [['FJ1573', 'Sternocleidomastoid'], ['FJ3290', 'Manubrium']], highlight: scm },
      { text: 'If someone uses these muscles while sitting still, breathing has become hard work. That is a warning sign.', labels: [['FJ1573', 'Sternocleidomastoid'], ['FJ1570', 'Scalenes']], highlight: [...scm, ...scalenes] },
    ), cue: 'Turn your head to the right and feel the strap that stands out on the left. That is the left sternocleidomastoid.' },
  ],
  questions: [
    tap('Select the muscle that does most of the work when you breathe quietly.', [diaphragm], 'Diaphragm', 'The diaphragm flattens and pulls the floor of the chest down.', { only: [diaphragm, ...heart, ...spine, ...ribs], focusBounds: chestBox, angle: 0 }),
    choose('Why does air flow into the lungs?', ['The trachea pushes it in', 'The chest gets bigger, so the pressure inside drops', 'The lungs contract', 'The heart pumps it in'], 1, 'Air moves toward lower pressure. A bigger chest means lower pressure inside it.', { only: [...lungs, trachea, ...cage] }),
    tap('Select the muscles between the ribs that lift them when you breathe in.', outer, 'External intercostal muscles', 'The external intercostals form the outer layer between the ribs.', { only: [...outer, ...cage], focusBounds: chestBox, angle: 50 }),
    choose('What moves the air out when you breathe quietly at rest?', ['The belly muscles squeeze', 'The scalenes pull', 'The lungs spring back as the diaphragm relaxes', 'The external intercostals contract'], 2, 'Quiet breathing out needs no muscle work. The belly muscles join in only when you push.', { only: [diaphragm, ...lungs, trachea, ...cage] }),
    choose('An injury cuts the spinal cord at C1. Why can’t the person breathe alone?', ['The lungs have collapsed', 'The trachea is blocked', 'The ribs are broken', 'Signals no longer reach the phrenic nerves'], 3, 'The phrenic nerves start at C3 to C5, below the cut. The nerves to the muscles between the ribs start lower still.', { only: [diaphragm, ...phrenic, ...spine, ...heart], angle: 25 }),
  ],
  sources: [openstax('The process of breathing', '22-3-the-process-of-breathing')],
});

const incisors = fj(1265, 1266, 1279, 1280, 1258, 1259, 1272, 1273), canines = fj(1267, 1281, 1260, 1274);
const premolars = fj(1262, 1264, 1277, 1278, 1255, 1257, 1269, 1271), molars = fj(1261, 1263, 1275, 1276, 1254, 1256, 1268, 1270);
const teeth = [...incisors, ...canines, ...premolars, ...molars], lowerTeeth = fj(1254, 1255, 1256, 1257, 1258, 1259, 1260, 1268, 1269, 1270, 1271, 1272, 1273, 1274);
const maxillae = fj(3375, 3269), mandible = 'FJ3289', tongue = 'FJ2761', epiglottis = 'FJ2770';
const under = fj(2768, 2766), sublingual = fj(2767, 2765), glands = [...under, ...sublingual];
const larynx = fj(2808, 2769), esophagus = 'FJ2563';
const jawBox: Box = [[-0.045, 1.5, 0.0], [0.045, 1.6, 0.085]];

export const mouthTour = lab('ug-mouth', {
  title: 'Teeth, tongue and swallowing', region: 'Head and neck', minutes: 9,
  summary: 'Match each tooth to its job, meet the tongue and the salivary glands, and follow a bite as you swallow it.',
  objectives: ['Tell the four kinds of teeth apart.', 'Say what the tongue and saliva do to food.', 'Explain how food stays out of the airway.'],
  notes: [
    { ids: incisors, name: 'Incisors', facts: [['Job', 'Cut.'], ['Number', 'Eight.']] },
    { ids: canines, name: 'Canines', facts: [['Job', 'Tear.'], ['Number', 'Four.']] },
    { ids: premolars, name: 'Premolars', facts: [['Job', 'Crush.'], ['Number', 'Eight.']] },
    { ids: molars, name: 'Molars', facts: [['Job', 'Grind.'], ['Number', 'Up to twelve, with the wisdom teeth.']] },
    { ids: [tongue], name: 'Tongue', facts: [['Made of', 'Skeletal muscle.'], ['Main nerve for movement', 'The hypoglossal nerve, XII.']] },
    { ids: under, name: 'Submandibular gland', facts: [['Position', 'Under the lower jaw.'], ['Makes', 'Most of the saliva at rest.']] },
    { ids: sublingual, name: 'Sublingual gland', facts: [['Position', 'Under the tongue, in the floor of the mouth.'], ['Makes', 'Thick, mucus-rich saliva.']] },
    { ids: [epiglottis], name: 'Epiglottis', facts: [['Made of', 'Elastic cartilage.'], ['Job', 'Helps cover the airway during a swallow.']] },
  ],
  names: [
    { ids: canines, name: 'Canine', aliases: ['Canines', 'Canine tooth', 'Eye tooth', 'Cuspid'], step: 2, hint: 'Find the pointed tooth at the corner of the arch.', fact: 'Canines grip and tear food.' },
    { ids: molars, name: 'Molar', aliases: ['Molars', 'Molar tooth'], step: 2, hint: 'Find a broad tooth at the back.', fact: 'Molars grind food.' },
    { ids: [tongue], name: 'Tongue', step: 3, hint: 'Find the muscle that fills the floor of the mouth.', fact: 'It shapes food into a ball and pushes it back.' },
    { ids: [epiglottis], name: 'Epiglottis', step: 5, hint: 'Find the leaf-shaped cartilage behind the tongue.', fact: 'It folds back over the airway when you swallow.' },
  ],
  steps: [
    { title: 'Count the teeth', short: 'Teeth', only: [...teeth, ...maxillae, mandible], focusBounds: jawBox, highlight: teeth, target: 'Teeth', angle: 0, ...spoken(
      { text: 'An adult has up to 32 teeth. This model has 28, because it has no wisdom teeth.', labels: [['FJ1279', 'Upper tooth'], ['FJ1272', 'Lower tooth']] },
      { text: 'The upper teeth sit in the two maxillae and the lower teeth in the mandible. Each root fits into its own socket.', labels: [['FJ3375', 'Right maxilla'], [mandible, 'Mandible']], highlight: [...maxillae, mandible] },
    ), cue: 'Run your tongue along your teeth and count one side. Do you have wisdom teeth?' },
    { title: 'Four shapes, four jobs', short: 'Shapes', only: teeth, highlight: incisors, target: 'Incisors', angle: 35, ...spoken(
      { text: 'The incisors, in front, have a thin edge that cuts. You use them to bite into an apple.', labels: [['FJ1265', 'Incisor']] },
      { text: 'Next to them are the canines. Each has one point, for gripping and tearing.', labels: [['FJ1267', 'Canine']], highlight: canines },
      { text: 'Behind the canines, the premolars crush food.', labels: [['FJ1262', 'Premolar']], highlight: premolars, angle: 65 },
      { text: 'The molars, at the back, are the widest. They grind food into small pieces.', labels: [['FJ1261', 'Molar']], highlight: molars, angle: 65 },
    ), cue: 'Chew something and notice where it goes. You bite with the front and grind at the back.' },
    { title: 'The tongue at work', short: 'Tongue', only: [tongue, ...lowerTeeth, mandible], focusBounds: jawBox, highlight: [tongue], angle: 30, ...spoken(
      { text: 'The tongue is skeletal muscle. It keeps moving food back between the teeth while you chew.', labels: [[tongue, 'Tongue']] },
      { text: 'Then it shapes the wet food into a soft ball, called a bolus, and pushes it to the back.', labels: [[tongue, 'Tongue']] },
    ), cue: 'Try to swallow with your tongue held still between your teeth. It is much harder.' },
    { title: 'Add saliva', short: 'Saliva', only: [...glands, tongue, ...lowerTeeth], focusBounds: [[-0.035, 1.5, 0.005], [0.035, 1.57, 0.075]], highlight: glands, target: 'Salivary glands', angle: 60, ...spoken(
      { text: 'Saliva wets food so it can slide. It also has an enzyme, amylase, that starts to break down starch.', labels: [['FJ2766', 'Submandibular gland'], ['FJ2765', 'Sublingual gland']] },
      { text: 'There are three large pairs of glands. You see two here, with the jawbone hidden: one under the jaw and one under the tongue.', labels: [['FJ2766', 'Submandibular gland'], ['FJ2765', 'Sublingual gland']] },
      { text: 'The third and largest pair, the parotids, sits in front of the ears. It is missing from this model.', labels: [['FJ2766', 'Submandibular gland']] },
    ), cue: 'Chew plain bread for a minute without swallowing. It starts to taste sweet as starch turns to sugar.' },
    { title: 'Swallow safely', short: 'Swallow', only: [tongue, epiglottis, ...larynx, trachea, esophagus, ...fj(2759, 2742, 2752)], focusBounds: [[-0.04, 1.44, -0.03], [0.04, 1.58, 0.065]], highlight: fj(2759, 2742, 2752), target: 'Pharynx', angle: 75, ...spoken(
      { text: 'Food and air share the throat, or pharynx. Behind the tongue, two tubes begin: the airway in front, the esophagus behind.', labels: [[epiglottis, 'Epiglottis'], ['FJ2752', 'Pharynx']] },
      { text: 'When you swallow, the voice box rises, and the epiglottis folds back over its opening.', labels: [[epiglottis, 'Epiglottis'], ['FJ2808', 'Voice box']], highlight: [epiglottis] },
      { text: 'The bolus slides past into the esophagus. If a crumb gets into the airway instead, you cough.', labels: [[esophagus, 'Esophagus'], [trachea, 'Trachea']], highlight: [esophagus] },
    ), cue: 'Rest a finger on your Adam’s apple and swallow. Feel your voice box jump up.' },
  ],
  questions: [
    tap('Select a tooth made for gripping and tearing.', canines, 'Canine', 'Each canine has a single point. The four of them stand at the corners of the arches.', { only: teeth, angle: 35 }),
    choose('How many teeth does a full adult set have, wisdom teeth included?', ['20', '24', '28', '32'], 3, 'A full adult set has 32. This model shows 28, because it has no wisdom teeth.', { only: teeth }),
    tap('Select the muscle that shapes food into a ball and pushes it back.', [tongue], 'Tongue', 'The tongue is skeletal muscle, so you can control it.', { only: [tongue, ...lowerTeeth, mandible], focusBounds: jawBox, angle: 30 }),
    choose('What does amylase, an enzyme in saliva, start to break down?', ['Fat', 'Starch', 'Protein', 'Vitamins'], 1, 'Salivary amylase breaks starch into sugars. Protein has to wait for the stomach.', { only: [...glands, tongue, ...lowerTeeth], angle: 60 }),
    choose('What helps keep food out of the airway during a swallow?', ['The epiglottis covers the opening', 'The trachea closes at the bottom', 'The esophagus moves in front', 'The tongue blocks the nose'], 0, 'The voice box rises, and the epiglottis folds back over its opening.', { only: [tongue, epiglottis, ...larynx, trachea, esophagus], focusBounds: [[-0.04, 1.44, -0.03], [0.04, 1.58, 0.065]], angle: 75 }),
  ],
  sources: [openstax('The mouth, pharynx and esophagus', '23-3-the-mouth-pharynx-and-esophagus')],
});
