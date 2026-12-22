import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { initialCut, sectionBounds } from '../app/ct-reference.ts';
import { clipHeld, holdClip, liveClip, moveClip } from '../app/section-bridge.ts';
import {
  LEVEL_LANDMARKS, bodyZones, buildStack, levelAt, levelName, matchLevel, mergeBoxes, mergeLevels,
  modelLevels, nearestSlice, planeName, spaceLabels, spineDepth, stackCaptions, startCoordinate, trackScale,
} from '../app/section-reference.ts';
import { SECTION_LABELS, SECTION_NOTES } from '../app/section-labels.ts';
import { initial, visibleIds } from '../app/studio.ts';

const file = (path) => new URL('../public/' + path.replace(/^\.\//, ''), import.meta.url);
const load = (path) => JSON.parse(readFileSync(file(path)));
const models = { male: load('models/atlas.json'), female: load('models/atlas-female.json') };
const manifests = {
  male: [load('ct/thorax-axial.json'), load('ct/abdomen-axial.json')],
  female: [load('sections/female.json')],
};

for (const sex of ['male', 'female']) {
  const atlas = models[sex];
  const parts = new Map(atlas.parts.map((p) => [p.id, p]));
  const measured = modelLevels(atlas.parts);
  for (const level of ['C1', 'T1', 'T8', 'T12', 'L5']) assert.ok(measured.some((l) => l.level === level), sex + level);
  const levels = mergeLevels(measured, manifests[sex]);
  assert.ok(levels.every((l, i) => !i || l.yCenter > levels[i - 1].yCenter), sex + ' levels run feet to head');
  const zones = bodyZones(atlas.parts);
  assert.ok(zones.some((z) => z.short === 'Knee') && zones.some((z) => z.short === 'Head'), sex + ' zones');

  // Opening the tool: the heart, then a selected structure, then a region.
  const view = initial(sex);
  const visible = visibleIds(atlas, view);
  const body = sectionBounds(parts, visible, 'y');
  const at = (position) => body.lo + position * (body.hi - body.lo);
  assert.equal(levelAt(at(initialCut(parts, visible, view)), levels).level, 'T8', sex);
  const l3 = atlas.parts.find((p) => modelLevels([p])[0]?.level === 'L3');
  const cut = at(initialCut(parts, visible, { ...view, selected: [l3.id] }));
  assert.ok(cut > l3.bounds[0][1] && cut < l3.bounds[1][1], sex + ' opens through the selection');
  assert.equal(initialCut(parts, [l3.id], { ...view, only: [l3.id] }), 0.5);
  for (const axis of ['x', 'z']) {
    const start = startCoordinate(parts, axis, []);
    const range = sectionBounds(parts, visible, axis);
    assert.ok(start > range.lo && start < range.hi, sex + axis);
    assert.ok(planeName(axis, start, spineDepth(atlas.parts)));
  }

  // The track is reversible and always increases.
  const scale = trackScale(body.lo, body.hi, { lo: levels.find((l) => l.level === 'L5').yMin, hi: levels.find((l) => l.level === 'T1').yMax });
  let before = -1;
  for (let i = 0; i <= 100; i++) {
    const y = body.lo + ((body.hi - body.lo) * i) / 100;
    const t = scale.toTrack(y);
    assert.ok(t > before && t <= 1);
    assert.ok(Math.abs(scale.fromTrack(t) - y) < 1e-9);
    before = t;
  }

  const stack = buildStack(manifests[sex]);
  if (!stack.length) continue;
  assert.ok(stack.every((s, i) => !i || s.at > stack[i - 1].at), sex + ' images run feet to head');
  stack.forEach((entry, i) => {
    assert.deepEqual(nearestSlice(stack, entry.at), { index: i, outside: null });
    assert.ok(levelName(entry.slice.level, sex), 'Name for ' + sex + ' ' + entry.slice.level);
    for (const mode of ['soft', 'bone', 'lung', 'photo'])
      if (entry.slice[mode]) assert.equal(readFileSync(file(entry.slice[mode])).toString('ascii', 8, 12), 'WEBP');
  });
  assert.equal(nearestSlice(stack, 0.1).outside, 'below');
  assert.equal(nearestSlice(stack, 1.7).outside, 'above');
}

if (manifests.female.length) {
  const [female] = manifests.female;
  assert.equal(female.slices.length, 109, 'Complete female image series');
  assert.ok(female.slices.every((slice) => slice.photo && slice.soft && slice.bone), 'Every female slice has a photograph, soft CT and bone CT');
  const male = mergeLevels(modelLevels(models.male.parts), manifests.male);
  for (const level of ['T4', 'T8', 'L3']) {
    const y = matchLevel(male.find((l) => l.level === level).yCenter, male, female.levels);
    assert.ok(Math.abs(y - female.levels.find((l) => l.level === level).yCenter) < 1e-9);
    assert.ok(Math.abs(matchLevel(y, female.levels, male) - male.find((l) => l.level === level).yCenter) < 1e-9);
  }
  const known = new Set(models.female.parts.map((p) => p.id));
  const slices = new Set(female.slices.map((s) => s.slice));
  for (const [slice, labels] of Object.entries(SECTION_LABELS)) {
    assert.ok(slices.has(Number(slice)), 'Labeled slice ' + slice);
    assert.equal(new Set(labels.map((l) => l.name)).size, labels.length, 'Unique names on ' + slice);
    for (const { name, x, y, ids = [] } of labels) {
      assert.ok(x > 0 && x < 1 && y > 0 && y < 1, name);
      for (const id of ids) assert.ok(known.has(id), `${name}: ${id}`);
    }
  }
  for (const level of Object.keys(SECTION_NOTES)) assert.ok(female.levels.some((l) => l.level === level), level);
}
assert.equal(Object.keys(LEVEL_LANDMARKS).length, 17);

// Captions never overlap or leave the image. Track labels keep their distance.
const captions = stackCaptions([5, 6, 7, 90, 99], 12, 100);
assert.ok(captions.every((y, i) => y >= 0 && y <= 100 && (!i || y - captions[i - 1] >= 11.999)));
const kept = spaceLabels([{ at: 0.5, rank: 0 }, { at: 0.51, rank: 1 }, { at: 0.8, rank: 2 }], 0.05);
assert.deepEqual(kept.map((l) => l.at), [0.5, 0.8]);
const box = (id, x) => ({ id, x, y: 0, width: 10, height: 10, cx: x + 5, cy: 5 });
assert.deepEqual(mergeBoxes([box('a', 0), box('c', 16), box('b', 8), box('d', 50)]).map((b) => [b.x, b.width]), [[0, 26], [50, 10]]);

// A dragged cut runs ahead of the page and yields to any newer page state.
const saved = { axis: 'y', position: 0.4 };
assert.equal(liveClip(saved), saved);
holdClip(true);
moveClip(saved, 1.4);
assert.ok(clipHeld());
assert.equal(liveClip(saved).position, 1);
assert.equal(liveClip(saved), liveClip(saved));
const newer = { axis: 'x', position: 0.2 };
assert.equal(liveClip(newer), newer);
assert.equal(liveClip(undefined), undefined);
holdClip(false);

console.log('Cross sections verified: opening cut, levels, track, image order, labels and live movement.');
