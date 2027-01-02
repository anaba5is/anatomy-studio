import type { Practical } from '../practicals.ts';
import { spoken } from './spoken.ts';

// Undergraduate part 3. These labs have no preclinical version, so they bring
// their own model parts, cover pictures and review links.
const fj = (...ids: number[]) => ids.map((id) => 'FJ' + id);
const range = (a: number, b: number) => fj(...Array.from({ length: b - a + 1 }, (_, i) => a + i));
const openstax = 'https://openstax.org/books/anatomy-and-physiology-2e/pages/';

const frontal = 'FJ3200', occipital = 'FJ3309', sphenoid = 'FJ3394', mandible = 'FJ3289', atlas = 'FJ3176';
const parietal = fj(3380, 3274), temporal = fj(3386, 3281), zygomatic = fj(3392, 3287), maxilla = fj(3375, 3269), nasal = fj(3378, 3272);
const skullParts = [frontal, occipital, sphenoid, mandible, atlas, ...parietal, ...temporal, ...zygomatic, ...maxilla, ...nasal,
  ...fj(3199, 3371, 3265, 3379, 3273, 3395, 3369, 3263), ...range(1254, 1281)];

export const skull: Practical = {
  id: 'ug-skull', blockId: 'ug-skull',
  title: 'The bones of the skull',
  region: 'Head and neck', minutes: 10, sex: 'male',
  summary: 'Put the main bones of the head in place, from the forehead to the jaw, and find the weak spot at the temple.',
  objectives: [
    'Find the main bones that surround the brain.',
    'Find the bones of the cheek, upper jaw and lower jaw.',
    'Explain why a blow to the temple can be serious.',
  ],
  notes: [
    { ids: [frontal], name: 'Frontal bone', facts: [['Forms', 'The forehead and the roof of each eye socket.']] },
    { ids: parietal, name: 'Parietal bone', facts: [['Forms', 'The top and side of the skull.']] },
    { ids: [occipital], name: 'Occipital bone', facts: [['Opening', 'The foramen magnum, where the spinal cord begins.']] },
    { ids: temporal, name: 'Temporal bone', facts: [['Contains', 'The middle and inner ear.']] },
    { ids: [sphenoid], name: 'Sphenoid bone', facts: [['Position', 'Runs across the skull behind the eyes. A small part shows at each temple.']] },
    { ids: zygomatic, name: 'Zygomatic bone', facts: [['Common name', 'Cheekbone.']] },
    { ids: maxilla, name: 'Maxilla', facts: [['Holds', 'The upper teeth.']] },
    { ids: [mandible], name: 'Mandible', facts: [['Joint', 'Meets the temporal bone in front of each ear.']] },
  ],
  names: [
    { ids: [frontal], name: 'Frontal bone', aliases: ['Frontal'], step: 1, hint: 'Find the bone of the forehead.', fact: 'The frontal bone also forms the roof of each eye socket.' },
    { ids: [occipital], name: 'Occipital bone', aliases: ['Occipital'], step: 2, hint: 'Find the bone at the back of the head.', fact: 'The spinal cord passes through an opening in the occipital bone.' },
    { ids: [temporal[0]], name: 'Temporal bone', aliases: ['Right temporal bone', 'Temporal'], step: 3, hint: 'Find the bone around the ear.', fact: 'The temporal bone holds the parts of the ear used for hearing and balance.' },
    { ids: [mandible], name: 'Mandible', aliases: ['Lower jaw', 'Jawbone', 'Jaw'], step: 5, hint: 'Find the bone that moves when you chew.', fact: 'The mandible holds the lower teeth.' },
  ],
  steps: [
    {
      title: 'Start at the forehead', short: 'Front', only: skullParts, highlight: [frontal], angle: 20,
      ...spoken(
        { text: 'The skull is made of many bones fitted together. This one, the frontal bone, forms your forehead and the roof of each eye socket.', labels: [[frontal, 'Frontal bone']] },
        { text: 'Most skull bones meet at tight seams called sutures. In adults, these seams barely move.', labels: [[frontal, 'Frontal bone'], [parietal[1], 'Parietal bone']], highlight: [frontal, ...parietal] },
      ),
      cue: 'Turn the skull and look for the edge where the frontal bone meets the next bone back.',
    },
    {
      title: 'Go over the top to the back', short: 'Top and back', only: skullParts, highlight: [...parietal, occipital], target: 'Parietal and occipital bones', angle: 145,
      ...spoken(
        { text: 'Two parietal bones, right and left, form the top and sides. The occipital bone forms the back and part of the base.', labels: [[parietal[1], 'Parietal bone'], [occipital, 'Occipital bone']] },
        { text: 'The occipital bone has a large opening, the foramen magnum, where the brain meets the spinal cord. The first neck vertebra, the atlas, sits just below it.', labels: [[occipital, 'Occipital bone'], [atlas, 'Atlas']], highlight: [occipital, atlas] },
      ),
      cue: 'Feel the bump low on the back of your own head. It belongs to the occipital bone.',
    },
    {
      title: 'Find the weak spot', short: 'Temple', only: skullParts, highlight: [temporal[0]], angle: -75,
      ...spoken(
        { text: 'The temporal bone surrounds the ear. Inside it are the small parts you use for hearing and balance.', labels: [[temporal[0], 'Temporal bone']] },
        { text: 'Just in front is the temple. Four bones meet there: frontal, parietal, temporal and sphenoid. The skull is thin at this spot.', labels: [[temporal[0], 'Temporal bone'], [sphenoid, 'Sphenoid bone']], highlight: [frontal, parietal[0], temporal[0], sphenoid] },
        { text: 'An artery runs just inside. A hard blow here can tear it and cause bleeding inside the skull.', labels: [[sphenoid, 'Sphenoid bone']], highlight: [sphenoid] },
      ),
      cue: 'Touch your own temple, then find the place on the model where the four bones come together.',
    },
    {
      title: 'Build the face', short: 'Face', only: skullParts, highlight: [...zygomatic, ...maxilla], target: 'Cheekbones and upper jaw', angle: -20,
      ...spoken(
        { text: 'The zygomatic bone is your cheekbone. The maxilla holds the upper teeth and forms much of the middle of the face.', labels: [[zygomatic[0], 'Zygomatic bone'], [maxilla[0], 'Maxilla']] },
        { text: 'Two small nasal bones form the bridge of the nose. The rest of the outer nose is mostly cartilage, so a skull has only an opening there.', labels: [[nasal[0], 'Nasal bone']], highlight: nasal },
      ),
      cue: 'Pinch the bridge of your nose, then the tip. Feel where bone gives way to cartilage.',
    },
    {
      title: 'Move the jaw', short: 'Jaw', only: skullParts, highlight: [mandible], angle: -50,
      ...spoken(
        { text: 'The mandible, or lower jaw, holds the lower teeth. It is the only large bone of the skull that moves freely.', labels: [[mandible, 'Mandible']] },
        { text: 'It meets the temporal bone just in front of the ear. Rest a finger there and open your mouth to feel the joint move.', labels: [[mandible, 'Mandible'], [temporal[0], 'Temporal bone']], highlight: [mandible, temporal[0]] },
      ),
      cue: 'Trace the jaw from the chin back to the joint in front of the ear.',
    },
  ],
  questions: [
    { prompt: 'Select the bone with the large opening where the brain meets the spinal cord.', only: skullParts, correctIds: [occipital], answer: 'Occipital bone', angle: 180, explanation: 'The occipital bone forms the back and part of the base of the skull. Its opening is the foramen magnum.' },
    { prompt: 'Select the bone of the skull that moves when you chew.', only: skullParts, correctIds: [mandible], answer: 'Mandible', angle: -50, explanation: 'The mandible is the lower jaw. It moves at the joint in front of each ear.' },
    { prompt: 'A ball hits someone hard on the temple. Why can this be serious?', only: skullParts, options: ['The brain is not covered by bone there', 'The bone is thin, and an artery runs just inside it', 'The spinal cord leaves the skull there', 'The jaw joint protects the brain there'], correctIndex: 1, answer: 'The bone is thin, and an artery runs just inside it', angle: -75, explanation: 'Four bones meet at the temple, where the skull is thin. A break there can tear the artery and cause bleeding inside the skull.' },
    { prompt: 'Select the right cheekbone.', only: skullParts, focusBounds: [[-0.08, 1.5, -0.1], [0.08, 1.66, 0.1]], correctIds: [zygomatic[0]], answer: 'Right zygomatic bone', angle: 0, explanation: 'The zygomatic bone is the cheekbone. The patient’s right is on your left when the skull faces you.' },
    { prompt: 'Why does a skull have an opening where the nose should be?', only: skullParts, options: ['The nose belongs to the lower jaw', 'The nasal bones lie deep inside the skull', 'The nose has no support of its own', 'Most of the outer nose is cartilage, not bone'], correctIndex: 3, answer: 'Most of the outer nose is cartilage, not bone', angle: 0, explanation: 'Only the bridge of the nose is bone. The cartilage below it is not part of the skull.' },
  ],
  sources: [{ title: 'OpenStax · The skull', url: openstax + '7-2-the-skull' }],
};

