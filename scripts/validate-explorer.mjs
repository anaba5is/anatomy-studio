import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { basename } from "node:path";
import { readChunk } from "./lib/read-chunk.mjs";
import { Box3, Vector3 } from "three";
import { prepareAtlas, getRegions, searchAtlas, nativeCatalog, displayName } from "../app/discovery.ts";
import { initial, visibleIds, spotterSet, recallPrompt, verifiedScene, missedReviewSet } from "../app/studio.ts";
import { withGuides, guides, guideFor } from "../app/guides.ts";
import { maleAliases, maleOverlapAliases, distinctMaleSurfaces } from "../app/male-duplicates.ts";
import { relatedStudy } from "../app/related-study.ts";
import { PRACTICALS } from "../app/practicals.ts";
import { Navigation } from "../app/scene-math.ts";
import {
  activeSystems,
  comparisonFraming,
  focusSelection,
  lookupSelection,
  parseComparePreset,
  parseSection,
  sectionName,
  resolvePin,
  sanitizePins,
  selectionKey,
  resolveSpotter,
  spotterURL,
  structureURL,
} from "../app/explorer-state.ts";
const src = new URL("../public/models/", import.meta.url);
const load = (file) => JSON.parse(readFileSync(new URL(file, src)));
const raw = load("atlas.json"),
  male = prepareAtlas(raw),
  full = withGuides(male);
const femaleSource = load("atlas-female.json");
const female = prepareAtlas(femaleSource);
const parts = (atlas) => new Map(atlas.parts.map((p) => [p.id, p]));
{
  const hemisphere = (atlas, side) =>
    atlas.concepts.find((c) => c.id === "HRA:brain_hemisphere_" + side).elements;
  const brain = parts(female);
  const source = [...hemisphere(femaleSource, "L"), ...hemisphere(femaleSource, "R")];
  const left = hemisphere(female, "L"), right = hemisphere(female, "R");
  for (const id of left) assert.ok(brain.get(id).name.endsWith("(left)"), id);
  for (const id of right) assert.ok(brain.get(id).name.endsWith("(right)"), id);
  assert.equal(new Set([...left, ...right]).size, left.length + right.length);
  assert.deepEqual(new Set([...left, ...right]), new Set(source));
}
const before = parts(raw),
  after = parts(male);
