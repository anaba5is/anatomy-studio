import { labLandmarks } from './lab-landmarks.ts';

export type MedicalCard = {
  summary: string;
  reading?: { title: string; url: string };
  explore?: string;
  attachments?: string;
  innervation?: string;
  bloodSupply?: string;
  function?: string;
  clinical?: string;
};

let CARDS: Record<string, MedicalCard> = { ...labLandmarks };
let loaded = false;
let notesPromise: Promise<void> | null = null;
const listeners = new Set<() => void>();

// Validators run synchronously in Node without Vite bundling node:fs.
if (typeof process !== 'undefined' && typeof process.getBuiltinModule === 'function') {
  const fs = process.getBuiltinModule('node:fs') as typeof import('node:fs');
  const data = JSON.parse(
    fs.readFileSync(new URL('../public/data/medical-notes.json', import.meta.url), 'utf8'),
  ) as Record<string, MedicalCard>;
  CARDS = { ...labLandmarks, ...data };
  loaded = true;
}

export function loadMedicalNotes(): Promise<void> {
  if (loaded) return Promise.resolve();
  if (notesPromise) return notesPromise;
  notesPromise = fetch('./data/medical-notes.json')
    .then((res) => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.json() as Promise<Record<string, MedicalCard>>;
    })
    .then((data) => {
      CARDS = { ...labLandmarks, ...data };
      loaded = true;
      for (const listener of listeners) listener();
    })
    .catch(() => {
      notesPromise = null;
    });
  return notesPromise;
}

export function medicalNotesReady(): boolean {
  return loaded;
}

export function subscribeMedicalNotes(listener: () => void): () => void {
  listeners.add(listener);
  if (!loaded && typeof window !== 'undefined') void loadMedicalNotes();
  return () => {
    listeners.delete(listener);
  };
}

if (typeof window !== 'undefined') {
  void loadMedicalNotes();
}

