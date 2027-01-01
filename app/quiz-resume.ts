import { readStoredProgressRecords, readLocal, writeLocal, type Attempt, type LessonSet, type Session } from './studio.ts';

// An unfinished quiz lives apart from the study record and its backup file.
// It is only a place marker: answers are kept as they were graded.
const KEY = 'quizzes';
/** The longest answer a saved quiz can hold. The answer field stops here too. */
export const MAX_ANSWER = 500;
export const QUIZ_DAYS = 14;
const DAY_MS = 86_400_000;

type SavedQuiz = {
  at: number;
  priorGrade?: string;
  questions: string;
  index: number;
  order: number[];
  attempts: Attempt[];
  retry: boolean;
  typed: boolean;
  recallRound?: number;
  round?: number;
};
export type UnfinishedQuiz = { session: Session; typed: boolean; at: number };
export type QuizSnapshot = {
  quizzes: Record<string, unknown>;
  records: ReturnType<typeof readStoredProgressRecords>;
  lessons: Record<string, { lastTest?: number }>;
  undergraduateLessons: Record<string, { lastTest?: number }>;
};

export function readQuizSnapshot(): QuizSnapshot {
  return {
    quizzes: stored(),
    records: readStoredProgressRecords(),
    lessons: readLocal<Record<string, { lastTest?: number }>>('lessons', {}),
    undergraduateLessons: readLocal<Record<string, { lastTest?: number }>>('undergraduateLessons', {}),
  };
}

export const quizKey = (lesson: LessonSet) =>
  lesson.modules?.length && lesson.modules.every((l) => l.sex === 'male') ? `${lesson.id}-male` : lesson.id;

// Changes whenever a question, its choices or its accepted structures change.
export function questionMark(lesson: LessonSet) {
  const text = JSON.stringify(
    lesson.questions.map((q) => [q.prompt, q.recallPrompt, q.answer, q.options, q.correctIndex, q.correctIds]),
  );
  let hash = 5381;
  for (let i = 0; i < text.length; i++) hash = (Math.imul(hash, 33) ^ text.charCodeAt(i)) >>> 0;
  return `${lesson.questions.length}.${text.length}.${hash.toString(36)}`;
}

const object = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const whole = (v: unknown, max: number): v is number => Number.isInteger(v) && (v as number) >= 0 && (v as number) <= max;
const recent = (v: unknown, now: number) =>
  object(v) && typeof v.at === 'number' && v.at <= now + DAY_MS && now - v.at < QUIZ_DAYS * DAY_MS;

function stored(): Record<string, unknown> {
  const raw = readLocal<unknown>(KEY, null);
  return object(raw) ? raw : {};
}
const keep = (all: Record<string, unknown>, now: number) =>
  Object.fromEntries(Object.entries(all).filter(([, v]) => recent(v, now)));

// A retake can have the same clock time as its preceding result. Bind new
// checkpoints to that grade, ignoring ordinary reading and review activity.
function gradeFor(key: string, snapshot?: QuizSnapshot) {
  const record = (snapshot ? snapshot.records : readStoredProgressRecords())[key];
  // Retain the first-question guard for older, timestamp-only rows.
  const isUndergrad = key === 'body-directions' || key.startsWith('ug-');
  const fallback = !record && (snapshot
    ? (isUndergrad ? snapshot.undergraduateLessons : snapshot.lessons)
    : readLocal<Record<string, { lastTest?: number }>>(isUndergrad ? 'undergraduateLessons' : 'lessons', {}))[key]?.lastTest;
  const lastTest = record?.lastTest ?? (typeof fallback === 'number' && whole(fallback, Number.MAX_SAFE_INTEGER) ? fallback : undefined);
  return { lastTest, stamp: JSON.stringify([lastTest, record?.attempts]) };
}

function current(key: string, row: Record<string, unknown>, snapshot?: QuizSnapshot) {
  const { lastTest, stamp } = gradeFor(key, snapshot);
  if (row.priorGrade !== undefined) return row.priorGrade === stamp;
  // Legacy rows have no grade identity. Do not offer a checkpoint superseded
  // by a recorded result. Keep the stored bytes intact until explicit play.
  return lastTest == null || (typeof row.at === 'number' && row.at > lastTest);
}

export function saveQuiz(run: Session, typed: boolean, now = Date.now()) {
  // Opening a quiz without answering must not replace an earlier place.
  if (run.phase !== 'quiz' || !run.attempts.length || run.lesson.id === 'spotter') return;
  // Never replace a good save with one that could not be read back.
  if (run.attempts.some((a) => a.label.length > MAX_ANSWER)) return;
  const saved: SavedQuiz = {
    at: now,
    priorGrade: gradeFor(quizKey(run.lesson)).stamp,
    questions: questionMark(run.lesson),
    index: run.index,
    order: run.order,
    attempts: run.attempts,
    retry: run.retry,
    typed,
    recallRound: run.recallRound,
    round: run.lesson.round,
  };
  writeLocal(KEY, { ...keep(stored(), now), [quizKey(run.lesson)]: saved });
}

