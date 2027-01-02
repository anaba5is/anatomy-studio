import { choose, fj, lab, openstax, tap } from './lab-kit.ts';
import { spoken } from './spoken.ts';
import type { Practical } from '../practicals.ts';

// Second labs for the units that had one: hormones, lymph nodes and the urinary tract.
const pituitary = 'FJ1796', hypothalamus = fj(1760, 1808), stem = fj(1775, 1822, 1769, 1831);
const thyroid = 'FIT:thyroid-male', trachea = 'FJ2541', voiceBox = 'FJ2808';
const adrenals = fj(3130, 3129), kidneys = fj(3147, 3145), testes = fj(3142, 3138), pancreas = 'FJ2629', duodenum = 'FJ2573', stomach = 'FJ2564';
const aorta = 'FJ1932', cava = 'FJ3659';
const director = [pituitary, ...hypothalamus];

export const hormoneChain = lab('ug-hormone-chain', {
  title: 'How glands give orders', region: 'Whole body', minutes: 9,
  summary: 'Follow a message from the brain to the glands it controls, and see how the brain knows when to stop.',
  objectives: ['Name the glands that answer to the pituitary.', 'Explain how a hormone can turn off its own signal.', 'Say how the pancreas controls blood sugar by itself.'],
  notes: [
    { ids: hypothalamus, name: 'Hypothalamus', facts: [['Role', 'Tells the pituitary what to release.']] },
    { ids: [pituitary], name: 'Pituitary gland', facts: [['Controls', 'The thyroid, the outer part of the adrenal glands, and the testes or ovaries.']] },
    { ids: [thyroid], name: 'Thyroid gland', facts: [['Releases', 'Thyroid hormone, which sets how fast the body uses energy.']] },
    { ids: adrenals, name: 'Adrenal glands', facts: [['Outer part', 'The cortex releases cortisol.'], ['Inner part', 'The medulla releases epinephrine.']] },
    { ids: testes, name: 'Testis', facts: [['Releases', 'Testosterone.']] },
    { ids: [pancreas], name: 'Pancreas', facts: [['Releases', 'Insulin lowers blood sugar. Glucagon raises it.']] },
  ],
  names: [
    { ids: [pituitary], name: 'Pituitary gland', aliases: ['Pituitary'], step: 1, hint: 'Find the small gland that hangs under the brain.', fact: 'It is about the size of a pea.' },
    { ids: [thyroid], name: 'Thyroid gland', aliases: ['Thyroid'], step: 2, hint: 'Find the gland wrapped around the front of the windpipe.', fact: 'It needs iodine from food to make its hormone.' },
    { ids: adrenals, name: 'Adrenal glands', aliases: ['Adrenal gland', 'Suprarenal glands'], step: 3, hint: 'Find the pair that sits on top of the kidneys.', fact: 'The outer and inner parts work like two separate glands.' },
    { ids: [pancreas], name: 'Pancreas', step: 5, hint: 'Find the long organ tucked into the curve of the duodenum.', fact: 'Small clusters of cells inside it release insulin and glucagon.' },
  ],
  steps: [
    { title: 'Start in the brain', short: 'Brain', only: [...director, ...stem], highlight: director, target: 'Hypothalamus and pituitary gland', angle: 60, ...spoken(
      { text: 'The hypothalamus checks the blood all day. When something is off, it sends a signal to the pituitary gland just below it.', labels: [[hypothalamus[0], 'Hypothalamus'], [pituitary, 'Pituitary gland']] },
      { text: 'The pituitary answers by releasing its own hormones into the blood. Several of them are orders for other glands.', labels: [[pituitary, 'Pituitary gland']], highlight: [pituitary] },
    ), cue: 'Point between your eyes, then to the front of your neck. The first order you will follow goes from one to the other.' },
    { title: 'Order the thyroid', short: 'Thyroid', only: [...director, thyroid, trachea, voiceBox], highlight: [thyroid], focus: [thyroid, voiceBox, pituitary], angle: 25, ...spoken(
      { text: 'One pituitary hormone travels to the thyroid and tells it to work. The thyroid then releases thyroid hormone, which makes cells use energy faster.', labels: [[pituitary, 'Pituitary gland'], [thyroid, 'Thyroid gland']] },
      { text: 'The brain also measures thyroid hormone. When there is enough, it sends fewer orders, and the thyroid slows down. This is negative feedback.', labels: [[hypothalamus[0], 'Hypothalamus'], [thyroid, 'Thyroid gland']], highlight: [...director, thyroid] },
    ), cue: 'Think of a thermostat. When the room is warm enough, it turns the heater off.',
      clinical: 'If the thyroid cannot make enough hormone, the pituitary keeps sending orders. A blood test for that pituitary hormone, TSH, comes back high.' },
    { title: 'Order the adrenal glands', short: 'Adrenals', only: [...adrenals, ...kidneys, aorta, cava], highlight: adrenals, target: 'Adrenal glands', angle: 15, ...spoken(
      { text: 'Another pituitary hormone goes to the outer part of the adrenal glands, the cortex. It answers with cortisol, which helps you cope with stress and keeps blood sugar up.', labels: [[adrenals[0], 'Right adrenal gland'], [adrenals[1], 'Left adrenal gland']] },
      { text: 'The inner part does not wait for the pituitary. Nerves switch it on directly, so epinephrine arrives within seconds.', labels: [[adrenals[0], 'Right adrenal gland'], [kidneys[0], 'Right kidney']] },
    ), cue: 'Put your hands on your lowest ribs at the back. The adrenal glands sit just above your kidneys there.' },
    { title: 'Order the testes or ovaries', short: 'Testes', only: [...testes, ...fj(3141, 3136, 3140, 3135)], highlight: testes, target: 'Testes', angle: 20, ...spoken(
      { text: 'Two more pituitary hormones go to the testes or the ovaries. This male model shows the testes, which respond with testosterone and sperm.', labels: [[testes[0], 'Right testis'], [testes[1], 'Left testis']] },
      { text: 'In the ovaries, the same two hormones guide the egg and the release of estrogen and progesterone. At puberty, these orders begin in earnest.', labels: [[testes[0], 'Right testis']] },
    ), cue: 'Name the three targets you have met so far: thyroid, adrenal cortex, and testes or ovaries.' },
    { title: 'Meet one that decides alone', short: 'Pancreas', only: [pancreas, duodenum, stomach], highlight: [pancreas], angle: 165, ...spoken(
      { text: 'The pancreas measures blood sugar by itself. After a meal, sugar rises, and the pancreas releases insulin. Cells then take sugar in.', labels: [[pancreas, 'Pancreas'], [duodenum, 'Duodenum']] },
      { text: 'Between meals, sugar falls. The pancreas releases glucagon, and the liver lets stored sugar out. The two hormones pull in opposite directions.', labels: [[pancreas, 'Pancreas']] },
    ), cue: 'Say what your pancreas released after your last meal, and what it will release tonight while you sleep.',
      clinical: 'In type 1 diabetes, the cells that make insulin are destroyed. Sugar stays in the blood until insulin is given.' },
  ],
  questions: [
    tap('Select the gland that tells the thyroid to work harder.', [pituitary], 'Pituitary gland', 'The pituitary releases a hormone, TSH, that travels in the blood to the thyroid.', { only: director, angle: 60 }),
    choose('There is already plenty of thyroid hormone in the blood. What does the pituitary do?', ['It sends more orders to the thyroid', 'It sends fewer orders to the thyroid', 'It starts making thyroid hormone itself', 'It orders the adrenal glands instead'], 1, 'Enough hormone turns down the signal that asked for it. This is negative feedback.', { only: [...director, thyroid, trachea, voiceBox], angle: 25 }),
    tap('Select the glands that release cortisol when the pituitary asks for it.', adrenals, 'Adrenal gland', 'The outer part of each adrenal gland, the cortex, releases cortisol.', { only: [...adrenals, ...kidneys], angle: 0 }),
    choose('A patient’s pituitary stops working. Which hormone is still controlled normally?', ['Cortisol', 'Testosterone', 'Thyroid hormone', 'Insulin'], 3, 'The pancreas measures blood sugar by itself. The other three depend on orders from the pituitary.', { only: [thyroid, trachea, ...adrenals, ...kidneys, pancreas, ...testes], angle: 15 }),
    choose('You have just eaten a large bowl of rice. What does your pancreas release, and why?', ['Glucagon, so that the liver lets sugar out', 'Cortisol, so that blood sugar stays up', 'Insulin, so that cells take sugar in', 'Epinephrine, so that the heart beats faster'], 2, 'Blood sugar rises after the meal. Insulin lets cells take the sugar in and brings the level down.', { only: [pancreas, duodenum, stomach], angle: 165 }),
  ],
  sources: [openstax('An overview of the endocrine system', '17-1-an-overview-of-the-endocrine-system'), openstax('The pituitary gland and hypothalamus', '17-3-the-pituitary-gland-and-hypothalamus'), openstax('The thyroid gland', '17-4-the-thyroid-gland'), openstax('The adrenal glands', '17-6-the-adrenal-glands'), openstax('The endocrine pancreas', '17-9-the-endocrine-pancreas')],
});

