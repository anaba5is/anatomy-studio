import { planRestore, restoreProgress } from '../app/progress-restore.ts';
import assert from 'node:assert/strict';
import { chapterFor, chapters, chaptersFor, everyLab, labsFor, orderedLabs, parseProgressBackup, reviewIndex } from '../app/curriculum.ts';
import { PRACTICALS } from '../app/practicals.ts';
import { HOME, sharedLab, UNDERGRADUATE } from '../app/lessons/undergraduate.ts';
import { UNDERGRADUATE_BLOCKS } from '../app/lessons/undergraduate-readings.ts';
import { reviewMap, connections } from '../app/question-links.ts';
import { initial, mixedSet } from '../app/studio.ts';
import { spread, movePiece, undoMove, holdSelection, held } from '../app/dissection.ts';

const allIds = PRACTICALS.map((l) => l.id);
assert.equal(new Set(chapters.map((b) => b.id)).size, chapters.length);
assert.deepEqual(chapters.flatMap((b) => b.lessons).sort(), [...allIds].sort());
assert.equal(orderedLabs.length, allIds.length);
// The undergraduate level has its own labs and must leave the preclinical ones alone.
const route = labsFor('undergraduate', true);
const byId = (a, b) => a.id.localeCompare(b.id);
assert.deepEqual([...route].sort(byId), [...UNDERGRADUATE].sort(byId));
assert.equal(route[0].id, 'body-directions');
assert(route.some((l) => l.sex === 'female'), 'The male filter must not shorten the undergraduate level');
assert(route.every((l) => !allIds.includes(l.id) && chapterFor(l.id)));
assert.deepEqual(labsFor('preclinical', false), orderedLabs);
// Beginners follow a two-semester systemic sequence with their own short readings,
// and the preclinical regional blocks stay as they are.
const beginner = chaptersFor('undergraduate');
assert.equal(beginner.length, 11);
assert.equal(new Set(beginner.map((b) => b.id)).size, beginner.length);
assert.deepEqual(beginner.map((b) => b.id), UNDERGRADUATE_BLOCKS.map((b) => b.id));
assert.deepEqual(beginner.flatMap((b) => b.lessons).sort(), UNDERGRADUATE.map((l) => l.id).sort());
assert.equal(beginner.flatMap((b) => b.labs).length, UNDERGRADUATE.length);
for (const block of beginner) {
  assert(block.labs.length > 0, block.id);
  assert(block.title && block.summary && block.systems.length > 0 && block.objectives.length > 0, block.id);
  assert(block.sources.length >= 1, block.id);
  assert.equal(chapterFor(block.id)?.id, block.id);
  for (const lab of block.labs) assert.equal(chapterFor(lab.id)?.id, block.id, lab.id);
  for (const s of block.sections) {
    const words = s.text.split(/\s+/).length;
    assert(s.title && words >= 25 && words <= 70, block.id + ': ' + s.title + ' has ' + words + ' words');
  }
  for (const s of block.sources) assert.equal(new URL(s.url).protocol, 'https:', block.id);
}
assert.equal(chapterFor('ug-glands')?.id, 'ug-endocrine');
assert.equal(chapterFor('body-directions')?.id, 'ug-orientation');
assert.equal(chapterFor('thoracic-map')?.id, 'foundations');
assert.equal(chapterFor('foundations')?.id, 'foundations');
assert.equal(everyLab.length, allIds.length + route.length);
// Rewording must not change what a lab shows or which answer is right.
const limbs = new Set(['scapular-winging', 'axillary-injury', 'arm-pulses', 'wrist-hand', 'thigh-compartments', 'foot-drop'].map((id) => 'ug-' + id));
assert.equal(route.filter((l) => limbs.has(l.id)).length, limbs.size);
for (const lab of route) {
  const source = PRACTICALS.find((l) => l.id === sharedLab(lab.id));
  if (!source || HOME[lab.id]) { assert(HOME[lab.id], lab.id); continue; }
  assert.equal(lab.steps.length, source.steps.length);
  lab.steps.forEach((s, i) => {
    const from = source.steps[i];
    assert.deepEqual([s.highlight, s.focus], [from.highlight, from.focus], lab.id);
    // The limb labs add bones around the same nerves and arteries, and may turn the view.
    if (limbs.has(lab.id)) assert(s.highlight.every((id) => s.only.includes(id)) && s.only.length >= from.only.length, lab.id);
    else assert.deepEqual([s.only, s.angle], [from.only, from.angle], lab.id);
  });
  if (limbs.has(lab.id)) {
    // Their own questions: a mix of formats, and the correct choice moves around.
    const places = lab.questions.filter((q) => q.options).map((q) => q.correctIndex);
    assert(places.length >= 2 && places.length < lab.questions.length && new Set(places).size === places.length, lab.id);
    continue;
  }
  lab.questions.forEach((q, i) => assert.deepEqual([q.correctIds, q.correctIndex, q.answer], [source.questions[i].correctIds, source.questions[i].correctIndex, source.questions[i].answer]));
}
const firstLab = orderedLabs[0];
const saved = { [firstLab.id]: { step: 2, score: 4, misses: [1], total: 5, streak: 0 } };
assert.deepEqual(parseProgressBackup(saved), saved);
assert.deepEqual(parseProgressBackup({ app: 'Anatomy-Studio', version: 1, records: saved }), saved);
assert.deepEqual(parseProgressBackup({ ...saved, removed: { step: 1 } }), saved);
for (const invalid of [
  {},
  [],
  null,
  { records: {} },
  { app: 'other', records: saved },
  { version: 2, records: saved },
  { removed: { score: 2 } },
  { [firstLab.id]: { step: -1 } },
  ...[
    { score: 8 },
    { score: 2.5 },
    { score: -1 },
    { score: 1, misses: [1, 1] },
    { score: 1, misses: [5] },
    { score: 1, misses: [-1] },
    { step: firstLab.steps.length },
    { score: 1, streak: -1 },
    { score: 1, round: 1 },
  ].map((item) => ({ [firstLab.id]: item })),
])
  assert.equal(parseProgressBackup(invalid), null, JSON.stringify(invalid));