const tongue = 'FJ2761', esophagus = 'FJ2563', stomach = 'FJ2564', duodenum = 'FJ2573', gallbladder = 'FJ2817', pancreas = 'FJ2629';
const ascending = 'FJ2566', transverse = 'FJ2572', descending = 'FJ2567', rectum = 'FJ2571', appendix = 'FJ2565';
const liver = fj(1858, 2409, 2816, 2818, 2819, 2820, 2821, 2822, 2823, 2824);
const jejunum = [...range(2606, 2628)];
const ileum = [...range(2574, 2598), ...range(2600, 2605)];
const colon = [ascending, transverse, descending];
const throat = fj(2747, 2759, 2754, 2742, 2740, 2752);
const gut = [tongue, mandible, ...throat, esophagus, stomach, duodenum, ...jejunum, ...ileum, ...colon, rectum, appendix];
const upperGut = [esophagus, stomach, duodenum, pancreas, ...colon, ...jejunum];
const juices = [duodenum, pancreas, gallbladder, ...liver, 'FJ3079', 'FJ3096', 'FJ3123'];
const lowerGut = [...jejunum, ...ileum, ...colon, rectum, appendix];

export const digestiveTour: Practical = {
  id: 'ug-digestive-tour', blockId: 'ug-digestive-tour',
  title: 'Follow a meal',
  region: 'Abdomen', minutes: 10, sex: 'male',
  summary: 'Follow one meal from the first bite to the end, and see what each stop does to it.',
  objectives: [
    'Put the parts of the digestive tract in order.',
    'Say what the stomach, small intestine and large intestine each do.',
    'Explain how the liver and pancreas help without food passing through them.',
  ],
  notes: [
    { ids: [esophagus], name: 'Esophagus', facts: [['Course', 'Runs behind the windpipe and the heart.']] },
    { ids: [stomach], name: 'Stomach', facts: [['Position', 'Upper left side of the abdomen, under the diaphragm.']] },
    { ids: [duodenum], name: 'Duodenum', facts: [['Shape', 'A C-shaped curve around the head of the pancreas.']] },
    { ids: [gallbladder], name: 'Gallbladder', facts: [['Stores', 'Bile made by the liver.']] },
    { ids: [pancreas], name: 'Pancreas', facts: [['Makes', 'Digestive juice, and hormones such as insulin.']] },
    { ids: [ascending], name: 'Ascending colon', facts: [['On this model', 'Includes the pouch where it begins, the cecum.']] },
    { ids: [descending], name: 'Descending colon', facts: [['On this model', 'Includes the S-shaped end, the sigmoid colon.']] },
    { ids: [appendix], name: 'Appendix', facts: [['Attached to', 'The cecum, the start of the large intestine.']] },
    { ids: [transverse], name: 'Transverse colon', facts: [['Course', 'Crosses the upper abdomen from the right side to the left.'], ['Role', 'Absorbs water and moves waste toward the descending colon.']] },
  ],
  names: [
    { ids: [stomach], name: 'Stomach', step: 2, hint: 'Find the organ that mixes food with acid.', fact: 'The stomach releases food into the small intestine a little at a time.' },
    { ids: [duodenum], name: 'Duodenum', step: 3, hint: 'Find the C-shaped first part of the small intestine.', fact: 'Bile and pancreatic juice empty into the duodenum.' },
    { ids: [gallbladder], name: 'Gallbladder', aliases: ['Gall bladder'], step: 3, hint: 'Find the small sac tucked under the liver.', fact: 'The gallbladder stores bile until you eat.' },
    { ids: [transverse], name: 'Transverse colon', step: 5, hint: 'Find the part of the large intestine that crosses the belly.', fact: 'The transverse colon runs from the right side to the left.' },
  ],
  steps: [
    {
      title: 'Swallow it', short: 'Swallow', only: gut, focus: [mandible, tongue, ...throat, esophagus, stomach], highlight: [esophagus], angle: 25,
      ...spoken(
        { text: 'You chew, and the tongue pushes the food back. A swallow sends it through the throat and into the esophagus, a tube that leads to the stomach.', labels: [[tongue, 'Tongue'], [esophagus, 'Esophagus']] },
        { text: 'Muscle in the wall squeezes the food along. That is why you can swallow even when you are lying down.', labels: [[esophagus, 'Esophagus']] },
      ),
      cue: 'Trace the tube from the throat, through the chest, to the stomach.',
    },
    {
      title: 'Churn it', short: 'Stomach', only: upperGut, focus: [stomach, duodenum], highlight: [stomach], angle: 0,
      ...spoken(
        { text: 'The stomach holds the meal, churns it and mixes it with acid. Solid food turns into a thick liquid.', labels: [[stomach, 'Stomach']] },
        { text: 'A ring of muscle guards the way out. It lets a little at a time into the duodenum, the first part of the small intestine.', labels: [[stomach, 'Stomach'], [duodenum, 'Duodenum']], highlight: [stomach, duodenum] },
      ),
      cue: 'Find where the stomach narrows and becomes the duodenum.',
    },
    {
      title: 'Add the juices', short: 'Juices', only: juices, highlight: [duodenum], angle: 0,
      ...spoken(
        { text: 'The stomach is hidden here. The duodenum curves like a C around one end of the pancreas.', labels: [[duodenum, 'Duodenum'], [pancreas, 'Pancreas']] },
        { text: 'The liver makes bile, which helps break up fat. The gallbladder stores it until you eat.', labels: [[liver[7], 'Liver'], [gallbladder, 'Gallbladder']], highlight: [...liver, gallbladder] },
        { text: 'The pancreas makes juice that digests food. Bile and this juice flow into the duodenum. The food never enters the liver or pancreas.', labels: [[pancreas, 'Pancreas'], [duodenum, 'Duodenum']], highlight: [pancreas, duodenum] },
      ),
      cue: 'Look from below and behind to see how close the gallbladder is to the duodenum.',
    },
    {
      title: 'Take in the nutrients', short: 'Small intestine', only: lowerGut, highlight: [...jejunum, ...ileum], target: 'Jejunum and ileum', angle: 0,
      ...spoken(
        { text: 'Next come the jejunum and the ileum, coiled in the middle of the belly. Together they are several meters long.', labels: [['FJ2610', 'Jejunum'], ['FJ2592', 'Ileum']] },
        { text: 'Most nutrients pass into the blood here. The lining is folded over and over, which gives it a huge surface.', labels: [['FJ2610', 'Jejunum']] },
      ),
      cue: 'Notice how the large intestine frames these coils on three sides.',
    },
    {
      title: 'Save the water', short: 'Large intestine', only: lowerGut, highlight: colon, target: 'Large intestine', angle: 0,
      ...spoken(
        { text: 'What is left enters the large intestine. It goes up the right side, across, and down the left.', labels: [[ascending, 'Ascending colon'], [transverse, 'Transverse colon'], [descending, 'Descending colon']] },
        { text: 'Water is taken back into the body, so the waste becomes solid. When it moves into the rectum, you feel the need to go to the bathroom.', labels: [[rectum, 'Rectum']], highlight: [rectum] },
        { text: 'Seen from behind, a thin tube hangs near the start of the large intestine. This is the appendix. If it becomes inflamed, that is appendicitis.', labels: [[appendix, 'Appendix'], [ascending, 'Ascending colon']], highlight: [appendix], angle: 180 },
      ),
      cue: 'Trace the frame on your own belly: up the right side, across, and down the left.',
    },
  ],
  questions: [
    { prompt: 'Select the organ that churns food and mixes it with acid.', only: upperGut, focus: [stomach, duodenum], correctIds: [stomach], answer: 'Stomach', angle: 0, explanation: 'The stomach turns the meal into a thick liquid before passing it on a little at a time.' },
    { prompt: 'A swallowed pill has just left the stomach. Where is it now?', only: gut, options: ['Ileum', 'Transverse colon', 'Duodenum', 'Liver'], correctIndex: 2, answer: 'Duodenum', angle: 0, explanation: 'The duodenum is the first part of the small intestine. The jejunum and ileum come after it.' },
    { prompt: 'A gallstone blocks the flow of bile. Which part of a meal becomes harder to digest?', only: juices, options: ['Fat', 'Starch', 'Sugar', 'Salt'], correctIndex: 0, answer: 'Fat', angle: 0, explanation: 'Bile helps break fat into tiny drops so that it can be digested.' },
    { prompt: 'A patient has lost a large part of the jejunum and ileum. What would you worry about most?', only: lowerGut, options: ['Making too little bile', 'Taking in too few nutrients', 'Trouble swallowing', 'Too much stomach acid'], correctIndex: 1, answer: 'Taking in too few nutrients', angle: 0, explanation: 'Most nutrients pass into the blood through the long, folded lining of the small intestine.' },
    { prompt: 'Select the part of the large intestine that crosses the belly from right to left.', only: lowerGut, correctIds: [transverse], answer: 'Transverse colon', angle: 0, explanation: 'The transverse colon joins the ascending colon on the right to the descending colon on the left.' },
  ],
  sources: [
    { title: 'OpenStax · Overview of the digestive system', url: openstax + '23-1-overview-of-the-digestive-system' },
    { title: 'OpenStax · The small and large intestines', url: openstax + '23-5-the-small-and-large-intestines' },
  ],
};