const buffers = new Map();
function bytes(p, field) {
  if (!buffers.has(p.chunk))
    buffers.set(p.chunk, readChunk(src, basename(raw.chunks[p.chunk].url)));
  const length =
    field === "indices" ? 4 * p.indexCount : p.vertexCount * (field === "positions" ? 12 : 6);
  return buffers.get(p.chunk).subarray(p[field], p[field] + length);
}
for (const [duplicate, primary] of maleAliases) {
  const a = before.get(duplicate),
    b = before.get(primary);
  assert.equal(a.name, b.name);
  assert.equal(a.conceptId, b.conceptId);
  for (const field of ["positions", "normals", "indices"])
    assert.ok(bytes(a, field).equals(bytes(b, field)), duplicate + " changed");
  assert.equal(after.has(duplicate), false);
  assert.ok(after.has(primary));
  assert.equal(searchAtlas(male, duplicate)[0].id, b.conceptId);
  assert.equal(lookupSelection(full, duplicate).elements[0], primary);
  assert.ok(!male.concepts.some((c) => c.elements.includes(duplicate)));
  const hidden = visibleIds(male, { ...initial("male"), hidden: [primary] });
  assert.ok(!hidden.includes(duplicate) && !hidden.includes(primary));
  const subset = {
    ...raw,
    parts: [a],
    concepts: [{ id: a.conceptId, name: a.name, elements: [a.id] }],
  };
  assert.equal(distinctMaleSurfaces(subset), subset);
}
for (const [duplicate, primary] of maleOverlapAliases) {
  const a = before.get(duplicate),
    b = before.get(primary);
  assert.ok(a && b, duplicate + " missing");
  assert.equal(after.has(duplicate), false);
  assert.ok(after.has(primary));
  assert.equal(searchAtlas(male, duplicate)[0].id, b.conceptId);
  assert.equal(lookupSelection(full, duplicate).elements[0], primary);
  assert.ok(!male.concepts.some((c) => c.elements.includes(duplicate)));
  const hidden = visibleIds(male, { ...initial("male"), hidden: [primary] });
  assert.ok(!hidden.includes(duplicate) && !hidden.includes(primary));
}
assert.equal(
  male.triangles,
  male.parts.reduce((sum, p) => sum + p.indexCount / 3, 0),
);
assert.equal(raw.parts.length - male.parts.length, 8);
assert.equal(distinctMaleSurfaces(female), female);
assert.equal(parseComparePreset("lungs"), "thorax");
assert.equal(parseComparePreset("bones"), "skeleton");
assert.equal(parseComparePreset(null), null);
// Side-by-side links accept more region names than the three checked above.
assert.equal(parseComparePreset("skeleton"), "skeleton");
assert.equal(parseComparePreset("thorax"), "thorax");
assert.equal(parseComparePreset("abdomen"), "abdomen");
assert.equal(parseComparePreset("viscera"), "pelvic-organs");
assert.equal(parseComparePreset("pelvic-organs"), "pelvic-organs");
assert.equal(parseComparePreset("pelvis-organs"), "pelvic-organs");
for (const plane of ["axial", "coronal", "sagittal"]) assert.equal(sectionName(parseSection(plane)), plane);
assert.equal(parseSection("Axial "), "y");
for (const bad of [null, "", "y", "constructor"]) assert.equal(parseSection(bad), null);
// A comparison swap temporarily removes every guide and then all meshes.
for (const guide of guides) {
  const scene = { ...initial("male"), only: guide.elements, selected: guide.target.elements };
  assert.ok(activeSystems(scene, parts(full)).length);
  assert.deepEqual(activeSystems(scene, new Map()), []);
  assert.deepEqual(activeSystems({ ...scene, isolate: true }, after), []);
  assert.equal(guideFor(lookupSelection(full, selectionKey(full, guide.target)))?.id, guide.id);
}
for (const atlas of [full, female, prepareAtlas(load("bonehub.json"))]) {
  const native = nativeCatalog(atlas);
  const available = parts(native);
  for (const c of atlas.concepts.filter(item => item.elements.length === 1)) {
    const linked = lookupSelection(atlas, selectionKey(atlas, c));
    assert.equal(displayName(linked.name).toLowerCase(), displayName(c.name).toLowerCase(), 'Shared selection: ' + c.id);
    assert.deepEqual(linked.elements, c.elements);
  }
  for (const region of getRegions(native))
    assert.ok(
      region.elements.every((id) => available.has(id)),
      region.id,
    );
  for (const p of atlas.parts) {
    const chosen = lookupSelection(atlas, p.id);
    assert.equal(selectionKey(atlas, chosen), p.id);
    const url = new URL(
      structureURL(
        "https://example.org/a/?practical=test&round=3&query=old#example",
        p.id,
        atlas.sex,
        atlas.version.includes("BoneHub"),
        true,
      ),
    );
    assert.equal(url.pathname, "/a/");
    assert.equal(url.searchParams.get("structure"), p.id);
    assert.equal(url.searchParams.get("body"), atlas.sex);
    assert.equal(url.searchParams.get("isolate"), "1");
    assert.equal(url.searchParams.has("model"), atlas.version.includes("BoneHub"));
    assert.ok(!url.hash && !url.searchParams.has("practical") && !url.searchParams.has("query"));
  }
}
const saved = { id: "FMA37389", name: "Left flexor pollicis brevis", elements: ["FJ1469"] };
assert.deepEqual(resolvePin(male, saved).elements, ["FJ1469M"]);
assert.equal(resolvePin(male, { id: "stale", elements: ["old"] }), undefined);
assert.deepEqual(
  sanitizePins({ female: "bad", male: [null, {}, saved, { ...saved, elements: [5] }] }),
  { female: [], male: [saved] },
);
assert.equal(lookupSelection(male, "__proto__"), undefined);
const focus = { id: "FJ2769", name: "Cricoid cartilage", elements: ["FJ2769"] };
const moved = {
  ...initial("male"),
  dissection: true,
  explode: 0.36,
  moveParts: true,
  offsets: { FJ2769: [0.2, 0.1, 0] },
  moveHistory: [{ id: "FJ2769" }],
  redoHistory: [{ id: "FJ2772" }],
  anchor: ["FJ2772"],
};
const current = focusSelection(moved, focus);
for (const k of [
  "offsets",
  "moveHistory",
  "redoHistory",
  "anchor",
  "moveParts",
  "explode",
  "dissection",
])
  assert.equal(current[k], moved[k]);