export function dropQuiz(lesson: LessonSet, now = Date.now()) {
  const all = stored();
  if (!Object.hasOwn(all, quizKey(lesson))) return;
  const next = keep(all, now);
  delete next[quizKey(lesson)];
  writeLocal(KEY, next);
}

export const dropAllQuizzes = () => writeLocal(KEY, {});

// Serialize checkpoint mutations across cooperating tabs. Keep the existing JSON format.
export function withQuizLock(change: () => void, unavailable: () => void, settled?: () => void) {
  if (typeof navigator === 'undefined' || !navigator.locks) {
    try {
      change();
    } finally {
      settled?.();
    }
    return;
  }
  const options = typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function'
    ? { signal: AbortSignal.timeout(3000) }
    : undefined;
  const request = options
    ? navigator.locks.request('atlas.studio.quizzes', options, change)
    : navigator.locks.request('atlas.studio.quizzes', change);
  void request.catch(unavailable).finally(() => settled?.());
}

// A cursor belongs to one open attempt. A missing checkpoint after a save
// means another tab finished or restarted it, not permission to recreate it.
export function quizCursor(start: Session) {
  const key = quizKey(start.lesson);
  const version = () => JSON.stringify(stored()[key]);
  const expectedGrade = gradeFor(key).stamp;
  const row = stored()[key];
  const superseded = start.attempts.length > 0 && (!object(row) || !current(key, row));
  let expected = version();
  let finished = false;
  return (next: Session, typed: boolean) => {
    if (finished || superseded || gradeFor(key).stamp !== expectedGrade || next.order !== start.order || version() !== expected) return false;
    if (next.phase === 'results') {
      dropQuiz(next.lesson);
      finished = true;
      if (Object.hasOwn(stored(), key)) return false;
    } else if (next.attempts.length) {
      saveQuiz(next, typed);
      expected = version();
    }
    return true;
  };
}

// The course quiz changes with each round. Read the round before rebuilding it.
export function savedRound(key: string, snapshot?: QuizSnapshot) {
  const all = snapshot ? snapshot.quizzes : stored();
  const saved = Object.hasOwn(all, key) ? all[key] : null;
  return object(saved) && whole(saved.round, 4) && current(key, saved, snapshot) ? saved.round : 0;
}

export function readQuiz(lesson: LessonSet, now = Date.now(), snapshot?: QuizSnapshot): UnfinishedQuiz | null {
  const all = snapshot ? snapshot.quizzes : stored();
  const v = Object.hasOwn(all, quizKey(lesson)) ? all[quizKey(lesson)] : null;
  if (!object(v) || !recent(v, now) || !current(quizKey(lesson), v, snapshot) || v.questions !== questionMark(lesson)) return null;
  const { order, attempts, index, retry, typed, recallRound } = v;
  const size = lesson.questions.length;
  if (!Array.isArray(order) || !order.length || !order.every((i) => whole(i, size - 1))) return null;
  if (new Set(order).size !== order.length || typeof retry !== 'boolean' || typeof typed !== 'boolean') return null;
  if (!retry && order.length !== size) return null;
  if (!whole(index, order.length - 1) || !Array.isArray(attempts) || !attempts.length) return null;
  if (attempts.length !== index && attempts.length !== index + 1) return null;
  if (recallRound !== undefined && (!whole(recallRound, Number.MAX_SAFE_INTEGER) || recallRound < 1)) return null;
  const answers: Attempt[] = [];
  for (const [i, a] of attempts.entries()) {
    if (!object(a) || typeof a.ok !== 'boolean' || typeof a.label !== 'string' || a.label.length > MAX_ANSWER) return null;
    if (a.typed !== undefined && typeof a.typed !== 'boolean') return null;
    if (a.skipped !== undefined && (a.skipped !== true || a.ok || a.option !== -1)) return null;
    const choices = lesson.questions[order[i]].options?.length ?? 0;
    if (a.typed && (a.option !== undefined || choices)) return null;
    if (a.option !== undefined && a.option !== -1 && !whole(a.option, choices - 1)) return null;
    answers.push({ ok: a.ok, label: a.label, option: a.option as number | undefined, ...(a.typed === true ? { typed: true } : {}), ...(a.skipped === true ? { skipped: true } : {}) });
  }
  return {
    at: v.at as number,
    typed,
    session: {
      lesson,
      phase: 'quiz',
      // An answered question is finished. Continue with the one after it.
      index: Math.min(answers.length, order.length - 1),
      order: [...order],
      attempts: answers,
      retry,
      ...(recallRound === undefined ? {} : { recallRound }),
    },
  };
}

export const quizPlace = ({ session }: UnfinishedQuiz) =>
  `question ${session.index + 1} of ${session.order.length}`;
export const startOver = (session: Session): Session => ({ ...session, index: 0, attempts: [] });