// Gyri grouped by lobe. The model has no single mesh for the frontal, parietal or temporal lobes.
const frontalLobe = fj(1833, 1834, 1787, 1788, 1744, 1745, 1793, 1794);
const precentral = fj(1800, 1801), postcentral = fj(1797, 1798);
const parietalLobe = fj(1835, 1836, 1841, 1842, 1732, 1733);
const temporalLobe = fj(1837, 1838, 1839, 1840, 1789, 1790, 1746, 1747);
const occipitalLobe = fj(1791, 1792), cerebellum = fj(1781, 1830), hippocampus = fj(1759, 1807);
const midbrain = fj(1770, 1817, 1774, 1821), pons = fj(1775, 1822), medulla = fj(1769, 1831);
const underside = fj(1783, 1784, 1785, 1786);
const wholeBrain = [...frontalLobe, ...precentral, ...postcentral, ...parietalLobe, ...temporalLobe, ...occipitalLobe, ...underside, ...cerebellum, ...midbrain, ...pons, ...medulla];
const halfBrain = [...fj(1834, 1788, 1745, 1794, 1801, 1798, 1836, 1842, 1733, 1838, 1840, 1790, 1747, 1792, 1784, 1786, 1740, 1806, 1827), 'FJ1742',
  ...cerebellum, ...midbrain, ...pons, ...medulla];

export const brainRegions: Practical = {
  id: 'ug-brain-regions', blockId: 'ug-brain-regions',
  title: 'A map of the brain',
  region: 'Head and neck', minutes: 10, sex: 'male',
  summary: 'Find the main parts of the brain, match each one to what it does, and predict what happens when one is damaged.',
  objectives: [
    'Find the four main lobes, the cerebellum and the brainstem.',
    'Match vision, touch, movement and balance to a part of the brain.',
    'Explain why a stroke on one side weakens the other side of the body.',
  ],
  notes: [
    { ids: precentral, name: 'Precentral gyrus', facts: [['Lobe', 'Frontal.'], ['Role', 'Sends movement commands to the opposite side of the body.']] },
    { ids: postcentral, name: 'Postcentral gyrus', facts: [['Lobe', 'Parietal.'], ['Role', 'Receives touch from the opposite side of the body.']] },
    { ids: occipitalLobe, name: 'Occipital lobe', facts: [['Role', 'Vision.']] },
    { ids: hippocampus, name: 'Hippocampus', facts: [['Location', 'Deep inside the temporal lobe.'], ['Role', 'Helps make new memories.']] },
    { ids: cerebellum, name: 'Cerebellum', facts: [['Name', 'Latin for “little brain.”']] },
    { ids: pons, name: 'Pons', facts: [['Position', 'Between the midbrain and the medulla, in front of the cerebellum.']] },
    { ids: medulla, name: 'Medulla', facts: [['Position', 'The lowest part of the brainstem. It continues as the spinal cord.']] },
  ],
  names: [
    { ids: precentral, name: 'Precentral gyrus', aliases: ['Motor cortex', 'Primary motor cortex'], step: 2, hint: 'Find the ridge that sends commands to your muscles.', fact: 'It mostly controls the opposite side of the body.' },
    { ids: occipitalLobe, name: 'Occipital lobe', aliases: ['Occipital'], step: 3, hint: 'Find the lobe at the back that handles vision.', fact: 'The occipital lobe handles vision.' },
    { ids: cerebellum, name: 'Cerebellum', step: 4, hint: 'Find the part tucked under the back of the brain.', fact: 'The cerebellum keeps movement smooth.' },
    { ids: pons, name: 'Pons', step: 5, hint: 'Find the bulge in the middle of the brainstem.', fact: 'The pons lies between the midbrain and the medulla.' },
  ],
  steps: [
    {
      title: 'Split it into lobes', short: 'Lobes', only: wholeBrain, highlight: frontalLobe, target: 'Frontal lobe', angle: 80,
      ...spoken(
        { text: 'The large, wrinkled part is the cerebrum. Each half has four main lobes. The frontal lobe, at the front, helps you plan and make decisions.', labels: [['FJ1787', 'Frontal lobe']] },
        { text: 'The parietal lobe is behind it, near the top. The temporal lobe runs along the side, and the occipital lobe is at the back.', labels: [['FJ1841', 'Parietal lobe'], ['FJ1789', 'Temporal lobe'], ['FJ1791', 'Occipital lobe']], highlight: [...parietalLobe, ...postcentral, ...temporalLobe, ...occipitalLobe] },
      ),
      cue: 'Turn the brain around and find the same four lobes on the other side.',
    },
    {
      title: 'Move and feel', short: 'Motor', only: wholeBrain, highlight: precentral, target: 'Precentral gyrus', angle: 80,
      ...spoken(
        { text: 'This ridge at the back of the frontal lobe sends commands to your muscles. It is the precentral gyrus, or motor cortex.', labels: [['FJ1800', 'Precentral gyrus']] },
        { text: 'The ridge right behind it is the postcentral gyrus. It receives touch from your skin.', labels: [['FJ1797', 'Postcentral gyrus']], highlight: postcentral },
        { text: 'Each side of the brain mostly handles the opposite side of the body. A stroke on the left can weaken the right arm.', labels: [['FJ1800', 'Precentral gyrus'], ['FJ1797', 'Postcentral gyrus']], highlight: [...precentral, ...postcentral] },
      ),
      cue: 'Raise your right hand. Then find the side of the brain that sent the command.',
    },
    {
      title: 'See, hear and remember', short: 'Senses', only: [...wholeBrain, ...hippocampus], highlight: occipitalLobe, target: 'Occipital lobe', angle: 110,
      ...spoken(
        { text: 'The occipital lobe handles vision. It is at the back of the head, on the far side from your eyes.', labels: [['FJ1791', 'Occipital lobe']] },
        { text: 'The temporal lobe, near your ear, handles hearing. It also helps you understand words.', labels: [['FJ1789', 'Temporal lobe']], highlight: temporalLobe },
        { text: 'Deep inside the temporal lobe sits the hippocampus. You need it to make new memories.', labels: [['FJ1759', 'Hippocampus'], ['FJ1789', 'Temporal lobe']], highlight: hippocampus },
      ),
      cue: 'Point to the back of your head, then to the spot just above your ear. Name what each one does.',
    },
    {
      title: 'Find the little brain', short: 'Cerebellum', only: wholeBrain, highlight: cerebellum, target: 'Cerebellum', angle: 130,
      ...spoken(
        { text: 'The cerebellum is tucked under the back of the brain. It keeps your movements smooth and helps you balance.', labels: [['FJ1781', 'Cerebellum']] },
        { text: 'It does not start a movement. It corrects it along the way. If it is damaged, strength is normal but reaching and walking are unsteady.', labels: [['FJ1781', 'Cerebellum']] },
      ),
      cue: 'Close your eyes and touch your nose. Your cerebellum just helped you land in the right place.',
    },
    {
      title: 'Reach the brainstem', short: 'Brainstem', only: halfBrain, highlight: [...midbrain, ...pons, ...medulla], target: 'Brainstem', angle: 90,
      ...spoken(
        { text: 'The left half of the cerebrum is hidden here. The brainstem joins the brain to the spinal cord. Its parts are the midbrain, pons and medulla.', labels: [['FJ1770', 'Midbrain'], ['FJ1775', 'Pons'], ['FJ1769', 'Medulla']] },
        { text: 'The medulla helps control breathing and heartbeat. That is why even a small injury here can be deadly.', labels: [['FJ1769', 'Medulla']], highlight: medulla },
      ),
      cue: 'Trace the brainstem from top to bottom and name its three parts.',
    },
  ],
  questions: [
    { prompt: 'Select the lobe of the brain that handles vision.', only: wholeBrain, correctIds: occipitalLobe, answer: 'Occipital lobe', angle: 110, explanation: 'The occipital lobe is at the back of the head. Signals from the eyes travel all the way there.' },
    { prompt: 'A stroke damages the motor cortex on the left side. What would you expect to see?', only: wholeBrain, options: ['Weakness on the left side of the body', 'Trouble hearing in both ears', 'Weakness on the right side of the body', 'Normal strength with shaky movements'], correctIndex: 2, answer: 'Weakness on the right side of the body', angle: 80, explanation: 'Each side of the motor cortex mostly controls the opposite side of the body.' },
    { prompt: 'After an illness, someone can talk about childhood but cannot remember meeting you an hour ago. Which part may be damaged?', only: [...wholeBrain, ...hippocampus], options: ['Hippocampus', 'Cerebellum', 'Medulla', 'Postcentral gyrus'], correctIndex: 0, answer: 'Hippocampus', angle: 80, explanation: 'The hippocampus, deep in the temporal lobe, helps make new memories. Older ones can survive without it.' },
    { prompt: 'Someone has normal strength, but the hand shakes and misses the cup. Select the part most likely damaged.', only: wholeBrain, correctIds: cerebellum, answer: 'Cerebellum', angle: 130, explanation: 'The cerebellum corrects a movement while it happens. Without it, movements are strong but unsteady.' },
    { prompt: 'Why can a small injury to the medulla be deadly?', only: halfBrain, options: ['It is the largest part of the brain', 'It stores all your memories', 'It handles vision', 'It helps control breathing and heartbeat'], correctIndex: 3, answer: 'It helps control breathing and heartbeat', angle: 90, explanation: 'The medulla is small, but breathing and heartbeat depend on it.' },
  ],
  sources: [{ title: 'OpenStax · The central nervous system', url: openstax + '13-2-the-central-nervous-system' }],
};

