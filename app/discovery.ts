import { canonicalPart, distinctMaleSurfaces } from './male-duplicates.ts';
import { correctMaleLaterality } from './male-laterality.ts';
import { commonGroups, everyday, familiar, groupTerms, knownWords, nearMissing } from './common-names.ts';
import { isGuide } from './guides.ts';
import { provenanceOf, nativeExclusions, missingVesselSource, type Atlas, type Concept, type Part } from './anatomy.ts';
import { fittedBounds } from './female-fit.ts';
import { lineaAlbaBounds, lineaAlbaId } from './male-abdomen-fit.ts';
import { aortaBounds } from './male-aorta-fit.ts';
import { pelvicVeinBounds } from './male-pelvic-fit.ts';
import { resolveGroup } from './dissection.ts';

// These are view-level corrections. Keep the original files, identifiers, geometry,
// and source names intact so a selection can always be traced to its dataset.
const prepared = new WeakMap<Atlas, Atlas>();

// Upper-to-lower order checked against the female HRA source and released surfaces.
// T6 is stored after T8 in the source manifest. These groups preserve source IDs.
const femaleCordRegions = [
  ['cervical', 'Cervical spinal cord', [353, 354, 355, 356, 357, 358, 359, 360]],
  ['thoracic', 'Thoracic spinal cord', [361, 362, 363, 364, 365, 368, 366, 367, 369, 370, 371, 372]],
  ['lumbar', 'Lumbar spinal cord', [373, 374, 375, 376, 377]],
  ['sacral', 'Sacral spinal cord (S1–S4)', [378, 379, 380, 381]],
] as const;
const femaleCordGroups: Concept[] = femaleCordRegions.map(([region, name, numbers]) => ({
  id: `REGION:female-${region}-spinal-cord`,
  name,
  elements: numbers.map(n => `HRAF0${n}`),
}));
const femaleCordRegionIds = new Set(femaleCordGroups.map(c => c.id));
const femaleCordLevels = new Map(femaleCordRegions.flatMap(([region, , numbers]) =>
  numbers.map((number, i): [string, string] => [region[0] + (i + 1), `HRAF0${number}`]),
));


/** Expand source concepts or individual mesh IDs, preserving order and avoiding
 * duplicates. Never introduce a part from a different reference body. */
function selection(atlas: Atlas) {
  const ids = new Set(atlas.parts.map((p) => p.id));
  const groups = new Map(atlas.concepts.map((c) => [c.id, c.elements]));
  return (...keys: string[]) =>
    [...new Set(keys.flatMap((k) => groups.get(k) ?? [k]))].filter((id) => ids.has(id));
}

// The BP3D "heart" concept omits the *shared* ventricular wall (FJ2428).
// There are no separate right/left wall meshes. Never assign it to one chamber.
const maleHeart = ['FMA7088', 'FJ2428', 'FIT:interventricular-septum'];
const maleGreatVessels = [
  'FMA3736',
  'FMA3768',
  'FMA4720',
  'FJ3441',
  'FMA8612', // ascending aorta, arch, SVC, upper IVC, pulmonary trunk
  'FJ2924',
  'FJ3019', // proximal left and right pulmonary arteries
  'FJ2925',
  'FJ2933',
  'FJ2944',
  'FJ2950',
  'FJ2955',
  'FJ3020',
  'FJ3040', // pulmonary venous roots
];
const femaleHeart = [
  'FIT:brachiocephalic-veins',
  'HRA:heart',
  'HRA:cardiac_vein',
  'HRA:superior_vena_cava',
  'HRAF0715',
  'HRA:pulmonary_vein',
  'HRA:pulmonary_artery',
  'HRA:ascending_aorta',
  'HRA:aortic_arch',
  // Coronary arteries and branches. HRA:arteries_of_heart also includes the neck
  // branches and the abdominal aorta, which would distort a heart close-up.
  'HRAF0717',
  'HRAF0718',
  'HRAF0719',
  'HRAF0720',
  'HRAF0721',
  'HRAF0722',
  'HRAF0723',
  'HRAF0724',
  'HRAF0725',
];
const maleAbdomen = [
  'FMA7148',
  'FMA7197',
  'FJ1858',
  'FMA7202',
  'FMA9704',
  'FMA9706',
  'FMA14539',
  'FMA14668',
  'FMA7198',
  'FMA7196',
  'FMA7203',
  'FMA9604',
  'FMA7200',
  'FMA7201',
  'FMA14541',
  'FMA14542',
];
const malePelvis = ['FMA19386', 'FMA19234', 'FMA16580', 'FMA15900', 'FMA14544', 'FMA9600', 'FMA19667'];

// Third, fourth and lateral ventricles, plus the interventricular foramen,
// belong to the cerebral ventricular system. The source classed them as cardiac.
// https://www.ncbi.nlm.nih.gov/books/NBK532932/
const cerebral = new Set(['FJ1730', 'FJ1731', 'FJ1752', 'FJ1767', 'FJ1814']);

// Laryngeal and nasal cartilages belong to the respiratory system (consistent with Epiglottis).
const respiratoryCartilages = new Set([
  'FJ2554', // Right major alar cartilage
  'FJ2555', // Left major alar cartilage
  'FJ2769', // Cricoid cartilage
  'FJ2773', // Left cuneiform cartilage
  'FJ2795', // Right cuneiform cartilage
  'FJ2775', // Left arytenoid cartilage
  'FJ2792', // Right arytenoid cartilage
  'FJ2776', // Left corniculate cartilage
  'FJ2793', // Right corniculate cartilage
  'FJ2808', // Thyroid cartilage
]);

// Unify peritoneal folds (mesenteries, mesocolon, omenta) into connective tissue,
// consistent with serous membranes (pleura, pericardium) and ZA abdominal omenta.
const peritonealFolds = new Set([
  'FJ3396', // Mesentery of small intestine
  'FJ3397', // Mesoappendix
  'FJ3398', // Transverse mesocolon
  'ZA:abd-greater-omentum',
  'ZA:abd-lesser-omentum',
  'ZA:abd-mesocolon',
]);

