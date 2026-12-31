import { pulmonarySegment } from './pulmonary-segments.ts';
import type { Atlas, Concept } from './anatomy';

// The first familiar term is the one shown alongside the anatomical name.
const terms: Record<string, string[]> = {
  clavicle: ['Collarbone', 'collar bone', 'collarbones', 'collar bones'],
  scapula: ['Shoulder blade', 'shoulder blades', 'shoulderblade', 'shoulderblades', 'wing bone'],
  sternum: ['Breastbone', 'breast bone'],
  patella: ['Kneecap', 'knee cap', 'kneecaps', 'knee caps'],
  femur: ['Thigh bone', 'thighbone', 'thigh bones', 'thighbones'],
  tibia: ['Shinbone', 'shin bone', 'shin', 'shinbones', 'shin bones', 'shins'],
  fibula: ['Outer lower leg bone', 'calf bone', 'calf bones'],
  humerus: ['Upper arm bone', 'upper arm bones'],
  calcaneus: ['Heel bone', 'heel', 'heel bones', 'heels'],
  mandible: ['Lower jaw', 'jawbone', 'jaw bone'],
  maxilla: ['Upper jaw'],
  coccyx: ['Tailbone', 'tail bone'],
  'vertebral column': ['Backbone', 'spine', 'back bone'],
  cranium: ['Skull', 'skull case'],
  'rib cage': ['Ribcage'],
  'hip bone': ['Os coxae', 'coxal bone', 'pelvic bone'],
  atlas: ['C1', 'C1 vertebra'],
  axis: ['C2', 'C2 vertebra'],
  'twelfth thoracic vertebra': ['T12', 'T12 vertebra'],
  'fourth lumbar vertebra': ['L4', 'L4 vertebra'],
  'thyroid cartilage': ["Adam's apple", 'adams apple'],
  'ulnar nerve': ['Funny bone'],
  'psoas major': ['Hip flexor'],
  'suprarenal gland': ['Adrenal gland', 'adrenal'],
  'inferior vena cava': ['IVC'],
  'superior vena cava': ['SVC'],
  'internal jugular vein': ['IJV'],
  sternocleidomastoid: ['SCM'],
  'superior mesenteric artery': ['SMA'],
  'inferior mesenteric artery': ['IMA'],
  'anterior cerebral artery': ['ACA'],
  'middle cerebral artery': ['MCA'],
  'posterior cerebral artery': ['PCA'],
  'right coronary artery': ['RCA'],
  'anterior interventricular branch of left coronary artery': ['LAD', 'left anterior descending'],
  'circumflex branch of left coronary artery': ['LCX', 'left circumflex'],
  'calcaneal tendon': ['Achilles tendon', 'achilles'],
  'iliotibial tract': ['IT band'],
  'anterior cruciate ligament of knee': ['ACL'],
  'posterior cruciate ligament of knee': ['PCL'],
  'tibial collateral ligament': ['MCL'],
  'fibular collateral ligament': ['LCL'],
  trachea: ['Windpipe', 'wind pipe'],
  esophagus: ['Food pipe', 'food tube', 'gullet', 'oesophagus'],
  larynx: ['Voice box', 'voicebox'],
  pharynx: ['Throat'],
  'tympanic membrane': ['Eardrum', 'ear drum'],
  'oral cavity': ['Mouth'],
  umbilicus: ['Belly button', 'navel'],
  uterus: ['Womb'],
  'urinary bladder': ['Bladder'],
  'large intestine': ['Large bowel'],
  'small intestine': ['Small bowel'],
  'fallopian tube': ['Uterine tube'],
  testis: ['Testicle'],
  'mammary gland': ['Breast gland'],
  'rectus abdominis': ['Six-pack muscle', 'abs', 'six pack', 'abdominals'],
  'latissimus dorsi': ['Lats', 'lat muscle'],
  trapezius: ['Traps', 'trap muscle'],
  deltoid: ['Delts', 'shoulder muscle', 'shoulder muscles'],
  'pectoralis major': ['Pecs', 'chest muscle', 'chest muscles'],
  'biceps brachii': ['Biceps', 'upper arm biceps'],
  'triceps brachii': ['Triceps'],
  'quadriceps femoris': ['Quads'],
  'triceps surae': ['Calf muscles'],
  'gluteus maximus': ['Largest buttock muscle', 'glutes'],
};
const groups = [
  {
    id: 'biceps',
    name: 'Biceps brachii',
    aliases: ['biceps', 'upper arm biceps'],
    members: ['long head of biceps brachii', 'short head of biceps brachii'],
    text: 'Biceps brachii has a long head and a short head. Both are shown together at the front of the upper arm.',
  },
  {
    id: 'triceps',
    name: 'Triceps brachii',
    aliases: ['triceps', 'upper arm triceps'],
    members: [
      'long head of triceps brachii',
      'medial head of triceps brachii',
      'lateral head of triceps brachii',
    ],
    text: 'Triceps brachii has three heads. Look for the medial head deep to the long and lateral heads.',
  },
  {
    id: 'pecs',
    name: 'Pectoralis major',
    aliases: ['pecs', 'pec', 'chest muscles', 'pectorals'],
    members: [
      'abdominal part of pectoralis major',
      'clavicular part of pectoralis major',
      'sternocostal part of pectoralis major',
    ],
    text: 'Pectoralis major is shown here in three parts. Compare the fibers near the clavicle with those near the sternum.',
  },
  {
    id: 'delts',
    name: 'Deltoid',
    aliases: ['delts', 'delt', 'shoulder muscles'],
    members: ['acromial part of deltoid', 'clavicular part of deltoid', 'spinal part of deltoid'],
    text: 'The deltoid wraps around the shoulder. Rotate the model to compare its anterior, middle and posterior portions.',
  },
  {
    id: 'traps',
    name: 'Trapezius',
    aliases: ['traps', 'trap muscle'],
    members: ['ascending part of trapezius', 'descending part of trapezius', 'transverse part of trapezius'],
    text: 'Trapezius spans the neck and upper back. Compare the directions of its upper, middle and lower fibers.',
  },
  {
    id: 'hamstrings',
    name: 'Hamstrings',
    aliases: ['hamstring', 'hammies', 'posterior thigh muscles'],
    members: ['semitendinosus', 'semimembranosus', 'biceps femoris long', 'biceps femoris short'],
    text: 'The back of the thigh. This view groups semitendinosus, semimembranosus and both heads of biceps femoris. The short head crosses only the knee.',
  },
  {
    id: 'quads',
    name: 'Quadriceps femoris',
    aliases: ['quadriceps', 'quads', 'quad', 'front thigh muscles'],
    members: ['rectus femoris', 'vastus medialis', 'vastus lateralis', 'vastus intermedius'],
    text: 'The four muscles at the front of the thigh are rectus femoris and the three vasti. Move rectus femoris aside to see vastus intermedius.',
  },
  {
    id: 'glutes',
    name: 'Gluteal muscles',
    aliases: ['glutes', 'glute', 'butt muscles', 'buttocks', 'buttock muscles'],
    members: ['gluteus maximus', 'gluteus medius', 'gluteus minimus'],
    text: 'The three gluteal muscles are gluteus maximus, medius and minimus. Inspect them from behind to compare their depth.',
  },
  {
    id: 'calves',
    name: 'Triceps surae',
    aliases: ['calf muscles', 'calf', 'calves', 'calf muscle'],
    members: ['gastrocnemius medial', 'gastrocnemius lateral', 'soleus'],
    text: 'This view shows the triceps surae. The two heads of gastrocnemius overlie soleus.',
  },
  {
    id: 'cuff',
    name: 'Rotator cuff',
    aliases: ['rotator cuff muscles', 'sits muscles'],
    members: ['supraspinatus', 'infraspinatus', 'teres minor', 'subscapularis'],
    text: 'The rotator cuff includes supraspinatus, infraspinatus, teres minor and subscapularis. Rotate the shoulder to compare their positions.',
  },
];
function parse(name: string) {
  const lower = name.toLowerCase().trim();
  const side = lower.match(/\b(left|right)\b/)?.[1] ?? '';
  const part = lower
    .replace(/\b(left|right)\b/g, '')
    .replace(/[()]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/ muscle$/, '')
    .replace(/^(long|short|medial|lateral) head of (biceps femoris|gastrocnemius)$/, '$2 $1')
    .replace(/^(biceps femoris (?:long|short)) head$/, '$1');
  const base = part
    .replace(/^(?:long|short|medial|lateral) head of (biceps brachii|triceps brachii)$/, '$1')
    .replace(
      /^(?:ascending|descending|transverse|acromial|clavicular|spinal|sternocostal|abdominal) part of (deltoid|trapezius|pectoralis major)$/,
      '$1',
    );
  return { base, side, part };
}
export function familiar(name: string, id?: string) {
  const segment = pulmonarySegment(name, id);
  if (segment) return { groupId: undefined, ...segment };
  const { base, side } = parse(name);
  // A canvas pick can combine heads under their parent name, while search
  // and the member list use the source names for individual heads.
  const parent = base.replace(/^head of /, '');
  const group = groups.find(
    (g) =>
      g.members.includes(base) ||
      (parent === 'biceps femoris' && g.id === 'hamstrings') ||
      (parent === 'gastrocnemius' && g.id === 'calves'),
  );

  const names = terms[base] ?? [];
  const tags = group ? [group.name, ...group.aliases] : [];
  const aliases = [...names, ...tags];
  return {
    groupId: group?.id,
    label: group ? 'Part of the ' + group.name.toLowerCase() : names[0],
    aliases: side ? [...aliases, ...aliases.map((a) => side + ' ' + a)] : aliases,
  };
}
export function groupDescription(id: string) {
  return id.startsWith('GROUP:') ? groups.find((g) => g.id === id.split(':')[1])?.text : undefined;
}
export function commonGroups(atlas: Atlas): Concept[] {
  const result: Concept[] = [];
  const muscles = new Map<string, string>();
  for (const p of atlas.parts) {
    if (p.system !== 'muscular' && p.system !== 'donor-muscle') continue;
    const { side, base, part } = parse(p.name);
    if (part !== base) muscles.set(side + ' ' + part, p.id);
    const key = side + ' ' + base;
    if (!muscles.has(key) || p.system === 'muscular') muscles.set(key, p.id);
  }
  const sides = ['left', 'right'];
  // Give split muscles a whole-muscle result without changing the source meshes.
  for (const [name, heads] of [
    ['biceps femoris', ['long', 'short']],
    ['gastrocnemius', ['medial', 'lateral']],
  ] as const) {
    const both: string[] = [];
    for (const side of sides) {
      const elements = heads.flatMap((head) => muscles.get(side + ' ' + name + ' ' + head) ?? []);
      if (elements.length !== heads.length) continue;
      both.push(...elements);
      result.push({ id: 'MUSCLE:' + name.replace(' ', '-') + ':' + side, name: side + ' ' + name, elements });
    }
    if (both.length === 4) result.push({ id: 'MUSCLE:' + name.replace(' ', '-'), name, elements: both });
  }
  for (const group of groups) {
    const both: string[] = [];
    for (const side of sides) {
      // Native rectus femoris duplicates a fitted donor on the female model.
      const ids = group.members
        .map((member) => muscles.get(side + ' ' + member))
        .filter((id): id is string => !!id);
      if (ids.length !== group.members.length) continue;
      both.push(...ids);
      result.push({
        id: 'GROUP:' + group.id + ':' + side,
        name: side + ' ' + group.name.toLowerCase(),
        elements: ids,
      });
    }
    if (both.length === 2 * group.members.length)
      result.push({ id: 'GROUP:' + group.id, name: group.name, elements: both });
  }
  return result;
}
export function groupTerms(id: string) {
  const [, key, side] = id.split(':');
  const group = groups.find((g) => g.id === key);
  if (!group) return [];
  const words = [group.name, ...group.aliases];
  return side ? [...words, ...words.map((a) => side + ' ' + a)] : words;
}