const plexus = 'ZA:nerve-brachial-plexus-r', clavicle = 'FJ3362', humerus = 'FJ3368', firstRib = 'FJ3334';
const armNerve = (name: string) => `ZA:nerve-${name}-r`;
const [axillary, musculocutaneous, radial, median, ulnar] = ['axillary', 'musculocutaneous', 'radial', 'median', 'ulnar'].map(armNerve);
const network = [plexus, clavicle, humerus, firstRib, ...fj(3336, 3338, 3384, 3161, 3164, 3167, 3170, 3172, 3158, 3160, 3290), axillary, musculocutaneous, radial, median, ulnar];
type Box = [number[], number[]];
const wholeUpperArm: Box = [[-0.31, 1.02, -0.1], [0.03, 1.5, 0.06]];
const neckToArm: Box = [[-0.24, 1.25, -0.1], [0.03, 1.55, 0.05]];

export const armNetwork: Practical = {
  id: 'ug-arm-network', blockId: 'ug-arm-network',
  title: 'The nerve network of the arm',
  region: 'Upper limb', minutes: 9, sex: 'male',
  summary: 'The nerves of the arm start as a network in the neck. See where it runs and why the top and the bottom fail in different ways.',
  objectives: [
    'Say where the nerves of the arm begin.',
    'Follow the network from the neck to the armpit.',
    'Tell an injury at the top of the network from one at the bottom.',
  ],
  notes: [
    { ids: [plexus], name: 'Brachial plexus', facts: [['Levels', 'Usually C5, C6, C7, C8 and T1.']] },
    { ids: [clavicle], name: 'Right clavicle', facts: [['Relation', 'The network passes behind it.']] },
    { ids: [firstRib], name: 'Right first rib', facts: [['Relation', 'The lower part of the network lies on it.']] },
    { ids: [radial], name: 'Radial nerve', facts: [['Movement', 'Straightens the elbow, wrist and fingers.']] },
    { ids: [median], name: 'Median nerve', facts: [['Movement', 'Bends the wrist and most fingers, and moves the thumb.']] },
    { ids: [ulnar], name: 'Ulnar nerve', facts: [['Movement', 'Spreads the fingers and brings them together.']] },
  ],
  names: [
    { ids: [plexus], name: 'Brachial plexus', aliases: ['Right brachial plexus'], step: 1, hint: 'Find the network between the neck and the armpit.', fact: 'The brachial plexus usually starts from five levels, C5 to T1.' },
    { ids: [clavicle], name: 'Clavicle', aliases: ['Right clavicle', 'Collarbone', 'Right collarbone'], step: 2, hint: 'Find the bone that the network passes behind.', fact: 'The clavicle lies in front of the network.' },
    { ids: [radial], name: 'Radial nerve', aliases: ['Right radial nerve', 'Radial'], step: 3, hint: 'Find the nerve that winds behind the upper arm bone.', fact: 'The radial nerve straightens the wrist and fingers.' },
    { ids: [ulnar], name: 'Ulnar nerve', aliases: ['Right ulnar nerve', 'Ulnar'], step: 5, hint: 'Find the nerve that heads for the inner side of the elbow.', fact: 'The ulnar nerve carries fibers from the bottom of the network.' },
  ],
  steps: [
    {
      title: 'Start at the neck', short: 'Network', only: network, focusBounds: neckToArm, highlight: [plexus], angle: 10,
      ...spoken(
        { text: 'Nerves for the arm leave the spine at five levels, usually C5 to T1. They join in a network called the brachial plexus.', labels: [[plexus, 'Brachial plexus']] },
        { text: 'Inside the network, the fibers mix. Most nerves of the arm end up carrying fibers from more than one level.', labels: [[plexus, 'Brachial plexus']] },
      ),
      cue: 'Follow the network from the side of the neck down toward the armpit.',
    },
    {
      title: 'Pass behind the collarbone', short: 'Collarbone', only: network, focusBounds: neckToArm, highlight: [clavicle], angle: 0,
      ...spoken(
        { text: 'The network passes behind the clavicle and over the first rib. Then it enters the armpit.', labels: [[clavicle, 'Clavicle'], [firstRib, 'First rib']] },
        { text: 'Above the clavicle, the network lies close to the skin. A deep cut or a hard pull there can injure it.', labels: [[plexus, 'Brachial plexus'], [clavicle, 'Clavicle']], highlight: [plexus, clavicle] },
      ),
      cue: 'Place a finger in the hollow above your own collarbone. The network runs under it.',
    },
    {
      title: 'Come out as five nerves', short: 'Five nerves', only: network, focusBounds: wholeUpperArm, highlight: [axillary, musculocutaneous, radial, median, ulnar], target: 'Five main nerves', angle: 20,
      ...spoken(
        { text: 'In the armpit, the network sorts itself into five main nerves. Two stay near the shoulder and elbow: axillary and musculocutaneous.', labels: [[axillary, 'Axillary nerve'], [musculocutaneous, 'Musculocutaneous nerve']] },
        { text: 'The other three reach the hand: radial, median and ulnar.', labels: [[radial, 'Radial nerve'], [median, 'Median nerve'], [ulnar, 'Ulnar nerve']], highlight: [radial, median, ulnar] },
      ),
      cue: 'Count the five nerves as they leave the armpit.',
    },
    {
      title: 'When the top is injured', short: 'Top', only: network, focusBounds: wholeUpperArm, highlight: [axillary, musculocutaneous], target: 'Nerves with fibers from the top', angle: 20,
      ...spoken(
        { text: 'The top of the network, C5 and C6, mostly serves the shoulder and the muscles that bend the elbow.', labels: [[axillary, 'Axillary nerve'], [musculocutaneous, 'Musculocutaneous nerve']] },
        { text: 'A fall that forces the head and shoulder apart can tear it. The arm hangs at the side and the elbow does not bend, but the hand can still grip.', labels: [[plexus, 'Brachial plexus']], highlight: [plexus] },
      ),
      cue: 'Tilt your head away from your shoulder and feel the side of your neck stretch.',
    },
    {
      title: 'When the bottom is injured', short: 'Bottom', only: network, focusBounds: wholeUpperArm, highlight: [ulnar, median], target: 'Nerves with fibers from the bottom', angle: 20,
      ...spoken(
        { text: 'The bottom of the network, C8 and T1, mostly serves the small muscles of the hand.', labels: [[ulnar, 'Ulnar nerve'], [median, 'Median nerve']] },
        { text: 'A hard upward pull on the arm, such as grabbing a branch during a fall, can injure it. The shoulder works, but the hand is weak.', labels: [[plexus, 'Brachial plexus']], highlight: [plexus] },
      ),
      cue: 'Raise your arm straight up and picture the lowest part of the network being pulled.',
    },
  ],
  questions: [
    { prompt: 'Select the bone that the nerve network passes behind on its way to the armpit.', only: network, focusBounds: [[-0.16, 1.34, -0.05], [0, 1.47, 0.05]], correctIds: [clavicle], answer: 'Right clavicle', angle: 0, explanation: 'The network runs behind the clavicle and over the first rib.' },
    { prompt: 'After a motorcycle fall, one arm hangs at the side. The elbow does not bend, but the hand can grip. Which part of the network is injured?', only: network, options: ['The bottom, C8 and T1', 'The top, C5 and C6', 'All five levels', 'Only the ulnar nerve'], correctIndex: 1, answer: 'The top, C5 and C6', angle: 20, explanation: 'C5 and C6 mostly serve the shoulder and elbow. The hand depends more on C8 and T1.' },
    { prompt: 'Someone grabs a branch while falling, and the arm is jerked upward. What is most likely to be weak?', only: network, options: ['Shrugging the shoulder', 'Lifting the arm to the side', 'Small movements of the hand', 'Bending the elbow'], correctIndex: 2, answer: 'Small movements of the hand', angle: 20, explanation: 'The upward pull strains the bottom of the network, C8 and T1, which serves the small muscles of the hand.' },
    { prompt: 'One level of the neck is damaged. Why might several nerves of the arm be weak, but none completely lost?', only: network, options: ['Fibers from several levels mix in the network', 'Each level feeds exactly one nerve', 'Arm nerves do not come from the spine', 'The other arm takes over'], correctIndex: 0, answer: 'Fibers from several levels mix in the network', angle: 10, explanation: 'Most nerves of the arm carry fibers from two or more levels, so losing one level weakens several of them.' },
    { prompt: 'Someone is stabbed in the hollow just above the right collarbone. Why might the right hand become weak?', only: network, focusBounds: neckToArm, options: ['The hand muscles are attached there', 'The spinal cord runs there', 'The ulnar nerve starts at the elbow', 'The nerve network to the arm runs just under the skin there'], correctIndex: 3, answer: 'The nerve network to the arm runs just under the skin there', angle: 10, explanation: 'The brachial plexus passes from the neck to the armpit behind the clavicle. Above the bone, little covers it.' },
  ],
  sources: [{ title: 'OpenStax · The peripheral nervous system', url: openstax + '13-4-the-peripheral-nervous-system' }],
};