const ALIASES: Record<string, string> = {
  spinalis: 'spinalis thoracis',
  triquetrum: 'triquetral',
  'posterior interventricular branch of right coronary artery': 'posterior descending artery',
  'posterior interventricular branch of left coronary artery': 'posterior descending artery',
  'posterior interventricular artery': 'posterior descending artery',
  pda: 'posterior descending artery',
  'trochlea of superior oblique': 'superior oblique',
  'trochlea of left superior oblique': 'superior oblique',
  'trochlea of right superior oblique': 'superior oblique',
  'arch of aorta': 'aortic arch',
  'thoracic aorta': 'descending thoracic aorta',
  'left cardiac atrium': 'left atrium',
  'right cardiac atrium': 'right atrium',
  'left cardiac ventricle': 'left ventricle',
  'right cardiac ventricle': 'right ventricle',
  'anterior interventricular branch of left coronary artery': 'left anterior descending artery',
  'anterior interventricular artery': 'left anterior descending artery',
  lad: 'left anterior descending artery',
  'circumflex branch of left coronary artery': 'left circumflex artery',
  'circumflex artery': 'left circumflex artery',
  lcx: 'left circumflex artery',
  'bicuspid valve': 'mitral valve',
  'left atrioventricular valve': 'mitral valve',
  'right atrioventricular valve': 'tricuspid valve',
  'pulmonic valve': 'pulmonary valve',
  lung: 'lungs',
  'main bronchus proper': 'main bronchus',
  'primary bronchus': 'main bronchus',
  'manubrium of sternum': 'manubrium',
  'cervical vertebra 1': 'atlas',
  'first cervical vertebra': 'atlas',
  c1: 'atlas',
  'cervical vertebra 2': 'axis',
  'second cervical vertebra': 'axis',
  c2: 'axis',
  'sacrum and coccyx': 'sacrum',
  'intervertebral disk': 'intervertebral disc',
  'flexor retinaculum of wrist': 'flexor retinaculum',
  'transverse carpal ligament': 'flexor retinaculum',
  'os coxae': 'hip bone',
  'innominate bone': 'hip bone',
  'pelvic bone': 'hip bone',
  'peroneus longus': 'fibularis longus',
  'peroneus brevis': 'fibularis brevis',
  'anterior cruciate ligament of knee': 'anterior cruciate ligament',
  acl: 'anterior cruciate ligament',
  'posterior cruciate ligament of knee': 'posterior cruciate ligament',
  pcl: 'posterior cruciate ligament',
  'tibial collateral ligament': 'medial collateral ligament',
  mcl: 'medial collateral ligament',
  'fibular collateral ligament': 'lateral collateral ligament',
  lcl: 'lateral collateral ligament',
  'superficial mcl': 'superficial part of tibial collateral ligament',
  'deep mcl': 'deep part of tibial collateral ligament',
  'knee menisci': 'meniscus',
  'suprarenal gland': 'adrenal gland',
  'vas deferens': 'ductus deferens',
  'external abdominal oblique': 'external oblique',
  'celiac artery': 'celiac trunk',
  'hepatic portal vein': 'portal vein',
  'posterior crico-arytenoid': 'posterior cricoarytenoid',
  'posterior cricoarytenoid muscle': 'posterior cricoarytenoid',
  'cricothyroid muscle': 'cricothyroid',
  'hyoid': 'hyoid bone',
  thyroid: 'thyroid gland',
  'cricothyroid membrane': 'median cricothyroid ligament',
  'cricothyroid ligament': 'median cricothyroid ligament',
  ijv: 'internal jugular vein',
  'pulmonary hilum': 'hilum of lung',
  'lung hilum': 'hilum of lung',
  hilum: 'hilum of lung',
  'lingula of lung': 'lingula',
  'lingula of left lung': 'lingula',
  'lingula of the left upper lobe': 'lingula',
  'mesencephalon': 'midbrain',
  'midbrain tegmentum': 'midbrain',
  'cerebellar hemisphere': 'cerebellum',
  'lateral hemisphere of cerebellum': 'cerebellum',
  'paravermis of cerebellum': 'cerebellum',
  'cerebellar vermis': 'cerebellum',
  aca: 'anterior cerebral artery',
  mca: 'middle cerebral artery',
  pca: 'posterior cerebral artery',
  acom: 'anterior communicating artery',
  pcom: 'posterior communicating artery',
  ethmoid: 'ethmoid bone',
  'internal abdominal oblique': 'internal oblique',
  'transverse abdominis': 'transversus abdominis',
  'transversus abdominalis': 'transversus abdominis',
  'serratus posterior superior': 'serratus posterior',
  'serratus posterior inferior': 'serratus posterior',
  'iliocostalis cervicis': 'iliocostalis',
  'iliocostalis thoracis': 'iliocostalis',
  'iliocostalis lumborum': 'iliocostalis',
  'longissimus capitis': 'longissimus',
  'longissimus cervicis': 'longissimus',
  'longissimus thoracis': 'longissimus',
  pubococcygeus: 'levator ani',
  puborectalis: 'levator ani',
  iliococcygeus: 'levator ani',
  'tendinous arch of levator ani': 'levator ani',
  ischiococcygeus: 'coccygeus',
  'brachiocephalic artery': 'brachiocephalic trunk',
  'innominate artery': 'brachiocephalic trunk',
  'innominate vein': 'brachiocephalic vein',
  'common hepatic artery': 'hepatic artery',
  'hepatic artery proper': 'hepatic artery',
  'superior mesenteric vein': 'mesenteric vein',
  'inferior mesenteric vein': 'mesenteric vein',
  smv: 'mesenteric vein',
  imv: 'mesenteric vein',
  'metacarpal bone': 'metacarpal',
  'metatarsal bone': 'metatarsal',
  'carpal bone': 'carpal',
  'tarsal bone': 'tarsal',
  'cuboid bone': 'cuboid',
  'navicular bone': 'navicular',
  'navicular bone of foot': 'navicular',
  'cuneiform bone': 'cuneiform',
  'medial cuneiform': 'cuneiform',
  'intermediate cuneiform': 'cuneiform',
  'lateral cuneiform': 'cuneiform',
  'medial cuneiform bone': 'cuneiform',
  'intermediate cuneiform bone': 'cuneiform',
  'lateral cuneiform bone': 'cuneiform',
  'patellar tendon': 'patellar ligament',
  'achilles tendon': 'calcaneal tendon',
  achilles: 'calcaneal tendon',
  'tendo calcaneus': 'calcaneal tendon',
  'iliotibial band': 'iliotibial tract',
  'it band': 'iliotibial tract',
  'intercostal nerves': 'intercostal nerve',
  'ganglia of sympathetic trunk': 'sympathetic trunk',
  'sympathetic nerves': 'sympathetic trunk',
  'inferior tracheobronchial lymph nodes': 'mediastinal lymph nodes',
  'superior tracheobronchial lymph nodes': 'mediastinal lymph nodes',
  'paratracheal thoracic lymph nodes': 'mediastinal lymph nodes',
  'pretracheal lymph nodes': 'mediastinal lymph nodes',
  'lateral pericardial lymph nodes': 'mediastinal lymph nodes',
  'prepericardial lymph nodes': 'mediastinal lymph nodes',
  pericardium: 'fibrous pericardium',
  'pericardial sac': 'fibrous pericardium',
  'lymph node of ligamentum arteriosum': 'mediastinal lymph nodes',
  'trigeminal nerve (v)': 'trigeminal nerve',
  'facial nerve (vii)': 'facial nerve',
  'glossopharyngeal nerve (ix)': 'glossopharyngeal nerve',
  'accessory nerve (xi)': 'accessory nerve',
  'hypoglossal nerve (xii)': 'hypoglossal nerve',
  'common peroneal nerve': 'common fibular nerve',
  'deep peroneal nerve': 'deep fibular nerve',
  'superficial peroneal nerve': 'superficial fibular nerve',
  'abdominal para-aortic lymph nodes': 'para-aortic lymph nodes',
  'aortic lymph nodes': 'para-aortic lymph nodes',
  'lumbar lymph nodes': 'para-aortic lymph nodes',
  'transverse mesocolon': 'mesocolon',
  'sigmoid mesocolon': 'mesocolon',
  'superficial inguinal lymph nodes': 'inguinal lymph nodes',
  'deep inguinal lymph nodes': 'inguinal lymph nodes',
  'poupart ligament': 'inguinal ligament',
  'hepatoduodenal ligament': 'lesser omentum',

  // Reproductive & Mammary
  'deferent duct': 'ductus deferens',
  'cooper ligaments': 'suspensory ligaments',
  'suspensory ligaments of breast': 'suspensory ligaments',
  fat: 'breast fat',
  'hair of head': 'hair',
  eyebrow: 'hair',
  'pubic hair': 'hair',

  // Endocrine
  'pineal gland': 'pineal body',

  // Urinary
  'outer cortex of kidney': 'renal cortex',
  'fundus of urinary bladder dome': 'urinary bladder dome',
  'fundus of urinary bladder base': 'urinary bladder',
  'urinary bladder neck smooth muscle': 'urinary bladder neck',
  'urinary bladder neck smooth': 'urinary bladder neck',

  // Lymphatic
  'lobe of thymus': 'thymus',
  'thymus lobe': 'thymus',
  'efferent lymph node': 'efferent lymphatic vessel',
  'gastric surface of spleen': 'spleen',
  'diaphragmatic surface of spleen': 'spleen',
  'colic surface of spleen': 'spleen',
  'renal surface of spleen': 'spleen',

  // Cardiac
  'wall of ventricle': 'ventricular myocardium',

  // Sensory & Eye
  'optic choroid': 'choroid',
  'ora serrata of retina': 'ora serrata',
  'corneo scleral junction': 'corneoscleral junction',
  "schlemm's canal": 'schlemm canal',
  'vitreous body': 'vitreous humor',
  'bulbar conjunctiva': 'conjunctiva',
  'anterior chamber of eyeball': 'anterior chamber',
  'optic part of retina': 'retina',
  'choroid plexus of cerebral hemisphere': 'choroid plexus',
  ciliary: 'ciliary muscle',

  // Digestive
  caecum: 'cecum',
  'vermiform appendix': 'appendix',
  'ileocecal valve': 'ileocecal junction',
  'taenia libera': 'taeniae coli',
  'taenia mesocolica': 'taeniae coli',
  'taenia omentalis': 'taeniae coli',
  'epiploic appendage of transverse colon': 'epiploic appendage',
  'proximal part of ileum': 'ileum',
  'middle part of ileum': 'ileum',
  'distal part of ileum': 'ileum',
  'ileum terminal': 'ileum',
  'proximal part of jejunum': 'jejunum',
  'middle part of jejunum': 'jejunum',
  'distal part of jejunum': 'jejunum',
  'parenchyma of pancreas': 'pancreas',
  'head of pancreas': 'pancreas',
  'neck of pancreas': 'pancreas',
  'tail of pancreas': 'pancreas',
  'uncinate process': 'pancreas',
  'pancreatic duct tree': 'pancreatic duct',
  'dorsal pancreatic duct': 'pancreatic duct',
  'ventral pancreatic duct': 'pancreatic duct',
  'hepatic flexure of colon': 'ascending colon',
  'splenic flexure of colon': 'descending colon',
  'left duct of caudate lobe of liver': 'intrahepatic biliary tree',
  'sphincter of hepatopancreatic ampulla': 'sphincter of oddi',
  'caudate lobe': 'caudate lobe of liver',
  'quadrate lobe': 'quadrate lobe of liver',
  'diaphragmatic surface of liver': 'liver',
  'gastric impression of liver': 'liver',
  'suprarenal impression of liver': 'liver',
  'renal impression of liver': 'liver',
  'duodenal impression of liver': 'liver',
  'esophageal impression of liver': 'liver',
  'colic impression of liver': 'liver',
  'mesentery of small intestine': 'mesentery',
  omentum: 'greater omentum',
  'duodenum superior': 'duodenum',
  'duodenal ampulla': 'duodenum',
  'duodenum descending': 'duodenum',
  'duodenum ascending': 'duodenum',
  'duodenum horizontal': 'duodenum',
  'posterior part of tongue': 'tongue',
  'dorsal tongue': 'tongue',
  'ventral tongue': 'tongue',
  'fungiform papillae': 'tongue',
  'circumvallate papillae': 'tongue',
  'mucosa of soft palate': 'soft palate',
  'frenulum of upper lip': 'labial frenulum',
  'frenulum of lower lip': 'labial frenulum',
  'gingiva of lower jaw': 'gingiva',
  'ginviva of upper jaw': 'gingiva',
  'gingiva of upper jaw': 'gingiva',
  'set of lower jaw teeth': 'teeth',
  'set of upper jaw teeth': 'teeth',
  'anterior intercavernous sinus': 'intercavernous sinus',
  'posterior intercavernous sinus': 'intercavernous sinus',
  'cauda equina (lumbar portion)': 'cauda equina',
  'spinal cord and lumbar cauda equina': 'cauda equina',
  'phrenic nerve (estimated course)': 'phrenic nerve',
  'phrenic nerves (estimated courses)': 'phrenic nerve',
  'recurrent laryngeal nerve (estimated course)': 'recurrent laryngeal nerve',
  'recurrent laryngeal nerves (estimated courses)': 'recurrent laryngeal nerve',
};

