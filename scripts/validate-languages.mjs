import { assembleThorax } from '../app/thorax-fit.ts';
import { assembleMaleJoints } from '../app/male-joints.ts';
import { assembleMaleCns } from '../app/male-cns.ts';
import { assembleMaleThoraxNerves } from '../app/male-thorax-nerves.ts';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fold, languageCode, makeText, preferredLanguage } from '../app/translations/language.ts';
import * as spanishUi from '../app/translations/es.ts';
import * as spanishAnatomy from '../app/translations/anatomy-es.ts';
import { course } from '../app/translations/course-es.ts';
import { PLAIN_SUMMARIES, plainSummary } from '../app/plain-summaries.ts';
const reference = JSON.parse(readFileSync(new URL('../public/data/reference-es.json', import.meta.url), 'utf8'));
import { medicalCards } from '../app/medical-notes.ts';
import { commonGroups, groupDescription } from '../app/common-names.ts';
import { EDITIONS, EXPLANATIONS, SYSTEMS, explanation, fitSummary, modelFitWarning, femaleRegistration } from '../app/anatomy.ts';
import { boneNote, modelBoneNote } from '../app/bone-notes.ts';
import { boneRegions, boneSource } from '../app/osteology.ts';
import { earMatches, earViews } from '../app/ear-views.ts';
import { abdomenLayers } from '../app/abdomen-layers.ts';
import { thoraxLayers } from '../app/thorax-layers.ts';
import { lowerLimbLayers, upperLimbLayers } from '../app/limb-layers.ts';
import { backLayers, neckLayers, pelvisLayers } from '../app/region-layers.ts';
import { resolveGroup } from '../app/dissection.ts';
import { pathwaysFor } from '../app/pathways-data.ts';
import { landmarkCases } from '../app/landmark-practice.ts';
import { basics, more, shortcuts } from '../app/guide-controls.ts';
import { HINTS, hintText } from '../app/first-hints.ts';
import { displayName, getRegions, prepareAtlas, searchBySource } from '../app/discovery.ts';
import { withGuides, clinicalChecks, guideNotes, guides } from '../app/guides.ts';
import { SECTION_LABELS, SECTION_NOTES } from '../app/section-labels.ts';
import { MANIFESTS, LEVEL_LANDMARKS, levelName, bodyZones } from '../app/section-reference.ts';
import { lookupSelection, selectionKey, spotterURL, structureURL } from '../app/explorer-state.ts';
import { PRACTICALS } from '../app/practicals.ts';
import { captionFault } from '../app/captions.ts';
import { connections } from '../app/question-links.ts';
import { landmarkDrills } from '../app/landmark-drills.ts';
import { BLOCKS } from '../app/course-content.ts';
import { recallNeedsSide, recallPrompt, reviewDemonstration, spotterSet } from '../app/studio.ts';
import { reviewIndex } from '../app/curriculum.ts';

const spanish = { ...spanishUi, ...spanishAnatomy };
const esUiOnly = makeText('es', spanishUi);
assert.equal(esUiOnly.label('Language'), 'Idioma');
assert.equal(esUiOnly.anatomy('Heart'), 'Corazón');
assert.equal(esUiOnly.terms, undefined);
assert.equal(esUiOnly.summaries, undefined);
const es = makeText('es', spanish), en = makeText('en');
assert.equal(es.label('T4 vertebral body'), 'Cuerpo vertebral de T4');
assert.equal(es.label('Arch of the azygos vein'), 'Cayado de la vena ácigos');
const url = new URL('https://example.org/atlas/?lang=es&body=female&course=1');
assert.equal(preferredLanguage(url.searchParams, 'en', 'en-US'), 'es');
assert.equal(preferredLanguage(new URLSearchParams(), 'en', 'es-419'), 'en');
assert.equal(preferredLanguage(new URLSearchParams(), null, 'es-MX'), 'es');
assert.equal(preferredLanguage(new URLSearchParams('lang=nl'), null, 'nl'), 'en');
for (const invalid of [{}, 1, 'constructor', '__proto__', 'es/../es', 'espresso'])
  assert.equal(languageCode(invalid), undefined);
for (const link of [structureURL(url.href, 'a', 'male', false, true), spotterURL(url.href, ['a'], 'female', true)]) {
  const next = new URL(link);
  assert.equal(next.searchParams.get('lang'), 'es');
  assert.equal(next.searchParams.has('course'), false);
  assert.equal(next.pathname, '/atlas/');
}