const tibialisAnterior = 'FJ1439', fibularisLongus = 'FJ1410', soleus = 'FJ1437', achilles = 'FJ1405', talus = 'FJ3385', heel = 'FJ3360';
const gastrocnemius = fj(1394, 1397), legBones = fj(3387, 3366);
const footBones = fj(3360, 3385, 3308, 3364, 3370, 3373, 3377, 3351, 3353, 3355, 3357, 3359, 3310, 3319, 3320, 3321, 3324, 3300, 3301, 3302, 3305, 3189, 3190, 3191, 3192, 3195);
const upperLeg: Box = [[-0.135, 0.24, -0.07], [-0.035, 0.44, 0.03]];
// Fibularis brevis also turns the sole outward, and extensor digitorum longus also lifts the foot. Each is left out where it would be a second right answer.
const fibularisBrevis = 'FJ1409', longToeExtensor = 'FJ1406';
const lowerLegParts = [tibialisAnterior, fibularisLongus, fibularisBrevis, longToeExtensor, ...gastrocnemius, soleus, achilles, ...legBones, ...footBones];

export const lowerLeg: Practical = {
  id: 'ug-lower-leg', blockId: 'ug-lower-leg',
  title: 'The shin, the calf and the ankle',
  region: 'Lower limb', minutes: 9, sex: 'male',
  summary: 'Find the muscles that lift your foot, push you forward and steady your ankle.',
  objectives: [
    'Match the front, outer side and back of the leg to what each does to the foot.',
    'Follow the calf muscles to the heel.',
    'Explain why ankles are usually sprained on the outer side.',
  ],
  notes: [
    { ids: [tibialisAnterior], name: 'Tibialis anterior', facts: [['Action', 'Lifts the foot and turns the sole inward.'], ['Nerve', 'Deep fibular nerve.']] },
    { ids: [fibularisLongus], name: 'Fibularis longus', facts: [['Action', 'Turns the sole outward.'], ['Nerve', 'Superficial fibular nerve.']] },
    { ids: gastrocnemius, name: 'Gastrocnemius', facts: [['Crosses', 'The knee and the ankle.'], ['Nerve', 'Tibial nerve.']] },
    { ids: [soleus], name: 'Soleus', facts: [['Crosses', 'The ankle only.'], ['Nerve', 'Tibial nerve.']] },
    { ids: [achilles], name: 'Calcaneal tendon', facts: [['Common name', 'Achilles tendon.']] },
    { ids: [talus], name: 'Talus', facts: [['Position', 'Between the leg bones and the heel bone.']] },
  ],
  names: [
    { ids: [tibialisAnterior], name: 'Tibialis anterior', aliases: ['Right tibialis anterior'], step: 1, hint: 'Find the muscle just outside the edge of the shin.', fact: 'Tibialis anterior lifts the foot.' },
    { ids: [fibularisLongus], name: 'Fibularis longus', aliases: ['Right fibularis longus', 'Peroneus longus'], step: 2, hint: 'Find the long muscle on the outer side of the leg.', fact: 'Fibularis longus turns the sole outward.' },
    { ids: [achilles], name: 'Calcaneal tendon', aliases: ['Right calcaneal tendon', 'Achilles tendon', 'Achilles'], step: 4, hint: 'Find the thick cord that ends on the heel.', fact: 'The calcaneal tendon is also called the Achilles tendon.' },
    { ids: [talus], name: 'Talus', aliases: ['Right talus'], step: 5, hint: 'Find the bone that sits between the leg and the heel.', fact: 'The talus carries your weight from the leg to the foot.' },
  ],
  steps: [
    {
      title: 'Lift the foot', short: 'Shin', only: lowerLegParts, highlight: [tibialisAnterior], angle: -20,
      ...spoken(
        { text: 'Tibialis anterior runs down the front of the leg, just outside the edge of the shin. It lifts the foot.', labels: [[tibialisAnterior, 'Tibialis anterior']] },
        { text: 'With every step, it keeps your toes from catching on the ground. If it gets sore after a long walk, you feel it right here.', labels: [[tibialisAnterior, 'Tibialis anterior']] },
      ),
      cue: 'Lift your toes and feel the muscle harden beside your shin.',
    },
    {
      title: 'Turn the sole outward', short: 'Outer side', only: lowerLegParts, highlight: [fibularisLongus], angle: -80,
      ...spoken(
        { text: 'Fibularis longus runs down the outer side of the leg. Its tendon passes behind the ankle and crosses under the foot.', labels: [[fibularisLongus, 'Fibularis longus']] },
        { text: 'It turns the sole outward and helps steady the ankle on rough ground.', labels: [[fibularisLongus, 'Fibularis longus']] },
      ),
      cue: 'Follow the tendon behind the bump on the outside of the ankle.',
    },
    {
      title: 'Push off', short: 'Calf', only: lowerLegParts, highlight: [...gastrocnemius, soleus], target: 'Calf muscles', angle: 180,
      ...spoken(
        { text: 'Two muscles make up most of the calf. Gastrocnemius is the one you can see, with two bulging heads. Soleus lies under it.', labels: [[gastrocnemius[0], 'Gastrocnemius'], [soleus, 'Soleus']] },
        { text: 'Together they point the foot down. That push moves you forward when you walk, run or jump.', labels: [[gastrocnemius[1], 'Gastrocnemius']] },
      ),
      cue: 'Stand on tiptoe and feel both heads of the muscle.',
    },
    {
      title: 'Follow the pull to the heel', short: 'Achilles', only: lowerLegParts, highlight: [achilles, heel], target: 'Achilles tendon and heel bone', angle: 150,
      ...spoken(
        { text: 'Both calf muscles end in the calcaneal tendon, also called the Achilles tendon. It attaches to the heel bone, the calcaneus.', labels: [[achilles, 'Calcaneal tendon'], [heel, 'Calcaneus']] },
        { text: 'If it tears, people often feel a pop, as if someone kicked them. After that, they cannot rise onto their toes on that leg.', labels: [[achilles, 'Calcaneal tendon']], highlight: [achilles] },
      ),
      cue: 'Pinch the cord above your heel and move your foot up and down.',
    },
    {
      title: 'Look inside the ankle', short: 'Ankle', only: [...legBones, ...footBones], focusBounds: [[-0.15, 0, -0.09], [-0.02, 0.16, 0.12]], highlight: [talus], angle: -40,
      ...spoken(
        { text: 'The talus sits between the leg bones and the heel bone. The ends of the tibia and fibula hold it on both sides, like a clamp.', labels: [[talus, 'Talus'], ['FJ3387', 'Tibia'], ['FJ3366', 'Fibula']] },
        { text: 'The foot rolls inward more easily than outward. So a sprain usually stretches the ligaments on the outer side, which are not shown here.', labels: [['FJ3366', 'Fibula'], [talus, 'Talus']], highlight: ['FJ3366', talus] },
      ),
      cue: 'Feel the bumps on both sides of your ankle. They are the ends of the two leg bones.',
    },
  ],
  questions: [
    { prompt: 'Select the muscle that keeps your toes from dragging when you walk.', only: lowerLegParts.filter((id) => id !== longToeExtensor), focusBounds: upperLeg, correctIds: [tibialisAnterior], answer: 'Right tibialis anterior', angle: -20, explanation: 'Tibialis anterior, beside the shin, lifts the foot as the leg swings forward.' },
    { prompt: 'A tennis player feels a pop above the heel and can no longer rise onto the toes of that foot. What has torn?', only: lowerLegParts, options: ['Tibialis anterior', 'The ligaments of the outer ankle', 'Fibularis longus', 'The calcaneal tendon'], correctIndex: 3, answer: 'The calcaneal tendon', angle: 160, explanation: 'The calf muscles pull on the heel through this tendon. Without it, they cannot point the foot down with force.' },
    { prompt: 'Select the muscle on the outer side of the leg that turns the sole outward.', only: lowerLegParts.filter((id) => id !== fibularisBrevis), focusBounds: upperLeg, correctIds: [fibularisLongus], answer: 'Right fibularis longus', angle: -80, explanation: 'Fibularis longus runs down the outer side and passes behind the ankle to reach the sole.' },
    { prompt: 'Someone steps in a hole and the foot rolls inward. Which side of the ankle is usually sprained?', only: lowerLegParts, options: ['The outer side', 'The inner side', 'The front', 'Both sides equally'], correctIndex: 0, answer: 'The outer side', angle: -60, explanation: 'Rolling inward stretches the ligaments on the outer side of the ankle.' },
    { prompt: 'Select the bone that carries weight from the leg to the foot.', only: [...legBones, ...footBones], focusBounds: [[-0.105, 0.04, -0.05], [-0.045, 0.1, 0.02]], correctIds: [talus], answer: 'Right talus', angle: 15, explanation: 'The talus sits between the leg bones above and the heel bone below.' },
  ],
  sources: [{ title: 'OpenStax · Muscles of the pelvic girdle and lower limbs', url: openstax + '11-6-appendicular-muscles-of-the-pelvic-girdle-and-lower-limbs' }],
};

