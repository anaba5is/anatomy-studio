import { answerShows } from './answer-parts.ts';
import { searchView } from './common-names.ts';
import type { Concept } from './anatomy';
import { defaultVisible, explanation, missingVesselSource, type Atlas, type SceneState, type Sex, type SystemId } from './anatomy.ts';
import { displayName } from './discovery.ts';
import { selectionKey } from './explorer-state.ts';
import { findNeighbors } from './neighbors.ts';
import type { Practical, PracticalStep, PracticalQuestion } from './practicals';

export function readLocal<T>(key: string, fallback: T): T {
  try {
    return JSON.parse(localStorage.getItem('atlas.studio.' + key) || 'null') ?? fallback;
  } catch {
    return fallback;
  }
}
export function writeLocal<T>(key: string, value: T) {
  try {
    localStorage.setItem('atlas.studio.' + key, JSON.stringify(value));
  } catch {
    /* Private browsing */
  }
}
export function initial(sex: Sex): SceneState {
  const visible = defaultVisible(sex);
  if (sex === 'female') visible.push('integumentary', 'donor-muscle');
  return {
    visible,
    skinOpacity: sex === 'female' ? 0.14 : 0.09,
    selected: [],
    rotate: false,
    isolate: false,
    reset: 0,
    explode: 0,
    grabScope: 'organ',
    view: 'three-quarter',
  };
}
// Search reassembles the reference and frames the selection in context.
// Selection and focus together also enable the occluded-structure hatch.
export function searchScene(sex: Sex, result: Concept, reset: number, nativeOnly = false): SceneState {
  const state = initial(sex);
  if (nativeOnly) state.visible = state.visible.filter((id) => id !== 'donor-muscle');
  return {
    ...state,
    selected: result.elements,
    focus: result.elements,
    view: searchView(result.id, result.name),
    reset,
  };
}
const organs: SystemId[] = [
  'cardiac',
  'respiratory',
  'digestive',
  'urinary',
  'endocrine',
  'reproductive',
  'brain',
  'nervous',
  'lymphatic',
];
// In the female atlas both optic nerves belong to Nervous system, while
// their receiving discs and both globes belong to Sensory organs.
export function organSystems(sex: Sex): SystemId[] {
  return sex === 'female' ? [...organs, 'sensory'] : organs;
}

export type Region = { id: string; title: string; description: string; elements: string[]; focus?: string[] };
// Without separate lips, the disconnected labial surfaces appear to float
// in front of the teeth. Keep the source parts available through search,
// focused views, the digestive layer and the parts inventory.
export function femaleOverviewExclusions(
  scene: Pick<SceneState, 'visible' | 'selected' | 'only'>, inventory: boolean,
  preset?: string,
) {
  if (scene.only) return [];
  const extras: string[] = [];
  if (scene.visible.includes('muscular') && scene.visible.includes('donor-muscle'))
    extras.push('VHF0009', 'VHF0047');
  // Three small samples of belly fat. They would lie on the muscles like patches.
  if (scene.visible.includes('muscular')) extras.push('HRAF0000', 'HRAF0001', 'HRAF0002');
  if (!inventory && scene.visible.includes('digestive')) {
    if (scene.visible.length > 1) extras.push('HRAF0453', 'HRAF0454');
    if (scene.visible.includes('skeletal') || preset === 'organs') extras.push('HRAF0452');
    // The cranium and maxilla share one mesh. Internal organs keeps the
    // brain and tongue exposed, leaving the hard palate and dental arches
    // for views with their bony support or an explicit digestive study.
    if (preset === 'organs')
      extras.push('HRAF0456', 'HRAF0457', 'HRAF0463', 'HRAF0465', 'HRAF0466');
  }
  return extras.filter(id => !scene.selected.includes(id));
}

// Penile vessels, testicular vessels, and the penile urethra lie in the
// external genital region. Keep their anatomical system classifications, but
// hide them in whole-body views whenever the reproductive layer is off unless
// explicitly selected or shown in a focused view (AS-152).
export const MALE_REPRODUCTIVE_ASSOCIATED_IDS = [
  'FJ3496', 'FJ3497', 'FJ3592', 'FJ3593', // dorsal arteries of penis
  'FJ2056', 'FJ2208', 'FJ3426', 'FJ3637', // dorsal veins of penis
  'FJ3532', 'FJ3617', 'FJ3533', 'FJ3618', // testicular arteries and veins
  'FJ3148',                                // male urethra (penile/spongy course)
] as const;

export function maleOverviewExclusions(
  scene: Pick<SceneState, 'visible' | 'selected' | 'only'>,
) {
  if (scene.only || scene.visible.includes('reproductive')) return [];
  return MALE_REPRODUCTIVE_ASSOCIATED_IDS.filter((id) => !scene.selected.includes(id));
}