assert.notEqual(focusSelection(current, focus).focus, current.focus);
const isolated = focusSelection(
  { ...initial("male"), selected: focus.elements, isolate: true },
  focus,
);
assert.equal(isolated.isolate, true);
assert.deepEqual(isolated.selected, focus.elements);
assert.deepEqual(isolated.focus, focus.elements);
// Same motion with different body proportions, offsets and available height.
for (const [w, h] of [
  [406, 210],
  [390, 260],
  [172, 155],
  [580, 640],
]) {
  const frame = comparisonFraming(w, h);
  assert.ok(h - frame.top - frame.bottom >= h * 0.64);
  function make(size, offset) {
    const nav = new Navigation();
    nav.resize(w, h, frame);
    const box = new Box3(
      new Vector3(-size, offset - size, -size),
      new Vector3(size, offset + size, size),
    );
    nav.setVisible([box]);
    nav.fit([box], "detail", "front");
    return nav;
  }
  const l = make(0.27, 1.1),
    r = make(0.16, 0.6);
  l.rotate(24, 8);
  l.zoom(0.68);
  l.pan(8, -5);
  const pose = l.comparisonPose();
  const step = 'male-knee-stability/4';
  l.practiceTransition(step, false);
  l.practiceTransition(step, true);
  l.orbit(0.75, -0.1);
  l.zoom(1.1);
  l.practiceTransition(step, true);
  const saved = l.practiceTransition(step, false);
  assert.deepEqual(saved, pose);
  l.matchComparison(saved);
  assert.ok(l.comparisonPose().offset.distanceTo(pose.offset) < 1e-8);
  assert.equal(l.practiceTransition(step, false), undefined);
  l.practiceTransition(step, true);
  assert.equal(l.practiceTransition('renal-drainage/2', false), undefined);
  l.practiceTransition(undefined, false);
  l.practiceTransition(step, true);
  l.practiceTransition(step, true);
  assert.equal(l.practiceTransition(step, false), undefined, 'No stale pose on direct launch');
  r.matchComparison(pose);
  const result = r.comparisonPose();
  assert.ok(Math.abs(pose.relativeDistance - result.relativeDistance) < 1e-8);
  assert.ok(pose.offset.distanceTo(result.offset) < 1e-8);
  assert.ok(Math.abs(pose.yaw - result.yaw) < 1e-8 && Math.abs(pose.pitch - result.pitch) < 1e-8);
}
console.log(
  "Verified duplicate aliases, mode transitions, structure links, saved labels, dissection focus and paired cameras.",
);

for (const sex of ["male", "female"]) {
  const ids = new Set(
    PRACTICALS.filter((l) => l.sex === sex).flatMap((l) => l.steps.flatMap((s) => s.only)),
  );
  for (const id of ids) {
    const links = relatedStudy(PRACTICALS, sex, [id]);
    assert.ok(links.length > 0 && links.length <= 2, id);
    assert.equal(new Set(links.map((l) => l.lesson.id)).size, links.length);
    for (const { lesson, index } of links) {
      assert.equal(lesson.sex, sex);
      assert.ok(lesson.steps[index].only.includes(id));
    }
    if (PRACTICALS.some((l) => l.sex === sex && l.steps.some((s) => s.highlight.includes(id)))) {
      const first = links[0];
      assert.ok(
        first.lesson.steps[first.index].highlight.includes(id),
        id + " should prefer a highlighted step",
      );
    }
  }
  console.log("Related lab links verified for", ids.size, sex, "meshes");
}
assert.deepEqual(relatedStudy(PRACTICALS, "male", ["GUIDE:thoracic-duct"]), []);

