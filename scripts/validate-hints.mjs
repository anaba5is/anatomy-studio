import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { HINTS, currentHint, followHints, freshHints, hintText, plainVisit, sharedParams } from '../app/first-hints.ts';
import { systemName } from '../app/anatomy.ts';

const idle = { turns: 0, chosen: undefined, solo: false, whole: true, listOpen: true, canShowAll: true };
const run = (...states) => states.reduce((p, s) => followHints(p, { ...idle, ...s }), freshHints);
const shown = (progress, s = {}) => currentHint(progress, { ...idle, ...s });

// Each hint waits for its action, in order.
assert.equal(shown(run({}, {})), 'turn');
assert.equal(shown(run({}, { turns: 1 })), 'select');
assert.equal(shown(run({}, { turns: 1 }, { turns: 1, chosen: 'a' })), 'inside');
const alone = run({}, { turns: 1 }, { turns: 1, chosen: 'a' }, { turns: 1, solo: true });
assert.equal(shown(alone, { solo: true }), 'back');
assert.deepEqual(followHints(alone, { ...idle, turns: 1 }).done, HINTS, 'Showing the body again completes the hints');

// Actions count in any order, and a finished hint is not repeated.
const early = run({}, { chosen: 'a' });
assert.equal(shown(early), 'turn');
assert.equal(shown(followHints(early, { ...idle, chosen: 'a', turns: 1 })), 'inside');
// The way back comes first while one system is alone.
assert.equal(shown(run({}, { solo: true }), { solo: true }), 'back');
assert.equal(shown(run({}, { solo: true }, {})), 'turn');

// A restart does not count an earlier turn or an open selection.
assert.deepEqual(run({ turns: 7, chosen: 'a' }, { turns: 7, chosen: 'a' }).done, []);
assert.deepEqual(run({ turns: 7, chosen: 'a' }, { turns: 7, chosen: 'b' }).done, ['select']);

// Never point at a control that is not on screen.
const ready = run({}, { turns: 1 }, { turns: 1, chosen: 'a' });
assert.equal(shown(ready, { whole: false }), undefined);
assert.equal(shown(alone, { solo: true, canShowAll: false }), undefined);

const settled = run({}, {});
assert.equal(followHints(settled, idle), settled, 'An unchanged state keeps its identity');

// Copy: one short line, plain, with no praise or device-specific verbs.
let words = 0;
for (const id of HINTS)
  for (const listOpen of [true, false]) {
    const { act, keys } = hintText(id, listOpen);
    // Longer lines wrap on a 390px phone, where the list is closed.
    if (!listOpen) assert.ok(act.length <= 40, `Wraps on a phone: ${act}`);
    if (listOpen) words += act.split(' ').length;
    for (const line of [act, keys].filter(Boolean)) {
      assert.ok(line.length <= 45, `Too long for a phone: ${line}`);
      assert.doesNotMatch(line, /[.!\u2013\u2014]|\b(click|tap|great|well done)\b/i, line);
    }
  }
assert.ok(words <= 32, `Keep the hints short: ${words} words`);

// The controls named in the hints still carry those names.
const source = (file) => readFileSync(new URL('../app/' + file, import.meta.url), 'utf8');
const page = source('page.tsx'), explore = source('Explore.tsx');
assert.equal(systemName('cardiac'), 'Heart');
assert.ok(explore.includes("{t('Systems')}"));
assert.ok(explore.includes("{t('Show all')}"));
assert.ok(page.includes("<strong>{t('Show all')}</strong>"));
assert.ok(page.includes("t('Parts') : t('Layers')"));
for (const file of ['atlas.json', 'atlas-female.json'])
  assert.ok(JSON.parse(readFileSync(new URL('../public/models/' + file, import.meta.url))).parts.some((p) => p.system === 'cardiac'));

// Shared links, labs and quizzes open without the hints.
assert.ok(plainVisit(new URLSearchParams('')) && plainVisit(new URLSearchParams('utm_source=x&body=female')));
for (const [, key] of page.matchAll(/urlParams\.(?:get|has)\('([^']+)'\)/g))
  if (key !== 'body') assert.ok(sharedParams.includes(key), `Decide whether ?${key} is a shared link`);
for (const key of sharedParams) assert.ok(!plainVisit(new URLSearchParams(key + '=x')));

// The hints load on demand, so they stay out of the first download.
assert.match(page, /lazy\(\(\) => import\('\.\/FirstHints'\)/);
assert.doesNotMatch(page, /import .*first-hints\.css/);

// The Guide row appears without the hint file, so its style must not be there.
assert.doesNotMatch(source('first-hints.css'), /info-hints/);
assert.match(source('globals.css'), /\.info-hints \{/);

console.log(`Validated ${HINTS.length} first-visit hints, their copy, controls and shared-link rules.`);
