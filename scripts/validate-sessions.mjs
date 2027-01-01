// Exercise the study state machine without a browser or persistent profile.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { editBookmark } from '../app/pin-store.ts';
import { UNDERGRADUATE } from '../app/lessons/undergraduate.ts';
import { PRACTICALS } from '../app/practicals.ts';
import { assembleMaleJoints } from '../app/male-joints.ts';
import { assembleMaleCns } from '../app/male-cns.ts';
import { assembleMaleThoraxNerves } from '../app/male-thorax-nerves.ts';
import { assembleThorax } from '../app/thorax-fit.ts';
import {
  begin,
  createProgressStore,
  readStoredProgressRecords as readProgressRecords,
  beginRecall,
  linkedLesson,
  reviewAngleShift,
  cumulativeRetry,
  initial,
  lessonScene,
  mixedSet,
  isDueForReview,
  matchRecallAnswer,
  readLocal,
  recordSession,
  sourceLesson,
  verifiedScene,
  canReuseExplorer,
  visibleIds,
  writeLocal,
} from '../app/studio.ts';

// Every tile must identify exactly one target, including through typed-answer synonyms.
for (const lab of UNDERGRADUATE) {
  assert(lab.steps.every((step) => step.beats?.length), lab.id + ' missing captions');
  assert([4, 5].includes(lab.names?.length), lab.id + ' practice bank');
  const targets = new Set();
  for (const task of lab.names) {
    // Planes share the same bones, so the sheet's own point identifies them.
    for (const id of task.at ? [task.at] : task.ids) {
      assert(!targets.has(id), lab.id + ' duplicate practice target ' + id);
      targets.add(id);
    }
    for (const tile of lab.names) {
      for (const term of [tile.name, ...(tile.aliases ?? [])]) {
        assert.equal(matchRecallAnswer(term, task.name, task.aliases), tile === task, lab.id + ': ' + term + ' / ' + task.name);
      }
    }
  }
}

const load = (file) => JSON.parse(readFileSync(new URL('../public/models/' + file, import.meta.url)));
const models = {
  female: load('atlas-female.json'),
  male: assembleMaleThoraxNerves(assembleMaleCns(assembleMaleJoints(assembleThorax(load('atlas.json'))))),
};
// Warming the explorer cannot substitute a partial pack, CT model, another
// body, or an unfinished load. Each ordinary lab must fit its full reference.
for (const lab of PRACTICALS) {
  const atlas = models[lab.sex];
  assert.ok(canReuseExplorer(lab, lab.sex, atlas, true), lab.id);
  assert.ok(!canReuseExplorer(lab, lab.sex, null, false));
  assert.ok(!canReuseExplorer(lab, lab.sex, atlas, false));
  assert.ok(!canReuseExplorer(lab, 'bonehub', atlas, true));
  assert.ok(!canReuseExplorer(lab, 'study-' + lab.sex + '-mixed', atlas, true));
  assert.ok(!canReuseExplorer(lab, lab.sex, models[lab.sex === 'male' ? 'female' : 'male'], true));
  assert.ok(!canReuseExplorer(lab, lab.sex, { ...atlas, parts: [] }, true));
}
assert.ok(!canReuseExplorer(mixedSet(PRACTICALS, 0), 'male', models.male, true));

const ids = new Set(PRACTICALS.map((lesson) => lesson.id));
assert.equal(ids.size, PRACTICALS.length);
assert(!ids.has('mixed'));
const snapshot = structuredClone(PRACTICALS);
let views = 0;