const { canPairCT, ctFootprint, initialCut, axialBounds } = await import("../app/ct-reference.ts");
assert.equal(canPairCT(moved, false), false);
assert.equal(canPairCT({ ...moved, explode: 0 }, false), false);
assert.equal(canPairCT({ ...moved, isolate: true }, false), true);
assert.equal(canPairCT(initial("male"), true), false);
for (const name of ["thorax", "abdomen"]) {
  const frame = JSON.parse(
    readFileSync(new URL("../public/ct/" + name + "-axial.json", import.meta.url)),
  );
  assert.equal(
    ctFootprint(frame, [
      [0.4, 0, 0],
      [0.5, 1, 0.1],
    ]),
    null,
  );
  const area = ctFootprint(frame, [
    [-1, 0, -1],
    [1, 1, 1],
  ]);
  assert.equal(area.width, frame.width);
  assert.equal(area.height, frame.height);
  const right = ctFootprint(frame, [
    [-0.12, 0, -0.02],
    [-0.1, 1, 0.02],
  ]);
  assert.ok(right.cx < frame.width / 2);
  for (const s of frame.slices) {
    assert.ok(Number.isFinite(s.heightMm) && Math.abs(s.heightMm - 1000 * s.y) < 1);
    for (const file of [s.soft, s.bone ?? s.lung]) {
      const bytes = readFileSync(
        new URL("../public/" + file.replace(/^\.?\//, ""), import.meta.url),
      );
      assert.equal(bytes.toString("ascii", 8, 12), "WEBP");
    }
  }
}
console.log(
  "Verified CT reference pose, image cropping, side orientation and both windows for all 60 slices.",
);

// Shared quizzes preserve complete structures and the reference used to create them.
for (const [atlas, key, bones] of [
  [full, 'FMA7088', false],
  [female, 'HRA:uterus', false],
  [load('bonehub.json'), 'BH:FEMUR_LEFT', true],
]) {
  const targets = resolveSpotter(atlas, key + ',' + key);
  assert.equal(targets.length, 1);
  const quiz = spotterSet(atlas, targets);
  assert.ok(verifiedScene(quiz, atlas));
  const url = new URL(spotterURL('https://example.org/?course=1', quiz.spotterKeys, quiz.sex, true, bones));
  assert.equal(url.searchParams.get('model'), bones ? 'bonehub' : null);
  assert.equal(url.searchParams.get('quiz'), 'recall');
  assert.deepEqual(resolveSpotter(atlas, url.searchParams.get('spotter')), targets);
  assert.deepEqual(resolveSpotter(atlas, key + ',invalid'), []);
  assert.equal(quiz.steps.length, 0);
  assert.ok(!recallPrompt(quiz.questions[0]).includes(quiz.questions[0].answer));
}
const reviewLab = PRACTICALS[0];
const reviewSet = missedReviewSet([reviewLab], { [reviewLab.id]: { misses: [0, 0, -1, 999] } });
assert.deepEqual(reviewSet.questions, [reviewLab.questions[0]]);
assert.equal(reviewSet.modules[0], reviewLab);

const heartIds = lookupSelection(full, 'FMA7088').elements;
const view = initial('male');
const allVisible = visibleIds(full, view);
const cut = initialCut(parts(full), allVisible, { ...view, selected: heartIds });
const bounds = axialBounds(parts(full), allVisible);
const level = bounds.lo + cut * (bounds.hi - bounds.lo);
const heartBounds = axialBounds(parts(full), heartIds);
assert.ok(heartBounds.lo < level && level < heartBounds.hi);
// With nothing selected, a cross section of the whole body opens at T8.
const opening = bounds.lo + initialCut(parts(full), allVisible, view) * (bounds.hi - bounds.lo);
const t8 = full.parts.find((p) => p.name === 'Eighth thoracic vertebra');
assert.ok(t8 && t8.bounds[0][1] < opening && opening < t8.bounds[1][1], 'Open the cross section at T8');