export function searchView(id: string, name: string) {
  const group = id.startsWith('GROUP:') ? id.split(':')[1] : familiar(name).groupId;
  if (group && ['hamstrings', 'calves', 'glutes', 'traps', 'triceps', 'cuff'].includes(group)) return 'back';
  if (group || /biceps brachii|pectoralis|patella|rectus abdominis/i.test(name)) return 'front';
  return 'three-quarter';
}

// Everyday search vocabulary. Search only: quiz grading has its own explicit
// synonym list in studio.ts and must never read these maps.

/** An everyday word that names one structure, rewritten to its formal name.
 * A model without that structure returns nothing rather than a neighbor. */
const everydayNames: Record<string, string> = {
  bum: 'glutes', booty: 'glutes', bottom: 'glutes', 'butt cheek': 'glutes', 'butt cheeks': 'glutes',
  backside: 'glutes',
  'glute max': 'gluteus maximus', 'glute med': 'gluteus medius',
  'pee tube': 'urethra', 'birth canal': 'vagina', balls: 'testis', nuts: 'testis',
  pinky: 'little finger', 'pinky finger': 'little finger', pinkie: 'little finger',
  'pointer finger': 'index finger', pointer: 'index finger', forefinger: 'index finger', 'pinky toe': 'little toe',
  'great toe': 'big toe', hallux: 'big toe',
  'tear duct': 'nasolacrimal duct', 'tear ducts': 'nasolacrimal duct',
  'tear gland': 'lacrimal gland', 'tear glands': 'lacrimal gland',
  'spit gland': 'major salivary gland', 'spit glands': 'major salivary gland',
  'eye tooth': 'canine tooth', 'eye teeth': 'canine tooth',
  'white of the eye': 'sclera', 'white of eye': 'sclera',
  'butterfly gland': 'thyroid gland',
  'back of thigh': 'hamstrings', 'back of the thigh': 'hamstrings', 'front of thigh': 'quads', 'front of the thigh': 'quads',
  'heel cord': 'achilles tendon', 'achilles heel': 'achilles tendon', 'wrist bone': 'wrist', 'wrist bones': 'wrist',
  'shin muscle': 'tibialis anterior', 'shin muscles': 'tibialis anterior',
  'heart muscle': 'heart', 'breathing muscle': 'diaphragm',
  lips: 'lip', boob: 'breast', boobs: 'breast',
};