const ORDINAL_RIB =
  /^(?:(?:first|second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth|eleventh|twelfth|true|false|floating|\d+(?:st|nd|rd|th)?)\s+)?rib(?:\s+\d+)?$/;
const ORDINAL_METACARPAL =
  /^(?:(?:first|second|third|fourth|fifth|\d+(?:st|nd|rd|th)?)\s+)?metacarpal(?:\s+bone)?(?:\s+\d+)?$/;
const ORDINAL_METATARSAL =
  /^(?:(?:first|second|third|fourth|fifth|\d+(?:st|nd|rd|th)?)\s+)?metatarsal(?:\s+bone)?(?:\s+\d+)?$/;

const ORDINAL_VERTEBRA =
  /^(?:(?:first|second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth|eleventh|twelfth|\d+(?:st|nd|rd|th)?)\s+)?(cervical|thoracic|lumbar)\s+vertebra(?:\s+\d+)?$/;

function normalize(raw: string): string {
  return raw
    .toLowerCase()
    .trim()
    .replace(/\s*\((?:left|right)\)\s*$/g, '')
    .replace(/^(?:left|right)\s+/g, '')
    .replace(/\s+[a-z]$/g, '')
    .replace(/\s+extraocular\s+muscle$/g, '')
    .replace(/\s+muscle$/g, '')
    .replace(/\s+(?:compact|spongy)\s+bone$/g, '')
    .replace(/crico-arytenoid/g, 'cricoarytenoid')
    .replace(/\bintervertebral\s+disk\b/g, 'intervertebral disc')
    .replace(/\s+/g, ' ')
    .trim();
}