const inflow = 'HRAF0816', capsule = 'HRAF0817', follicles = 'HRAF0818', outflow = 'HRAF0819', medulla = 'HRAF0820', paracortex = 'HRAF0821', nodeVessels = 'HRAF0822';
const wholeNode = [inflow, capsule, follicles, outflow, medulla, paracortex, nodeVessels];
const tonsils = ['HRAF0516', 'HRAF0515'], jaw = 'BH:SKULL_MANDIBLE', tongue = ['HRAF0458', 'HRAF0459', 'HRAF0460'];

export const lymphNode: Practical = {
  ...lab('ug-lymph-node', {
    title: 'Inside a lymph node', region: 'Trunk', minutes: 8,
    summary: 'Open one small node and see how it traps germs and calls up the right cells.',
    objectives: ['Trace lymph into, through and out of a node.', 'Say where B cells and T cells gather.', 'Explain why a node swells during an infection.'],
    notes: [
      { ids: [capsule], name: 'Capsule', facts: [['Role', 'The tough outer coat of the node.']] },
      { ids: [inflow], name: 'Afferent vessel', facts: [['Role', 'Brings lymph in.'], ['Number', 'Real nodes have several. One is modeled.']] },
      { ids: [outflow], name: 'Efferent vessel', facts: [['Role', 'Carries cleaned lymph out.']] },
      { ids: [follicles], name: 'Follicles', facts: [['Hold', 'B cells, which lead to antibodies.']] },
      { ids: [paracortex], name: 'Paracortex', facts: [['Holds', 'T cells.']] },
      { ids: [medulla], name: 'Medulla', facts: [['Holds', 'Cells that release antibodies, and macrophages.']] },
      { ids: tonsils, name: 'Palatine tonsils', facts: [['Position', 'One on each side at the back of the mouth.']] },
    ],
    names: [
      { ids: [capsule], name: 'Capsule', step: 1, hint: 'Find the outer coat of the bean.', fact: 'Thin walls run inward from it and divide the node.' },
      { ids: [inflow], name: 'Afferent vessel', aliases: ['Afferent lymphatic vessel', 'Afferent lymph vessel'], step: 2, hint: 'Find the vessel that brings lymph in.', fact: 'Afferent means carrying toward.' },
      { ids: [outflow], name: 'Efferent vessel', aliases: ['Efferent lymphatic vessel', 'Efferent lymph vessel'], step: 2, hint: 'Find the vessel that carries lymph away.', fact: 'Efferent means carrying away. Think of exit.' },
      { ids: [follicles], name: 'Follicles', aliases: ['Follicle', 'Lymphoid follicles'], step: 3, hint: 'Find the round clusters near the outer edge.', fact: 'They grow when B cells multiply.' },
    ],
    steps: [
      { title: 'Hold the bean', short: 'Outside', only: wholeNode, highlight: [capsule], angle: 20, ...spoken(
        { text: 'This is one lymph node, shaped like a small bean. A tough coat, the capsule, wraps the outside.', labels: [[capsule, 'Capsule']] },
        { text: 'You have hundreds of these. Many gather in the neck, armpits, groin and belly, where fluid from a whole region passes through.', labels: [[capsule, 'Capsule']] },
      ), cue: 'Feel gently under your jaw on both sides. Small nodes sit there, though healthy ones are often too soft to find.' },
      { title: 'Find the way in and out', short: 'In and out', only: wholeNode, highlight: [inflow, outflow], target: 'Vessels of the lymph node', angle: -20, ...spoken(
        { text: 'Lymph arrives through afferent vessels. A real node has several. This model shows one.', labels: [[inflow, 'Afferent vessel']] },
        { text: 'It leaves through the efferent vessel. Because more vessels bring lymph in than carry it out, the flow slows down. Germs are easier to catch that way.', labels: [[outflow, 'Efferent vessel'], [inflow, 'Afferent vessel']], highlight: [outflow] },
      ), cue: 'Remember the letters: afferent arrives, efferent exits.' },
      { title: 'Look for the B cells', short: 'Follicles', only: [follicles, inflow, outflow], highlight: [follicles], angle: 20, ...spoken(
        { text: 'With the coat removed, you can see round clusters near the edge, the follicles. B cells gather in them.', labels: [[follicles, 'Follicles']] },
        { text: 'When a B cell meets the germ it fits, it makes copies of itself. Some of the copies release antibodies that stick to that germ.', labels: [[follicles, 'Follicles']] },
      ), cue: 'Think of each follicle as a training room that fills up when there is work to do.' },
      { title: 'Go deeper to the T cells', short: 'Deeper', only: [paracortex, medulla, outflow], highlight: [paracortex], angle: 20, ...spoken(
        { text: 'Deeper than the follicles lies the paracortex, where T cells wait. Other cells bring them pieces of germs to check.', labels: [[paracortex, 'Paracortex']] },
        { text: 'In the center is the medulla. Cells here swallow germs and add antibodies to the lymph before it leaves.', labels: [[medulla, 'Medulla'], [outflow, 'Efferent vessel']], highlight: [medulla] },
      ), cue: 'Say the path in order: afferent vessel, follicles, paracortex, medulla, efferent vessel.',
        clinical: 'During an infection, cells multiply inside the node and it swells. It is often sore. A hard node that keeps growing and does not hurt should be checked.' },
      { title: 'Compare the tonsils', short: 'Tonsils', only: [...tonsils, ...tongue, jaw], highlight: tonsils, target: 'Palatine tonsils', angle: 160, ...spoken(
        { text: 'Here you look from the throat toward the front of the mouth. The palatine tonsils sit behind the tongue, one on each side. They hold the same kinds of cells as a lymph node.', labels: [[tonsils[0], 'Right palatine tonsil'], [tonsils[1], 'Left palatine tonsil']] },
        { text: 'No lymph flows into them. Their surface has deep pits that trap germs from food and air, so the cells meet them early.', labels: [[tonsils[0], 'Right palatine tonsil']] },
      ), cue: 'Open wide in front of a mirror and look on each side of the back of your tongue.' },
    ],
    questions: [
      choose('Lymph has passed through the node and is on its way out. Which vessel carries it?', ['The afferent vessel', 'The efferent vessel', 'The renal vein', 'The lymphatic capillary'], 1, 'Afferent vessels arrive at the node. The efferent vessel exits.', { only: wholeNode, angle: -20 }),
      choose('Why is it useful that lymph slows down inside a node?', ['Cells have more time to catch germs', 'The fluid can turn into blood', 'The node can store it for later', 'The vessels have time to rest'], 0, 'Slow flow gives the cells in the node time to find and trap what should not be there.', { only: wholeNode, angle: -20 }),
      tap('Select the round clusters where B cells gather.', [follicles], 'Follicles of lymph node', 'B cells gather in the follicles near the outer edge. T cells wait deeper, in the paracortex.', { only: [follicles, inflow, outflow], angle: 20 }),
      choose('You have a sore throat and two tender lumps under your jaw. What is most likely happening?', ['The glands that make saliva have burst', 'Cells are multiplying in nearby lymph nodes', 'Lymph is leaking out through the skin', 'Your tonsils have moved down into the neck'], 1, 'Lymph from the throat drains to nodes in the neck. They swell as their cells multiply to fight the infection.', { only: [...tonsils, ...tongue, jaw], angle: 160 }),
      choose('What can a tonsil do that a lymph node cannot?', ['Hold both B cells and T cells', 'Swell during an infection', 'Trap germs straight from food and air', 'Filter lymph from the legs'], 2, 'Tonsils have pits that open into the throat. A lymph node only meets what the lymph brings in.', { only: [...tonsils, ...tongue, jaw], angle: 160 }),
    ],
    sources: [openstax('Anatomy of the lymphatic and immune systems', '21-1-anatomy-of-the-lymphatic-and-immune-systems')],
  }),
  sex: 'female',
};