export function visibleIds(atlas: Atlas, scene: SceneState) {
  if (scene.isolate) return scene.selected;
  const excluded = new Set(scene.hidden);
  if (scene.only) return scene.only.filter((id) => !excluded.has(id));
  const selected = new Set(scene.selected);
  return atlas.parts
    .filter((p) => !excluded.has(p.id) && (scene.visible.includes(p.system) || selected.has(p.id)))
    .map((p) => p.id);
}
export type Attempt = { ok: boolean; label: string; option?: number; typed?: boolean; skipped?: boolean };
export type LessonSet = Practical & { modules?: Practical[]; round?: number; spotterKeys?: string[] };
export type Session = {
  lesson: LessonSet;
  phase: 'learn' | 'quiz' | 'results';
  index: number;
  order: number[];
  attempts: Attempt[];
  retry: boolean;
  recallRound?: number;
};
export type StudyRecord = {
  step?: number;
  read?: boolean;
  score?: number;
  misses?: number[];
  attempts?: number;
  best?: number;
  lastStudy?: number;
  lastTest?: number;
  round?: number;
  total?: number;
  streak?: number;
  nextReview?: number;
};
const REVIEW_DAYS = [1, 3, 7, 14, 30];
const DAY_MS = 86_400_000;
export function isDueForReview(record: StudyRecord | undefined, now = Date.now()): boolean {
  if (record?.score == null) return false;
  return (record.misses?.length ?? 0) > 0 || (record.nextReview != null && record.nextReview <= now);
}
export type RecordsByLesson = Record<string, StudyRecord>;
export function begin(
  lesson: LessonSet,
  phase: 'learn' | 'quiz' = 'learn',
  step = 0,
  retry?: number[],
): Session {
  // Saved retry indices may refer to questions removed in a newer course.
  const pending =
    phase === 'quiz' && Array.isArray(retry)
      ? [...new Set(retry.filter((i) => Number.isInteger(i) && i >= 0 && i < lesson.questions.length))]
      : [];
  const order = pending.length ? pending : lesson.questions.map((_, i) => i);
  const index = phase === 'learn' ? Math.max(0, Math.min(lesson.steps.length - 1, Math.trunc(step) || 0)) : 0;
  return { lesson, phase, index, order, attempts: [], retry: pending.length > 0 };
}
// A full recall round is scored against the original lesson. Preserve
// canonical question indices so missed items still open the right teaching step.
export function beginRecall(lesson: Practical, record: StudyRecord): Session {
  const session = begin(lesson, 'quiz');
  const round = Math.max(1, Math.trunc(record.attempts ?? 0) + 1);
  // Start on a highlight even in labs that mix 3D questions and vignettes.
  const offset = (round - 1) % session.order.length;
  const order = [...session.order.slice(offset), ...session.order.slice(0, offset)];
  const target = order.findIndex((i) => lesson.questions[i].correctIds?.length);
  if (target > 0) order.unshift(...order.splice(target, 1));
  // A single 3D target can undo the rotation. Cycle the remaining prompts instead.
  if (offset && order.every((id, i) => id === i) && order.length > 2) order.push(...order.splice(1, 1));
  return {
    ...session,
    order,
    recallRound: round,
  };
}

// Shared links start a fresh round without exposing the sender's answers or history.
export function linkedLesson(lesson: LessonSet, params: URLSearchParams) {
  if (lesson.id === 'mixed') return begin(lesson, 'quiz');
  if (params.get('quiz') === 'recall' && lesson.questions.some((q) => q.correctIds?.length)) {
    return beginRecall(lesson, {});
  }
  return begin(lesson, params.has('quiz') ? 'quiz' : 'learn', Number(params.get('step')) - 1);
}

export function sourceLesson(run: Session) {
  return run.lesson.modules?.[run.order[run.index]] ?? run.lesson;
}

// Rotate the question per unit across five rounds. Grouping by model limits downloads.
export function mixedSet(units: Practical[], round = 0): LessonSet {
  const n = Number.isFinite(round) ? Math.max(0, Math.trunc(round)) % 5 : 0;
  const rotated = [...units.slice(n), ...units.slice(0, n)];
  const modules = rotated.sort((a, b) => a.sex.localeCompare(b.sex));
  return {
    id: 'mixed',
    title: 'Course quiz',
    summary: 'One question from each unit',
    minutes: 12,
    region: 'All regions',
    sex: modules[0].sex,
    objectives: [],
    steps: [],
    sources: [],
    modules,
    round: n,
    questions: modules.map((m) => m.questions[(units.indexOf(m) + n) % m.questions.length]),
  };
}
// Retry the exact round that generated these misses. Indices from an older
// or different track cannot safely be applied to a new question set.
export function cumulativeRetry(units: Practical[], saved: StudyRecord | undefined): Session | null {
  if (
    !saved ||
    saved.total !== units.length ||
    saved.score == null ||
    saved.round == null ||
    !Number.isInteger(saved.round) ||
    saved.round < 0 ||
    saved.round >= 5 ||
    !Array.isArray(saved.misses) ||
    !saved.misses.length
  )
    return null;
  const retry = begin(mixedSet(units, saved.round), 'quiz', 0, saved.misses);
  return retry.order.length === saved.misses.length && retry.retry ? retry : null;
}