const wallPart = (name: string) => [`ZA:abd-${name}-r`, `ZA:abd-${name}-l`];
const rectus = wallPart('rectus-abdominis'), internalOblique = wallPart('internal-oblique'), transversus = wallPart('transversus-abdominis'), inguinal = wallPart('inguinal-ligament');
const lineaAlba = 'ZA:abd-linea-alba', externalRight = 'FJ1452';
const external = [externalRight, 'FJ1452M'];
const trunkBones = [...range(3225, 3227), ...fj(3232, 3233, 3234, 3235, 3236, 3330, 3331, 3332, 3342, 3344, 3346, 3347, 3348, 3152, 3288, 3393, 3178, 3157, 3159, 3162, 3165, 3168)];
// The outer layer runs in front of the rectus as a flat tendon, so the first view leaves it off.
const frontWall = [...trunkBones, ...rectus, lineaAlba, ...inguinal];
const wholeWall = [...trunkBones, ...rectus, ...external, lineaAlba, ...inguinal];

export const bellyWall: Practical = {
  id: 'ug-belly-wall', blockId: 'ug-belly-wall',
  title: 'The muscles of the belly wall',
  region: 'Abdomen', minutes: 9, sex: 'male',
  summary: 'Peel back the layers of the belly wall, see why their fibers cross, and find the weak spot at the groin.',
  objectives: [
    'Name the four main muscles of the belly wall.',
    'Put the three side layers in order from outside to inside.',
    'Explain what a hernia at the groin is.',
  ],
  notes: [
    { ids: rectus, name: 'Rectus abdominis', facts: [['Action', 'Bends the trunk forward.']] },
    { ids: external, name: 'External oblique', facts: [['Layer', 'Outermost of the three side muscles.']] },
    { ids: internalOblique, name: 'Internal oblique', facts: [['Layer', 'The middle layer.']] },
    { ids: transversus, name: 'Transversus abdominis', facts: [['Layer', 'The deepest layer.']] },
    { ids: [lineaAlba], name: 'Linea alba', facts: [['Name', 'Latin for “white line.”']] },
    { ids: inguinal, name: 'Inguinal ligament', facts: [['Runs', 'From the front of the hip bone to the pubis.']] },
  ],
  names: [
    { ids: rectus, name: 'Rectus abdominis', aliases: ['Abs', 'Six-pack'], step: 1, hint: 'Find the pair of long muscles down the front.', fact: 'Rectus abdominis bends the trunk forward.' },
    { ids: external, name: 'External oblique', aliases: ['External abdominal oblique'], step: 2, hint: 'Find the outermost layer on the side.', fact: 'Its fibers run down and forward.' },
    { ids: internalOblique, name: 'Internal oblique', aliases: ['Internal abdominal oblique'], step: 3, hint: 'Find the middle layer on the side.', fact: 'Its fibers cross those of the layer above it.' },
    { ids: transversus, name: 'Transversus abdominis', aliases: ['Transverse abdominal', 'Transversus'], step: 4, hint: 'Find the deepest layer, which wraps around like a belt.', fact: 'Transversus abdominis pulls the belly in.' },
  ],
  steps: [
    {
      title: 'Start down the middle', short: 'Front', only: frontWall, highlight: rectus, target: 'Rectus abdominis', angle: 0,
      ...spoken(
        { text: 'Rectus abdominis is a pair of long muscles from the ribs to the pubis. It bends your trunk forward, as in a sit-up. The side muscles are hidden for now.', labels: [[rectus[0], 'Rectus abdominis']] },
        { text: 'A band of tough tissue, the linea alba, joins the two sides down the middle. Tendons across the muscle make the “six-pack.”', labels: [[lineaAlba, 'Linea alba']], highlight: [lineaAlba] },
      ),
      cue: 'Lift your head while lying down and feel the muscle tighten.',
    },
    {
      title: 'Find the outer layer', short: 'Outer', only: wholeWall, highlight: external, target: 'External oblique', angle: -45,
      ...spoken(
        { text: 'Three flat muscles cover each side in layers. The outermost is the external oblique.', labels: [[externalRight, 'External oblique']] },
        { text: 'Its fibers run down and forward, the way your fingers point when you put your hands in your front pockets.', labels: [[externalRight, 'External oblique']] },
      ),
      cue: 'Put your hands in your front pockets and compare the direction of your fingers.',
    },
    {
      title: 'Peel it back', short: 'Middle', only: [...trunkBones, ...rectus, ...internalOblique, ...inguinal], highlight: internalOblique, target: 'Internal oblique', angle: -45,
      ...spoken(
        { text: 'With the outer layer removed, you can see the internal oblique. Most of its fibers run the other way, up and forward.', labels: [[internalOblique[0], 'Internal oblique']] },
        { text: 'Layers that cross are stronger than one thick sheet, like plywood. Together, the obliques twist and bend your trunk.', labels: [[internalOblique[0], 'Internal oblique']] },
      ),
      cue: 'Twist your trunk to one side and feel both sides of your belly work.',
    },
    {
      title: 'Reach the deepest layer', short: 'Deep', only: [...trunkBones, ...rectus, ...transversus, ...inguinal], highlight: transversus, target: 'Transversus abdominis', angle: -45,
      ...spoken(
        { text: 'The deepest layer is transversus abdominis. Its fibers run straight around the waist, like a belt.', labels: [[transversus[0], 'Transversus abdominis']] },
        { text: 'It pulls the belly in. All the layers together raise the pressure inside when you cough, lift or push.', labels: [[transversus[0], 'Transversus abdominis']] },
      ),
      cue: 'Pull your belly button toward your spine. This muscle does most of that.',
    },
    {
      title: 'Find the weak spot', short: 'Groin', only: wholeWall, focusBounds: [[-0.16, 0.83, -0.05], [0.16, 1.06, 0.12]], highlight: inguinal, target: 'Inguinal ligament', angle: -15,
      ...spoken(
        { text: 'The inguinal ligament runs along the crease of the groin, from the hip bone to the pubis.', labels: [[inguinal[0], 'Inguinal ligament']] },
        { text: 'Just above it is the inguinal canal, a narrow passage through the wall. In males, the cord to the testis passes through it.', labels: [[inguinal[0], 'Inguinal ligament'], [externalRight, 'External oblique']] },
        { text: 'Any passage is a weak spot. If bowel pushes through here, it makes a lump at the groin. This is an inguinal hernia.', labels: [[inguinal[0], 'Inguinal ligament']] },
      ),
      cue: 'Trace the crease where your thigh meets your belly. The ligament runs under it.',
    },
  ],
  questions: [
    { prompt: 'Select the pair of muscles that you use most in a sit-up.', only: frontWall, correctIds: rectus, answer: 'Rectus abdominis', angle: 0, explanation: 'Rectus abdominis runs from the ribs to the pubis and bends the trunk forward.' },
    { prompt: 'A surgeon cuts through the side of the belly wall from the skin inward. Which muscle is reached last?', only: [...trunkBones, ...rectus, ...transversus, ...inguinal], options: ['External oblique', 'Internal oblique', 'Transversus abdominis', 'Gluteus maximus'], correctIndex: 2, answer: 'Transversus abdominis', angle: -45, explanation: 'From outside to inside, the layers are external oblique, internal oblique and transversus abdominis.' },
    { prompt: 'Why does it help that the fibers of the side muscles run in different directions?', only: wholeWall, options: ['It makes the wall strong in more than one direction', 'It lets the bowel pass through', 'It keeps the muscles from working together', 'It protects the ribs'], correctIndex: 0, answer: 'It makes the wall strong in more than one direction', angle: -45, explanation: 'Crossed layers resist stretching in several directions, as in plywood.' },
    { prompt: 'Select the outermost muscle on the patient’s right side of the belly.', only: wholeWall, correctIds: [externalRight], answer: 'Right external oblique', angle: 0, explanation: 'The external oblique is the outer layer. Its fibers run down and forward.' },
    { prompt: 'A man notices a soft lump at the groin that appears when he coughs. What is the most likely reason?', only: wholeWall, options: ['A swollen kidney', 'A torn rectus abdominis', 'A broken hip bone', 'Bowel pushing through a weak spot in the wall'], correctIndex: 3, answer: 'Bowel pushing through a weak spot in the wall', angle: -15, explanation: 'Coughing raises the pressure inside the belly. That can push bowel into the inguinal canal, just above the inguinal ligament.' },
  ],
  sources: [{ title: 'OpenStax · Muscles of the abdominal wall', url: openstax + '11-4-axial-muscles-of-the-abdominal-wall-and-thorax' }],
};

