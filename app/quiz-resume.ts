import { readLocal, writeLocal, type Attempt, type LessonSet, type Session } from './studio.ts';

// An unfinished quiz lives apart from the study record and its backup file.
// It is only a place marker: answers are kept as they were graded.
const KEY = 'quizzes';
export const QUIZ_DAYS = 14;
const DAY_MS = 86_400_000;

type SavedQuiz = {
  at: number;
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

export function saveQuiz(run: Session, typed: boolean, now = Date.now()) {
  // Opening a quiz without answering must not replace an earlier place.
  if (run.phase !== 'quiz' || !run.attempts.length || run.lesson.id === 'spotter') return;
  const saved: SavedQuiz = {
    at: now,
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

// The course quiz changes with each round. Read the round before rebuilding it.
export function savedRound(key: string) {
  const all = stored();
  const saved = Object.hasOwn(all, key) ? all[key] : null;
  return object(saved) && whole(saved.round, 4) ? saved.round : 0;
}

export function readQuiz(lesson: LessonSet, now = Date.now()): UnfinishedQuiz | null {
  const all = stored();
  const v = Object.hasOwn(all, quizKey(lesson)) ? all[quizKey(lesson)] : null;
  if (!object(v) || !recent(v, now) || v.questions !== questionMark(lesson)) return null;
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
    if (!object(a) || typeof a.ok !== 'boolean' || typeof a.label !== 'string' || a.label.length > 500) return null;
    if (a.typed !== undefined && typeof a.typed !== 'boolean') return null;
    const choices = lesson.questions[order[i]].options?.length ?? 0;
    if (a.typed && (a.option !== undefined || choices)) return null;
    if (a.option !== undefined && a.option !== -1 && !whole(a.option, choices - 1)) return null;
    answers.push({ ok: a.ok, label: a.label, option: a.option as number | undefined, ...(a.typed === true ? { typed: true } : {}) });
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