const ureters = fj(3146, 3144), bladder = 'FJ3149', urethra = 'FJ3148', prostate = 'FJ3139';
const spine = fj(3154, 3155, 3156, 3157, 3159, 3162, 3165, 3168), lowRibs = fj(3331, 3332, 3226, 3227), pelvis = fj(3288, 3152, 3393);
const renalArteries = fj(3576, 3476), renalVeins = fj(3577, 3578, 3477, 3478), iliacs = fj(3565, 3464);

export const urinaryTract = lab('ug-urinary-tract', {
  title: 'From the kidneys to the bladder', region: 'Abdomen and pelvis', minutes: 9,
  summary: 'See where the kidneys sit, how blood reaches them and the route urine takes out of the body.',
  objectives: ['Find the kidneys, ureters, bladder and urethra.', 'Explain why a kidney stone can hurt from the back to the groin.', 'Compare the male and female urethra.'],
  notes: [
    { ids: kidneys, name: 'Kidneys', facts: [['Position', 'High on the back wall of the belly.'], ['Right side', 'Usually a little lower, because of the liver.']] },
    { ids: renalArteries, name: 'Renal artery', facts: [['From', 'The abdominal aorta.']] },
    { ids: renalVeins, name: 'Renal vein', facts: [['To', 'The inferior vena cava.']] },
    { ids: ureters, name: 'Ureters', facts: [['Role', 'Muscular tubes that push urine down.'], ['Length', 'About 30 cm.']] },
    { ids: [bladder], name: 'Urinary bladder', facts: [['Role', 'Stores urine.'], ['Wall', 'Muscle that squeezes to empty it.']] },
    { ids: [urethra], name: 'Urethra', facts: [['Male', 'About 20 cm, through the prostate and penis.'], ['Female', 'About 4 cm.']] },
  ],
  names: [
    { ids: kidneys, name: 'Kidneys', aliases: ['Kidney'], step: 1, hint: 'Find the two bean-shaped organs beside the spine.', fact: 'Each one is about the size of a fist.' },
    { ids: ureters, name: 'Ureters', aliases: ['Ureter'], step: 3, hint: 'Find the two long, thin tubes that run down the back wall.', fact: 'Waves of muscle push urine down, even when you lie flat.' },
    { ids: [bladder], name: 'Urinary bladder', aliases: ['Bladder'], step: 4, hint: 'Find the hollow organ low in the pelvis.', fact: 'You usually feel the need to go well before it is full.' },
    { ids: [urethra], name: 'Urethra', step: 5, hint: 'Find the last tube on the way out.', fact: 'In the male, it also carries semen.' },
  ],
  steps: [
    { title: 'Find the kidneys', short: 'Kidneys', only: [...kidneys, ...spine, ...lowRibs], highlight: kidneys, target: 'Kidneys', angle: 180, ...spoken(
      { text: 'This is the view from behind. The kidneys sit high on the back wall, one on each side of the spine. The lowest ribs cover their upper ends.', labels: [[kidneys[1], 'Left kidney'], [kidneys[0], 'Right kidney']] },
      { text: 'The right kidney usually sits a little lower, because the liver takes up the space above it.', labels: [[kidneys[0], 'Right kidney']], highlight: [kidneys[0]] },
    ), cue: 'Put your hands on your waist with your thumbs at the back, then slide your thumbs up to your lowest ribs.' },
    { title: 'Follow the blood', short: 'Blood', only: [...kidneys, ...renalArteries, ...renalVeins, aorta, cava], highlight: [...renalArteries, ...renalVeins], target: 'Renal arteries and veins', focus: [...kidneys, ...renalArteries], angle: 0, ...spoken(
      { text: 'A short, wide artery runs from the aorta to each kidney. At rest, about a fifth of the blood your heart pumps goes this way.', labels: [[renalArteries[0], 'Right renal artery'], [renalArteries[1], 'Left renal artery'], [aorta, 'Abdominal aorta']] },
      { text: 'The kidneys filter that blood and keep what the body needs. The renal veins return it to the inferior vena cava. What is left becomes urine.', labels: [[renalVeins[0], 'Right renal vein'], [cava, 'Inferior vena cava']], highlight: renalVeins },
    ), cue: 'Notice which vein is longer. The left one has to cross in front of the aorta.' },
    { title: 'Ride down the ureters', short: 'Ureters', only: [...kidneys, ...ureters, bladder, ...pelvis, ...iliacs, aorta], highlight: ureters, target: 'Ureters', angle: 0, ...spoken(
      { text: 'A ureter leaves each kidney and runs down the back wall. It does not rely on gravity. Waves of muscle push the urine along.', labels: [[ureters[0], 'Right ureter'], [ureters[1], 'Left ureter']] },
      { text: 'It is narrow at the top, where it crosses the iliac arteries, and where it enters the bladder. A kidney stone often gets stuck at one of these places.', labels: [[ureters[0], 'Right ureter'], [iliacs[0], 'Right common iliac artery']] },
    ), cue: 'Trace the path on yourself, from your lowest rib at the back to just above the pubic bone.',
      clinical: 'A stone in the ureter causes strong pain that comes in waves. It can move from the side of the back down to the groin.' },
    { title: 'Fill the bladder', short: 'Bladder', only: [bladder, ...ureters, ...pelvis, prostate], highlight: [bladder], focus: [bladder, prostate, ...fj(3152)], angle: 30, ...spoken(
      { text: 'The ureters open low on the back of the bladder. They pass through its wall at a slant, so a full bladder presses them shut and urine cannot run back up.', labels: [[bladder, 'Urinary bladder'], [ureters[1], 'Left ureter']] },
      { text: 'The wall of the bladder is muscle. It stretches as urine collects, then squeezes when you decide it is time.', labels: [[bladder, 'Urinary bladder']] },
    ), cue: 'Press gently just above your pubic bone. A very full bladder rises above it.' },
    { title: 'Leave through the urethra', short: 'Urethra', only: [bladder, prostate, urethra], highlight: [urethra], focus: [urethra], angle: 78, ...spoken(
      { text: 'The urethra carries urine out. In the male, it runs through the prostate and then the penis, which is hidden here. The whole path is about 20 cm.', labels: [[urethra, 'Urethra'], [prostate, 'Prostate']] },
      { text: 'The female urethra is only about 4 cm long and opens just in front of the vagina. Bacteria have a shorter way to the bladder, so bladder infections are more common.', labels: [[urethra, 'Urethra'], [bladder, 'Urinary bladder']] },
    ), cue: 'Say the whole route in order: kidney, ureter, bladder, urethra.' },
  ],
  questions: [
    choose('Which tube carries urine from the kidney to the bladder?', ['The ureter', 'The urethra', 'The renal vein', 'The deferent duct'], 0, 'The ureter runs from the kidney to the bladder. The urethra comes after the bladder.', { only: [...kidneys, ...ureters, bladder, ...pelvis, aorta], angle: 0 }),
    choose('Why does the right kidney usually sit lower than the left?', ['The stomach pulls it down', 'The liver sits above it', 'Its artery is shorter', 'The right ribs are lower'], 1, 'The liver fills the space under the right side of the diaphragm.', { only: [...kidneys, ...spine, ...lowRibs], angle: 180 }),
    choose('You are lying flat. How does urine still reach the bladder?', ['The kidneys push it with each heartbeat', 'The bladder sucks it down', 'It waits until you stand up', 'Muscle in the ureters moves it along'], 3, 'Waves of muscle in the wall of the ureter push urine along in any position.', { only: [...kidneys, ...ureters, bladder, ...pelvis, aorta], angle: 0 }),
    tap('Select the organ that stores urine until you are ready.', [bladder], 'Urinary bladder', 'The bladder stretches as it fills. Its muscular wall squeezes to empty it.', { only: [bladder, prostate, urethra], angle: 30 }),
    choose('Why are bladder infections more common in women than in men?', ['The female bladder is larger', 'The female kidneys make more urine', 'The female urethra is shorter', 'The female ureters are wider'], 2, 'A short urethra gives bacteria less distance to travel to the bladder.', { only: [bladder, prostate, urethra], angle: 70 }),
  ],
  sources: [openstax('Gross anatomy of urine transport', '25-2-gross-anatomy-of-urine-transport'), openstax('Gross anatomy of the kidney', '25-3-gross-anatomy-of-the-kidney')],
});
