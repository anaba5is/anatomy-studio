// One plain sentence per structure for readers new to anatomy.
// Keys are lower-case anatomical names without a side, except where the side
// changes the meaning, as in the heart chambers.
export const PLAIN_SUMMARIES: Record<string, string> = {
  // Heart, lungs and airway
  heart: 'Pumps blood to the lungs and the rest of the body.',
  'right atrium': 'Receives blood returning from the body and passes it to the right ventricle.',
  'left atrium': 'Receives blood returning from the lungs and passes it to the left ventricle.',
  'right ventricle': 'Pumps blood to the lungs.',
  'left ventricle': 'Pumps blood to the rest of the body.',
  lungs: 'Move oxygen into the blood and carbon dioxide out of it.',
  lung: 'Moves oxygen into the blood and carbon dioxide out of it.',
  trachea: 'The windpipe, which carries air between the throat and the lungs.',
  'main bronchus': 'Carries air between the windpipe and one lung.',
  larynx: 'The voice box, which makes sound and helps keep food out of the airway.',
  epiglottis: 'A flap that helps keep food out of the airway when you swallow.',
  'thyroid cartilage': 'The large cartilage at the front of the voice box, forming the Adam’s apple.',
  diaphragm: 'The main breathing muscle, a dome between the chest and the abdomen.',

  // Brain, senses and glands
  brain: 'Controls thought, movement, sensation and many automatic body functions.',
  brainstem: 'Connects the brain to the spinal cord and helps control breathing and heartbeat.',
  cerebellum: 'Helps keep movements smooth, accurate and balanced.',
  'spinal cord': 'Carries signals between the brain and most of the body.',
  eye: 'Detects light and sends signals to the brain for vision.',
  eyeball: 'Detects light and sends signals to the brain for vision.',
  tongue: 'Helps with tasting, chewing, swallowing and speaking.',
  'pituitary gland': 'A small gland under the brain whose hormones control several other glands.',
  'thyroid gland': 'Makes hormones that help set how fast the body uses energy.',
  thymus: 'Where some infection-fighting white blood cells mature, mostly during childhood.',
  'adrenal gland': 'Sits above the kidney and makes hormones, including adrenaline and cortisol.',
  skin: 'Covers and protects the body, senses touch and helps control temperature.',

  // Digestive organs
  esophagus: 'Carries food and drink from the throat to the stomach.',
  stomach: 'Stores food, mixes it with acid and starts breaking down protein.',
  'small intestine': 'Finishes digesting food and absorbs most of its nutrients.',
  duodenum: 'The first part of the small intestine, where bile and pancreatic juice enter.',
  jejunum: 'The middle part of the small intestine, where many nutrients are absorbed.',
  ileum: 'The last part of the small intestine, which absorbs vitamin B12.',
  'large intestine': 'Absorbs water from leftover food and forms stool.',
  cecum: 'The pouch at the start of the large intestine.',
  appendix: 'A narrow tube attached to the start of the large intestine.',
  'ascending colon': 'The part of the large intestine that runs up the right side.',
  'transverse colon': 'The part of the large intestine that crosses the abdomen.',
  'descending colon': 'The part of the large intestine that runs down the left side.',
  'sigmoid colon': 'The S-shaped last part of the colon, which leads to the rectum.',
  rectum: 'Holds stool before it leaves the body.',
  liver: 'Processes nutrients, makes bile and breaks down many drugs and toxins.',
  gallbladder: 'Stores bile, the fluid that helps digest fat.',
  pancreas: 'Makes digestive juices and hormones that control blood sugar.',
  spleen: 'Filters blood, removes old red blood cells and helps fight infection.',

  // Urinary and reproductive organs
  kidney: 'Filters blood and makes urine.',
  ureter: 'Carries urine from the kidney to the bladder.',
  'urinary bladder': 'Stores urine until you are ready to pass it.',
  urethra: 'Carries urine out of the body, and semen in males.',
  uterus: 'The womb, where a baby develops during pregnancy.',
  ovary: 'Releases eggs and makes hormones, including estrogen and progesterone.',
  'ampulla of uterine tube': 'The widest part of the tube from the ovary, where fertilization usually happens.',
  vagina: 'The passage from the uterus to the outside of the body.',
  prostate: 'Makes some of the fluid in semen.',
  testis: 'Makes sperm and the hormone testosterone.',
  'mammary gland': 'The gland in the breast that makes milk.',

  // Bones
  skull: 'The bones of the head, which protect the brain and shape the face.',
  mandible: 'The lower jaw bone, which moves when you chew and speak.',
  maxilla: 'The upper jaw bone, which holds the upper teeth.',
  'frontal bone': 'The bone of the forehead.',
  'temporal bone': 'The bone at the side of the skull that contains the inner ear.',
  'occipital bone': 'The bone at the back and base of the skull.',
  'vertebral column': 'The backbone, which supports the body and protects the spinal cord.',
  atlas: 'The top bone of the neck, which supports the skull.',
  axis: 'The second neck bone, a pivot that lets the head turn.',
  'cervical vertebra': 'One of the seven bones of the neck.',
  'thoracic vertebra': 'One of the upper back bones that connect to the ribs.',
  'lumbar vertebra': 'One of the large lower back bones that carry much of your weight.',
  sacrum: 'The triangular bone at the base of the spine, between the hip bones.',
  coccyx: 'The tailbone, at the bottom of the spine.',
  sternum: 'The breastbone, at the front of the chest.',
  rib: 'A curved bone that protects the chest and moves as you breathe.',
  clavicle: 'The collarbone, which connects the shoulder to the breastbone.',
  scapula: 'The shoulder blade, which forms the socket of the shoulder joint.',
  humerus: 'The bone of the upper arm.',
  radius: 'The forearm bone on the thumb side.',
  ulna: 'The forearm bone on the little finger side.',
  'hip bone': 'Forms one side of the pelvis and holds the socket for the thigh bone.',
  femur: 'The thigh bone, the longest bone in the body.',
  patella: 'The kneecap, which protects the knee and helps straighten it.',
  tibia: 'The shin bone, which carries most of the weight below the knee.',
  fibula: 'The thin outer bone of the lower leg, which helps steady the ankle.',
  talus: 'The ankle bone that passes weight from the leg to the foot.',
  calcaneus: 'The heel bone.',

  // Muscles and tendons
  sternocleidomastoid: 'A neck muscle that turns and tilts the head.',
  trapezius: 'A broad upper back muscle that moves and steadies the shoulder blade.',
  deltoid: 'The rounded shoulder muscle that lifts the arm out to the side.',
  'pectoralis major': 'The large chest muscle that pulls the arm across the body.',
  'serratus anterior': 'Holds the shoulder blade against the ribs and moves it forward.',
  'biceps brachii': 'Bends the elbow and turns the palm up.',
  brachialis: 'Bends the elbow, lying beneath the biceps.',
  'triceps brachii': 'Straightens the elbow.',
  'rectus abdominis': 'The front abdominal muscle that bends the trunk forward.',
  'external oblique': 'A side abdominal muscle that helps bend and twist the trunk.',
  'psoas major': 'Lifts the thigh toward the trunk.',
  iliacus: 'Works with psoas major to lift the thigh toward the trunk.',
  'gluteus maximus': 'The largest buttock muscle, used for standing up and climbing stairs.',
  'gluteus medius': 'Keeps the pelvis level when you stand on one leg.',
  'rectus femoris': 'A front thigh muscle that straightens the knee and helps lift the thigh.',
  sartorius: 'A long, thin thigh muscle that helps bend the hip and knee.',
  'biceps femoris': 'An outer hamstring that bends the knee.',
  semitendinosus: 'An inner hamstring that bends the knee and moves the thigh back.',
  gastrocnemius: 'The large calf muscle that points the foot down.',
  soleus: 'A deep calf muscle that points the foot down and helps you stand.',
  'tibialis anterior': 'The shin muscle that lifts the front of the foot.',
  'calcaneal tendon': 'The Achilles tendon, which connects the calf muscles to the heel.',

  // Arteries and veins
  aorta: 'The body’s largest artery, which carries blood from the heart to the body.',
  'ascending aorta': 'The first part of the aorta, rising from the heart.',
  'aortic arch': 'The curved part of the aorta that supplies the head, neck and arms.',
  'arch of aorta': 'The curved part of the aorta that supplies the head, neck and arms.',
  'descending aorta': 'The part of the aorta that runs down through the chest and abdomen.',
  'abdominal aorta': 'The part of the aorta that supplies the abdomen, pelvis and legs.',
  'coronary artery': 'Supplies blood to the heart muscle.',
  'pulmonary trunk': 'Carries blood from the heart toward both lungs.',
  'pulmonary artery': 'Carries blood from the heart to a lung.',
  'pulmonary vein': 'Carries oxygen-rich blood from a lung back to the heart.',
  'superior vena cava': 'Returns blood from the head, arms and chest to the heart.',
  'inferior vena cava': 'Returns blood from the legs, pelvis and abdomen to the heart.',
  'common carotid artery': 'Carries blood up the neck toward the head and brain.',
  'internal carotid artery': 'Supplies blood to the brain and the eye.',
  'internal jugular vein': 'Drains blood from the brain, face and neck.',
  'subclavian artery': 'Carries blood beneath the collarbone toward the arm.',
  'brachial artery': 'The main artery of the upper arm.',
  'radial artery': 'The thumb-side forearm artery, where the wrist pulse is usually felt.',
  'femoral artery': 'The main artery of the thigh.',
  'femoral vein': 'The main deep vein of the thigh.',
  'great saphenous vein': 'A long vein under the skin on the inner side of the leg.',
  'hepatic portal vein': 'Carries blood from the gut and spleen to the liver.',

  // Nerves
  'optic nerve': 'Carries visual signals from the eye toward the brain.',
  'trigeminal nerve': 'Carries feeling from the face and controls the chewing muscles.',
  'facial nerve': 'Controls the muscles of facial expression.',
  'vagus nerve': 'Helps control the voice, swallowing, heart rate and digestion.',
  'phrenic nerve': 'Controls the diaphragm, the main breathing muscle.',
  'brachial plexus': 'The network of nerves that supplies the arm and hand.',
  'median nerve': 'Helps bend the wrist and fingers, and carries feeling from the thumb side.',
  'ulnar nerve': 'Controls many small hand muscles and carries feeling from the little finger.',
  'radial nerve': 'Controls the muscles that straighten the elbow, wrist and fingers.',
  'sciatic nerve': 'The thickest nerve in the body, running down the back of the thigh.',
  'femoral nerve': 'Controls the front thigh muscles that straighten the knee.',
  'tibial nerve': 'Controls the calf muscles and carries feeling from the sole.',
  'common fibular nerve': 'Its branches control the muscles that lift the foot and turn it outward.',
};