export function prepareAtlas(atlas: Atlas): Atlas {
  if (atlas.version.includes('BoneHub')) return atlas;
  const cached = prepared.get(atlas);
  if (cached) return cached;
  const sourceAtlas = atlas;
  if (atlas.sex === 'male') atlas = distinctMaleSurfaces(correctMaleLaterality(atlas));
  const pick = selection(atlas);
  let parts = atlas.parts;
  const replacements = new Map<string, string[]>();
  const replace = (ids: string[], keys: string[]) => {
    const elements = pick(...keys);
    if (elements.length) for (const id of ids) replacements.set(id, elements);
  };
  if (atlas.sex === 'female') {
    parts = fittedBounds(parts);
    // The HRA right-side group also lists six left-sided deep brain structures.
    // Use the individual labels and keep both source IDs and meshes unchanged.
    const left = atlas.concepts.find(c => c.id === 'HRA:brain_hemisphere_L');
    const right = atlas.concepts.find(c => c.id === 'HRA:brain_hemisphere_R');
    if (left && right) {
      const misplaced = new Set(parts.filter(p => p.system === 'brain' && p.name.endsWith('(left)') &&
        right.elements.includes(p.id)).map(p => p.id));
      if (misplaced.size) {
        replacements.set(left.id, [...new Set([...left.elements, ...misplaced])]);
        replacements.set(right.id, right.elements.filter(id => !misplaced.has(id)));
      }
    }
    // The HRA has separate labels for the manubrium, pubis and ischium.
    // https://openstax.org/books/anatomy-and-physiology/pages/8-3-the-pelvic-girdle-and-pelvis
    replace(['HRA:sternum'], ['HRA:sternum', 'HRA:manubrium']);
    replace(['HRA:pelvis'], ['HRA:pelvis', 'HRA:pubis', 'HRA:ischium']);
    replace(['HRA:aorta'], ['HRA:ascending_aorta', 'HRA:aortic_arch', 'HRA:descending_aorta']);
    replace(
      ['HRA:cardiac_chamber'],
      ['HRA:right_cardiac_atrium', 'HRA:right_ventricle', 'HRA:left_cardiac_atrium', 'HRA:left_ventricle'],
    );
  } else {
    parts = parts.map((p): Part => {
      if (p.id === lineaAlbaId) return lineaAlbaBounds(p);
      const aorta = aortaBounds(p);
      if (aorta !== p) return aorta;
      const pelvic = pelvicVeinBounds(p);
      if (pelvic !== p) return pelvic;
      // These meshes are solid liver segments, despite the venous-sounding
      // names. Keep the vascular trees in their own circulation layers.
      if (/^hepatovenous segment /i.test(p.name)) return { ...p, system: 'digestive' };
      // Source system tags group some structures by neighboring organ instead of tissue.
      if (p.id === 'FJ1438' || p.id === 'FJ1438M') return { ...p, system: 'muscular' };
      if (p.id === 'FJ1471' || p.id === 'FJ1471M' || p.id === 'FJ1560') return { ...p, system: 'connective' };
      if (p.id === 'FJ3265' || p.id === 'FJ3371' || p.id === 'FJ3263' || p.id === 'FJ3369')
        return { ...p, system: 'skeletal' };
      if (p.id === 'FJ1252' || p.id === 'FJ1253') return { ...p, system: 'digestive' };
      if (p.id === 'FJ1755' || p.id === 'FJ1803') return { ...p, system: 'nervous' };
      if (cerebral.has(p.id)) return { ...p, system: 'nervous' };
      if (respiratoryCartilages.has(p.id)) return { ...p, system: 'respiratory' };
      if (peritonealFolds.has(p.id)) return { ...p, system: 'connective' };
      if (/\btooth$/i.test(p.name)) return { ...p, system: 'digestive' };
      if (/papillary muscle of (left|right) ventricle$/i.test(p.name)) return { ...p, system: 'cardiac' };
      if (/(levator scapulae|subscapularis)$/i.test(p.name)) return { ...p, system: 'muscular' };
      if (/(pharyngeal constrictor|palatopharyngeus|salpingopharyngeus|stylopharyngeus)$/i.test(p.name))
        return { ...p, system: 'muscular' };
      if (/(fibularis (longus|brevis|tertius)|tibialis (anterior|posterior))$/i.test(p.name))
        return { ...p, system: 'muscular' };
      if (/iliotibial tract$/i.test(p.name)) return { ...p, system: 'connective' };
      return p;
    });
    // https://anatomy.ttuhscep.edu/cardiovascular_system/heart.html
    // FMA7235 includes two aortic cusps. FMA7241 selects exactly the two
    // mitral leaflets. The atrial cavities and walls also have discrete IDs.
    // Keep the original branches and add the matching HRA surface segments.
    // Study packs omit the fitted chunk and therefore retain the native IDs only.
    const surface = (first: number, last: number) =>
      Array.from({ length: last - first + 1 }, (_, i) => 'FIT:lung-' + String(first + i).padStart(2, '0'));
    for (const [key, start, end] of [
      ['FMA7310', 0, 12],
      ['FMA7309', 13, 26],
      ['FMA7370', 1, 6],
      ['FMA7371', 7, 12],
      ['FMA7383', 14, 16],
      ['FMA7337', 17, 22],
      ['FMA7333', 23, 26],
    ] as const)
      replace([key], [key, ...surface(start, end)]);
    replace(['FMA7197'], ['FMA7197', 'FJ1858']);
    replace(['FMA7235'], ['FMA7241']);
    replace(['FMA7096'], ['FJ2439', 'FJ2424']);
    replace(['FMA7097'], ['FJ2438', 'FJ2425']);
    replace(['FMA7088'], maleHeart);
    replace(['FMA50801'], ['FMA50801', 'FJ1752']);

    // The source's broad vascular hierarchy reaches the brain and extremities
    // from the superior mediastinum. Pick representative contents, never the
    // whole downstream arterial tree. These are not meshes of cavity boundaries.
    // https://anatomy.ttuhscep.edu/cardiovascular_system/thorax_wall_ans.html
    const superior = ['FMA3768', 'FJ3417', 'FJ3482', 'FJ3583', 'FMA4720', 'FMA9607'];
    const middle = [...maleHeart, 'FMA3736', 'FMA8612', 'FJ2924', 'FJ3019'];
    const posterior = ['FJ1931', 'FJ3416', 'FJ3434', 'FIT:thoracic-duct'];
    const inferior = [...middle, ...posterior, 'FMA9607'];
    const mediastinum = [...superior, ...inferior];
    replace(['FMA9826', 'FMA79273'], mediastinum);
    replace(['FMA9827', 'FMA79274'], superior);
    replace(['FMA9828', 'FMA79275'], inferior);
    replace(['FMA9839', 'FMA79278'], middle);
    replace(['FMA9840', 'FMA79277'], posterior);
    const contents = [
      'FIT:lungs',
      ...mediastinum,
      'FMA7309',
      'FMA7310',
      'FMA7394',
      'FMA7395',
      'FMA7396',
      'FMA7131',
    ];
    replace(['FMA79269', 'FMA85008'], contents);
    replace(['FMA9576'], [...contents, 'FMA7480', 'FMA9140', 'FMA13295']);
    // Source region labels otherwise return a few wall structures and omit
    // most relevant viscera. Provide the same sampled contents as the presets.
    replace(['FMA9577'], maleAbdomen);
    replace(['FMA9578'], malePelvis);
  }
  const concepts = atlas.concepts.filter(c => !femaleCordRegionIds.has(c.id)).map((c) => {
    let elements = replacements.get(c.id) ?? c.elements;
    // BP3D puts two abdominal meshes, below the lung bases by the right
    // kidney, in the right upper lobe tree. Omit them from lung selections.
    if (
      atlas.sex !== 'female' &&
      /lung|pulmonary|pulmopleural|thorax|bronchopulmonary|respiratory/.test(c.name)
    ) {
      elements = elements.filter((id) => id !== 'FJ2041' && id !== 'FJ2044');
    }
    return elements === c.elements || !elements.length ? c : { ...c, elements };
  });
  if (atlas.sex === 'female') {
    const cord = concepts.find(c => c.id === 'HRA:spinal_cord');
    if (cord) {
      const members = new Set(cord.elements);
      const ordered = femaleCordGroups.flatMap(c => c.elements).filter(id => members.has(id));
      if (ordered.length === cord.elements.length) {
        concepts[concepts.indexOf(cord)] = { ...cord, elements: ordered };
      }
      const available = new Set(parts.map(p => p.id));
      for (const group of femaleCordGroups) {
        if (group.elements.every(id => members.has(id) && available.has(id))) concepts.push(group);
      }
    }
  }
  const result = { ...atlas, parts, concepts };
  prepared.set(sourceAtlas, result);
  prepared.set(result, result);
  return result;
}

export interface Region {
  id: string;
  title: string;
  description: string;
  elements: string[];
  focus?: string[];
}