export function spotterSet(atlas: Atlas, concepts: Concept[]): LessonSet {
  const sex: Sex = atlas.sex ?? 'male';
  const partMap = new Map(atlas.parts.map((p) => [p.id, p]));
  const visible = new Set(defaultVisible(sex));
  const valid = concepts.filter((c) => !missingVesselSource(atlas, c) && c.elements.length > 0 && c.elements.every((id) => partMap.has(id)));
  const keys = valid.map(c => selectionKey(atlas, c));
  const allSaved = [...new Set(valid.flatMap((c) => c.elements))];
  const questions = valid.map((c) => {
    const label = displayName(c.name);
    const first = partMap.get(c.elements[0])!;
    const neighborIds = findNeighbors(atlas, c, visible, 8).flatMap((n) => n.concept.elements);
    const only = [...new Set([...c.elements, ...neighborIds, ...allSaved])];
    const view = searchView(c.id, c.name);
    const angle = view === 'back' ? 180 : view === 'front' ? 0 : 25;
    return {
      prompt: `Identify the ${label}.`,
      recallPrompt: 'Name the highlighted structure.',
      answer: label,
      correctIds: c.elements,
      only,
      focus: c.elements,
      angle,
      explanation: explanation(c.name, first.system, sex),
    };
  });
  return {
    id: 'spotter',
    spotterKeys: keys.every((key): key is string => !!key) ? keys : undefined,
    title: 'Saved structures spotter',
    summary: `${questions.length} saved structure${questions.length === 1 ? '' : 's'}`,
    minutes: Math.max(2, Math.ceil(questions.length * 0.75)),
    region: 'Saved list',
    sex,
    objectives: [],
    steps: [],
    sources: [],
    questions,
  };
}

export function missedReviewSet(
  units: Practical[],
  records: Record<string, StudyRecord>,
): LessonSet | null {
  const pairs: { unit: Practical; qIdx: number }[] = [];
  for (const unit of units) {
    const misses = records[unit.id]?.misses;
    if (!Array.isArray(misses) || !misses.length) continue;
    for (const qIdx of new Set(misses)) {
      if (Number.isInteger(qIdx) && qIdx >= 0 && qIdx < unit.questions.length) {
        pairs.push({ unit, qIdx });
      }
    }
  }
  if (!pairs.length) return null;
  pairs.sort((a, b) => a.unit.sex.localeCompare(b.unit.sex));
  return {
    id: 'missed-review',
    title: 'Retry all missed',
    summary: `${pairs.length} missed question${pairs.length === 1 ? '' : 's'} across labs`,
    minutes: Math.max(2, Math.ceil(pairs.length * 0.75)),
    region: 'Review',
    sex: pairs[0].unit.sex,
    objectives: [],
    steps: [],
    sources: [],
    modules: pairs.map((p) => p.unit),
    questions: pairs.map((p) => p.unit.questions[p.qIdx]),
  };
}

// Only Next advances a guided reading. A section jump may preview material
// beyond the saved step, but cannot earn credit for the intervening steps.
export function advanceReading(old: StudyRecord | undefined, run: Session, beat: number, now = Date.now()) {
  const { lesson, phase, index } = run;
  if (phase !== 'learn' || old?.read || index !== (old?.step ?? 0)) return old;
  const beats = lesson.steps[index]?.beats;
  if (!beats || beat < 0 || beat >= beats.length) return old;
  const step = beat + 1 === beats.length ? index + 1 : index;
  const next = lesson.steps[step]?.beats;
  if (!next) return old;
  const read = step === lesson.steps.length - 1 && (step === index ? beat + 1 : 0) === next.length - 1;
  if (!read && step === index) return old;
  return { ...old, step, read, lastStudy: now };
}