function verifyView(session, target, expectedLesson) {
  const lesson = sourceLesson(session);
  assert.equal(lesson.id, expectedLesson.id);
  const atlas = models[lesson.sex];
  assert(verifiedScene(lesson, atlas), lesson.id);
  const scene = lessonScene(session, ++views);
  const learning = session.phase === 'learn';
  assert.deepEqual(visibleIds(atlas, scene), target.only);
  // A find-it question frames everything shown, never a smaller set that could be the answer.
  assert.deepEqual(scene.focus, !learning && target.correctIds ? target.only : target.focus ?? target.only);
  assert.deepEqual(scene.selected, learning ? target.highlight : []);
  assert.equal(scene.angle, target.angle ?? 0);
  assert.equal(scene.reset, views);
  assert.equal(scene.hideHints, true);
  assert.equal(scene.monochrome, !learning && !!target.correctIds?.length);
  // Mixed sets switch the active reference as questions change. Using the
  // first question's model for every scene would transfer the wrong layers.
  const defaults = initial(lesson.sex);
  assert.deepEqual(scene.visible, defaults.visible);
  assert.equal(scene.skinOpacity, defaults.skinOpacity);
}

function finish(session, missed) {
  const attempts = session.order.map((question) => ({
    ok: !missed.includes(question),
    label: missed.includes(question) ? 'Revealed' : session.lesson.questions[question].answer,
  }));
  return { ...session, phase: 'results', index: session.order.length - 1, attempts };
}

for (const lesson of PRACTICALS) {
  const atlas = models[lesson.sex];
  const other = lesson.sex === 'female' ? 'male' : 'female';
  assert(!verifiedScene(lesson, { ...atlas, sex: other }));
  const removed = lesson.steps[0].only[0];
  assert(!verifiedScene(lesson, { ...atlas, parts: atlas.parts.filter((p) => p.id !== removed) }));
  assert.equal(begin(lesson, 'learn', -2).index, 0);
  assert.equal(begin(lesson, 'learn', 1e6).index, lesson.steps.length - 1);
  assert.equal(begin(lesson, 'learn', 1.9).index, 1);
  let record;
  for (const [index, step] of lesson.steps.entries()) {
    const run = begin(lesson, 'learn', index);
    verifyView(run, step, lesson);
    record = recordSession(record, run, 100 + index);
    assert.equal(record.step, index);
    assert.equal(record.read, index === lesson.steps.length - 1);
    assert.equal(record.score, undefined);
  }

  const quiz = begin(lesson, 'quiz');
  assert.equal(quiz.retry, false);
  assert.deepEqual(begin(lesson, 'quiz', 0, []).order, quiz.order);
  for (const [index, question] of lesson.questions.entries()) {
    verifyView({ ...quiz, index }, question, lesson);
  }
  const full = recordSession(record, finish(quiz, []), 200);
  assert.equal(full.score, quiz.order.length);
  assert.equal(full.best, full.score);
  assert.equal(full.attempts, 1);
  assert.deepEqual(full.misses, []);
  const failed = recordSession(full, finish(quiz, quiz.order), 201);
  assert.equal(failed.score, 0);
  assert.equal(failed.best, full.score);
  assert.equal(failed.attempts, 2);
  assert.equal(failed.read, true);
  assert.deepEqual(failed.misses, quiz.order);
  assert.deepEqual(full.misses, [], 'Recording a new attempt modified the previous one');
}

