import assert from 'node:assert/strict';
import { pickLandmark, practiceMisses } from '../app/drill-state.ts';
import {
  practiceState,
  practiceSession,
  practiceItems,
  advancePractice,
  retryPractice,
  linkedPractice,
} from '../app/practice-round.ts';
import { orderedLabs } from '../app/curriculum.ts';

const thorax = orderedLabs.find((l) => l.blockId === 'thorax');
const items = practiceItems(thorax, 'block', false);
const original = structuredClone(items);
const right = (state) => pickLandmark(state, state.item.ids[0]);
const wrong = (state) => {
  const { lesson, index } = practiceSession(state.item);
  const distractor = lesson.steps[index].only.find((id) => !state.item.ids.includes(id));
  assert.ok(distractor);
  return pickLandmark(state, distractor);
};
const first = practiceState(items[0], 'block');
assert.equal(retryPractice(right(first)), null);
assert.equal(retryPractice(wrong(first)), null);
const recovered = right(wrong(wrong(first)));
assert.deepEqual(practiceMisses(recovered), [items[0]]);
assert.deepEqual(practiceMisses(first), []);
const second = advancePractice(recovered, { item: items[1] });
assert.equal(second.picked, undefined);
assert.equal(second.result, undefined);
const immediate = advancePractice({ ...second, result: 'shown' }, { item: items[1] });
assert.deepEqual(practiceMisses(right(immediate)), items.slice(0, 2));

// A later reveal on another body must be reachable using its original
// session and step. No learner record is needed to reconstruct the prompt.
const female = items.find((d) => practiceSession(d).lesson.sex === 'female');
const last = advancePractice(recovered, { item: female, result: 'shown' });
const retry = retryPractice(last);
assert.deepEqual(retry.retryItems, [items[0], female]);
assert.equal(retry.item, items[0]);
assert.deepEqual(practiceMisses(retry), []);
assert.equal(retry.result, undefined);
assert.equal(retry.picked, undefined);
const end = advancePractice(right(retry), { item: female });
assert.equal(end.retryItems, retry.retryItems);
assert.equal(practiceSession(end.item).lesson.sex, 'female');
assert.equal(retryPractice(right(end)), null);
const again = retryPractice({ ...end, result: 'shown' });
assert.deepEqual(again.retryItems, [female]);
assert.equal(retryPractice(right(again)), null);
const link = new URLSearchParams({
  practice: end.scope,
  step: String(end.item.step),
  landmark: String(end.slot),
});
const restored = linkedPractice(practiceSession(end.item).lesson, link, false);
assert.equal(restored.item, end.item);
assert.equal(restored.retryItems, undefined);
assert.deepEqual(practiceMisses(restored), []);
assert.deepEqual(items, original);
for (const scope of ['lab', 'step', 'block']) {
  const state = practiceState(items[0], scope);
  const retry = retryPractice({ ...state, result: 'shown' });
  assert.equal(retry.scope, scope);
  assert.deepEqual(retry.retryItems, [state.item]);
  assert.equal(retryPractice(right(retry)), null);
}
console.log(
  'Verified missed-only practice, cross-reference retries, deduplication, clean passes and private link recovery.',
);