export function recordSession(old: StudyRecord | undefined, run: Session, now = Date.now()): StudyRecord {
  const { lesson, phase, index, order, attempts, retry } = run;
  const record = { ...old, lastStudy: now };
  if (phase === 'learn') {
    record.step = index;
    record.read = old?.read === true || index === lesson.steps.length - 1;
  }
  if (phase === 'results') {
    record.misses = order.filter((_, i) => !attempts[i]?.ok);
    if (retry && old) {
      // Another tab may have finished a different round since this retry began.
      if ((old.round ?? 0) !== (lesson.round ?? 0)) return { ...old, lastStudy: now };
      // A retry only settles the questions it asked. Keep newer misses from another tab.
      record.misses.push(...(old.misses ?? []).filter((q) => !order.includes(q)));
    }
    record.lastTest = now;
    if (record.misses.length === 0) {
      // Same-session retakes must not turn a one-day interval into a month.
      if (old?.streak && old.nextReview != null && old.nextReview > now) {
        record.streak = old.streak;
        record.nextReview = old.nextReview;
      } else {
        const nextStreak = (old?.streak ?? 0) + 1;
        const days = REVIEW_DAYS[Math.min(nextStreak - 1, REVIEW_DAYS.length - 1)];
        record.streak = nextStreak;
        record.nextReview = now + days * DAY_MS;
      }
    } else {
      record.streak = 0;
      record.nextReview = now + DAY_MS;
    }
    if (!retry) {
      record.score = order.length - record.misses.length;
      record.total = order.length;
      record.best = Math.max(record.best ?? 0, record.score);
      record.attempts = (record.attempts ?? 0) + 1;
      record.round = lesson.round;
    }
  }
  return record;
}

const RECALL_ARTICLES = new Set(['the', 'an', 'of']);
const RECALL_SPELLING: Record<string, string> = {
  oesophagus: 'esophagus',
  oesophageal: 'esophageal',
  caecum: 'cecum',
  coeliac: 'celiac',
  calix: 'calyx',
  calyces: 'calyx',
  calices: 'calyx',
  '1st': 'first',
  '2nd': 'second',
  '3rd': 'third',
  '4th': 'fourth',
  '5th': 'fifth',
  '6th': 'sixth',
  '7th': 'seventh',
  '8th': 'eighth',
  '9th': 'ninth',
  '10th': 'tenth',
  '11th': 'eleventh',
  '12th': 'twelfth',
};
const RECALL_SYNONYMS: readonly (readonly string[])[] = [
  // Only accept shortened forms when the structure is unambiguous.
  ...['', 'left ', 'right '].flatMap((side) => [
    ['quadriceps femoris', 'quadriceps', 'quads'],
    ['biceps brachii', 'biceps'],
    ['triceps brachii', 'triceps'],
    ['deltoid', 'delts'],
    ['trapezius', 'traps'],
    ['pectoralis major', 'pecs'],
    ['triceps surae', 'calf muscles'],
  ].map((group) => group.map((name) => side + name))),
  ['fourth lumbar vertebra', 'L4', 'L4 vertebra'],
  ['cricoid cartilage', 'cricoid'],
  ['prostate', 'prostate gland'],
  ['right hip bone', 'right os coxae', 'right coxal bone'],
  ['internal jugular vein', 'IJV'],
  ['seminal vesicles', 'seminal vesicle'],
  ['minor calyx', 'minor calyces'],
  ['right superior segment of lower lobe', 'superior segment of right lower lobe', 'right lower lobe superior segment', 'right s6', 'rs6'],
  ['right middle lobe segments', 'segments of the right middle lobe', 'right middle lobe segment', 'right middle lobe', 'rml'],
  ['left internal abdominal oblique', 'left internal oblique'],
  ['inferior vena cava', 'ivc'],
  ['superior vena cava', 'svc'],
  ['left anterior descending', 'left anterior descending artery', 'lad', 'anterior interventricular artery'],
  ['left circumflex', 'left circumflex artery', 'lcx', 'lcx artery', 'circumflex artery'],
  ['right coronary artery', 'rca'],
  ['left coronary artery', 'lca', 'left main coronary artery', 'lmca'],
  ['anterior cruciate ligament', 'acl'],
  ['posterior cruciate ligament', 'pcl'],
  ['right anterior cruciate ligament', 'right acl', 'r acl'],
  ['right posterior cruciate ligament', 'right pcl', 'r pcl'],
  ['right tibial collateral ligament', 'right medial collateral ligament', 'right mcl', 'r mcl'],
  ['medial collateral ligament', 'mcl', 'tibial collateral ligament'],
  ['lateral collateral ligament', 'lcl', 'fibular collateral ligament'],
  ['anterior cerebral artery', 'aca'],
  ['middle cerebral artery', 'mca'],
  ['left middle cerebral artery', 'lmca', 'left mca', 'l mca'],
  ['right middle cerebral artery', 'rmca', 'right mca', 'r mca'],
  ['posterior cerebral artery', 'pca'],
  ['anterior communicating artery', 'acom', 'acomm', 'acoma'],
  ['posterior communicating artery', 'pcom', 'pcomm', 'pcoma'],
  ['superior mesenteric artery', 'sma'],
  ['inferior mesenteric artery', 'ima'],
  ['superior mesenteric vein', 'smv'],
  ['atlas', 'c1', 'c1 vertebra', 'first cervical vertebra'],
  ['axis', 'c2', 'c2 vertebra', 'second cervical vertebra'],
  ['twelfth thoracic vertebra', 't12', 't12 vertebra'],
  ['lingula of the left upper lobe', 'lingula', 'left lingula', 'lingula of left lung'],
  ['right pulmonary artery', 'rpa'],
  ['left pulmonary artery', 'lpa'],
  ['left main bronchus', 'left primary bronchus', 'lmb'],
  ['right main bronchus', 'right primary bronchus', 'rmb'],
  ['right ventricle', 'rv'],
  ['left ventricle', 'lv'],
  ['right atrium', 'ra'],
  ['left atrium', 'la'],
  ['flexor retinaculum', 'transverse carpal ligament'],
  ['adrenal gland', 'adrenal glands', 'suprarenal gland', 'suprarenal glands', 'adrenal', 'suprarenal'],
  ['celiac trunk', 'celiac artery', 'celiac axis'],
  ['left renal vein', 'lrv'],
  ['urinary bladder', 'bladder'],
  ['cervix', 'uterine cervix', 'cervix uteri'],
  ['manubrium', 'manubrium of sternum', 'manubrium sterni'],
  ['diaphragm', 'thoracic diaphragm'],
  ['renal columns', 'renal column', 'columns of bertin', 'column of bertin', 'bertin columns'],
  ['right flexor carpi ulnaris', 'right fcu', 'r fcu'],
  ['aortic valve', 'aortic semilunar valve'],
  ['gluteus maximus', 'glute max'],
  ['gluteus medius', 'glute med'],
];

