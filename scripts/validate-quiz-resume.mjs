// An unfinished quiz must come back exactly as it was left, or not at all.
import assert from 'node:assert/strict';
import { PRACTICALS } from '../app/practicals.ts';
import { begin, beginRecall, mixedSet } from '../app/studio.ts';
import { dropQuiz, quizKey, quizPlace, readQuiz, savedRound, saveQuiz, startOver } from '../app/quiz-resume.ts';

const data = new Map();
globalThis.localStorage = { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, String(v)) };
const KEY = 'atlas.studio.quizzes';
const DAY = 86_400_000;
const now = 1_800_000_000_000;
const lab = PRACTICALS.find((l) => l.id === 'bronchial-tree');
const miss = { ok: false, label: 'esophagus', option: undefined };
const right = { ok: true, label: 'left main bronchus', option: undefined };
const raw = () => JSON.parse(data.get(KEY));
const edit = (change) => {
  const all = raw();
  change(all[lab.id]);
  data.set(KEY, JSON.stringify(all));
};

// Opening a quiz is not progress.
saveQuiz(begin(lab, 'quiz'), false, now);
assert.equal(readQuiz(lab, now), null);

// Answers, order, retry state and answer mode survive unchanged.
const run = { ...beginRecall(lab, { attempts: 1 }), attempts: [miss, right], index: 2 };
saveQuiz(run, true, now);
const back = readQuiz(lab, now);
assert.deepEqual(back.session, run);
assert.equal(back.typed, true);
assert.equal(quizPlace(back), 'question 3 of 5');
assert.deepEqual([...data.keys()], [KEY], 'study records are untouched');
saveQuiz(begin(lab, 'quiz'), false, now);
assert.deepEqual(readQuiz(lab, now).session, run, 'a fresh, unanswered quiz keeps the earlier place');
assert.deepEqual(startOver(run).order, run.order);
assert.equal(startOver(run).attempts.length, 0);

// An answered question is not asked again.
saveQuiz({ ...run, index: 1 }, true, now);
assert.equal(readQuiz(lab, now).session.index, 2);
const all5 = { ...run, index: 4, attempts: [miss, right, miss, miss, miss] };
saveQuiz(all5, false, now);
assert.deepEqual(readQuiz(lab, now).session, all5);
const retry = { ...begin(lab, 'quiz', 0, [1, 3]), attempts: [right], index: 1 };
saveQuiz(retry, false, now);
assert.deepEqual(readQuiz(lab, now).session, retry);

// Language switches should never translate the learner's own typed text.
const typed = { ...begin(lab, 'quiz'), order: [0, 1, 2, 3, 4], attempts: [{ ...miss, label: 'Mi respuesta', typed: true }], index: 1 };
saveQuiz(typed, true, now);
assert.deepEqual(readQuiz(lab, now).session, typed);

// Expiry and changed questions.
saveQuiz(run, true, now);
assert.ok(readQuiz(lab, now + 14 * DAY - 1));
assert.equal(readQuiz(lab, now + 14 * DAY), null);
const changed = { ...lab, questions: lab.questions.map((q, i) => (i ? q : { ...q, answer: 'Changed' })) };
assert.equal(readQuiz(changed, now), null);

// Damaged data is refused, never repaired.
for (const [name, change] of Object.entries({
  order: (v) => (v.order = [0, 0, 1, 2, 3]),
  range: (v) => (v.order[0] = 9),
  short: (v) => v.order.pop(),
  index: (v) => (v.index = 4),
  attempts: (v) => (v.attempts = 'x'),
  ok: (v) => (v.attempts[0].ok = 1),
  label: (v) => (v.attempts[0].label = {}),
  option: (v) => (v.attempts[0].option = 99),
  typed: (v) => delete v.typed,
  typedAnswer: (v) => (v.attempts[0].typed = 'yes'),
  round: (v) => (v.recallRound = -1),
  date: (v) => (v.at = now + 9 * DAY),
})) {
  saveQuiz(run, true, now);
  edit(change);
  assert.equal(readQuiz(lab, now), null, name);
}
for (const bad of ['{', '[]', '"x"', 'null', JSON.stringify({ [lab.id]: null })]) {
  data.set(KEY, bad);
  assert.equal(readQuiz(lab, now), null);
}

// The course quiz returns to the same round, separately for each track.
const male = PRACTICALS.filter((l) => l.sex === 'male');
const mixed = mixedSet(male, 3);
const course = { ...begin(mixed, 'quiz'), attempts: [miss], index: 1 };
saveQuiz(course, false, now);
assert.equal(quizKey(mixed), 'mixed-male');
assert.equal(savedRound('mixed-male'), 3);
assert.equal(readQuiz(mixedSet(male, savedRound('mixed-male')), now).session.index, 1);
assert.equal(readQuiz(mixedSet(male, 2), now), null);
assert.equal(readQuiz(mixedSet(PRACTICALS, 3), now), null);

saveQuiz(run, true, now);
dropQuiz(lab, now);
assert.equal(readQuiz(lab, now), null);
assert.ok(raw()['mixed-male'], 'finishing one quiz keeps the others');
console.log('Unfinished quizzes: saved place, expiry, changed questions and damaged data checked.');