const ORDINAL = '(?:first|second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth|eleventh|twelfth)';

// Accepts a model name such as "Long head of right biceps brachii" or
// "Trigeminal nerve (V)". Returns nothing unless the whole structure, or a
// named head, part, wall or cavity of it, has its own sentence.
export function plainSummary(name: string): string | undefined {
  const full = name
    .toLowerCase()
    .trim()
    .replace(/\s*\((?:left|right|[ivx]+|estimated courses?)\)/g, '')
    .replace(/ muscle$/, '')
    .replace(/ nerves$/, ' nerve')
    .replace(/\b(left|right) cardiac atrium$/, '$1 atrium');
  if (/^(?:(?:left|right) )?(?:acromial|clavicular|spinal) part of (?:(?:left|right) )?deltoid$/.test(full)) return undefined;
  const whole = full.replace(/^(?:(?:[a-z]+ )?(?:head|part)|cavity|wall) of /, '');
  for (const text of [full, whole]) {
    const plain = text.replace(/^(?:left|right) /, '');
    const key = [text, plain].find((k) => Object.hasOwn(PLAIN_SUMMARIES, k));
    if (key) return PLAIN_SUMMARIES[key];
    if (new RegExp(`^(?:${ORDINAL} rib|rib \\d+)$`).test(plain)) return PLAIN_SUMMARIES.rib;
    const spine = plain.match(new RegExp(`^(?:${ORDINAL} )?(cervical|thoracic|lumbar) vertebra(?: \\d+)?$`));
    if (spine) {
      if (/^first cervical|^cervical vertebra 1$/.test(plain)) return PLAIN_SUMMARIES.atlas;
      if (/^second cervical|^cervical vertebra 2$/.test(plain)) return PLAIN_SUMMARIES.axis;
      return PLAIN_SUMMARIES[`${spine[1]} vertebra`];
    }
  }
  return undefined;
}