// A lab can lose steps or questions after a reader last opened it. Keep what
// still applies, and never let one old record block the rest of a backup.
const secondLab = orderedLabs[1];
const current = { [secondLab.id]: { score: 3, total: secondLab.questions.length } };
const count = firstLab.questions.length;
for (const [old, kept] of [
  [{ step: firstLab.steps.length, lastStudy: 9 }, { lastStudy: 9 }],
  [{ step: 1, lastStudy: 9, score: count + 1, best: count + 1, total: count + 1, misses: [count], nextReview: 9 }, { step: 1, lastStudy: 9 }],
  [{ step: firstLab.steps.length }, null],
  [{ score: -1 }, null],
  ['damaged', null],
])
  assert.deepEqual(
    parseProgressBackup({ app: 'Anatomy-Studio', version: 1, records: { [firstLab.id]: old, ...current } }),
    kept ? { [firstLab.id]: kept, ...current } : current,
    JSON.stringify(old),
  );
// A quiz opened but never answered can export only lastStudy.
const graded = { ...saved[firstLab.id], lastStudy: 10, lastTest: 9, nextReview: 30 };
for (const value of [{ lastStudy: 2 }, { lastStudy: 2, total: count + 1, score: count + 1 }]) {
  const parsed = parseProgressBackup({ [firstLab.id]: value });
  assert.deepEqual(restoreProgress({ [firstLab.id]: graded }, parsed)[firstLab.id], graded);
}
assert.deepEqual(restoreProgress(saved, { [firstLab.id]: { lastStudy: 20 } })[firstLab.id],
  { ...saved[firstLab.id], lastStudy: 20 });
assert.deepEqual(restoreProgress(saved, { [firstLab.id]: { step: 0 } }), { [firstLab.id]: { step: 0 } });

// Review the whole import before replacing a grade, even a zero. Cancel leaves both rows alone.
const device = { [firstLab.id]: { ...graded, score: 0, misses: [0, 1, 2, 3, 4] } };
const incoming = parseProgressBackup({ [firstLab.id]: { step: 0 }, ...current });
const review = planRestore(device, incoming);
assert.equal(review.next, device);
assert.deepEqual(review.pending, device);
assert.notEqual(review.pending[firstLab.id].misses, device[firstLab.id].misses);
assert.deepEqual(planRestore(device, incoming, review.pending), { next: incoming, pending: null });

