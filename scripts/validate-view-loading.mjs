import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createChunkQueue, neededChunks } from '../app/model-download.ts';
import { createProgress, viewProgress } from '../app/view-progress.ts';
import { PRACTICALS } from '../app/practicals.ts';
import { begin, initial, lessonScene } from '../app/studio.ts';

const load = (file) => JSON.parse(readFileSync(new URL('../public/models/' + file, import.meta.url)));
const models = { male: load('atlas.json'), female: load('atlas-female.json') };

let waits = 0;
for (const lab of PRACTICALS) {
  const atlas = models[lab.sex];
  const progress = createProgress();
  const loaded = new Set();

  // Settle a partial Explore view, as a reader does before opening Course.
  const bones = { ...initial(lab.sex), visible: ['skeletal'] };
  const skeleton = neededChunks(atlas, bones);
  for (const chunk of skeleton) loaded.add(chunk);
  progress.update(viewProgress(skeleton, loaded), loaded);
  assert.equal(progress.value(), 100, lab.id);
  assert.ok(progress.covers(skeleton), lab.id);

  const run = begin(lab, 'quiz');
  for (let index = 0; index < lab.questions.length; index++) {
    const state = lessonScene({ ...run, index }, 0);
    const needed = neededChunks(atlas, state);
    assert.ok(needed.size, lab.id);
    const missing = [...needed].filter((chunk) => !loaded.has(chunk));
    // The scene has not reported again. Grading must already be closed.
    assert.equal(progress.covers(needed), !missing.length, lab.id + ' question ' + (index + 1));
    if (missing.length) waits++;
    // Fetch the question's own geometry ahead of the rest of the body.
    const take = createChunkQueue(atlas);
    const first = new Set(Array.from(needed, () => take(state)));
    assert.deepEqual(first, needed, lab.id + ' downloads its question first');
    for (const chunk of missing) {
      assert.ok(!progress.covers(needed), lab.id);
      loaded.add(chunk);
      progress.update(viewProgress(needed, loaded), loaded);
    }
    assert.ok(progress.covers(needed), lab.id);
  }
}
assert.ok(waits > 0, 'The transition must exercise missing answer geometry');

// Hiding every layer leaves nothing to wait for, however little has arrived.
for (const atlas of Object.values(models)) {
  const none = neededChunks(atlas, { visible: [], selected: [] });
  assert.equal(none.size, 0);
  assert.equal(viewProgress(none, new Set([0])), 100);
}
assert.equal(viewProgress(new Set([1, 2, 3]), new Set([1])), 33);
// Rounding must not report completion with a file outstanding.
const many = new Set(Array.from({ length: 1000 }, (_, i) => i));
assert.equal(viewProgress(many, new Set([...many].slice(1))), 99);

// Readiness can change while the displayed percentage stays the same.
const progress = createProgress();
let calls = 0;
progress.subscribe(() => calls++);
progress.update(100, new Set([1]));
progress.update(100, new Set([1, 2]));
assert.equal(calls, 2);
assert.ok(progress.covers(new Set([2])));
assert.ok(!createProgress().covers(new Set([2])));
console.log(`Verified ${waits} quiz transitions wait for their anatomy, and empty views finish loading.`);