function stripSubpart(key: string, dropSide: boolean): string {
  const side = dropSide ? '(?:(?:left|right)\\s+)?' : '';
  const leadPart = new RegExp(
    `^(?:long|short|medial|lateral|humeral|ulnar|sternocostal|clavicular|abdominal|oblique|straight|ascending|transverse|descending|anterior|posterior|superior|inferior|superficial|deep|basilar|pyramidal|upper|middle|lower|left\\s+anterior|right\\s+anterior|septal|insular|sphenoid|precommunicating|postcommunicating|acromial|spinal)\\s+(?:head|part|lobe|belly|division|portion|leaflet|cusp)\\s+of\\s+${side}`,
  );
  const leadZone = new RegExp(`^(?:zone|trunk|wall|cavity|body|tendon|leaflet|cusp)\\s+of\\s+${side}`);
  let out = key
    .replace(leadPart, '')
    .replace(leadZone, '')
    .replace(/\s+(?:long|short|medial|lateral)(?:\s+head)?$/g, '');
  if (dropSide) {
    out = out.replace(/\s+of\s+(?:left|right)\s+/g, ' of ').replace(/^(?:left|right)\s+/, '');
  }
  return out.trim();
}

function lookupDirect(key: string): MedicalCard | undefined {
  return CARDS[key] ?? CARDS[ALIASES[key] ?? ''];
}