/** Deliberately small, readable teaching views. Fitted parts retain their source IDs. */
export function getRegions(raw: Atlas, _language: 'en' = 'en'): Region[] {
  const atlas = prepareAtlas(raw);
  const pick = selection(atlas);
  const female = atlas.sex === 'female';
  const heart = female ? pick(...femaleHeart) : pick(...maleHeart, ...maleGreatVessels);
  const thorax = female
    ? pick(
        ...heart,
        'HRA:lungs',
        'HRA:thymus',
        'FIT:diaphragm',
        'FIT:esophagus',
        'HRA:tracheobronchial_tree',
        'HRA:sternum',
        ...atlas.parts.filter((p) => /^Thoracic vertebra \d+$/.test(p.name)).map((p) => p.id),
      )
    : pick(
        ...heart,
        'FIT:ligamentum-arteriosum', 'FIT:thoracic-duct', 'FIT:cisterna-chyli',
        'FJ1931', 'FJ3416', 'FJ3485', 'FJ3486',
        'FMA9607',
        'FMA7309',
        'FMA7310',
        'FMA7394',
        'FMA7395',
        'FMA7396',
        'FMA7485',
        'FMA9140',
        'FMA13295',
        'FMA7131',
      );
  const brain = female ? pick('HRA:brain', 'HRA:eyes') : pick('FMA50801', 'FMA54449', 'FMA54450', 'FMA13889');
  const abdomen = female
    ? pick(
        'HRA:liver',
        'FIT:stomach',
        'FIT:adrenals',
        'HRA:renal_pelvis_ureter',
        'HRA:common_bile_duct',
        'HRA:cystic_duct',
        'HRA:common_hepatic_duct',
        'HRA:left_hepatic_duct',
        'HRA:right_hepatic_duct',
        'HRA:gallbladder',
        'HRA:pancreas',
        'HRA:spleen',
        'HRA:kidney',
        'HRA:small_intestine',
        'HRA:colon',
        'HRA:renal_artery',
        'HRA:renal_vein',
      )
    : pick(...maleAbdomen);
  const pelvis = female
    ? pick(
        'HRA:pelvis',
        'HRA:urinary_bladder',
        'HRA:rectum',
        'HRA:uterus',
        'HRA:ovary',
        'HRA:fallopian_tube',
        'HRA:cervix',
        'HRA:vagina',
      )
    : pick(...malePelvis);
  const parts = new Map(atlas.parts.map((p) => [p.id, p]));
  const bone = (id: string) => parts.get(id)?.system === 'skeletal';
  const arm = female ? pick('BH:arm-right') : pick('FMA7185').filter(bone);
  const leg = female ? pick('HRA:lower_limb_R', 'BH:foot-right') : pick('FMA7187').filter(bone);
  // Keep these source-specific views out of female, native-only and lesson catalogs.
  const peripheral: Region[] = [];
  if (!female && parts.has('BP43:FJ3927')) {
    const nerve = (n: number) => 'BP43:FJ' + n;
    const add = (id: string, title: string, description: string, keys: number[], landmarks: string[]) => {
      const focus = pick(...keys.map(nerve));
      if (focus.length) peripheral.push({id, title, description, elements: pick(...focus, ...landmarks), focus});
    };
    const cranial = [3968,4033,3927,3891,3932,3894];
    add('cranial-nerve-trunks','Cranial nerves III, VI and VIII',
      'Compare the paired nerves at the brainstem and follow their courses toward the orbits and ears.',
      cranial, ['FJ1770','FJ1817','FJ1775','FJ1822','FJ1769','FJ1831','FJ1304','FJ1355','FJ1772','FJ1819']);
    const keys = atlas.parts.filter(p => p.id.startsWith('BP43:')).map(p => Number(p.id.slice(7)));
    add('facial-sensation','Face and jaw nerves',
      'Inspect maxillary and mandibular branches alongside the jaws and tongue.',
      keys.filter(n => n < 4100 && !cranial.includes(n)), ['FJ3269','FJ3375','FJ3289','FJ2761','FJ1312','FJ1363']);
    add('cervical-nerves','Left cervical and shoulder nerves',
      'Find C1 through C8, the ansa cervicalis and branches to the shoulder.',
      keys.filter(n => n > 4158 && (n < 4281 || n === 4289)),
      ['FJ3176','FJ3177','FJ3161','FJ3164','FJ3167','FJ3170','FJ3172','FJ3158','FJ3237','FJ3279','FJ2772']);
    add('hand-nerves','Left forearm and hand nerves',
      'Inspect the proximal anterior interosseous segment and selected palmar digital branches.',
      [4158,4281,4284,4285,4286],
      ['FJ3277','FJ3286','FJ1503M','FJ1498M','FJ3240','FJ3243','FJ3246','FJ3249',
        'FJ3183','FJ3186','FJ3187','FJ3188','FJ3291','FJ3296','FJ3299','FJ3313','FJ3316','FJ3317','FJ3318']);
    const addRight = (id: string, title: string, description: string, keys: string[], landmarks: string[]) => {
      const focus = pick(...keys.map(k => 'ZA:nerve-' + k + '-r'));
      if (focus.length) peripheral.push({id, title, description, elements: pick(...focus, ...landmarks), focus});
    };
    addRight('right-shoulder-nerves', 'Right shoulder nerves',
      'Trace the pectoral, subscapular, scapular and thoracodorsal branches near the brachial plexus.',
      ['superior-subscapular','inferior-subscapular','thoracodorsal','dorsal-scapular','subclavian','medial-pectoral','lateral-pectoral'],
      ['ZA:nerve-brachial-plexus-r','FJ3362','FJ3384','FJ3368','FJ1456','FJ1504']);
    addRight('right-hand-nerves', 'Right forearm and hand nerves',
      'Inspect the anterior interosseous nerve and median nerve branches to the thumb, index, middle and ring fingers.',
      ['ain','digital-thumb','digital-index','digital-middle','digital-ring'],
      ['ZA:nerve-median-r','FJ3349','FJ3391','FJ1503','FJ1498','FJ3350','FJ3352','FJ3354','FJ3356',
       'FJ3193','FJ3196','FJ3197','FJ3198','FJ3292','FJ3303','FJ3306','FJ3322','FJ3325','FJ3326','FJ3327']);
  }
  return [
    {
      id: 'thorax',
      title: 'Thorax',
      elements: thorax,
      description: female ? 'Heart, lungs, airways, esophagus, thymus and diaphragm.' : 'Heart, lungs, thoracic duct and other mediastinal structures.',
    },
    {
      id: 'lungs',
      title: 'Lungs and airways',
      elements: female
        ? pick('HRA:lungs', 'HRA:tracheobronchial_tree')
        : pick('FMA7309', 'FMA7310', 'FMA7394', 'FMA7395', 'FMA7396'),
      description: female
        ? 'Move either lung as an organ or separate its segments with Part.'
        : parts.has('FIT:lung-00')
          ? 'Fitted male lung surfaces with the original bronchi and vessels.'
          : 'Original airways and vessels. Choose default layers for the lung surfaces.',
    },
    {
      id: 'stomach',
      title: 'Stomach and pancreas',
      elements: female
        ? pick('FIT:stomach', 'HRA:duodenum', 'HRA:pancreas', 'HRA:spleen')
        : pick('FMA7148', 'FMA7206', 'FMA7198', 'FMA7196'),
      description: 'Move the stomach to see the pancreas, duodenum and spleen.',
    },
    {
      id: 'neck',
      title: parts.has('FIT:thyroid-' + atlas.sex) ? 'Thyroid and airway' : 'Larynx and airway',
      elements: female
        ? pick('FIT:thyroid-female', 'HRA:larynx', 'HRA:trachea')
        : pick('FIT:thyroid-male', 'FMA55099', 'FJ2769', 'FMA55130', 'FMA7394'),
      description: parts.has('FIT:thyroid-' + atlas.sex)
        ? 'Compare the fitted thyroid gland with the laryngeal cartilages and trachea.'
        : 'Inspect the larynx and trachea. Choose default layers for the thyroid gland.',
    },
    {
      id: 'heart',
      title: 'Heart',
      elements: heart,
      description: 'Heart chambers, valves and great vessels.',
    },
    {
      id: 'brain',
      title: 'Brain',
      elements: brain,
      description: 'Brain regions with the eyes as landmarks.',
    },
    {
      id: 'abdomen',
      title: 'Abdomen',
      elements: abdomen,
      description: 'Stomach, liver, pancreas, bowel, kidneys and adrenal glands.',
    },
    {
      id: 'pelvis',
      title: 'Pelvis',
      elements: pelvis,
      description: female
        ? 'Pelvic bones, bladder, rectum, uterus and ovaries.'
        : 'Pelvic bones, bladder, rectum and prostate.',
    },
    {
      id: 'back',
      title: 'Deep back and spine',
      description: female
        ? 'Paired CT muscle groups alongside the spine. Individual muscles are not segmented.'
        : 'Inspect the long muscles on each side of the spine.',
      elements: pick(
        ...atlas.parts
          .filter(
            (p) =>
              (p.system === 'skeletal' && /vertebra|^sacrum$/i.test(p.name) && !/disk|disc/i.test(p.name)) ||
              p.id.startsWith('FIT:deep-back-') ||
              /iliocostalis|longissimus|spinalis thoracis/i.test(p.name),
          )
          .map((p) => p.id),
      ),
    },
    {
      id: 'upper-limb',
      title: 'Upper limb',
      elements: arm,
      description: 'Bones of the right shoulder, arm, forearm and hand.',
    },
    {
      id: 'lower-limb',
      title: 'Lower limb',
      elements: leg,
      description: female
        ? 'Right hip to foot, including registered CT foot bones.'
        : 'Bones from the right hip to the toes.',
    },
    ...peripheral,
  ].filter((region) => region.elements.length);
}

