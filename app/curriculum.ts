import { reviewMap } from './question-links.ts';
import { BLOCKS } from './course-content.ts';
import { PRACTICALS, type Practical } from './practicals.ts';
import { HOME, sharedLab, UNDERGRADUATE } from './lessons/undergraduate.ts';
import { UNDERGRADUATE_READINGS } from './lessons/undergraduate-readings.ts';
import type { RecordsByLesson, StudyRecord } from './studio';

const lookup = new Map([...PRACTICALS, ...UNDERGRADUATE].map((l) => [l.id, l]));
export const labById = (id: string | null) => lookup.get(id ?? '');
export const plate = (id: string) => './plates/' + sharedLab(id) + '.webp';
/** The same picture for a 43 px list row. */
export const thumbnail = (id: string) => './plates/small/' + sharedLab(id) + '.webp';
export const chapters = BLOCKS.map((block, index) => ({
  ...block,
  index,
  labs: block.lessons.map((id) => lookup.get(id)).filter((l): l is Practical => !!l),
}));
export const orderedLabs = chapters.flatMap((b) => b.labs);

// The undergraduate level is a shorter route in the same regional order, with
// its own labs and readings. It opens with the vocabulary lab.
export type Level = 'undergraduate' | 'preclinical';
const undergraduate = chapters
  .map((b) => ({
    ...b,
    ...UNDERGRADUATE_READINGS[b.id],
    labs: UNDERGRADUATE.filter((l) => (HOME[l.id] ? HOME[l.id] === b.id : b.lessons.includes(sharedLab(l.id)))),
  }))
  .filter((b) => b.labs.length);
export const everyLab = [...undergraduate.flatMap((b) => b.labs), ...orderedLabs];
export const chapterFor = (id?: string) =>
  chapters.find((b) => b.id === id || b.lessons.includes(sharedLab(id ?? ''))) ??
  undergraduate.find((b) => b.labs.some((l) => l.id === id));
export const chaptersFor = (level: Level) => (level === 'undergraduate' ? undergraduate : chapters);
export const levelOf = (id: string): Level => (UNDERGRADUATE.some((l) => l.id === id) ? 'undergraduate' : 'preclinical');
// The undergraduate route needs both models, so the male filter applies to the preclinical level only.
export const labsFor = (level: Level, maleOnly: boolean) =>
  chaptersFor(level).flatMap((b) => b.labs).filter((l) => level === 'undergraduate' || !maleOnly || l.sex === 'male');

export function reviewIndex(lesson: Practical, qIndex: number) {
  const mapped = reviewMap[sharedLab(lesson.id)]?.[qIndex];
  if (mapped) return mapped - 1;
  const question = lesson.questions[qIndex];
  if (question?.correctIds) {
    const matched = lesson.steps.findIndex((s) =>
      s.highlight.some((id) => question.correctIds?.includes(id)),
    );
    if (matched !== -1) return matched;
  }
  return Math.min(qIndex, lesson.steps.length - 1);
}

function restoreRecord(value: Record<string, unknown>, lesson: Practical | undefined, count: number): StudyRecord | null {
  const bounded = (v: unknown, max = Number.MAX_SAFE_INTEGER): v is number =>
    typeof v === 'number' && Number.isSafeInteger(v) && v >= 0 && v <= max;
  const clean: StudyRecord = {};
  for (const field of [
    'score', 'best', 'total', 'step', 'round', 'attempts', 'streak', 'lastStudy', 'lastTest', 'nextReview',
  ] as const) {
    const v = value[field];
    if (v === undefined) continue;
    if (!bounded(v)) return null;
    clean[field] = v;
  }
  if ('read' in value) {
    if (typeof value.read !== 'boolean') return null;
    clean.read = value.read;
  }
  if ('misses' in value) {
    const misses = value.misses;
    if (!Array.isArray(misses) || !misses.every((m) => bounded(m)) || new Set(misses).size !== misses.length)
      return null;
    clean.misses = [...misses];
  }
  if (clean.round != null && (lesson || clean.round >= 5)) return null;
  if (clean.step != null && (!lesson || clean.step >= lesson.steps.length)) delete clean.step;
  const total = clean.total ?? count;
  if (
    total === 0 || total > count || (clean.score ?? 0) > total || (clean.best ?? 0) > count ||
    clean.misses?.some((m) => m >= total)
  )
    // The result describes a different set of questions. Ask for a new attempt.
    for (const field of ['score', 'best', 'total', 'misses', 'attempts', 'streak', 'lastTest', 'nextReview'] as const)
      delete clean[field];
  return clean.score == null && clean.step == null && clean.lastStudy == null && clean.read == null ? null : clean;
}

// Validate against the installed course before replacing any local progress.
// Older exports can be bare records, or predate a lab's current steps and
// questions. Restore what still applies and skip records that do not.
export function parseProgressBackup(raw: unknown): RecordsByLesson | null {
  const object = (v: unknown): v is Record<string, unknown> =>
    !!v && typeof v === 'object' && !Array.isArray(v);
  if (!object(raw)) return null;
  if ('app' in raw && raw.app !== 'Anatomy-Studio') return null;
  if ('version' in raw && raw.version !== 1) return null;
  const source = 'records' in raw ? raw.records : raw;
  if (!object(source)) return null;
  const next: RecordsByLesson = {};
  for (const [key, value] of Object.entries(source)) {
    const lesson = lookup.get(key);
    if (!lesson && key !== 'mixed' && key !== 'mixed-male') continue;
    const count =
      lesson?.questions.length ?? orderedLabs.filter((l) => key === 'mixed' || l.sex === 'male').length;
    const record = object(value) && restoreRecord(value, lesson, count);
    if (record) next[key] = record;
  }
  return Object.keys(next).length ? next : null;
}
