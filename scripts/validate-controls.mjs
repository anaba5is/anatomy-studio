import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { prepareAtlas, getRegions } from '../app/discovery.ts';
import { initial, visibleIds } from '../app/studio.ts';
import { spread } from '../app/dissection.ts';
import { SYSTEM_SPREAD, EXPLORE_END } from '../app/explosion-layout.ts';
import { bodyIncomplete, wholeBody } from '../app/whole-body.ts';
import { basics, more, shortcuts } from '../app/guide-controls.ts';

// Whole body, from every way of showing less than the whole body.
let states = 0;
for (const [file, sex] of [['atlas.json', 'male'], ['atlas-female.json', 'female'], ['bonehub.json', 'female']]) {
  const atlas = prepareAtlas(JSON.parse(readFileSync(new URL('../public/models/' + file, import.meta.url))));
  const start = initial(sex);
  const defaults = start.visible.filter((id) => atlas.parts.some((p) => p.system === id));
  const all = visibleIds(atlas, start).sort();
  assert.equal(bodyIncomplete(start, defaults, 0), false, `${file} starts whole`);
  const one = atlas.parts.find((p) => defaults.includes(p.system)).id;
  const region = getRegions(atlas).find((r) => r.elements.length)?.elements ?? [one];
  const partial = {
    system: { ...start, visible: defaults.length > 1 ? [defaults[0]] : [] },
    'missing system': { ...start, visible: defaults.slice(1) },
    region: { ...start, only: region, regionLayout: 'abdomen', angle: 41 },
    alone: { ...start, selected: [one], isolate: true },
  };
  for (const [name, scene] of Object.entries(partial))
    for (const amount of [0, SYSTEM_SPREAD, EXPLORE_END, 1]) {
      const from = amount ? { ...spread(scene, amount), offsets: { [one]: [1, 0, 0] } } : scene;
      if (name !== 'alone' || !amount) assert.ok(bodyIncomplete(from, defaults, 0), `${file} ${name} is not the whole body`);
      const back = wholeBody(from, defaults);
      assert.equal(bodyIncomplete(back, defaults, 0), false, `${file} ${name} at ${amount}`);
      assert.deepEqual(visibleIds(atlas, back).sort(), all, `${file} ${name} at ${amount} brings everything back`);
      assert.deepEqual([back.explode, back.dissection, back.offsets, back.angle], [0, false, undefined, undefined]);
      // Pulling apart ends See it alone, so only movement is left to undo.
      if (name !== 'alone' || !amount) assert.equal(back.reset, from.reset + 1, `${file} ${name} at ${amount} fits the body in view`);
      states++;
    }
  assert.ok(bodyIncomplete(start, defaults, 1), 'A hidden part means the body is not whole');
  // A learner who has only zoomed in sees the whole body again. Pieces that
  // only moved apart return without turning the view.
  assert.equal(wholeBody(start, defaults).reset, start.reset + 1);
  assert.equal(wholeBody(start, defaults, 1).reset, start.reset + 1);
  assert.equal(wholeBody(spread(start, SYSTEM_SPREAD), defaults).reset, start.reset);
  assert.equal(wholeBody({ ...start, clip: { axis: 'y', position: 0.4 } }, defaults).reset, start.reset);
  // The selection, section and extra systems stay. Reset clears them.
  const clip = { axis: 'y', position: 0.4 };
  const kept = wholeBody({ ...partial.region, selected: [one], clip }, defaults);
  assert.deepEqual([kept.selected, kept.clip], [[one], clip]);
  const extra = [...start.visible, 'reproductive'];
  assert.deepEqual(wholeBody(spread({ ...start, visible: extra }, SYSTEM_SPREAD), defaults).visible, extra);
}

const source = (file) => readFileSync(new URL('../app/' + file, import.meta.url), 'utf8');
const page = source('page.tsx'), dock = source('Inventory.tsx'), details = source('DetailShell.tsx') + source('DetailActions.tsx');
assert.match(dock, /aria-pressed=\{!incomplete && !open && scene\.explode === 0\}\s+onClick=\{showWhole\}/);

// The Guide opens with a few actions and names controls as the interface does.
assert.ok(basics.length <= 7, 'Keep the first view of the Guide short');
const text = [...basics, ...more].flatMap((r) => [r.does, r.how, r.touch ?? '']).concat(shortcuts.map(([n]) => n)).join('\n');
assert.doesNotMatch(text, /orbit|move mode|move scope|solo\b|toggle|inspect\b|[!\u2013\u2014]/i);
const labels = {
  [page]: ['Search anatomy', 'Section', 'Reset', 'Guide', 'Fit to view', 'Move the view', 'Layers'],
  [dock]: ['Whole body', 'Pull apart', 'Spread', 'Undo move', 'Redo move', 'Put back', 'Rotate view'],
  [details]: ['See it alone', 'Zoom to it', 'Fade the rest', 'Hide', 'Save structure'],
};
for (const [file, names] of Object.entries(labels))
  for (const name of names) {
    assert.ok(file.includes(name), `No control is called ${name}`);
    assert.ok(text.includes(name), `The Guide does not mention ${name}`);
  }

// Every shortcut the viewer handles is listed, once.
const keys = shortcuts.flatMap(([, k]) => k);
assert.equal(new Set(keys).size, keys.length, 'A shortcut is listed twice');
for (const key of ['1', '2', '3', '0', '/', '?', '[', ']', '+', '-', 'Esc', ...'BFGHILMOPQRSWEXYZ'])
  assert.ok(keys.includes(key), `The Guide does not list ${key}`);
for (const [, key] of page.matchAll(/e\.key === '([^' ])'/g))
  assert.ok(keys.includes(key.toUpperCase()) || key === '=', `Document the ${key} shortcut`);

// Search anatomy shows the modifier on the visitor's keyboard. The list is built on load, so load it once per platform.
const realNavigator = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
for (const [platform, label] of [['MacIntel', '⌘K'], ['iPhone', '⌘K'], ['iPad', '⌘K'], ['Win32', 'Ctrl+K'], ['Linux x86_64', 'Ctrl+K']]) {
  Object.defineProperty(globalThis, 'navigator', { value: { platform }, configurable: true });
  const guide = await import('../app/guide-controls.ts?platform=' + encodeURIComponent(platform));
  assert.deepEqual(guide.shortcuts.find(([name]) => name === 'Search anatomy')[1], ['/', label], `Search anatomy on ${platform}`);
}
Object.defineProperty(globalThis, 'navigator', realNavigator);

console.log(`Validated Whole body from ${states} partial views and ${keys.length} shortcuts in the Guide.`);