// Keep names in the source record unchanged. The display and search layers
// reconcile common differences in laterality, terminology and US spelling.
const preferred = new Map(
  Object.entries({
    'left lungs (left)': 'Left lung',
    'lungs (right)': 'Right lung',
    'left cardiac atrium': 'Left atrium',
    'right cardiac atrium': 'Right atrium',
    'ginviva of upper jaw': 'Gingiva of upper jaw',
    'epiglotic cartilage': 'Epiglottic cartilage',
    // The HRA crosswalk labels this node UBERON:0010397, an efferent vessel.
    'efferent lymph node': 'Efferent lymphatic vessel',
    // In the HRA eye group these sleeves run from each globe toward
    // the chiasm. The source labels alone suggest the entire cranial dura.
    'dura mater right': 'Right optic nerve sheath',
    'dura mater left': 'Left optic nerve sheath',
    'upper lobe of right lung': 'Right upper lobe of lung',
    'lower lobe of right lung': 'Right lower lobe of lung',
    'middle lobe of lung': 'Right middle lobe of lung',
    'upper lobe of left lung': 'Left upper lobe of lung',
    'lower lobe of left lung': 'Left lower lobe of lung',
    'arch of aorta': 'Aortic arch',
    'anterior interventricular branch of left coronary artery': 'Left anterior descending artery',
    'circumflex branch of left coronary artery': 'Left circumflex artery',
    'cardiac chamber': 'Heart chambers',
    valve: 'Heart valves',
    colon: 'Large intestine',
    'kidney calyx (left)': 'Left renal calyx',
    'vermiform appendix': 'Appendix',
    caecum: 'Cecum',
    'inferior vena cava a': 'Inferior vena cava (upper segment)',
    'inferior vena cava b': 'Inferior vena cava (lower segment)',
    'descending aorta a': 'Descending aorta (upper segment)',
    'descending aorta b': 'Descending aorta (lower segment)',
  }),
);
// Saved structures keep the name they had when they were bookmarked. These groups
// were once titled with everyday words.
for (const [once, name] of [
  ['biceps', 'biceps brachii'],
  ['triceps', 'triceps brachii'],
  ['pecs', 'pectoralis major'],
  ['delts', 'deltoid'],
  ['traps', 'trapezius'],
  ['quadriceps', 'quadriceps femoris'],
  ['calf muscles', 'triceps surae'],
]) {
  preferred.set(once, name.charAt(0).toUpperCase() + name.slice(1));
  preferred.set('left ' + once, 'Left ' + name);
  preferred.set('right ' + once, 'Right ' + name);
}

function englishName(name: string): string {
  const original = name.trim();
  const key = original.toLowerCase();
  const fixed = preferred.get(key);
  if (fixed) return fixed;
  const side = /^(.*) \((left|right)\)$/.exec(key);
  if (side) {
    const label = side[2] === 'left' ? 'Left' : 'Right';
    const base = side[1]
      .replace(/^lung (upper|middle|lower) lobe$/, '$1 lobe of lung')
      .replace(/^pulmonary vein (superior|inferior)$/, '$1 pulmonary vein');
    return label + ' ' + base;
  }
  return original.charAt(0).toUpperCase() + original.slice(1).replace(/oesophag/g, 'esophag');
}

export function displayName(name: string, _language: 'en' = 'en'): string {
  const result = englishName(name);
  const key = name.toLowerCase().trim();
  if (key.endsWith('mediastinum')) return result + ' (selected structures)';
  if (key === 'peritoneum' || key === 'visceral peritoneum') {
    return result + ' (selected mesenteries)';
  }
  return result;
}