function normalizeRecallTokens(value: string): string[] {
  return value
    .toLowerCase()
    // Vertebral levels are commonly written with a separator, e.g. C-1.
    .replace(/\b([ctl])\s*[-.]\s*(\d{1,2})\b/g, '$1$2')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .split(/\s+/)
    // Keep a final "a", even before a second letter, so "papilla a/b" cannot match "papilla b".
    .filter((token, index, tokens) => token.length > 0 && !RECALL_ARTICLES.has(token)
      && (token !== 'a' || index === tokens.length - 1
        || (index > 0 && index === tokens.length - 2 && /^[a-z]$/.test(tokens[index + 1]))))
    .map((token) => RECALL_SPELLING[token] ?? token);
}

// Treating any tissue word as optional accepted e.g. "left circumflex vein"
// for "left circumflex artery". Match explicit aliases first, and allow
// conventional muscle/bone suffixes only for known structures.
const optionalMuscle =
  /^(?:(?:left|right) )?(?:trapezius|erector spinae|supraspinatus|infraspinatus|subscapularis|biceps brachii|deltoid|pronator teres|flexor carpi ulnaris|gluteus maximus|gluteus medius|rectus femoris|gastrocnemius|rectus abdominis|lateral rectus|inferior rectus|superior oblique|diaphragm|internal (?:abdominal )?oblique)$/;
const optionalBone =
  /^(?:(?:left|right) )?(?:atlas|axis|sacrum|scaphoid|trapezium|clavicle|humerus|scapula|femur|tibia|fibula|patella|talus|calcaneus|temporal|occipital)$/;

function recallTokensMatch(a: string[], b: string[]): boolean {
  const canonical = (tokens: string[]) => {
    const phrase = tokens.join(' ');
    const stem = tokens.slice(0, -1).join(' ');
    const last = tokens.at(-1);
    if (last === 'muscle' && optionalMuscle.test(stem)) return stem;
    if (last === 'bone' && optionalBone.test(stem)) return stem;
    return phrase;
  };
  return !!a.length && !!b.length && canonical(a) === canonical(b);
}

export function recallNeedsSide(answer: string) {
  const unsided = answer.replace(/^(right|left) /i, '');
  return unsided !== answer && !matchRecallAnswer(unsided, answer);
}

// A picking question can accept several meshes for one named structure.
export function recallPrompt(question: PracticalQuestion) {
  const prompt = question.recallPrompt ?? question.prompt.replace(/\b(Select|Locate|Identify|select|locate|identify)\b/, verb =>
    verb[0] === verb[0].toUpperCase() ? 'Name' : 'name',
  );
  return recallNeedsSide(question.answer) ? prompt + ' Include the side.' : prompt;
}

// "Right renal pelvis" is a full answer to "Renal pelvis" when the shown part is the right one.
// Drop the side only if every shown part is on it. The wrong side stays wrong.
export function withoutShownSide(typed: string, answer: string, shown: (string | undefined)[]) {
  if (/\b(left|right)\b/i.test(answer)) return typed;
  const sides = new Set(shown.map((name) =>
    (/^(left|right)\b/i.exec(displayName(name ?? '')) ?? /\bof (left|right) \w+$/i.exec(name ?? ''))?.[1].toLowerCase()));
  const [side] = sides;
  return sides.size === 1 && side ? typed.replace(new RegExp(`^\\s*${side}\\s+`, 'i'), '') : typed;
}