const fields = text => text.match(/\{\w+\}/g)?.sort() ?? [];
for (const [key, value] of Object.entries(spanish.messages)) {
  assert.ok(value.trim(), key);
  assert.deepEqual(fields(key), fields(value), key);
  assert.equal(en.label(key), key);
}
const hasMessage = name => assert.ok(Object.hasOwn(spanish.messages, name), name);
for (const edition of [...EDITIONS, boneSource]) {
  [edition.summary, edition.credit, edition.limits].forEach(hasMessage);
}
for (const file of Object.values(MANIFESTS).flat()) {
  const data = JSON.parse(readFileSync(new URL('../public/' + file, import.meta.url)));
  if (data.numbering) hasMessage(data.numbering);
  if (data.credit) hasMessage(data.credit);
  if (!data.license.startsWith('https:')) hasMessage(data.license);
}
for (const guide of guides) hasMessage(guide.title);
for (const [, title, description] of earViews) {
  hasMessage(title);
  hasMessage(description);
  for (const side of ['left', 'right']) {
    const match = earMatches(side + ' ' + title)[0];
    assert.ok(es.anatomy(displayName(match.name)), match.name);
  }
}
assert.equal(earMatches(es.searchTerm('oído medio'))[0].name, 'Middle and inner ear');
for (const sex of ['male', 'female']) {
  for (const layers of [thoraxLayers, abdomenLayers, upperLimbLayers, lowerLimbLayers, backLayers, neckLayers, pelvisLayers]) {
    for (const layer of layers(sex)) {
      hasMessage(layer.title);
      hasMessage(layer.summary);
    }
  }
  for (const [group, count] of [['C', 7], ['T', 12], ['L', 6], ['S', 5]]) {
    for (let i = 1; i <= count; i++) {
      const name = levelName(group + i, sex);
      if (name) hasMessage(name);
    }
  }
}
for (const name of Object.keys(spanish.searchOnly)) assert.ok(Object.hasOwn(spanish.terms, name), name);
assert.ok(!es.acceptsAnswer('tobillo derecho', 'Right talus'));
assert.ok(!es.acceptsAnswer('LCA', 'Left anterior cruciate ligament of knee'));
assert.ok(es.acceptsAnswer('LCA izquierdo', 'Left anterior cruciate ligament of knee'));
assert.ok(es.acceptsAnswer('el musculo supraespinoso', 'Supraspinatus'));
assert.ok(!es.acceptsAnswer('músculo aorta', 'Aorta'));
assert.ok(!es.acceptsAnswer('músculo infraespinoso', 'Supraspinatus'));
assert.equal(es.searchTerm('VCS'), 'Superior vena cava');
assert.equal(es.searchTerm('VCI'), 'Inferior vena cava');
const referenced = new Set();
function checkReference(text) {
  if (!text) return;
  assert.ok(Object.hasOwn(reference, text) && reference[text].trim(), 'Missing Spanish reference: ' + text);
  referenced.add(text);
}

// Check actual source records, including cards that aren't attached to a selectable mesh.
for (const card of medicalCards()) {
  if (card.reading) hasMessage(card.reading.title);
  for (const field of Object.values(card)) if (typeof field === 'string') checkReference(field);
}
const medicalPassages = referenced.size;
for (const text of Object.values(EXPLANATIONS)) checkReference(text);
for (const s of SYSTEMS) checkReference(s.description);
for (const note of Object.values(guideNotes)) {
  checkReference(note.summary);
  hasMessage(note.source);
}
for (const item of [...PRACTICALS, ...BLOCKS]) for (const source of item.sources) hasMessage(source.title);
for (const entry of Object.values(clinicalChecks)) entry.forEach(checkReference);
for (const c of Object.values(landmarkCases)) [c.limit, c.question, c.explanation].forEach(checkReference);
const routes = new Set();
function checkRoute(route) {
  if (route.kind === 'Compare' || routes.has(route.name)) return;
  routes.add(route.name);
  hasMessage(route.kind);
  const checkName = text => {
    if (!es.anatomy(text) && !Object.hasOwn(spanish.messages, text)) checkReference(text);
  };
  route.name.split(' · ').forEach(checkName);
  for (const stage of route.stages) {
    checkName(stage.name);
    checkName(stage.text);
  }
  if (route.lesion) [route.lesion.question, route.lesion.result].forEach(checkReference);
}
for (const { name } of SYSTEMS) hasMessage(name);
for (const row of [...basics, ...more]) {
  hasMessage(row.does);
  hasMessage(row.how);
  if (row.touch) hasMessage(row.touch);
}
for (const [key] of shortcuts) hasMessage(key);
for (const hint of HINTS) for (const open of [true, false]) {
  const { act, keys } = hintText(hint, open);
  hasMessage(act);
  if (keys) hasMessage(keys);
}
for (const text of [...Object.values(SECTION_NOTES), ...Object.values(LEVEL_LANDMARKS)]) hasMessage(text);
for (const {name} of Object.values(SECTION_LABELS).flat()) if (!es.anatomy(name)) hasMessage(name);
assert.deepEqual(Object.keys(spanish.summaries).sort(), Object.keys(PLAIN_SUMMARIES).sort());
assert.equal(plainSummary('Left kidney', es.summaries), spanish.summaries.kidney);
assert.equal(plainSummary('Left kidney'), PLAIN_SUMMARIES.kidney);