/** An everyday word for a region or a set. The named structures lead the list,
 * in this order, and other name matches follow. */
const everydayRegions: [string[], string[]][] = [
  [['gut', 'guts', 'bowels', 'intestines'], ['small intestine', 'large intestine']],
  [['stomach muscles', 'tummy muscles', 'belly muscles', 'abdominal muscles', 'ab muscles', 'core', 'core muscles'],
    ['rectus abdominis', 'external oblique', 'internal abdominal oblique', 'transversus abdominis']],
  [['obliques', 'side abs'], ['external oblique', 'internal abdominal oblique']],
  [['love handles', 'waist', 'flank', 'flanks'],
    ['subcutaneous abdominal adipose tissue', 'external oblique', 'internal abdominal oblique', 'transversus abdominis']],
  [['torso'], ['trunk', 'rib cage', 'vertebral column', 'pelvis']],
  [['thigh', 'thighs', 'upper leg'], ['femur', 'quadriceps femoris', 'hamstrings', 'muscles of the thigh donor']],
  [['inner thigh', 'inner thighs', 'inner thigh muscles', 'adductors', 'adductor muscles'],
    ['adductor longus', 'adductor brevis', 'adductor magnus', 'adductor minimus', 'gracilis', 'pectineus']],
  [['groin'], ['inguinal ligament', 'inguinal lymph nodes', 'adductor longus', 'pectineus', 'gracilis']],
  [['armpit', 'armpits', 'underarm', 'axilla'], ['axillary artery', 'axillary vein', 'axillary nerve']],
  [['leg', 'legs', 'leg bones', 'leg bone'], ['femur', 'patella', 'tibia', 'fibula']],
  [['leg muscles', 'leg muscle'], ['leg muscles donor', 'quadriceps femoris', 'hamstrings', 'triceps surae', 'muscle of leg']],
  [['lower leg', 'lower legs'], ['tibia', 'fibula', 'triceps surae', 'muscle of leg', 'muscles of the lower leg donor']],
  [['ankle', 'ankles', 'ankle bone', 'ankle bones', 'anklebone', 'anklebones', 'ankle joint'], ['talus', 'tibia', 'fibula', 'calcaneus']],
  [['foot bones', 'foot bone'], ['foot', 'tarsal bone', 'metatarsal bone', 'phalanx of toe', 'calcaneus', 'talus']],
  [['foot muscles', 'foot muscle'], ['muscle of foot']],
  [['toe', 'toes', 'toe bones', 'toe bone'],
    ['phalanx of toe', 'big toe', 'second toe', 'third toe', 'fourth toe', 'little toe', 'great toe phalanges',
      'second toe phalanges', 'third toe phalanges', 'fourth toe phalanges', 'little toe phalanges']],
  [['big toe'], ['big toe', 'great toe phalanges']],
  [['arch of foot', 'foot arch', 'arch of the foot', 'instep'],
    ['calcaneus', 'talus', 'navicular bone of foot', 'navicular', 'medial cuneiform bone', 'medial cuneiform',
      'first metatarsal bone', 'metatarsal 1']],
  [['sole', 'sole of foot', 'sole of the foot', 'bottom of foot'],
    ['intrinsic muscle of plantar part of foot', 'long plantar ligament', 'plantar tarsal ligament']],
  [['back of knee', 'back of the knee', 'knee pit'], ['popliteus', 'popliteal artery', 'popliteal vein', 'plantaris']],
  [['knee joint'], ['knee joint', 'femur', 'tibia', 'patella', 'medial meniscus', 'lateral meniscus']],
  [['hip'], ['hip bone', 'ilium compact bone', 'ischium compact bone', 'pubis compact bone', 'femur']],
  [['hip joint'], ['hip bone', 'ilium', 'ischium', 'pubis', 'femur']],
  [['hip flexor', 'hip flexors'], ['psoas major', 'iliacus', 'rectus femoris', 'sartorius']],
  [['hip muscles', 'hip muscle'], ['muscles of the hip donor', 'gluteal muscles', 'muscle of pelvic girdle', 'psoas major', 'iliacus']],
  [['sit bone', 'sit bones', 'sitz bone', 'sitz bones'], ['ischium', 'hip bone']],
  [['butt bone', 'butt bones'], ['coccyx', 'sacrum', 'ischium', 'hip bone']],
  [['pubic bone', 'pubic bones', 'pubis'], ['pubis', 'hip bone']],
  [['ilium', 'ischium'], ['hip bone']],
  [['arm', 'arms'], ['upper limbs', 'humerus', 'radius', 'ulna', 'biceps brachii', 'triceps brachii', 'arm']],
  [['arm bones', 'arm bone'], ['humerus', 'radius', 'ulna']],
  [['arm muscles', 'arm muscle'], ['biceps brachii', 'triceps brachii', 'brachialis', 'muscle of forearm']],
  [['elbow', 'elbows', 'elbow joint'], ['humerus', 'radius', 'ulna']],
  [['elbow bone', 'elbow bones'], ['ulna', 'humerus', 'radius']],
  [['forearm bone', 'forearm bones'], ['radius', 'ulna']],
  [['forearm muscle', 'forearm muscles'], ['muscle of forearm']],
  [['wrist', 'wrists'],
    ['wrist', 'scaphoid', 'lunate', 'triquetrum', 'pisiform', 'trapezium', 'trapezoid', 'capitate', 'hamate']],
  [['hand', 'hands', 'hand bone', 'hand bones'],
    ['hand', 'carpal bone', 'metacarpal bone', 'phalanx of finger', 'metacarpal 1', 'metacarpal 2', 'metacarpal 3',
      'metacarpal 4', 'metacarpal 5', 'thumb phalanges', 'index finger phalanges', 'middle finger phalanges',
      'ring finger phalanges', 'little finger phalanges', 'scaphoid', 'lunate']],
  [['hand muscles', 'hand muscle', 'palm muscles'], ['muscle of hand']],
  [['palm', 'palms', 'palm of hand'],
    ['metacarpal bone', 'muscle of hand', 'metacarpal 1', 'metacarpal 2', 'metacarpal 3', 'metacarpal 4', 'metacarpal 5']],
  [['finger', 'fingers', 'finger bone', 'finger bones'],
    ['phalanx of finger', 'thumb', 'index finger', 'middle finger', 'ring finger', 'little finger', 'thumb phalanges',
      'index finger phalanges', 'middle finger phalanges', 'ring finger phalanges', 'little finger phalanges']],
  [['knuckle', 'knuckles'],
    ['metacarpal bone', 'phalanx of finger', 'metacarpal 2', 'metacarpal 3', 'metacarpal 4', 'metacarpal 5',
      'index finger phalanges', 'middle finger phalanges', 'ring finger phalanges', 'little finger phalanges']],
  [['thumb muscle', 'thumb muscles'],
    ['abductor pollicis brevis', 'flexor pollicis brevis', 'opponens pollicis', 'adductor pollicis', 'flexor pollicis longus',
      'extensor pollicis longus', 'extensor pollicis brevis', 'abductor pollicis longus']],
  [['peroneal', 'peroneals', 'peroneal muscles'], ['fibularis longus', 'fibularis brevis', 'peroneus longus', 'peroneus brevis']],
  [['shoulder', 'shoulders'], ['scapula', 'humerus', 'clavicle', 'deltoid', 'rotator cuff']],
  [['shoulder joint'], ['scapula', 'humerus', 'rotator cuff']],
  [['shoulder bones', 'shoulder bone'], ['scapula', 'clavicle', 'humerus']],
  [['back'], ['vertebral column', 'trapezius', 'deep back muscles', 'longissimus', 'iliocostalis']],
  [['back muscles', 'back muscle'],
    ['deep back muscles', 'trapezius', 'rhomboid major', 'rhomboid minor', 'longissimus', 'iliocostalis', 'spinalis']],
  [['upper back'], ['trapezius', 'rhomboid major', 'rhomboid minor', 'set of thoracic vertebrae', 'thoracic vertebra 1', 'deep back muscles']],
  [['lower back', 'low back', 'small of back'],
    ['set of lumbar vertebrae', 'lumbar vertebra 1', 'lumbar vertebra 2', 'lumbar vertebra 3', 'lumbar vertebra 4',
      'lumbar vertebra 5', 'sacrum', 'iliocostalis lumborum', 'deep back muscles']],
  [['rhomboid', 'rhomboids'], ['rhomboid major', 'rhomboid minor']],
  [['disc', 'discs', 'disk', 'disks', 'spinal disc', 'spinal discs', 'spinal disk', 'slipped disc', 'slipped disk',
    'herniated disc', 'herniated disk', 'intervertebral disc', 'intervertebral discs'],
    ['intervertebral disk of cervical vertebra', 'intervertebral disk of thoracic vertebra',
      'intervertebral disk of lumbar vertebra']],
  [['chest bone', 'chest bones'], ['sternum', 'rib', 'ribs']],
  [['neck', 'neck bone', 'neck bones', 'cervical spine'],
    ['set of cervical vertebrae', 'cervical vertebra 1', 'cervical vertebra 2', 'cervical vertebra 3', 'cervical vertebra 4',
      'cervical vertebra 5', 'cervical vertebra 6', 'cervical vertebra 7', 'trachea', 'thyroid gland']],
  [['neck muscle', 'neck muscles'], ['muscle of neck', 'sternocleidomastoid', 'scalene muscle']],
  [['throat'], ['muscle of pharynx', 'larynx', 'laryngeal cartilage', 'esophagus', 'trachea', 'palatine tonsil']],
  [['voice box', 'voicebox', 'larynx'],
    ['laryngeal cartilage', 'thyroid cartilage', 'cricoid cartilage', 'epiglottis', 'intrinsic muscle of larynx', 'vocal ligament']],
  [['vocal cord', 'vocal cords', 'vocal chord', 'vocal chords', 'vocal fold', 'vocal folds'], ['vocal ligament', 'vocalis']],
  [['epiglottis'], ['epiglottic cartilage']],
  [['head'], ['skull', 'brain', 'eyes']],
  [['forehead'], ['frontal bone']],
  [['temple', 'temples'], ['temporal bone', 'sphenoid bone', 'frontal bone', 'parietal bone']],
  [['chin'], ['mandible']],
  [['jaw', 'jaws', 'jaw bones'], ['mandible', 'maxilla']],
  [['tmj', 'jaw joint'], ['mandible', 'temporal bone']],
  [['teeth'], ['tooth', 'tooth row', 'set of upper jaw teeth', 'set of lower jaw teeth']],
  [['front teeth', 'front tooth'], ['incisor tooth']],
  [['roof of mouth', 'roof of the mouth', 'palate'], ['hard palate', 'palatine bone', 'soft palate', 'maxilla']],
  [['eyeball', 'eyeballs'], ['eyeball', 'eye']],
  [['eye muscles', 'eye muscle'],
    ['muscles of eye', 'lateral rectus', 'medial rectus', 'superior rectus', 'inferior rectus', 'superior oblique', 'inferior oblique']],
  [['brainstem', 'brain stem'],
    ['midbrain', 'pons', 'medulla oblongata', 'midbrain tegmentum', 'basilar part of pons', 'pyramidal part of medulla oblongata']],
  [['frontal lobe'], ['frontal lobe', 'superior frontal gyrus', 'middle frontal gyrus', 'inferior frontal gyrus opercular part']],
  [['temporal lobe'], ['temporal lobe', 'superior temporal gyrus', 'middle temporal gyrus', 'inferior temporal gyrus']],
  [['airway', 'airways'], ['larynx', 'trachea', 'left main bronchus', 'right main bronchus']],
  [['breathing muscles'], ['diaphragm', 'intercostal muscle']],
  [['gland', 'glands'],
    ['thyroid gland', 'pituitary gland', 'adrenal gland', 'pancreas', 'major salivary gland', 'mammary gland']],
  [['penis'], ['corpus cavernosum of penis', 'corpus spongiosum of penis', 'glans penis']],
  [['private parts', 'privates', 'genitals', 'genitalia', 'crotch'],
    ['corpus cavernosum of penis', 'corpus spongiosum of penis', 'glans penis', 'testis', 'vagina', 'uterus', 'ovary']],
  [['bones', 'skeleton'], ['skull', 'vertebral column', 'rib cage', 'pelvis', 'humerus', 'femur']],
  [['muscles'],
    ['trapezius', 'deltoid', 'pectoralis major', 'biceps brachii', 'triceps brachii', 'rectus abdominis', 'gluteal muscles', 'quadriceps femoris', 'hamstrings', 'triceps surae']],
  [['nerves'], ['vagus nerve', 'median nerve', 'ulnar nerve', 'radial nerve', 'femoral nerve', 'sciatic nerve', 'optic nerve']],
  [['arteries'], ['aorta', 'common carotid artery', 'pulmonary artery', 'renal artery', 'femoral artery']],
  [['veins'], ['superior vena cava', 'inferior vena cava', 'internal jugular vein', 'pulmonary vein', 'femoral vein']],
];
const regionLists = new Map(everydayRegions.flatMap(([words, labels]) => words.map((word) => [word, labels] as const)));