export function medicalCard(name: string): MedicalCard | undefined {
  const raw = name.toLowerCase().trim();
  if (/proper palmar digital branch(?:es)? of (?:(?:left|right) )?median nerve/.test(raw))
    return CARDS['median palmar digital branches'];
  const direct = lookupDirect(raw);
  if (direct) return direct;

  // Check exact match after stripping only trailing (left)/(right) before removing "muscle"
  const rawNoSide = raw.replace(/\s*\((?:left|right)\)\s*$/g, '').trim();
  if (rawNoSide !== raw) {
    const fromNoSide = lookupDirect(rawNoSide);
    if (fromNoSide) return fromNoSide;
  }

  // Try preserving left/right on subpart names first (e.g. "wall of right atrium", "trunk of right coronary artery")
  const rawCleaned = raw
    .replace(/\s*\((?:left|right)\)\s*$/g, '')
    .replace(/\s+[a-z]$/g, '')
    .replace(/\s+extraocular\s+muscle$/g, '')
    .replace(/\s+muscle$/g, '')
    .replace(/\s+(?:compact|spongy)\s+bone$/g, '')
    .replace(/crico-arytenoid/g, 'cricoarytenoid')
    .replace(/\bintervertebral\s+disk\b/g, 'intervertebral disc')
    .replace(/\s+/g, ' ')
    .trim();

  const orbital = rawCleaned.replace(/branch of (?:left|right) oculomotor nerve$/, 'branch of oculomotor nerve');
  const fromRawCleaned = lookupDirect(rawCleaned) ?? lookupDirect(orbital);
  if (fromRawCleaned) return fromRawCleaned;

  const keepSide = stripSubpart(rawCleaned, false);
  if (keepSide !== rawCleaned) {
    const fromKeepSide = lookupDirect(keepSide);
    if (fromKeepSide) return fromKeepSide;
  }

  const norm = normalize(raw);
  const fromNorm = lookupDirect(norm);
  if (fromNorm) return fromNorm;

  if (norm.startsWith('intervertebral disc of ')) return CARDS['intervertebral disc'];
  if (norm.startsWith('nucleus pulposus of intervertebral disc')) return CARDS['nucleus pulposus'];
  if (norm.startsWith('flexor retinaculum of ')) return CARDS['flexor retinaculum'];
  if (norm.startsWith('papillary muscle of heart')) return CARDS['papillary muscle'];
  if (norm.startsWith('subcutaneous abdominal adipose tissue')) {
    return CARDS['subcutaneous abdominal adipose tissue'];
  }
  if (norm.startsWith('palpebral conjunctiva of ')) return CARDS.conjunctiva;
  if (norm.startsWith('tarsal plate of ')) return CARDS['tarsal plate'];
  if (norm.startsWith('hepatovenous segment')) return CARDS['hepatovenous segment'];
  if (
    /^(?:anterolateral|superomedial|inferomedial|anterosuperior|posteroinferior|posteromedial|posterosuperior|anteroinferior)\s+segment(?:\s+\d+)?$/.test(
      norm,
    )
  ) {
    return CARDS['hepatovenous segment'];
  }
  if (/(?:^| )hepatic biliary tree$/.test(norm)) return CARDS['intrahepatic biliary tree'];

  const vert = norm.match(ORDINAL_VERTEBRA);
  if (vert) {
    if (norm === 'cervical vertebra 1' || norm === 'first cervical vertebra') return CARDS.atlas;
    if (norm === 'cervical vertebra 2' || norm === 'second cervical vertebra') return CARDS.axis;
    return CARDS[`${vert[1]} vertebra`];
  }

  const stripped = stripSubpart(norm, true);
  if (stripped !== norm) {
    const fromStripped = lookupDirect(stripped);
    if (fromStripped) return fromStripped;
    const strippedVert = stripped.match(ORDINAL_VERTEBRA);
    if (strippedVert) return CARDS[`${strippedVert[1]} vertebra`];
  }

  // Strip trailing numeric suffix (e.g. "umbilical artery 1", "uncinate process 1")
  const noNum = norm.replace(/\s+\d+$/, '');
  if (noNum !== norm) {
    const fromNoNum = lookupDirect(noNum);
    if (fromNoNum) return fromNoNum;
  }

  if (norm === 'superior pulmonary vein' || norm === 'inferior pulmonary vein') {
    return CARDS['pulmonary vein'];
  }
  if (norm.endsWith('costal cartilage')) return CARDS['costal cartilage'];
  if (norm.endsWith('lingular bronchial tree')) return CARDS['lingular bronchial tree'];
  if (norm.endsWith('segmental bronchial tree')) return CARDS['segmental bronchial tree'];
  if (norm.includes('lingula') && norm.includes('bronchopulmonary segment')) {
    return CARDS.lingula;
  }
  if (norm.endsWith('bronchopulmonary segment')) {
    return CARDS['bronchopulmonary segment'];
  }
  if (/^hilum(?:\s+(?:upper|middle|lower))?$/.test(norm)) return CARDS['hilum of lung'];
  if (ORDINAL_RIB.test(norm)) return CARDS.rib;
  if (ORDINAL_METACARPAL.test(norm)) return CARDS.metacarpal;
  if (ORDINAL_METATARSAL.test(norm)) return CARDS.metatarsal;
  if (/\bphalanx\b/.test(norm)) return CARDS.phalanx;
  if (norm.startsWith('interosseous membrane')) return CARDS['interosseous membrane'];

  return undefined;
}

export const MEDICAL_CARD_COUNT = Object.keys(CARDS).length;
export const medicalCards = () => Object.values(CARDS);