for (const [key, names] of Object.entries(spanish.terms)) {
  assert.equal(es.anatomy(key), names[0]);
  assert.ok(names[0]?.trim(), key);
  for (const name of names) {
    const text = fold(name);
    assert.ok(text.length, key);
    if (/^left /i.test(key) && !/\bright\b/i.test(key)) assert.doesNotMatch(text, /\bderech[ao]s?\b/);
    if (/^right /i.test(key) && !/\bleft\b/i.test(key)) assert.doesNotMatch(text, /\bizquierd[ao]s?\b/);
  }
}
assert.equal(es.searchTerm('  CORAZON '), 'Heart');
assert.equal(es.searchTerm('riñón izquierdo'), 'Left kidney');
assert.equal(en.searchTerm('corazón'), 'corazón');
assert.equal(es.searchTerm('FJ2769'), 'FJ2769');
let searches = 0, linkedNames = 0;
const taught = new Set();
for (const file of ['atlas', 'atlas-female', 'bonehub']) {
  const raw = JSON.parse(readFileSync(new URL('../public/models/' + file + '.json', import.meta.url)));
  const data = prepareAtlas(file === 'atlas' ? assembleMaleThoraxNerves(assembleMaleCns(assembleMaleJoints(assembleThorax(raw)))) : raw);
  const atlas = file === 'atlas' ? withGuides(data) : data;
  if (file === 'bonehub') {
    assert.equal(atlas.version, boneSource.dataset);
    for (const region of boneRegions(atlas)) hasMessage(region.title);
  }
  for (const zone of bodyZones(atlas.parts)) {
    hasMessage(zone.short);
    hasMessage(zone.name[0].toUpperCase() + zone.name.slice(1));
  }
  const lumbarNote = modelBoneNote(atlas, 'Lumbar vertebra 6');
  assert.equal(lumbarNote.variant, file !== 'atlas');
  if (lumbarNote.variant) assert.match(reference[lumbarNote.text] ?? es.label(lumbarNote.text), /sexta vértebra lumbar|seis vértebras/);
  if (file !== 'bonehub') {
    const found = searchBySource(atlas, 'LCA', 'all', undefined, es.terms);
    assert.equal(found.filter(c => es.anatomy(displayName(c.name))?.includes('cruzado anterior')).length, 2);
    assert.match(es.anatomy(displayName(found[0].name)), /cruzado anterior/);
    assert.ok(found.some(c => displayName(c.name) === 'Left coronary artery'));
    const saved = spotterSet(atlas, [found[0]]);
    const q = saved.questions[0];
    hasMessage(recallPrompt(q));
    checkReference(q.explanation);
    assert.ok(es.acceptsAnswer(es.anatomy(q.answer), q.answer));
  }
  if (file === 'atlas') {
    const expected = resolveGroup(atlas, 'FJ1526', 'organ').concept;
    const query = es.searchTerm(es.anatomy(displayName(expected.name)));
    const items = searchBySource(atlas, query, 'all', undefined, es.terms);
    assert.deepEqual(new Set(items.flatMap(c => c.elements)), new Set(expected.elements));
  }
  const concepts = [...atlas.concepts, ...commonGroups(atlas)];
  const index = new Set(concepts.map(c => displayName(c.name)));
  for (const c of atlas.concepts) {
    if (c.elements.length !== 1) continue;
    const linked = lookupSelection(atlas, selectionKey(atlas, c));
    assert.equal(es.anatomy(displayName(linked.name)), es.anatomy(displayName(c.name)), c.id);
    assert.deepEqual(linked.elements, c.elements, c.id);
    linkedNames++;
  }
  for (const c of [...concepts, ...atlas.parts.map(p => ({ ...p, elements: [p.id] }))]) {
    if (file === 'bonehub') checkReference(boneNote(c.name)?.text);
    checkReference(groupDescription(c.id));
    pathwaysFor(atlas, c).forEach(checkRoute);
  }
  if (file !== 'bonehub') {
    const ids = new Map(atlas.parts.map(p => [p.id, displayName(p.name)]));
    for (const r of getRegions(atlas)) {
      hasMessage(r.title);
      hasMessage(r.description);
    }
    for (const lab of PRACTICALS.filter(l => l.sex === atlas.sex)) {
      for (const task of [...lab.steps, ...lab.questions]) {
        for (const id of task.only) {
          const name = ids.get(id);
          assert.ok(name && es.anatomy(name), lab.id + ' ' + id + ' ' + name);
          taught.add(name);
        }
      }
    }
  }
  for (const part of atlas.parts) {
    assert.ok(es.anatomy(displayName(part.name)), 'Missing part: ' + part.name);
    const group = resolveGroup(atlas, part.id, 'organ').concept;
    assert.ok(es.anatomy(displayName(group.name)), 'Missing dissection group: ' + group.name);
    checkReference(explanation(part.name, part.system, atlas.sex));
    const notice = fitSummary(atlas.sex, [part], file === 'bonehub');
    if (notice) hasMessage(notice);
    const detail = atlas.sex === 'female' ? femaleRegistration([part])?.detail : modelFitWarning(atlas.sex, [part.id])?.detail;
    if (detail) hasMessage(detail);
  }
  for (const key of index) {
    const name = es.anatomy(key);
    assert.ok(name, 'Missing concept: ' + key);
    const hit = searchBySource(atlas, es.searchTerm(name), 'all', undefined, es.terms)[0];
    assert.equal(hit && fold(displayName(hit.name)), fold(key), file + ' ' + name);
    const original = searchBySource(atlas, key, 'all')[0];
    assert.equal(hit.id, original?.id, file + ' ' + key);
    assert.deepEqual(hit.elements, original.elements);
    searches++;
  }
}
console.log('Verified', searches, 'Spanish searches against source IDs and', taught.size, 'distinct lab structure names.');
console.log('Preserved', linkedNames, 'Spanish names and their geometry when reopening single-surface selections.');
assert.deepEqual(Object.keys(reference).filter(k => !referenced.has(k)), [], 'Stale Spanish references');
console.log('Checked', medicalCards().length, 'cards with', medicalPassages, 'distinct passages,', routes.size,
  'pathways and', referenced.size, 'reference translations in all.');