// Aliases expand a specific known structure, never a query substring. In
// particular, "RA" must not rewrite "radius", nor should "ilium" match "ileum".
// https://training.seer.cancer.gov/abstracting/additional/abbreviations/all.html
// https://openstax.org/books/anatomy-and-physiology-2e/pages/19-1-heart-anatomy
const synonyms = new Map<string, string[]>(
  Object.entries({
    'inferior vena cava': ['IVC'],
    'superior vena cava': ['SVC'],
    'right atrium': ['RA', 'right cardiac atrium'],
    'left atrium': ['LA', 'left cardiac atrium'],
    'right ventricle': ['RV', 'right cardiac ventricle'],
    'left ventricle': ['LV', 'left cardiac ventricle'],
    'mitral valve': ['MV', 'bicuspid valve', 'left atrioventricular valve', 'left AV valve'],
    'tricuspid valve': ['TV', 'right atrioventricular valve', 'right AV valve'],
    'pulmonary valve': ['pulmonic valve', 'pulmonary semilunar valve'],
    'aortic valve': ['aortic semilunar valve'],
    'right coronary artery': ['RCA'],
    'left coronary artery': ['LCA'],
    'left anterior descending artery': ['LAD', 'LAD artery', 'anterior interventricular artery'],
    'left circumflex artery': ['LCx', 'circumflex branch of left coronary artery'],
    'aortic arch': ['arch of aorta', 'arch of the aorta'],
    'pulmonary trunk': ['main pulmonary artery', 'MPA'],
    'pulmonary artery': ['pulmonary arteries'],
    'pulmonary vein': ['pulmonary veins'],
    'right pulmonary artery': ['RPA'],
    'left pulmonary artery': ['LPA'],
    'right superior pulmonary vein': ['RSPV'],
    'right inferior pulmonary vein': ['RIPV'],
    'left superior pulmonary vein': ['LSPV'],
    'left inferior pulmonary vein': ['LIPV'],
    'internal jugular vein': ['IJV'],
    'common carotid artery': ['CCA'],
    'internal carotid artery': ['ICA'],
    'hepatic portal vein': ['portal vein'],
    'interventricular septum': ['IVS', 'ventricular septum'],
    heart: ['cardiac', 'human heart'],
    trachea: ['windpipe'],
    'buccal mucosa': ['inner cheek', 'cheek lining'],
    'frenulum of lip': ['labial frenulum', 'labial frenum', 'lip frenulum'],
    'frenulum of upper lip': ['upper labial frenulum', 'upper labial frenum', 'upper lip frenulum'],
    'frenulum of lower lip': ['lower labial frenulum', 'lower labial frenum', 'lower lip frenulum'],
    gingiva: ['gums'],
    'gingiva of upper jaw': ['upper gums'],
    'gingiva of lower jaw': ['lower gums'],
    'set of upper jaw teeth': ['upper teeth'],
    'set of lower jaw teeth': ['lower teeth'],
    larynx: ['voice box'],
    esophagus: ['food pipe', 'oesophagus'],
    'right main bronchus': ['right mainstem bronchus', 'right primary bronchus'],
    'left main bronchus': ['left mainstem bronchus', 'left primary bronchus'],
    'right upper lobe of lung': ['RUL', 'upper lobe of right lung'],
    'right middle lobe of lung': ['RML', 'middle lobe of right lung'],
    'right lower lobe of lung': ['RLL', 'lower lobe of right lung'],
    'left upper lobe of lung': ['LUL', 'upper lobe of left lung'],
    'left lower lobe of lung': ['LLL', 'lower lobe of left lung'],
    thorax: ['chest'],
    'rib cage': ['thoracic cage', 'ribcage'],
    rib: ['ribs'],
    eye: ['eyes'],
    foot: ['feet'],
    knee: ['knees'],
    sternum: ['breastbone', 'breast bone'],
    'vertebral column': ['spine', 'backbone', 'spinal column'],
    brainstem: ['brain stem'],
    'pituitary gland': ['hypophysis'],
    'cerebral hemisphere': ['brain hemisphere'],
    'interventricular foramen': ['foramen of Monro'],
    'urinary bladder': ['bladder'],
    kidney: ['kidneys', 'renal'],
    'adrenal gland': ['suprarenal gland', 'adrenals'],
    'large intestine': ['large bowel', 'colon'],
    'upper limbs': ['upper limb', 'upper extremity'],
    'small intestine': ['small bowel'],
    gallbladder: ['gall bladder'],
    appendix: ['vermiform appendix'],
    cecum: ['caecum'],
    ovary: ['ovaries'],
    uterus: ['womb'],
    'fallopian tube': ['uterine tube', 'uterine tubes', 'fallopian tubes', 'oviduct'],
    prostate: ['prostate gland'],
    testis: ['testicle', 'testicles', 'testes'],
    'mammary gland': ['breast', 'breasts'],
    'suspensory ligaments': ["Cooper's ligaments", 'Coopers ligaments'],
    clavicle: ['collarbone', 'collar bone'],
    scapula: ['shoulder blade'],
    humerus: ['upper arm bone'],
    mandible: ['lower jaw', 'jawbone'],
    'zygomatic bone': ['cheekbone', 'cheek bone', 'cheekbones', 'cheek bones'],
    maxilla: ['upper jaw'],
    coccyx: ['tailbone'],
    pelvis: ['pelvic bones'],
    'hip bone': ['hip', 'coxal bone'],
    atlas: ['C1', 'cervical vertebra 1', 'first cervical vertebra'],
    axis: ['C2', 'cervical vertebra 2', 'second cervical vertebra'],
    'cervical vertebra 1': ['atlas', 'first cervical vertebra'],
    'cervical vertebra 2': ['axis', 'second cervical vertebra'],
    lungs: ['lung'],
    'deep back muscles': ['paraspinal muscles', 'autochthonous back muscles', 'intrinsic back muscles'],
    'sinoatrial node': ['SA node', 'sinus node'],
    'atrioventricular node': ['AV node'],
    'cardiac conduction nodes': ['conduction system','heart conduction','SA and AV nodes'],
    'pericardial sinuses': ['pericardial sinus'],
    'mammary gland locations': ['male breast', 'breast', 'mammary gland'],
    'recurrent laryngeal nerves': ['RLN','recurrent laryngeal nerve'],
    'optic nerve': ['CN II', 'CN 2', 'second cranial nerve'],
    'optic nerve sheath': ['optic nerve dura', 'optic nerve dural sheath', 'dural sheath'],
    'oculomotor nerve': ['CN III','CN 3','third cranial nerve'],
    'trochlear nerve': ['CN IV', 'CN 4', 'fourth cranial nerve'],
    'trigeminal nerve v': ['CN V', 'CN 5', 'fifth cranial nerve', 'trigeminal nerve'],
    'ophthalmic nerve': ['V1', 'ophthalmic division'],
    'abducens nerve': ['CN VI','CN 6','sixth cranial nerve'],
    'facial nerve vii': ['CN VII', 'CN 7', 'seventh cranial nerve', 'facial nerve'],
    'vestibulocochlear nerve': ['CN VIII','CN 8','eighth cranial nerve'],
    'glossopharyngeal nerve ix': ['CN IX', 'CN 9', 'ninth cranial nerve', 'glossopharyngeal nerve'],
    'vagus nerve': ['CN X', 'CN 10', 'tenth cranial nerve'],
    'accessory nerve xi': ['CN XI', 'CN 11', 'eleventh cranial nerve', 'spinal accessory nerve', 'accessory nerve'],
    'hypoglossal nerve xii': ['CN XII', 'CN 12', 'twelfth cranial nerve', 'hypoglossal nerve'],
    'maxillary nerve': ['V2','maxillary division'],
    'mandibular nerve': ['V3','mandibular division'],
    'superior subscapular nerve': ['upper subscapular nerve'],
    'inferior subscapular nerve': ['lower subscapular nerve'],
    'subclavian nerve': ['nerve to subclavius'],
    'anterior interosseous nerve': ['AIN'],
    'phrenic nerves': ['phrenic nerve'],
    'thoracic duct': ['left lymphatic duct', 'ductus thoracicus'],
    'cisterna chyli': ['chyle cistern', 'receptaculum chyli'],
    'ligamentum arteriosum': ['arterial ligament'],
    'thoracic splanchnic nerves': ['splanchnic nerves','splanchnic nerve'],
    'thyroid gland': ['thyroid'],
    'adrenal glands': ['adrenals', 'suprarenal glands', 'adrenal gland'],
    'iliotibial tract': ['IT band', 'iliotibial band'],
    femur: ['thigh bone', 'thighbone'],
    patella: ['kneecap', 'knee cap'],
    tibia: ['shinbone', 'shin bone'],
    fibula: ['calf bone'],
    calcaneus: ['heel bone'],
    'calcaneal tendon': ['Achilles tendon'],
    'anterior cruciate ligament of knee': ['ACL', 'anterior cruciate ligament'],
    'posterior cruciate ligament of knee': ['PCL', 'posterior cruciate ligament'],
    'tibial collateral ligament': ['MCL', 'medial collateral ligament of knee'],
    'fibular collateral ligament': ['LCL', 'lateral collateral ligament of knee'],
  }),
);

// A complete abbreviation should not compete with an unrelated substring
// such as "LAD" in "bladder". Prefix searches remain open while typing.
const abbreviations = new Set(
  [...synonyms.values()]
    .flat()
    .filter((alias) => /^[A-Z]{2}[A-Za-z]*$/.test(alias))
    .map((alias) => alias.toLowerCase()),
);

function normalize(text: string) {
  return text
    .toLowerCase()
    .normalize('NFKD')
    .replaceAll('œ', 'oe')
    .replaceAll('æ', 'ae')
    .replaceAll('ß', 'ss')
    .replace(/[\u0300-\u036f.]/g, '')
    // Keep every alphabet that a translation uses.
    .replace(/[^a-z0-9\p{Script=Han}\p{Script=Cyrillic}]+/gu, ' ')
    .trim()
    .replace(/^fma (\d+)/, 'fma$1')
    .replace(/^rt /, 'right ')
    .replace(/^lt /, 'left ')
    // "CN7", "cranial nerve VII" and "7th cranial nerve" all name CN 7.
    .replace(/\bcn(\d{1,2})$/, 'cn $1')
    .replace(/\bcranial nerve (\d{1,2}|[ivx]+)$/, 'cn $1')
    .replace(/\b(\d{1,2})(?:st|nd|rd|th) cranial nerve$/, 'cn $1');
}

const ordinals = [
  'first',
  'second',
  'third',
  'fourth',
  'fifth',
  'sixth',
  'seventh',
  'eighth',
  'ninth',
  'tenth',
  'eleventh',
  'twelfth',
];

function aliases(label: string): string[] {
  const alternatives = [...(synonyms.get(label) ?? [])];
  const trunk = label.replace(/^trunk of /, '').replace(/ mirrored$/, '');
  const rib = /^((?:left |right )?)(?:(\w+) rib|rib (\d+))$/.exec(trunk);
  if (rib) {
    const n = Number(rib[3]) || ordinals.indexOf(rib[2]) + 1;
    if (ordinals[n - 1]) alternatives.push(rib[1] + (rib[3] ? ordinals[n - 1] + ' rib' : 'rib ' + n));
  }
  const side = /^(left|right) (.+)$/.exec(trunk);
  if (trunk !== label) alternatives.push(trunk);
  if (side) {
    for (const alias of synonyms.get(side[2]) ?? []) {
      alternatives.push(side[1] + ' ' + alias);
      if (side[2].endsWith(' nerve')) alternatives.push(alias);
    }
    const spinal = /^(\w+) (cervical|thoracic) nerve$/.exec(side[2]);
    if (spinal) {
      const code = spinal[2][0] + (ordinals.indexOf(spinal[1]) + 1) + ' nerve';
      alternatives.push(code, side[1] + ' ' + code);
    }
    if (side[2] === 'lung') alternatives.push(side[1] + ' lungs');
  }
  const vertebra = /^(?:(\w+) )?(cervical|thoracic|lumbar) vertebra(?: (\d+))?$/.exec(label);
  if (vertebra) {
    const n = Number(vertebra[3]) || ordinals.indexOf(vertebra[1]) + 1;
    if (n)
      alternatives.push(
        vertebra[2][0] + n,
        vertebra[2] + ' vertebra ' + n,
        ordinals[n - 1] + ' ' + vertebra[2] + ' vertebra',
      );
  }
  return alternatives;
}