/** Words that must reach their own structure or nothing. "Biceps" on a model without
 * biceps brachii would otherwise lead with the biceps femoris in the thigh. The male
 * source concept "muscle of face" holds only eye muscles, so it cannot answer for the face. */
const ownStructure: Record<string, string> = {
  biceps: 'biceps brachii', bicep: 'biceps brachii', triceps: 'triceps brachii', tricep: 'triceps brachii', lip: 'lip', lips: 'lip',
  'face muscle': 'muscles of facial expression', 'face muscles': 'muscles of facial expression',
  'facial muscle': 'muscles of facial expression', 'facial muscles': 'muscles of facial expression',
};

const nicknames = new Set([...Object.values(terms).flat(), ...groups.flatMap((g) => [g.name, ...g.aliases])].map((word) => word.toLowerCase()));

/** What to offer when neither model has a structure: labels close to it in the body. */
const neighborsOfMissing: [string[], string[]][] = [
  [['masseter', 'temporalis', 'chewing muscle', 'chewing muscles', 'jaw muscle', 'jaw muscles'], ['mandible', 'temporal bone', 'skull']],
  [['lats', 'lat muscle', 'latissimus dorsi', 'latissimus'], ['trapezius', 'serratus anterior', 'vertebral column', 'deep back muscles']],
  [['face muscle', 'face muscles', 'facial muscles', 'smile muscle'], ['skull', 'mandible']],
  [['scalp'], ['skull', 'hair of head']],
  [['belly button', 'bellybutton', 'navel', 'umbilicus'], ['rectus abdominis', 'small intestine']],
  [['plantar fascia'], ['long plantar ligament', 'muscle of foot', 'calcaneus']],
  [['anus', 'butthole'], ['rectum']],
  [['adenoid', 'adenoids'], ['soft palate', 'nose', 'palatine tonsil']],
  [['wisdom tooth', 'wisdom teeth'], ['molar tooth', 'tooth row', 'mandible']],
  [['alveoli', 'alveolus', 'air sac', 'air sacs'], ['lungs', 'bronchi', 'trachea']],
  [['nostril', 'nostrils'], ['nose', 'hard palate']],
  [['scrotum'], ['testis']],
  [['vulva', 'clitoris', 'labia'], ['labia majora', 'labia minora', 'clitoris', 'vagina', 'uterus']],
];
const missing = new Map(neighborsOfMissing.flatMap(([words, labels]) => words.map((word) => [word, labels] as const)));
export const nearMissing = (word: string) => missing.get(word) ?? [];