export function gradeRecallAnswer(
  typed: string, lesson: LessonSet, question: PracticalQuestion, surface: string | undefined,
  acceptsTranslation: (input: string, answer: string) => boolean, shown: (string | undefined)[] = [],
) {
  // Authored questions can accept the model's exact label. A saved concept can
  // share one surface with a different structure, so grade the saved name alone.
  const alias = lesson.id !== 'spotter' && question.correctIds?.length === 1 ? surface : undefined;
  // Accept the exact displayed reordering of a single surface's trailing side.
  // Do not pass this extra form through synonyms or token stripping.
  const sided = alias?.match(/^([a-z ]+) \((left|right)\)$/i);
  if (alias && sided && /^[a-z ]+$/i.test(typed)) {
    const label = displayName(alias).toLowerCase();
    if (label === (sided[2] + ' ' + sided[1]).toLowerCase() && typed.toLowerCase() === label) return true;
  }
  return matchRecallAnswer(typed, question.answer, alias ? [alias] : undefined)
    || (lesson.id !== 'spotter' && matchRecallAnswer(withoutShownSide(typed, question.answer, shown), question.answer))
    || acceptsTranslation(typed, question.answer)
    || (!!alias && acceptsTranslation(typed, displayName(alias)));
}

export function matchRecallAnswer(typed: string, answer: string, aliases?: string[]): boolean {
  // Dropping a word in another script can hide a side or a "not", as in "левая RCA".
  // The active language still checks these answers in full.
  if (/[\p{L}\p{M}\p{N}]/u.test(typed.replace(/[a-z0-9]/gi, ''))) return false;
  const typedTokens = normalizeRecallTokens(typed);
  if (!typedTokens.length) return false;
  const baseTargets = [answer, ...(aliases ?? [])].map(normalizeRecallTokens).filter((t) => t.length > 0);
  const expanded: string[][] = [...baseTargets];
  for (const group of RECALL_SYNONYMS) {
    const groupTokens = group.map(normalizeRecallTokens);
    if (baseTargets.some((target) => groupTokens.some((member) => recallTokensMatch(target, member)))) {
      expanded.push(...groupTokens);
    }
  }
  return expanded.some((candidate) => recallTokensMatch(typedTokens, candidate));
}

export type LessonSceneOptions = {
  recallMode?: boolean;
  randomizeAngle?: boolean;
};

export function reviewAngleShift(run: Session): number {
  if (run.phase !== 'quiz') return 0;
  if (run.recallRound) {
    const question = run.lesson.questions[run.order[run.index]];
    if (!question.correctIds?.length) return 0;
    const direction = (run.recallRound + run.order[run.index]) % 2 ? 1 : -1;
    return direction * (Math.floor(run.recallRound / 2) % 2 ? 28 : 18);
  }
  if (!run.retry && !run.lesson.modules) return 0;
  const seed = (run.lesson.round ?? 1) + run.index + (run.retry ? 1 : 0);
  return seed % 2 === 0 ? 28 : -28;
}

export function lessonScene(run: Session, reset: number, options?: LessonSceneOptions): SceneState {
  const { phase, lesson, index, order } = run;
  const step = phase === 'learn' ? lesson.steps[index] : null;
  const question = lesson.questions[order[index]];
  const target = step ?? question;
  const is3dQuiz = !step && !!question.correctIds?.length;
  const angleShift = options?.randomizeAngle ? reviewAngleShift(run) : 0;
  return {
    ...initial(sourceLesson(run).sex),
    view: 'front',
    only: target.only,
    // A find-it question frames everything shown, so the camera cannot point at the answer.
    focus: is3dQuiz && !options?.recallMode ? target.only : target.focus ?? target.only,
    focusBounds: target.focusBounds,
    sheets: target.sheets,
    angle: (target.angle ?? 0) + angleShift,
    tilt: step?.tilt,
    selected: step ? step.highlight : is3dQuiz && options?.recallMode ? question.correctIds! : [],
    reset,
    hideHints: true,
    monochrome: is3dQuiz,
  };
}

// A spotter may score one landmark within a broader teaching step. Use the
// same selection for the scene and its text, leaving the guided lesson intact.
export function reviewDemonstration(step: PracticalStep, question: PracticalQuestion): PracticalStep {
  const highlight = question.correctIds?.filter((id) => step.only.includes(id));
  if (!highlight?.length) return step;
  if (step.highlight.length === highlight.length && step.highlight.every((id) => highlight.includes(id)))
    return step;

  const neutral = (text: string) => text.replace(/\bhighlighted /gi, '');
  return {
    ...step,
    highlight,
    text: neutral(step.text),
    cue: step.cue && neutral(step.cue),
    clinical: step.clinical && neutral(step.clinical),
  };
}