const coverage = new Map(PRACTICALS.map((lesson) => [lesson.id, new Set()]));
for (let round = 0; round < 5; round++) {
  const mixed = mixedSet(PRACTICALS, round);
  assert.deepEqual(mixed, mixedSet(PRACTICALS, round + 5));
  assert.equal(mixed.round, round);
  assert.equal(mixed.questions.length, ids.size);
  assert.deepEqual(new Set(mixed.modules.map((module) => module.id)), ids);
  const quiz = begin(mixed, 'quiz');
  const bodies = [];
  for (const [index, question] of mixed.questions.entries()) {
    const unit = PRACTICALS.find((lesson) => lesson.questions.includes(question));
    assert(unit, 'Unknown mixed question');
    coverage.get(unit.id).add(question.prompt);
    verifyView({ ...quiz, index }, question, unit);
    bodies.push(unit.sex);
  }
  assert.equal(new Set(bodies).size, 2);
  assert.equal(bodies.filter((sex, i) => i && sex !== bodies[i - 1]).length, 1);

  // Retry a sparse subset spanning both bodies. A second miss must retain
  // the original question index rather than its position in the retry.
  const misses = [1, quiz.order.length - 1];
  const prior = Object.freeze({ attempts: 1, best: mixed.questions.length, lastTest: 42 });
  const scored = recordSession(prior, finish(quiz, misses), 1000);
  assert.equal(scored.score, mixed.questions.length - misses.length);
  assert.equal(scored.round, round);
  assert.equal(scored.attempts, 2);
  assert.equal(scored.lastTest, 1000);
  assert.deepEqual(scored.misses, misses);
  const retry = begin(mixed, 'quiz', 0, scored.misses);
  assert.equal(retry.retry, true);
  assert.deepEqual(cumulativeRetry(PRACTICALS, scored), retry);
  assert.equal(cumulativeRetry(PRACTICALS.slice(1), scored), null);
  assert.equal(cumulativeRetry(PRACTICALS, { ...scored, misses: [1000] }), null);
  assert.equal(cumulativeRetry(PRACTICALS, { ...scored, misses: [] }), null);
  assert.deepEqual(retry.order, misses);
  for (const [index, original] of misses.entries()) {
    verifyView({ ...retry, index }, mixed.questions[original], mixed.modules[original]);
  }
  const partial = recordSession(scored, finish(retry, [misses[1]]), 1100);
  assert.deepEqual(partial.misses, [misses[1]]);
  assert.deepEqual(scored.misses, misses);
  const last = begin(mixed, 'quiz', 0, partial.misses);
  const done = recordSession(partial, finish(last, []), 1200);
  assert.deepEqual(done.misses, []);
  for (const key of ['score', 'best', 'attempts', 'round']) {
    assert.equal(done[key], scored[key], 'Retry overwrote ' + key);
  }
  assert.equal(done.lastStudy, 1200);
  assert.equal(done.lastTest, 1200);
}
for (const lesson of PRACTICALS) {
  assert.deepEqual(coverage.get(lesson.id), new Set(lesson.questions.map((q) => q.prompt)));
}
assert.deepEqual(PRACTICALS, snapshot, 'Session activity mutated the source practicals');

// Recall must reject both an incomplete identifying term and a wrong tissue.
for (const lesson of PRACTICALS) {
  for (const q of lesson.questions.filter((q) => q.correctIds?.length)) {
    assert.ok(matchRecallAnswer(q.answer, q.answer), q.answer);
    if (q.correctIds.length === 1) {
      const sourceName = models[lesson.sex].parts.find(p => p.id === q.correctIds[0]).name;
      assert.ok(matchRecallAnswer(sourceName, q.answer, [sourceName]), sourceName);
      for (const other of lesson.questions.filter(item => item.correctIds && item !== q)) {
        assert.ok(!matchRecallAnswer(other.answer, q.answer, [sourceName]), other.answer);
      }
    }
    assert.ok(!matchRecallAnswer(q.answer + ' artery', q.answer), q.answer);
  }
}
for (const [typed, target] of [
  ['Left circumflex vein', 'Left circumflex artery'],
  ['pons gland', 'Pons'],
  ['pon', 'Pons'],
  ['thyroid', 'Thyroid cartilage'],
  ['thyroid', 'Thyroid gland'],
  ['left renal', 'Left renal vein'],
  ['adrenal artery', 'Adrenal gland'],
  ['left main bronchus', 'Right main bronchus'],
  ['right temporal muscle', 'Right temporal bone'],
])
  assert.ok(!matchRecallAnswer(typed, target), typed);