interface Entry {
  concept: Concept;
  id: string;
  terms: string[];
  localTerms?: string[];
  label: string;
  normalizedDisplayName: string;
  tissue?: 'muscle' | 'bone';
}

// For a whole region or group without an equivalent source label, offer
// its named structures individually. A missing organ must never acquire a
// substitute mesh. Each result still carries the original concept ID.
const hipBones = ['hip bone', 'left hip bone', 'right hip bone', 'ilium', 'ischium', 'pubis'];
const collections = new Map<string, string[]>([
  ['thorax', ['thorax', 'heart', 'lungs', 'left lung', 'right lung', 'sternum', 'trachea', 'diaphragm']],
  [
    'abdomen',
    ['abdomen', 'stomach', 'liver', 'pancreas', 'spleen', 'kidney', 'small intestine', 'large intestine'],
  ],
  ['heart valves', ['heart valves', 'tricuspid valve', 'pulmonary valve', 'mitral valve', 'aortic valve']],
  ['heart chambers', ['heart chambers', 'right atrium', 'right ventricle', 'left atrium', 'left ventricle']],
  ['atria', ['right atrium', 'left atrium']],
  [
    'ventricles',
    [
      'right ventricle',
      'left ventricle',
      'left lateral ventricle',
      'right lateral ventricle',
      'third ventricle',
      'fourth ventricle',
    ],
  ],
  ['hip', [...hipBones, 'muscles of the hip donor']],
  ['hip bones', hipBones],
  ['forearm', ['right forearm', 'left forearm', 'right radius', 'right ulna', 'left radius', 'left ulna']],
  ['left lower arm', ['left forearm', 'left radius', 'left ulna']],
  ['right lower arm', ['right forearm', 'right radius', 'right ulna']],
]);
const collectionNames = new Map([
  ['chest', 'thorax'],
  ['belly', 'abdomen'],
  ['tummy', 'abdomen'],
  ['midsection', 'abdomen'],
  ['hips', 'hip'],
  ['hip bone', 'hip bones'],
  ['lower arm', 'forearm'],
  ['valves', 'heart valves'],
  ['heart valve', 'heart valves'],
  ['cardiac valves', 'heart valves'],
  ['chambers', 'heart chambers'],
  ['cardiac chambers', 'heart chambers'],
]);
const indexes = new WeakMap<Atlas, Entry[]>();

function indexFor(atlas: Atlas): Entry[] {
  let entries = indexes.get(atlas);
  if (!entries) {
    const systems = new Map(atlas.parts.map((p) => [p.id, p.system]));
    entries = [...atlas.concepts, ...commonGroups(atlas)].map((concept) => {
      const system = systems.get(concept.elements[0]);
      const tissue = system === 'muscular' || system === 'donor-muscle' ? 'muscle'
        : system === 'skeletal' || system === 'borrowed' ? 'bone' : undefined;
      const label = normalize(englishName(concept.name));
      const name = concept.name.toLowerCase().trim();
      const plain = label.replace(/ estimated courses?$/, '');
      const terms = [
        label,
        plain,
        ...(plain !== label ? aliases(plain) : []),
        ...(concept.id === 'FIT:phrenic' ? ['phrenic'] : []),
        ...(concept.id === 'FIT:recurrent-laryngeal' ? ['recurrent', 'laryngeal recurrent nerve'] : []),
        ...(plain.endsWith('recurrent laryngeal nerve') ? [plain.replace('recurrent laryngeal nerve','rln')] : []),
        name,
        displayName(name),
        ...aliases(label),
        ...(concept.id.startsWith('GROUP:') ? groupTerms(concept.id) : familiar(concept.name, concept.id).aliases),
      ]
        .filter(Boolean)
        .map(normalize);
      const normalizedDisplayName = normalize(displayName(concept.name));
      return { concept, id: normalize(concept.id), label, normalizedDisplayName, tissue, terms: [...new Set(terms)] };
    });
    indexes.set(atlas, entries);
  }
  return entries;
}

export function prewarmSearchIndex(atlas: Atlas): void {
  indexFor(atlas);
}

// The optional bilingual index shares each concept with the original catalogue.
// Cache it per dictionary and per atlas, never on the model objects themselves.
type Translations = Record<string, string[]>;
const bilingualIndexes = new WeakMap<Translations, WeakMap<Atlas, Entry[]>>();
function searchIndex(atlas: Atlas, terms?: Translations): Entry[] {
  if (!terms) return indexFor(atlas);
  let indexes = bilingualIndexes.get(terms);
  if (!indexes) {
    indexes = new WeakMap();
    bilingualIndexes.set(terms, indexes);
  }
  let entries = indexes.get(atlas);
  if (!entries) {
    const base = indexFor(atlas);
    const existing = new Set(base.map(entry => entry.label));
    entries = base.map(entry => {
      const localTerms = terms[displayName(entry.concept.name)]?.map(normalize);
      // Dissection can combine several heads into a muscle that has no single
      // catalogue entry. Offer its actual parts when the learner types that name.
      if (entry.tissue === 'muscle' && entry.concept.elements.length === 1) {
        const group = resolveGroup(atlas, entry.concept.elements[0], 'organ').concept;
        const name = displayName(group.name);
        if (group.id.startsWith('MUSCLE:') && !existing.has(normalize(name))) {
          localTerms?.push(normalize(name), ...(terms[name] ?? []).map(normalize));
        }
      }
      return localTerms ? { ...entry, localTerms, terms: [...entry.terms, ...localTerms] } : entry;
    });
    indexes.set(atlas, entries);
  }
  return entries;
}

export type SearchSource = 'all' | 'native' | 'registered' | 'approximate' | 'diagrams';

// "ear" should find an ear, not a heart. Chinese names have no spaces between words.
const startsWord = (name: string, term: string) =>
  /\p{Script=Han}/u.test(term) ? name.includes(term) : (' ' + name).includes(' ' + term);

export function searchBySource(atlas: Atlas, query: string, source: SearchSource, saved?: Concept[], terms?: Translations) {
  if (saved) saved = saved.filter(c => !missingVesselSource(atlas, c));
  if (saved && query.trim()) {
    // A saved selection can be a single member of a larger atlas concept.
    // Preserve the saved geometry and order when matching names and aliases.
    const hits = new Set(searchAtlas(atlas, query, 'en', Infinity, terms).map(c => c.id));
    const term = normalize(query);
    const side = sideQuery(term);
    const numbered = /^(?:(?:left |right )?rib |l ?)\d+$/.test(side?.text ?? term);
    saved = saved.filter(c => hits.has(c.id) || (!numbered && !!term && side !== null && (
      startsWord(normalize(displayName(c.name)), side?.text ?? term) ||
      terms?.[displayName(c.name)]?.some(name => startsWord(normalize(name), side?.text ?? term)) ||
      c.elements.some(id => normalize(id) === term)
    )));
  }
  if (source === 'all') return saved ?? searchAtlas(atlas, query, 'en', 80, terms);
  // A source applies to the full index, including entries beyond the first page.
  const candidates = saved ?? (query.trim() ? searchAtlas(atlas, query, 'en', Infinity, terms) : atlas.concepts);
  const matches = candidates.filter((c) => {
    if (source === 'diagrams') return isGuide(c.id);
    if (isGuide(c.id)) return false;
    return c.elements.some((id) => {
      const tier = provenanceOf(atlas.sex, id);
      return tier === source || (source === 'native' && tier === 'mirrored');
    });
  });
  return saved ? matches : matches.slice(0, 80);
}

interface Match { entry: Entry; score: number }