// A reading-only difference is harmless at first, but a changed snapshot invalidates prior approval.
const changed = { [firstLab.id]: { ...device[firstLab.id], lastStudy: 11 } };
assert.equal(planRestore(device, changed).pending, null);
const stale = planRestore(changed, incoming, review.pending);
assert.equal(stale.next, changed);
assert.deepEqual(stale.pending, changed);
assert.deepEqual(planRestore({}, incoming, review.pending), { next: {}, pending: {} });

const links = new Set();
let sections = 0,
  reviews = 0,
  modelChecks = 0;
for (const block of chapters) {
  assert(block.labs.length > 0);
  assert.equal(block.labs[0].sex, 'male', block.id + ' should start with the male reference');
  assert(block.sections.length >= 4 && block.systems.length > 0 && block.sources.length >= 2);
  for (const s of block.sections) {
    assert(s.title && s.text.trim().split(/\s+/).length >= 40);
    sections++;
  }
  for (const s of [...block.sources, ...block.labs.flatMap((l) => l.sources)]) {
    assert.equal(new URL(s.url).protocol, 'https:');
    links.add(s.url);
  }
}
for (const lab of everyLab) {
  assert(connections[lab.id]?.length > 35, lab.id);
  // A lab that borrows a picture still needs its own review steps.
  if (sharedLab(lab.id) !== lab.id.replace(/^ug-/, '')) assert(reviewMap[lab.id], lab.id + ' needs its own review steps');
  const review = reviewMap[lab.id] ?? reviewMap[sharedLab(lab.id)];
  assert.equal(review.length, lab.questions.length);
  assert(review.every((step) => step >= 1 && step <= lab.steps.length), lab.id);
  for (const [i, q] of lab.questions.entries()) {
    const step = lab.steps[reviewIndex(lab, i)];
    assert(step?.text && step?.title, lab.id + ' Q' + (i + 1));
    if (q.correctIds) {
      assert(
        q.correctIds.some((id) => step.only.includes(id)),
        lab.id + ' missing answer in teaching view ' + q.answer,
      );
      modelChecks++;
    }
    reviews++;
  }
}
for (const labs of [orderedLabs, orderedLabs.filter((l) => l.sex === 'male')]) {
  const seen = new Set();
  for (let round = 0; round < 5; round++) {
    const mix = mixedSet(labs, round);
    for (const [i, q] of mix.questions.entries()) {
      const unit = mix.modules[i],
        lessonStep = reviewIndex(unit, unit.questions.indexOf(q));
      assert(unit.steps[lessonStep]);
      seen.add(q.prompt);
    }
  }
  assert.equal(
    seen.size,
    labs.reduce((n, l) => n + l.questions.length, 0),
  );
}
const base = initial('male');
let s = spread(base, 0.3);
assert(s.dissection && s.moveParts && s.spreadBy === 'system');
s = movePiece(s, 'a', [0.1, 0.15, 0]);
const moved = s;
s = movePiece(s, 'a', [0.25, 0, 0]);
s = movePiece(s, 'b', [0, 0.01, 0.05]);
assert.deepEqual(undoMove(undoMove(s)).offsets, moved.offsets);
assert.deepEqual(moved.offsets.a, [0.1, 0.15, 0]);
s = holdSelection({ ...s, selected: ['a'] });
assert(held(s));
assert(!s.offsets.a && s.offsets.b);
assert.equal(holdSelection(s).anchor, undefined);
const grid = spread(s, 1);
assert.equal(movePiece(grid, 'b', [9, 9, 9]), grid);
assert.deepEqual(spread(grid, 0.4).offsets, s.offsets);
const together = spread(s, 0);
assert(!together.offsets && !together.moveParts && !together.anchor);
assert.equal(spread({ ...base, only: ['a'] }, 0.25).spreadBy, 'part');
assert.equal(movePiece(s, 'a', [NaN, 0, 0]), s);
console.log(
  'Course verified:',
  chapters.length,
  'blocks,',
  sections,
  'readings,',
  orderedLabs.length,
  'labs,',
  reviews,
  'review links,',
  modelChecks,
  '3D answers,',
  links.size,
  'distinct source URLs. Both tracks and dissection controls passed.',
);