for (const [typed, target] of [
  ['L4', 'Fourth lumbar vertebra'],
  ['C1 vertebra', 'Atlas'],
  ['minor calyces', 'Minor calyx'],
  ['left internal oblique muscle', 'Left internal abdominal oblique'],
  ['right lateral rectus muscle', 'Right lateral rectus'],
  ['LCX', 'Left circumflex artery'],
  ['right temporal', 'Right temporal bone'],
  ['renal column', 'Renal columns'],
])
  assert.ok(matchRecallAnswer(typed, target), typed);

assert.ok(!matchRecallAnswer('left supraspinatus', 'Supraspinatus', ['Right supraspinatus']));
const unit = PRACTICALS[0];
for (const lab of PRACTICALS) {
  const fresh = beginRecall(lab, {});
  assert.deepEqual(linkedLesson(lab, new URLSearchParams('quiz=1')), begin(lab, 'quiz'));
  assert.deepEqual(linkedLesson(lab, new URLSearchParams('step=2')), begin(lab, 'learn', 1));
  if (lab.questions.some(q => q.correctIds?.length)) {
    assert.deepEqual(linkedLesson(lab, new URLSearchParams('quiz=recall')), fresh);
    const target = lab.questions[fresh.order[0]].correctIds;
    assert.ok(target?.length);
    assert.deepEqual(lessonScene(fresh, 1, { recallMode: true }).selected, target);
  }
  const first = beginRecall(lab, {attempts:1});
  const second = beginRecall(lab, {attempts:2});
  const canonical = begin(lab, 'quiz').order;
  assert.deepEqual([...first.order].sort((a,b)=>a-b), canonical);
  assert.notDeepEqual(first.order, canonical);
  for (const q of canonical) {
    const a = reviewAngleShift({...first, index:first.order.indexOf(q)});
    const b = reviewAngleShift({...second, index:second.order.indexOf(q)});
    if(lab.questions[q].correctIds) assert.ok(a !== 0 && a === -b);
    else assert.equal(a,0);
  }
  const wrong = first.order[0];
  const reviewed = recordSession({attempts:1}, finish(first,[wrong]),1000);
  assert.deepEqual(reviewed.misses,[wrong]);
  assert.equal(reviewed.attempts,2);
}
const invalidIndices = [-1, 0.5, NaN, unit.questions.length];
assert.deepEqual(begin(unit, 'quiz', 0, [...invalidIndices, 1, 1, 0]).order, [1, 0]);
assert.deepEqual(begin(unit, 'quiz', 0, invalidIndices), begin(unit, 'quiz'));
assert.equal(mixedSet(PRACTICALS, Infinity).round, 0);
// A retry left open in one tab must not clear questions missed later in another.
{
  const answered = (run, wrong) => ({ ...run, phase: 'results', attempts: run.order.map((q) => ({ label: '', ok: !wrong.includes(q) })) });
  const first = recordSession(undefined, answered(begin(unit, 'quiz'), [0]), 1000);
  const stale = begin(unit, 'quiz', 0, first.misses);
  const newer = recordSession(first, answered(begin(unit, 'quiz'), [1, 2]), 2000);
  const after = recordSession(newer, answered(stale, []), 3000);
  assert.deepEqual([...after.misses].sort(), [1, 2]);
  assert.equal(after.score, newer.score);
  assert.equal(after.attempts, 2);
  assert.equal(after.streak, 0);
  const own = recordSession(after, answered(begin(unit, 'quiz', 0, after.misses), []), 4000);
  assert.deepEqual(own.misses, []);
  assert.equal(own.streak, 1);
  // Question numbers mean something else in another round of the course quiz.
  const round = (n) => ({ ...unit, round: n });
  const second = recordSession(undefined, answered(begin(round(1), 'quiz'), [1]), 2000);
  const old = recordSession(second, answered(begin(round(0), 'quiz', 0, [1]), []), 3000);
  assert.deepEqual(old.misses, [1]);
}
const finishedReading = recordSession(undefined, begin(unit, 'learn', unit.steps.length - 1));
assert.equal(recordSession(finishedReading, begin(unit, 'learn')).read, true);