/** The parts an answer names, including a written answer that matches a taught structure. */
export function answerParts(lesson: LessonSet, question: PracticalQuestion): string[] {
  if (question.correctIds?.length) return question.correctIds;
  const shows = answerShows[lesson.id]?.[question.answer];
  if (shows && 'box' in shows) return [];
  const find = (wanted: string) => {
    const same = (name: string) => name.toLowerCase() === wanted.trim().toLowerCase();
    for (const { name, ids, aliases } of [...(lesson.notes ?? []), ...(lesson.names ?? [])] as { name: string; ids: string[]; aliases?: string[] }[]) {
      if (!same(name) && !aliases?.some(same)) continue;
      const visible = ids.filter((id) => question.only.includes(id));
      if (visible.length) return visible;
    }
    return [];
  };
  return (shows ?? [question.answer]).flatMap(find);
}

/** Show one answer where its question was asked. A longer lab can fall back to the step that teaches it. */
export function resultScene(run: Session, index: number, step: number | undefined, reset: number): SceneState {
  const at: Session = { ...run, phase: 'quiz', index };
  const lesson = sourceLesson(at);
  const question = at.lesson.questions[at.order[index]];
  const selected = answerParts(lesson, question);
  const shows = answerShows[lesson.id]?.[question.answer];
  // Short beginner steps cover several parts, so their highlight can name the wrong one.
  if (!selected.length && !shows && step !== undefined && lesson.steps[step]?.sizes) return reviewScene(at, step, reset);
  return {
    ...lessonScene(at, reset),
    selected,
    monochrome: false,
    ...(shows && 'box' in shows ? { focusBounds: shows.box } : {}),
  };
}

export function reviewScene(run: Session, stepIndex: number, reset: number): SceneState {
  const lesson = sourceLesson(run);
  const scene = lessonScene(begin(lesson, 'learn', stepIndex), reset);
  const question = run.lesson.questions[run.order[run.index]];
  return { ...scene, selected: reviewDemonstration(lesson.steps[stepIndex], question).highlight };
}

// Only keep a mounted whole-body scene. A cached manifest alone does not
// establish that its geometry is loaded. Mixed rounds can change reference.
export function canReuseExplorer(
  lesson: LessonSet, activeKey: string, atlas: Atlas | null, ready: boolean,
): boolean {
  const sameSex = !lesson.modules || lesson.modules.every((m) => m.sex === activeKey);
  return ready && sameSex && activeKey === lesson.sex && !!atlas && verifiedScene(lesson, atlas);
}

function validProgress(raw: unknown): RecordsByLesson {
  const object = (v: unknown): v is Record<string, unknown> =>
    !!v && typeof v === 'object' && !Array.isArray(v);
  if (!object(raw) || Object.hasOwn(raw, 'records') || Object.hasOwn(raw, 'app') || Object.hasOwn(raw, 'version'))
    return {};
  const bounded = (v: unknown, max = Number.MAX_SAFE_INTEGER): v is number =>
    typeof v === 'number' && Number.isSafeInteger(v) && v >= 0 && v <= max;
  const valid: RecordsByLesson = {};
  for (const [key, value] of Object.entries(raw)) {
    if (!key || key === '__proto__' || key === 'constructor' || key === 'prototype' || !object(value)) continue;
    const clean: StudyRecord = {};
    let ok = true;
    for (const field of [
      'score', 'best', 'total', 'step', 'round', 'attempts', 'streak', 'lastStudy', 'lastTest', 'nextReview',
    ] as const) {
      const v = value[field];
      if (v === undefined) continue;
      if (!bounded(v)) { ok = false; break; }
      clean[field] = v;
    }
    if (!ok) continue;
    if (Object.hasOwn(value, 'read')) {
      if (typeof value.read !== 'boolean') continue;
      clean.read = value.read;
    }
    if (Object.hasOwn(value, 'misses')) {
      const misses = value.misses;
      if (!Array.isArray(misses) || !misses.every((m) => bounded(m, 1000)) || new Set(misses).size !== misses.length)
        continue;
      clean.misses = [...misses];
    }
    if (clean.score == null && clean.step == null && clean.lastStudy == null && clean.read == null) continue;
    valid[key] = clean;
  }
  return valid;
}

// Older tabs replace the entire lessons map. They must never own new undergraduate saves.
const undergraduateKey = 'undergraduateLessons';
const undergraduateId = (id: string) => id === 'body-directions' || id.startsWith('ug-');

function partition(records: RecordsByLesson, undergraduate: boolean) {
  return Object.fromEntries(Object.entries(records).filter(([id]) => undergraduateId(id) === undergraduate));
}