const opticNerves = fj(1364, 1819, 1313, 1772), chiasm = fj(1771, 1818);
const cranial = (name: string) => [`ZA:nerve-${name}-r`, `ZA:nerve-${name}-l`];
const trigeminalNerves = cranial('trigeminal'), facialNerves = cranial('facial'), hypoglossalNerves = cranial('hypoglossal'), vagusNerves = ['ZA:vagus-r', 'ZA:vagus-l'];
const eyes = fj(1368, 1317, 1340, 1289);
const stem = [...midbrain, ...pons, ...medulla];
const headNerves = [...stem, ...cerebellum, ...opticNerves, ...chiasm, ...eyes, ...trigeminalNerves, ...facialNerves, ...hypoglossalNerves, ...vagusNerves, 'FJ2761'];
const headBox: Box = [[-0.08, 1.49, -0.07], [0.08, 1.65, 0.09]];

export const headNervesLab: Practical = {
  id: 'ug-head-nerves', blockId: 'ug-head-nerves',
  title: 'Nerves that leave the brain',
  region: 'Head and neck', minutes: 9, sex: 'male',
  summary: 'Twelve pairs of nerves come straight from the brain. Meet five of them and learn what goes wrong when each one fails.',
  objectives: [
    'Say what makes a cranial nerve different from a spinal nerve.',
    'Match five cranial nerves to what they do.',
    'Tell a nerve that feels the face from one that moves it.',
  ],
  notes: [
    { ids: opticNerves, name: 'Optic nerve', facts: [['Number', 'Cranial nerve II.'], ['Role', 'Vision.']] },
    { ids: trigeminalNerves, name: 'Trigeminal nerve', facts: [['Number', 'Cranial nerve V.'], ['Role', 'Feeling in the face, and the chewing muscles.']] },
    { ids: facialNerves, name: 'Facial nerve', facts: [['Number', 'Cranial nerve VII.'], ['Role', 'Facial expression, and taste at the front of the tongue.']] },
    { ids: vagusNerves, name: 'Vagus nerve', facts: [['Number', 'Cranial nerve X.'], ['Role', 'Voice, swallowing, heart and gut.']] },
    { ids: hypoglossalNerves, name: 'Hypoglossal nerve', facts: [['Number', 'Cranial nerve XII.'], ['Role', 'Moves the tongue.']] },
    { ids: chiasm, name: 'Optic chiasm', facts: [['Location', 'Where the two optic nerves meet beneath the brain.'], ['Role', 'About half of the fibers from each eye cross to the opposite side.']] },
  ],
  names: [
    { ids: chiasm, name: 'Optic chiasm', aliases: ['Chiasm'], step: 2, hint: 'Find the place where the two nerves from the eyes meet.', fact: 'Some fibers from each eye cross to the other side here.' },
    { ids: [trigeminalNerves[0]], name: 'Trigeminal nerve', aliases: ['Right trigeminal nerve', 'Trigeminal nerve V', 'CN V', 'Trigeminal'], step: 3, hint: 'Find the nerve with three large branches to the face.', fact: 'The trigeminal nerve carries feeling from the face.' },
    { ids: [facialNerves[0]], name: 'Facial nerve', aliases: ['Right facial nerve', 'Facial nerve VII', 'CN VII'], step: 4, hint: 'Find the nerve that spreads over the cheek to move your expression.', fact: 'The facial nerve moves the muscles you smile with.' },
    { ids: [hypoglossalNerves[0]], name: 'Hypoglossal nerve', aliases: ['Right hypoglossal nerve', 'Hypoglossal nerve XII', 'CN XII', 'Hypoglossal'], step: 5, hint: 'Find the nerve that heads under the tongue.', fact: 'The hypoglossal nerve moves the tongue.' },
  ],
  steps: [
    {
      title: 'Straight from the brain', short: 'Overview', only: headNerves, focusBounds: headBox, highlight: stem, target: 'Brainstem', angle: 40,
      ...spoken(
        { text: 'Most nerves branch from the spinal cord. Twelve pairs come straight from the brain instead, most of them from the brainstem, shown here.', labels: [['FJ1822', 'Brainstem']] },
        { text: 'These are the cranial nerves. They have names and Roman numerals, I to XII. This lab covers five of them.', labels: [[trigeminalNerves[1], 'Trigeminal nerve'], [hypoglossalNerves[1], 'Hypoglossal nerve']], highlight: [...opticNerves, ...trigeminalNerves, ...facialNerves, ...vagusNerves, ...hypoglossalNerves] },
      ),
      cue: 'Turn the model and see how many nerves reach the face and how many head down the neck.',
    },
    {
      title: 'See', short: 'Optic', only: [...stem, ...cerebellum, ...opticNerves, ...chiasm, ...eyes], highlight: [...opticNerves, ...chiasm], target: 'Optic nerves', angle: 50,
      ...spoken(
        { text: 'The optic nerve, number II, carries what the eye sees to the brain. There is one behind each eye.', labels: [['FJ1313', 'Optic nerve'], ['FJ1317', 'Eye']] },
        { text: 'The two nerves meet at the optic chiasm. About half of the fibers cross there, so each side of the brain gets a picture from both eyes.', labels: [[chiasm[0], 'Optic chiasm']], highlight: chiasm },
      ),
      cue: 'Follow the nerve from the back of one eye to the place where the two sides meet.',
    },
    {
      title: 'Feel your face', short: 'Trigeminal', only: headNerves, focusBounds: headBox, highlight: trigeminalNerves, target: 'Trigeminal nerve', angle: -70,
      ...spoken(
        { text: 'The trigeminal nerve, number V, has three branches: one to the forehead, one to the cheek and one to the jaw.', labels: [[trigeminalNerves[0], 'Trigeminal nerve']] },
        { text: 'It carries touch and pain from the face, including your teeth. It also drives the muscles you chew with.', labels: [[trigeminalNerves[0], 'Trigeminal nerve']] },
      ),
      cue: 'Touch your forehead, cheek and chin. Each spot belongs to a different branch.',
    },
    {
      title: 'Move your face', short: 'Facial', only: headNerves, focusBounds: headBox, highlight: facialNerves, target: 'Facial nerve', angle: -70,
      ...spoken(
        { text: 'The facial nerve, number VII, comes out near the ear and spreads across the cheek. It moves the muscles of expression.', labels: [[facialNerves[0], 'Facial nerve']] },
        { text: 'If it stops working, one side of the face droops and that eye does not close well. Touch still feels normal, because that is the trigeminal nerve.', labels: [[facialNerves[0], 'Facial nerve'], [trigeminalNerves[0], 'Trigeminal nerve']], highlight: [facialNerves[0], trigeminalNerves[0]] },
      ),
      cue: 'Raise your eyebrows, close your eyes tightly and smile. One nerve did all three.',
    },
    {
      title: 'Move your tongue and more', short: 'Tongue', only: headNerves, focusBounds: headBox, highlight: hypoglossalNerves, target: 'Hypoglossal nerve', angle: -70,
      ...spoken(
        { text: 'The hypoglossal nerve, number XII, moves the tongue. If one side fails, the tongue points toward the weak side when you stick it out.', labels: [[hypoglossalNerves[0], 'Hypoglossal nerve'], ['FJ2761', 'Tongue']] },
        { text: 'The vagus nerve, number X, travels farthest. It helps with your voice and swallowing, then runs down to the heart and gut.', labels: [[vagusNerves[0], 'Vagus nerve']], highlight: vagusNerves },
      ),
      cue: 'Stick out your tongue in front of a mirror. It should point straight ahead.',
    },
  ],
  questions: [
    { prompt: 'Select the place where the nerves from the two eyes meet.', only: [...stem, ...cerebellum, ...opticNerves, ...chiasm, ...eyes], focusBounds: [[-0.014, 1.608, -0.006], [0.014, 1.63, 0.018]], correctIds: chiasm, answer: 'Optic chiasm', angle: 0, explanation: 'At the optic chiasm, about half of the fibers cross to the other side.' },
    { prompt: 'Someone wakes up with one side of the face drooping. Touch on that side feels normal. Which nerve is affected?', only: headNerves, focusBounds: headBox, options: ['Trigeminal nerve', 'Facial nerve', 'Optic nerve', 'Hypoglossal nerve'], correctIndex: 1, answer: 'Facial nerve', angle: -70, explanation: 'The facial nerve moves the face. Touch depends on the trigeminal nerve, which still works.' },
    { prompt: 'After dental work, a patient’s chin is numb, but the smile is even. Which nerve carries that feeling?', only: headNerves, focusBounds: headBox, options: ['Facial nerve', 'Vagus nerve', 'Hypoglossal nerve', 'Trigeminal nerve'], correctIndex: 3, answer: 'Trigeminal nerve', angle: -70, explanation: 'The lowest branch of the trigeminal nerve carries feeling from the chin and the lower teeth.' },
    { prompt: 'A patient sticks out the tongue, and it points to the left. Which nerve is weak?', only: headNerves, focusBounds: headBox, options: ['The left hypoglossal nerve', 'The right hypoglossal nerve', 'The left facial nerve', 'The right optic nerve'], correctIndex: 0, answer: 'The left hypoglossal nerve', angle: 40, explanation: 'The healthy side pushes the tongue toward the weak side.' },
    { prompt: 'Which nerve leaves the brain and runs all the way to the heart and gut?', only: headNerves, options: ['Optic nerve', 'Trigeminal nerve', 'Vagus nerve', 'Facial nerve'], correctIndex: 2, answer: 'Vagus nerve', angle: 40, explanation: 'The vagus nerve supplies the throat and voice box, then continues through the chest into the abdomen.' },
  ],
  sources: [{ title: 'OpenStax · Cranial nerves', url: openstax + '13-4-the-peripheral-nervous-system' }],
};
