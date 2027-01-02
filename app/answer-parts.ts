import type { Box } from './lessons/lab-kit.ts';

/** What the results show for a written answer, by lab and answer.
 *  Names come from that lab's notes or name list. An answer that names no clear part is left out,
 *  so nothing is highlighted. A region with no single part gets a closer view instead. */
export const answerShows: Record<string, Record<string, readonly string[] | { box: Box }>> = {
  'body-directions': { Abduction: ['Deltoid'] },
  'ug-body-systems': { Endocrine: ['Endocrine system'], 'Return extra fluid to the blood': ['Lymphatic system'] },
  'ug-body-regions': {
    'The front of the elbow': { box: [[-0.34, 0.98, -0.1], [-0.14, 1.2, 0.1]] },
    'The leg below the knee': ['Leg'],
    'Behind the knee': { box: [[-0.18, 0.36, -0.12], [0, 0.58, 0.08]] },
  },
  'ug-planes': { 'The slice cut across the vessel': ['Aorta'] },
  'ug-cavities': { 'Its pleural cavity is separate': ['Visceral pleura'] },
  'ug-skeleton': { 'Pairs 11 and 12': ['Floating rib'] },
  'ug-joints': { Elbow: ['Humerus', 'Ulna'] },
  'ug-muscles': { Antagonist: ['Triceps'], 'It has four heads': ['Quadriceps'] },
  'ug-spinal-column': { 'T5 transverse process': ['T5'] },
  'ug-back': { 'Its main job is to move the spine': ['Erector spinae'] },
  'ug-spinal-cord': {
    'Nerve roots on their way out': ['Cauda equina'],
    'The arms': ['Brachial plexus'],
    'The signal turns around in the spinal cord': ['Femoral nerve', 'Quadriceps'],
    'The cord has already ended there': ['Cauda equina'],
  },
  'ug-rotator-cuff': { Axillary: ['Deltoid', 'Teres minor'], 'Teres minor and teres major': ['Teres minor', 'Teres major'] },
  'ug-scapular-winging': { Trapezius: ['Accessory nerve'] },
  'ug-arm-network': {
    'Fibers from several levels mix in the network': ['Brachial plexus'],
    'The nerve network to the arm runs just under the skin there': ['Brachial plexus'],
  },
  'ug-axillary-injury': {
    'Lifting the arm out to the side': ['Axillary nerve'],
    'Weak bending at the elbow': ['Musculocutaneous nerve'],
    'The ulnar nerve': ['Ulnar nerve'],
  },
  'ug-arm-pulses': {
    'Only the name': ['Axillary artery', 'Brachial artery'],
    'The artery lies just under the skin, over a bone': ['Radial artery'],
    'It passes over the roof of the tunnel': ['Ulnar artery'],
  },
  'ug-forearm': {
    'The muscles that bend them sit mostly in the forearm': ['Flexor digitorum superficialis', 'Flexor digitorum profundus'],
    'It gets weaker, because the wrist folds forward': ['Extensor digitorum'],
  },
  'ug-wrist-hand': { 'Pisiform and hamate': ['Right pisiform', 'Right hamate'] },
  'ug-hip-thigh': { 'Right superior gluteal': ['Gluteus medius', 'Gluteus minimus'], 'Adductor longus · obturator': ['Adductor longus'] },
  'ug-thigh-compartments': { 'Pulling the thigh inward': ['Obturator nerve'], 'Pull the thigh inward and help bend the knee': ['Gracilis'] },
  'ug-lower-leg': { 'The calcaneal tendon': ['Calcaneal tendon'] },
  'ug-foot-drop': { 'Turn the sole outward': ['Superficial fibular nerve'], 'Stand on tiptoe': ['Tibial nerve'] },
  'ug-bronchial-tree': { 'Right lateral middle-lobe segment': ['Lateral bronchus'] },
  'ug-breathing': {
    'The lungs spring back as the diaphragm relaxes': ['Diaphragm'],
    'Signals no longer reach the phrenic nerves': ['Phrenic nerve'],
  },
  'ug-cardiac-flow': { 'Left ventricle to left atrium': ['Left ventricle', 'Left atrium'] },
  'ug-arteries': { 'At the groin': ['Femoral artery'] },
  'ug-veins': { 'Median cubital': ['Median cubital vein'], 'To the liver': ['Portal vein'] },
  'ug-belly-wall': {
    'It makes the wall strong in more than one direction': ['External oblique'],
    'Bowel pushing through a weak spot in the wall': ['Inguinal ligament'],
  },
  'ug-mouth': { 'The epiglottis covers the opening': ['Epiglottis'] },
  'ug-digestive-tour': { Fat: ['Gallbladder'] },
  'ug-stomach': { 'A layer of mucus protects the lining': ['Stomach'], 'Milk stays in the stomach and is thrown up': ['Pylorus'] },
  'ug-pancreatic-relations': { 'Splenic vein and SMV': ['Splenic vein', 'Superior mesenteric vein'] },
  'ug-renal-drainage': { 'Ureteropelvic junction': ['Renal pelvis', 'Ureter'] },
  'ug-male-pelvic-organs': { 'Ductus deferens': ['Right ductus deferens'], 'The zone surrounds the proximal urethra': ['Prostate'] },
  'ug-pelvic-relations': { Ureter: ['Left ureter'] },
  'ug-larynx-neck': { 'Posterior cricoarytenoid': ['Right posterior cricoarytenoid'], 'External superior laryngeal branch': ['Right cricothyroid'] },
  'ug-brain-regions': { 'It helps control breathing and heartbeat': ['Medulla'] },
  'ug-eye': { 'It widens the pupil': ['Iris'], 'A cataract': ['Lens'], 'Tears drain into the nose': ['Lacrimal gland'] },
  'ug-glands': { Insulin: ['Pancreas'] },
  'ug-csf-pathways': { 'Median and lateral apertures': ['Fourth ventricle'] },
  'ug-knee-joint': { 'They deepen the joint surface and cushion shock between the bones': ['Menisci'] },
  'ug-coronary': { 'Right atrium': ['Right atrium'] },
  'ug-liver-biliary': {
    'Falciform ligament': ['Falciform ligament'],
    'Yellowing of the skin and eyes (jaundice)': ['Common bile duct'],
  },
  'ug-male-reproductive': {
    'Most of the fluid is added past the cut, by other glands': ['Seminal vesicles', 'Prostate'],
    'Corpus spongiosum': ['Penis'],
  },
  'ug-autonomic': {
    'The chest and upper lumbar segments (T1 to L2)': ['Sympathetic trunks'],
    'In the ganglia beside the spine': ['Sympathetic ganglia'],
    'Vagus nerve': ['Vagus nerves'],
  },
  'ug-deep-brain': {
    Hypothalamus: ['Hypothalamus'],
    'Choosing and smoothing the movements you want to make': ['Caudate nucleus', 'Putamen', 'Globus pallidus'],
  },
  'ug-lungs-pleura': {
    'The heart leans to the left and takes up some of the room': ['Lingula of left lung'],
  },
  'ug-hormone-chain': {
    'It sends fewer orders to the thyroid': ['Pituitary gland'],
    Insulin: ['Pancreas'],
    'Insulin, so that cells take sugar in': ['Pancreas'],
  },
  'ug-lymph-node': {
    'The efferent vessel': ['Efferent vessel'],
    'Trap germs straight from food and air': ['Palatine tonsils'],
  },
  'ug-urinary-tract': {
    'The ureter': ['Ureters'],
    'Muscle in the ureters moves it along': ['Ureters'],
    'The female urethra is shorter': ['Urethra'],
  },
  'ug-intestines': {
    'Absorbing water and electrolytes while compacting waste into feces': ['Colon'],
    'Superior mesenteric artery': ['Superior mesenteric artery'],
  },
};