export function createProgressStore() {
  const keys = ['atlas.studio.' + undergraduateKey, 'atlas.studio.lessons'];
  let memoryOnly = false;
  let last: RecordsByLesson = {};

  function decode(raw: string | null) {
    if (raw === null) return { records: {}, damaged: false };
    let value: unknown;
    try {
      value = JSON.parse(raw);
    } catch {
      value = null;
    }
    const records = validProgress(value);
    // Preserve both originals if either map is damaged. Keep usable rows for export.
    const damaged = !value || typeof value !== 'object' || Array.isArray(value) ||
      Object.keys(value).length !== Object.keys(records).length;
    return { records, damaged };
  }

  function snapshot() {
    if (memoryOnly) return;
    try {
      const raw = keys.map(key => localStorage.getItem(key));
      const { records: legacy, damaged } = decode(raw[1]);
      const separate = decode(raw[0]);
      const scoped = partition(separate.records, true);
      const invalid = separate.damaged || Object.keys(scoped).length !== Object.keys(separate.records).length;
      if (damaged || (invalid && Object.keys(legacy).some(undergraduateId))) memoryOnly = true;
      // A valid, explicitly empty split map still supersedes old undergraduate rows.
      last = raw[0] === null || invalid
        ? { ...legacy, ...scoped }
        : { ...partition(legacy, false), ...scoped };
      return { raw, legacy, invalid };
    } catch {
      memoryOnly = true;
    }
  }

  function read() {
    snapshot();
    return last;
  }

  function update(change: (latest: RecordsByLesson) => RecordsByLesson) {
    const state = snapshot();
    const next = change(last);
    if (state && !memoryOnly && next !== last) {
      const { raw, legacy } = state;
      const migrate = raw[0] === null && Object.keys(legacy).some(undergraduateId);
      const expected = [...raw];
      const written: number[] = [];
      const unchanged = () => keys.every((key, i) => localStorage.getItem(key) === expected[i]);
      try {
        // Check just before each write and verify both keys afterwards. This is not a lock.
        for (const [i, key] of keys.entries()) {
          const scoped = i === 0;
          const records = partition(next, scoped);
          if (!migrate && JSON.stringify(records) === JSON.stringify(partition(last, scoped))) continue;
          if (scoped && state.invalid) throw new Error('Invalid progress');
          // Keep shadowed older-client rows intact when the split map already exists.
          const data = JSON.stringify(!scoped && !migrate ? { ...partition(legacy, true), ...records } : records);
          if (!unchanged()) throw new Error('Progress changed');
          localStorage.setItem(key, data);
          expected[i] = data;
          written.push(i);
        }
        if (!unchanged()) throw new Error('Progress not saved');
      } catch {
        memoryOnly = true;
        // Undo only our own writes. Never overwrite a different value from another tab.
        for (const i of written.reverse()) {
          try {
            const current = localStorage.getItem(keys[i]);
            const before = raw[i];
            if (current === before) continue;
            if (current !== expected[i]) break;
            if (before === null) localStorage.removeItem(keys[i]);
            else localStorage.setItem(keys[i], before);
            if (localStorage.getItem(keys[i]) !== before) break;
          } catch {
            break;
          }
        }
      }
    }
    last = next;
    return next;
  }

  // Queue callbacks, not snapshots. Only the synchronous read/change/write holds the lock.
  let pending = Promise.resolve();
  function save(change: Parameters<typeof update>[0]) {
    const result = pending.then(async () => {
      if (memoryOnly || typeof navigator === 'undefined' || !navigator.locks) return update(change);
      let entered = false;
      try {
        const options = typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function'
          ? { signal: AbortSignal.timeout(3000) }
          : undefined;
        const run = () => {
          entered = true;
          return update(change);
        };
        return await (options
          ? navigator.locks.request('atlas.studio.progress', options, run)
          : navigator.locks.request('atlas.studio.progress', run));
      } catch (error) {
        if (entered) throw error;
        // Denied or timed-out locks cannot safely fall back to unlocked writes.
        read();
        memoryOnly = true;
        return update(change);
      }
    });
    pending = result.then(() => {}, () => {});
    return result;
  }

  async function forExport() {
    await pending;
    return read();
  }
  return { read, update, save, forExport, isTemporary: () => memoryOnly };
}

export function readStoredProgressRecords(): RecordsByLesson {
  return createProgressStore().read();
}

export function verifiedScene(lesson: Practical, atlas: Atlas) {
  if (lesson.sex !== atlas.sex) return false;
  const ids = new Set(atlas.parts.map((p) => p.id));
  const geometry = (s: { only: string[]; focus?: string[] }) =>
    s.only.length > 0 &&
    s.only.every((id) => ids.has(id)) &&
    (!s.focus || s.focus.every((id) => ids.has(id)));
  return (
    lesson.steps.every((s) => geometry(s) && s.highlight.every((id) => s.only.includes(id))) &&
    lesson.questions.every(
      (q) =>
        geometry(q) &&
        (q.correctIds?.length
          ? q.correctIds.every((id) => q.only.includes(id))
          : !!q.options &&
            q.correctIndex != null &&
            q.correctIndex >= 0 &&
            q.correctIndex < q.options.length),
    )
  );
}