/** Exact name or alias, phrase prefix, complete word, then partial matches. */
function rank(entries: Entry[], q: string): Match[] {
  const tokens = q.split(' ');
  const identifier = /^(?:bh|fma|hra|borrowed|vhf)/.test(q);
  // Inside a word, a fragment this short is noise: "ear" is not the "heart".
  const fragment = q.length > 3 || /\p{Script=Han}/u.test(q);
  const found: Match[] = [];
  for (const entry of entries) {
    let score = identifier && entry.id.startsWith(q) ? 5 : Infinity;
    for (const term of entry.terms) {
      if (term === q) {
        score = 0;
        break;
      }
      if (term.startsWith(q + ' ')) score = Math.min(score, 1);
      else if (term.endsWith(' ' + q)) score = Math.min(score, 2);
      else if (term.startsWith(q)) score = Math.min(score, 3);
      else if (term.includes(' ' + q)) score = Math.min(score, 4);
      else if (fragment && term.includes(q)) score = Math.min(score, 6);
      else if (tokens.length > 1 && tokens.every((token) => (' ' + term).includes(' ' + token))) {
        score = Math.min(score, 7);
      }
    }
    if (score < Infinity) found.push({ entry, score });
  }
  // A group leads its members, but never a source structure of the same name.
  const own = new Set(found.filter(({ entry }) => !entry.concept.id.startsWith('GROUP:')).map(({ entry }) => entry.label));
  const leads = ({ entry }: Match) => Number(entry.concept.id.startsWith('GROUP:') && !own.has(entry.label));
  // Prefer a direct name in the current language over an equally good alias.
  return found.sort(
    (a, b) =>
      a.score - b.score ||
      // The displayed label takes precedence over another structure's synonym.
      (a.score === 0 ? Number(b.entry.localTerms?.[0] === q) - Number(a.entry.localTerms?.[0] === q) : 0) ||
      // LCA can mean ligamento cruzado anterior or left coronary artery.
      (a.score === 0 ? Number(!!b.entry.localTerms?.includes(q)) - Number(!!a.entry.localTerms?.includes(q)) : 0) ||
      // For a code or clinical alias, lead with the segment surface. Keep
      // original names and exact source ID resolution in their existing order.
      (a.score === 0 && !q.includes('bronchopulmonary')
        ? Number(b.entry.concept.id.startsWith('FIT:lung-')) - Number(a.entry.concept.id.startsWith('FIT:lung-'))
        : 0) ||
      leads(b) - leads(a) ||
      (a.score === 0
        ? Number(b.entry.normalizedDisplayName === q) -
          Number(a.entry.normalizedDisplayName === q)
        : 0) ||
      a.entry.label.length - b.entry.label.length,
  );
}

/** Ordinary names first, then the region lists and rewrites for everyday words. */
function lookup(entries: Entry[], q: string): Entry[] {
  const labeled = (label: string) => entries.find((entry) => entry.label === label);
  const sided = /^(left|right) (.+)$/.exec(q);
  const side = sided?.[1];
  const base = sided?.[2] ?? q;
  const { name, labels, requires } = everyday(base);
  if (requires && !labeled(requires)) return [];
  const direct = labeled(q);
  if (name && !direct) return lookup(entries, side ? side + ' ' + name : name);
  // A complete rib number is not a prefix of another level.
  if (/^rib \d+$/.test(base)) return entries.filter(entry =>
    entry.terms.some(term => (side ? term : term.replace(/^(left|right) /, '')) === q));
  let found = rank(entries, q);
  const cranialCode = /^(?:(?:left|right) )?cn (?:[ivx]+|\d+)$/.test(q);
  if (cranialCode ||
      (found[0]?.score === 0 &&
        (/^(?:[lr]|(?:left|right) )s(?:10|[1-9]|1 2|7 8)$/.test(q) || abbreviations.has(q) || /^[ctl]\d{1,2}$/.test(q)))) {
    found = found.filter((match) => match.score === 0);
  }
  if (!labels || direct) return found.map((match) => match.entry);
  const lead = labels.flatMap((label) => {
    if (side) return labeled(side + ' ' + label) ?? [];
    return labeled(label) ?? ['left ', 'right '].flatMap((s) => labeled(s + label) ?? []);
  });
  // Without the region itself, keep only names that this query may still become.
  if (!lead.length) found = found.filter((match) => match.score <= 3);
  return [...new Set([...lead, ...found.map((match) => match.entry)])];
}

const irregular = new Map([['vertebrae', 'vertebra'], ['teeth', 'tooth'], ['feet', 'foot'], ['bronchi', 'bronchus'], ['phalanges', 'phalanx']]);
function singular(q: string) {
  return q.split(' ').map((word) => irregular.get(word) ??
    (word.length < 4 || /(?:ss|us|is|eps)$/.test(word) ? word : word.replace(/ies$/, 'y').replace(/s$/, ''))).join(' ');
}

// Spelling differences that are not mistakes in the letters a learner heard.
const phonetic = (word: string) => word.replace(/ph/g, 'f');
const fold = (word: string) => phonetic(word).replace(/(.)\1/g, '$1');

/** Edits between two words, counting a swapped pair as one. Stops above the limit. */
function edits(a: string, b: string, limit: number): number {
  if (Math.abs(a.length - b.length) > limit) return Infinity;
  let beforeLast: number[] = [];
  let last = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) {
      row[j] = Math.min(last[j] + 1, row[j - 1] + 1, last[j - 1] + Number(a[i - 1] !== b[j - 1]));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) row[j] = Math.min(row[j], beforeLast[j - 2] + 1);
    }
    if (Math.min(...row) > limit) return Infinity;
    [beforeLast, last] = [last, row];
  }
  return last[b.length];
}

interface Vocabulary { words: Set<string>; present: Set<string>; names: Set<string>; folded: [string, string][] }
const vocabularies = new WeakMap<Entry[], Vocabulary>();
function vocabulary(entries: Entry[]): Vocabulary {
  let result = vocabularies.get(entries);
  if (!result) {
    const present = new Set(entries.flatMap((entry) => entry.terms.flatMap((term) => term.split(' '))));
    const words = new Set([...knownWords, ...present]);
    result = {
      words,
      present,
      // Words that name a structure by themselves, such as "clavicle" but not "cervical".
      names: new Set(entries.flatMap((entry) => entry.terms.map((term) => term.replace(/^(?:left|right) /, '')))),
      folded: [...words].filter((word) => word.length > 3 && !/\d/.test(word)).map((word) => [word, fold(word)]),
    };
    vocabularies.set(entries, result);
  }
  return result;
}

/** Spelling repair, tried only after every ordinary match fails. A word must have
 * four letters and keep its first one. A four-letter word needs a single possible
 * reading. Words of eight letters or more may differ by two letters.
 * A correctly spelled word is never altered, even if this model lacks it. */
function repairs(entries: Entry[], q: string): string[] {
  const { words, present, names, folded } = vocabulary(entries);
  let options = [''];
  let changed = false;
  for (const word of q.split(' ')) {
    let choices = [word];
    if (!words.has(word) && !words.has(singular(word))) {
      if (word.length < 4 || /\d/.test(word)) return [];
      // In a short word a doubled letter is an edit too: "hello" is not the "heel".
      const short = word.length < 7;
      const target = short ? phonetic(word) : fold(word);
      let best = word.length < 8 ? 1 : 2;
      choices = [];
      for (const [candidate, folding] of folded) {
        const form = short ? phonetic(candidate) : folding;
        if (form[0] !== target[0] || (candidate.length < 5 && word.length > 4)) continue;
        const distance = edits(target, form, best);
        if (distance > best) continue;
        if (distance < best) choices = [];
        best = distance;
        choices.push(candidate);
      }
      // If one plausible reading is missing from this model, do not offer the other.
      if (choices.some((choice) => !present.has(choice))) return [];
      const named = choices.filter((choice) => names.has(choice));
      if (named.length) choices = named;
      // Several equally close words mean the query is a guess, not a typo.
      if (!choices.length || choices.length > (word.length < 5 ? 1 : 3)) return [];
      changed = true;
    }
    options = options.flatMap((start) => choices.map((choice) => (start ? start + ' ' : '') + choice));
  }
  return changed && options.length <= 3 ? options : [];
}