let graded = 0;
for (const lab of PRACTICALS) {
  for (const q of lab.questions) {
    if (!q.correctIds?.length) continue;
    const spanishName = es.answerNames(q.answer)?.[0];
    assert.ok(spanishName, q.answer);
    assert.ok(es.acceptsAnswer(fold(spanishName), q.answer), q.answer);
    assert.ok(!es.acceptsAnswer('', q.answer));
    if (recallNeedsSide(q.answer)) {
      const side = /^left /i.test(q.answer) ? /izquierd[ao]/i : /derech[ao]/i;
      assert.match(spanishName, side);
      assert.ok(!es.acceptsAnswer(spanishName.replace(side, ''), q.answer), spanishName);
      assert.ok(!es.acceptsAnswer(spanishName.replace(side, /^left /i.test(q.answer) ? 'derecho' : 'izquierdo'), q.answer));
    }
    graded++;
  }
}
assert.ok(!es.acceptsAnswer('arteria renal izquierda', 'Left renal vein'));
assert.ok(!es.acceptsAnswer('arteria carótida externa', 'Internal carotid artery'));
assert.ok(!es.acceptsAnswer('glúteo', 'Gluteus maximus'));
console.log('Checked', graded, 'typed responses, including side and vessel distinctions.');

const missing = new Set();
const check = text => {
  if (text && !course[text]?.trim()) missing.add(text);
};
for (const b of BLOCKS) {
  [b.title, b.summary, ...b.systems].forEach(check);
  for (const s of b.sections) [s.title, s.text].forEach(check);
}
for (const lab of PRACTICALS) {
  [lab.title, lab.region, lab.summary, ...lab.objectives, connections[lab.id]].forEach(check);
  for (const s of lab.steps) [s.title, s.text, s.clinical, s.cue].forEach(check);
  for (const s of lab.steps) if (s.sizes && course[s.text]) assert.equal(captionFault(course[s.text], s.sizes), undefined, `es ${lab.id} / ${s.title}`);
  for (const [index, q] of lab.questions.entries()) {
    const review = reviewDemonstration(lab.steps[reviewIndex(lab, index)], q);
    [review.text, review.cue, review.clinical].forEach(check);
    [q.prompt, q.answer, q.explanation, ...q.options ?? []].forEach(check);
    if (q.correctIds?.length) {
      check(recallPrompt(q));
      if (course[q.answer]) assert.ok(es.acceptsAnswer(course[q.answer], q.answer), q.answer);
    }
    if (q.options?.every(opt => course[opt])) {
      const options = q.options.map(opt => course[opt]);
      assert.equal(new Set(options.map(fold)).size, options.length, q.prompt);
      assert.equal(options[q.correctIndex], course[q.answer], q.prompt);
    }
  }
}
for (const item of landmarkDrills) [item.prompt, item.answer, item.explanation].forEach(check);
assert.equal(missing.size, 0, 'Missing course translations: ' + [...missing].slice(0, 3).join(' / '));
console.log('Verified Spanish coverage for', BLOCKS.length, 'blocks,', PRACTICALS.length, 'labs and', landmarkDrills.length, 'identification exercises.');