const day = 86_400_000;
const correct = finish(begin(unit, 'quiz'), []);
let spaced = recordSession(undefined, correct, 1000);
for (const interval of [1, 3, 7, 14, 30, 30]) {
  assert.equal(spaced.nextReview - spaced.lastTest, interval * day);
  const due = spaced.nextReview;
  const early = recordSession(spaced, correct, due - 1);
  assert.equal(early.streak, spaced.streak);
  assert.equal(early.nextReview, due);
  assert.equal(isDueForReview(early, due - 1), false);
  assert.equal(isDueForReview(early, due), true);
  spaced = recordSession(early, correct, due);
}
const missed = recordSession(spaced, finish(begin(unit, 'quiz'), [2]), spaced.lastTest + 1);
assert.equal(missed.streak, 0);
assert.equal(isDueForReview(missed, missed.lastTest), true);

// Replace storage only for this Node process and restore its original descriptor.
// This also avoids touching a real Web Storage file on recent Node releases.
const previous = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
const data = new Map([['lessons', 'unrelated']]);
function mockStorage(value) {
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value });
}
try {
  mockStorage({
    getItem: (name) => data.get(name) ?? null,
    setItem: (name, value) => data.set(name, value),
  });
  const first = PRACTICALS[0].id;
  const second = PRACTICALS[1].id;
  const records = { [first]: { score: 3, misses: [0, 3] }, [second]: { step: 2 } };
  writeLocal('pins', { male: ['m'], female: ['f'] });
  writeLocal('lessons', records);
  assert.equal(data.get('lessons'), 'unrelated');
  assert.deepEqual(JSON.parse(data.get('atlas.studio.lessons')), records);
  assert.deepEqual(readProgressRecords(), records);
  const local = readLocal('lessons', {});
  local[first].misses.pop();
  assert.deepEqual(readLocal('lessons', {}), records);
  writeLocal('lessons', { ...local, mixed: { score: 8, round: 3 } });
  assert.deepEqual(readLocal('lessons', {})[second], records[second]);
  assert.deepEqual(readLocal('pins', {}), { male: ['m'], female: ['f'] });
  writeLocal('dark', false);
  assert.equal(readLocal('dark', true), false);
  writeLocal('lessons', { [first]: { score: '<invalid>' }, [second]: { step: 2 }, removed: { score: 1 } });
  // The startup loader cannot see the course. begin() clamps stale steps and misses.
  assert.deepEqual(readProgressRecords(), { [second]: { step: 2 }, removed: { score: 1 } });
  writeLocal('lessons', { app: 'other', records });
  assert.deepEqual(readProgressRecords(), {});
  writeLocal('lessons', []);
  assert.deepEqual(readProgressRecords(), {});
  data.set('atlas.studio.lessons', '{');
  assert.deepEqual(readLocal('lessons', {}), {});
  assert.deepEqual(readProgressRecords(), {});
  // A tab running the previous release can still replace the whole lessons key.
  const ug = UNDERGRADUATE.find(l => l.id.startsWith('ug-')).id;
  const basic = 'body-directions';
  const scoped = 'atlas.studio.undergraduateLessons';
  const left = createProgressStore(), right = createProgressStore();
  const save = (store, patch) => store.update(latest => ({ ...latest, ...patch }));
  writeLocal('lessons', records);
  left.read();
  right.read();
  save(left, { [ug]: { step: 1, score: 4 } });
  writeLocal('lessons', { [first]: { score: 3, step: 2 } });
  assert.deepEqual(readProgressRecords()[ug], { step: 1, score: 4 });
  save(right, { [basic]: { step: 2 } });
  save(left, { [second]: { read: true } });
  assert.deepEqual(right.read(), {
    [first]: { score: 3, step: 2 }, [second]: { read: true }, [ug]: { step: 1, score: 4 }, [basic]: { step: 2 },
  });
  // Restore is an explicit replacement of only the supplied records, even if older.
  save(left, { [ug]: { step: 0 } });
  assert.deepEqual(right.read()[ug], { step: 0 });
  left.update(({ [ug]: removed, ...rest }) => {
    assert.deepEqual(removed, { step: 0 });
    return rest;
  });
  save(right, { [second]: { read: false } });
  assert.equal(readProgressRecords()[ug], undefined);
  left.update(() => ({}));
  writeLocal('lessons', { [ug]: { score: 4 } });
  assert.deepEqual(right.read(), {});
  data.delete(scoped);
  writeLocal('lessons', { [ug]: { score: 2 }, future: { read: true } });
  save(left, { [first]: { step: 1 } });
  assert.deepEqual(readLocal('lessons', {}), { future: { read: true }, [first]: { step: 1 } });
  assert.deepEqual(readProgressRecords()[ug], { score: 2 });
  writeLocal('undergraduateLessons', { [first]: { score: 5 }, [ug]: { step: -1 } });
  assert.deepEqual(readProgressRecords(), { future: { read: true }, [first]: { step: 1 } });
  data.set(scoped, '{');
  save(right, { [first]: { step: 2 } });
  assert.equal(data.get(scoped), '{');
  data.delete(scoped);
  data.delete('atlas.studio.lessons');
  save(left, { [basic]: { step: 3 } });
  assert.deepEqual(right.read(), { [basic]: { step: 3 } });
  data.delete(scoped);
  // A queued save must calculate against the records present when the lock is granted.
  const nav = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
  try {
    const queue = [];
    const locks = {
      request(name, options, grant) {
        assert.equal(name, 'atlas.studio.progress');
        assert(options.signal instanceof AbortSignal);
        return new Promise(resolve => queue.push(() => resolve(grant())));
      },
    };
    Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { locks } });
    const tab = createProgressStore();
    const firstSave = tab.save(current => ({ ...current, [ug]: { ...current[ug], step: 3 } }));
    const secondSave = tab.save(current => ({ ...current, [basic]: { step: 1 } }));
    const exporting = tab.forExport();
    await Promise.resolve();
    assert.equal(queue.length, 1);
    data.set(scoped, JSON.stringify({ [ug]: { score: 4 }, [basic]: { step: 0 } }));
    queue.shift()();
    await firstSave;
    await Promise.resolve();
    assert.equal(queue.length, 1);
    queue.shift()();
    await secondSave;
    assert.deepEqual(await exporting, { [ug]: { score: 4, step: 3 }, [basic]: { step: 1 } });
    const prior = data.get(scoped);
    locks.request = () => Promise.reject(new Error('Lock denied'));
    const denied = createProgressStore();
    await denied.save(current => ({ ...current, [basic]: { step: 4 } }));
    assert(denied.isTemporary());
    assert.equal((await denied.forExport())[basic].step, 4);
    assert.equal(data.get(scoped), prior);
    data.delete(scoped);

    // A second tab added bookmarks on both bodies after this tab opened.
    const key = 'atlas.studio.pins';
    const [target, kept, peer, extra, other] = ['A', 'B', 'C', 'D', 'E'].map(id => ({ id, name: id, elements: [id] }));
    const atlas = { parts: [], concepts: [target, kept, peer, extra] };
    const shown = [target, kept], female = [other];
    const latest = { male: [peer, target, kept], female };
    data.set(key, JSON.stringify(latest));
    const remove = () => editBookmark(atlas, 'male', shown, target, target);
    assert.equal(await remove(), undefined, 'Do not bypass a denied bookmark lock');
    assert.equal(data.get(key), JSON.stringify(latest));
    locks.request = async (name, _options, grant) => {
      assert.equal(name, key);
      return grant();
    };
    assert.deepEqual(await remove(), { ok: true, pins: { male: [peer, kept], female } }, 'Remove the original row after a peer adds one');
    const confirmed = { male: [extra, peer, kept], female };
    assert.deepEqual(await editBookmark(atlas, 'male', shown, extra), { ok: true, pins: confirmed }, 'Do not restore a deleted row');
    assert.deepEqual(shown, [target, kept], 'Do not mutate the old view');
    assert.equal(data.get(key), JSON.stringify(confirmed));

    // One of two identical entries disappeared. The remaining one may belong to another action.
    const duplicates = [peer, kept, { ...peer }];
    const conflict = await editBookmark(atlas, 'male', duplicates, peer, peer);
    assert.deepEqual(conflict, { ok: false, pins: confirmed }, 'Refresh ambiguous duplicates without removing one');
    assert.equal(data.get(key), JSON.stringify(confirmed));
    const storage = globalThis.localStorage;
    for (const silent of [false, true]) {
      mockStorage({ ...storage, setItem() { if (!silent) throw new Error('Storage full'); } });
      assert.equal(await editBookmark(atlas, 'male', confirmed.male, target), undefined, 'Unconfirmed bookmark write');
      assert.equal(data.get(key), JSON.stringify(confirmed));
    }
    mockStorage(storage);
  } finally {
    if (nav) Object.defineProperty(globalThis, 'navigator', nav);
    else delete globalThis.navigator;
  }
  // Failure must not report a durable restore or discard the previous bytes.
  const legacy = 'atlas.studio.lessons';
  const fixture = { [first]: { step: 1 }, [ug]: { step: 2 } };
  for (const bad of ['{', 'null', '[]', JSON.stringify({ [ug]: { step: -1 } })]) {
    data.set(legacy, JSON.stringify(fixture));
    data.set(scoped, bad);
    const broken = createProgressStore();
    assert.deepEqual(broken.read(), fixture);
    save(broken, { [ug]: { step: 3 } });
    assert(broken.isTemporary());
    assert.equal(data.get(scoped), bad);
    assert.deepEqual(readProgressRecords(), fixture);
  }
  data.set(scoped, '{}');
  assert.equal(readProgressRecords()[ug], undefined);
  const initial = JSON.stringify({ [first]: { step: 0 } });
  const changed = JSON.stringify({ [ug]: { step: 4 } });
  for (const failure of ['quota', 'silent', 'conflict']) {
    data.set(legacy, initial);
    data.delete(scoped);
    mockStorage({
      getItem: key => data.get(key) ?? null,
      removeItem: key => data.delete(key),
      setItem(key, value) {
        if (key === scoped) return data.set(key, value);
        if (failure === 'silent') return;
        if (failure === 'conflict') data.set(scoped, changed);
        throw new Error('Storage full');
      },
    });
    const tab = createProgressStore();
    save(tab, fixture);
    assert(tab.isTemporary());
    assert.deepEqual(tab.read(), fixture);
    assert.equal(data.get(legacy), initial);
    assert.equal(data.get(scoped), failure === 'conflict' ? changed : undefined);
  }
  data.delete(legacy);
  data.delete(scoped);
  mockStorage({
    getItem() {
      throw new Error('Storage disabled');
    },
    setItem() {
      throw new Error('Storage full');
    },
  });
  const blocked = createProgressStore();
  save(blocked, records);
  save(blocked, { [ug]: { step: 1 } });
  assert(blocked.isTemporary());
  assert.deepEqual(blocked.read(), { ...records, [ug]: { step: 1 } });
  assert.doesNotThrow(() => writeLocal('lessons', records));
  assert.deepEqual(readLocal('lessons', {}), {});
  assert.deepEqual(readProgressRecords(), {});
} finally {
  if (previous) Object.defineProperty(globalThis, 'localStorage', previous);
  else delete globalThis.localStorage;
}
console.log(
  'Verified ' + views + ' study views, five mixed rounds, retries, scores and local storage isolation.',
);