// Resolve a side once, before fuzzy ranking can treat a trailing L as “lobar”.
function sideQuery(q: string) {
  const prefix = /^(left|right|[lr](?! s?\d)) (.+)$/.exec(q);
  const suffix = /^(.+) (left|right|[lr])$/.exec(q);
  const token = prefix?.[1] ?? suffix?.[2];
  if (!token) return;
  if (prefix && suffix && (token[0] !== suffix[2][0] || !suffix[1].includes(' '))) return null;
  const base = prefix && suffix ? suffix[1].slice(token.length + 1) : prefix?.[2] ?? suffix?.[1];
  const side = token.startsWith('l') ? 'left' : 'right';
  return { text: side + ' ' + base, opposite: side === 'left' ? 'right ' : 'left ' };
}

/** Exact names and aliases, partial names, then singular forms, a dropped
 * "muscle" or "bone", and finally spelling repair. */
function resolve(entries: Entry[], q: string): Entry[] {
  const forms = (text: string): Entry[] => {
    const matches = lookup(entries, text);
    if (matches.length) return matches;
    const { labels, nickname, requires } = everyday(text.replace(/^(?:left|right) /, ''));
    if (labels || nickname || requires) return [];
    const single = singular(text);
    if (single !== text) {
      // Demand the whole word: "lats" must not become every lateral structure.
      const known = everyday(single.replace(/^(?:left|right) /, ''));
      const singles = lookup(entries, single).filter((entry) => known.name || known.labels ||
        entry.terms.some((term) => single.split(' ').every((word) => (' ' + term + ' ').includes(' ' + word + ' '))));
      if (singles.length) return singles;
    }
    const tissue = /^(.+?) (muscle|bone)$/.exec(single);
    if (!tissue || everyday(tissue[1]).requires) return [];
    // "Shin muscle" must not return the tibia, so keep only the named tissue.
    return lookup(entries, tissue[1]).filter((entry) =>
      tissue[2] === 'muscle' ? entry.tissue === 'muscle' : entry.tissue === 'bone');
  };
  const matches = forms(q);
  if (matches.length) return matches;
  // Latin spelling repair can change the side or organ in a short Chinese name.
  if (/\p{Script=Han}/u.test(q)) return [];
  const plain = q.replace(/^(?:the|my) /, '');
  if (plain !== q) return resolve(entries, plain);
  return [...new Set(repairs(entries, q).flatMap(forms))];
}

/** Up to three structures to offer after a search finds nothing: neighbors of a known
 * gap, then matches for one of the words, then the closest spellings. */
export function nearMatches(atlas: Atlas, query: string, limit = 3): Concept[] {
  const entries = indexFor(prepareAtlas(atlas));
  const q = normalize(query);
  if (sideQuery(q) !== undefined) return [];
  const found = new Set<Entry>();
  for (const label of nearMissing(q)) {
    const entry = entries.find((e) => e.label === label) ?? entries.find((e) => e.label === 'left ' + label);
    if (entry) found.add(entry);
  }
  const words = q.split(' ').filter((word) => word.length > 3);
  if (!found.size && words.length > 1) {
    for (const word of words) for (const entry of resolve(entries, word).slice(0, 1)) found.add(entry);
  }
  if (!found.size) {
    const { names, folded } = vocabulary(entries);
    const close = words.filter((word) => word.length > 4).flatMap((word) => folded.flatMap(([candidate, form]) => {
      if (!names.has(candidate) || form.slice(0, 2) !== fold(word).slice(0, 2) || candidate.length < 5) return [];
      const distance = edits(fold(word), form, word.length < 7 ? 2 : 3);
      return distance < Infinity ? [{ candidate, distance }] : [];
    })).sort((a, b) => a.distance - b.distance);
    for (const { candidate } of close) {
      for (const entry of resolve(entries, candidate).slice(0, 1)) found.add(entry);
      if (found.size >= limit) break;
    }
  }
  return [...found].slice(0, limit).map((entry) => entry.concept);
}

/** Source names remain searchable alongside their clinical and everyday names. */
export function searchAtlas(raw: Atlas, query: string, _language: 'en' = 'en', limit = 80, terms?: Translations): Concept[] {
  const atlas = prepareAtlas(raw);
  const max = Math.max(0, Math.floor(limit));
  if (!max) return [];
  if (!query.trim()) {
    const names = atlas.version.includes('BoneHub')
      ? [
          'skull',
          'rib cage',
          'vertebral column',
          'pelvis',
          'left hand',
          'right foot',
          'axial skeleton',
          'appendicular skeleton',
        ]
      : atlas.sex === 'female'
        ? ['heart', 'lungs', 'brain', 'kidney', 'liver', 'uterus', 'ovary', 'urinary bladder']
        : ['heart', 'lungs', 'brain', 'diaphragm', 'liver', 'stomach', 'kidney', 'thyroid gland'];
    return names
      .map((name) => atlas.concepts.find((c) => c.name.toLowerCase() === name))
      .filter((c): c is Concept => !!c)
      .slice(0, max);
  }
  const q = normalize(query);
  if (!q) return [];
  const collection = collections.get(collectionNames.get(q) ?? q);
  const index = searchIndex(atlas, terms);
  if (atlas.sex === 'female') {
    const explicit = /^(?:(co|[ctls]) ?(\d+) spinal cord(?: segment)?|spinal cord(?: segment)? (co|[ctls]) ?(\d+))$/.exec(q);
    if (explicit) {
      const id = femaleCordLevels.get((explicit[1] ?? explicit[3]) + (explicit[2] ?? explicit[4]));
      if (!id || !atlas.parts.some(part => part.id === id)) return [];
      const segment = index.find(entry => entry.concept.elements.length === 1 && entry.concept.elements[0] === id);
      return segment ? [segment.concept] : [];
    }
  }
  // Bare level codes retain their existing anatomical meanings and ranking.
  const entries = /^(?:co|[ctls]) ?\d+$/.test(q)
    ? index.filter(entry => !femaleCordRegionIds.has(entry.concept.id))
    : index;
  if (collection) {
    return collection
      .map((label) => entries.find((entry) => entry.label === label)?.concept)
      .filter((c): c is Concept => !!c)
      .slice(0, max);
  }
  const rawId = canonicalPart(query.trim().toUpperCase()).toLowerCase();
  const part = /^(?:(?:fj|hraf|bm|vhf)\d|(?:za|fit):)/.test(rawId)
    ? atlas.parts.find((p) => p.id.toLowerCase() === rawId || p.id.toLowerCase() === 'bp43:' + rawId)
    : undefined;
  const byId = entries.find((entry) => entry.id === q || (part && entry.concept.id === part.conceptId));
  if (byId) return [byId.concept];
  // A standalone lumbar level must exist on this model. Never guess a left-sided part.
  if (/^l ?\d+$/.test(q)) {
    const code = q.replace(' ', '');
    return entries.filter(entry => entry.terms.includes(code)).slice(0, max).map(entry => entry.concept);
  }
  const side = sideQuery(q);
  // Preserve exact source names such as “Left lungs (left)”.
  const exact = side !== undefined && side?.text !== q && entries.some(entry => entry.terms.includes(q));
  if (side === null && !exact) return [];
  const matches = resolve(entries, exact ? q : side?.text ?? q);
  return matches.filter(entry => !side || !entry.label.startsWith(side.opposite) || entry.terms.includes(q))
    .slice(0, max).map((entry) => entry.concept);
}

// Filter after preparing source relationships so grouped search results cannot
// silently reintroduce fitted or mirrored members in Native only mode.
export function nativeCatalog(atlas: Atlas): Atlas {
  const excluded = new Set(nativeExclusions(atlas));
  const result = {
    ...atlas,
    parts: atlas.parts.filter((p) => !excluded.has(p.id)),
    concepts: atlas.concepts
      .filter(c => !femaleCordRegionIds.has(c.id) || c.elements.every(id => !excluded.has(id)))
      .map((c) => ({ ...c, elements: c.elements.filter((id) => !excluded.has(id)) }))
      .filter((c) => c.elements.length && !missingVesselSource(atlas, c)),
  };
  prepared.set(result, result);
  return result;
}