export function everyday(word: string) {
  return {
    /** Formal name to search instead. */
    name: Object.hasOwn(everydayNames, word) ? everydayNames[word] : undefined,
    /** Structures that lead the results for a region. */
    labels: regionLists.get(word),
    /** Label that must exist, or the search returns nothing. */
    requires: Object.hasOwn(ownStructure, word) ? ownStructure[word] : undefined,
    /** Already a listed nickname, so a miss means that the model lacks it. */
    nickname: nicknames.has(word),
  };
}

// Correctly spelled terms that a model may lack. Without them, typo tolerance could turn
// "trapezius" into the trapezium, or "pharynx" into the larynx.
const correctTerms = `left right upper lower anterior posterior superior inferior medial lateral proximal distal
abductor adductor flexor extensor pronator supinator levator tensor depressor rotator
trapezius trapezium trapezoid deltoid latissimus rhomboid serratus pectoralis brachii brachialis brachioradialis
coracobrachialis supraspinatus infraspinatus subscapularis teres major minor biceps triceps masseter temporalis
pterygoid buccinator zygomaticus zygomatic orbicularis frontalis platysma sternocleidomastoid scalene digastric
mylohyoid sternohyoid omohyoid splenius semispinalis multifidus erector longissimus iliocostalis abdominis oblique
transversus rectus diaphragm intercostal psoas iliacus iliopsoas piriformis gluteus sartorius gracilis pectineus
semitendinosus semimembranosus femoris vastus gastrocnemius soleus plantaris popliteus tibialis fibularis peroneus peroneal
hallucis pollicis carpal tarsal metacarpal metatarsal phalanx phalanges malleus malleolus incus stapes
ileum ilium jejunum duodenum cecum sigmoid ureter urethra urethral uterus uterine cervix cervical vagina vaginal
ovary testis scrotum epididymis prostate penis clitoris vulva labia perineum perineal peritoneum peritoneal
pharynx larynx tonsil tonsils epiglottis palate palatine palmar plantar uvula adenoid adenoids pituitary pineal
coccyx coccygeal sacrum sacral coracoid coronoid choroid scaphoid sphenoid ethmoid mastoid styloid thyroid parathyroid
parotid carotid cochlea cornea radial radius ulnar ulna humerus humeral femur femoral facial fascia fascial
axillary maxillary mandible mandibular median sciatic vagus phrenic trochlear trigeminal abducens accessory
azygos saphenous popliteal cephalic basilic jugular celiac splenic hepatic gastric renal pelvic pelvis
cerebrum cerebral cerebellum cerebellar thalamus hypothalamus hippocampus amygdala putamen pons medulla
alveoli alveolus bronchus bronchi bronchiole meniscus labrum bursa tendon ligament cartilage nipple areola umbilicus
appendix gallbladder navicular cuboid cuneiform calcaneus talus patella fibula tibia clavicle scapula sternum
nose neck nail hair skin node bone hand foot head capitate capitulum hamate lunate pisiform triquetrum acromion olecranon trochanter condyle epicondyle`;

/** Every single word the vocabulary knows. Typo tolerance never alters one of these. */
export const knownWords: string[] = [...new Set([
  correctTerms,
  ...Object.entries(terms).flatMap(([name, aliases]) => [name, ...aliases]),
  ...groups.flatMap((g) => [g.name, ...g.aliases, ...g.members]),
  ...Object.keys(everydayNames),
  ...Object.values(everydayNames),
  ...everydayRegions.flat(2),
].join(' ').toLowerCase().split(/[^a-z]+/).filter((word) => word.length > 2 && word !== 'hard'))];
