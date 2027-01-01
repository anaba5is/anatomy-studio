import { lookupSelection, selectionKey, structureURL } from '../app/explorer-state.ts';
import { plainSummary } from '../app/plain-summaries.ts';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { thoraxLayerElements, thoraxLayers } from '../app/thorax-layers.ts';
import { abdomenLayerElements, abdomenLayers } from '../app/abdomen-layers.ts';
import {
  backLayerElements,
  backLayers,
  neckLayerElements,
  neckLayers,
  pelvisLayerElements,
  pelvisLayers,
} from '../app/region-layers.ts';
import { withGuides } from '../app/guides.ts';
import { displayName, getRegions, nearMatches, prepareAtlas, searchAtlas, searchBySource, nativeCatalog } from '../app/discovery.ts';

import { abdominalSeparation, lungSeparation, backSeparation } from '../app/explosion-layout.ts';
import { resolveGroup, moveGroup, moveAndSelect, undoMove, redoMove, restoreGroup, clearMoves, holdSelection } from '../app/dissection.ts';

import { medicalCard } from '../app/medical-notes.ts';
import { familiar } from '../app/common-names.ts';
import { initial, matchRecallAnswer, searchScene, visibleIds, organSystems, femaleOverviewExclusions, maleOverviewExclusions, MALE_REPRODUCTIVE_ASSOCIATED_IDS } from '../app/studio.ts';

const regionIds = [
  'thorax',
  'lungs',
  'stomach',
  'neck',
  'heart',
  'brain',
  'abdomen',
  'pelvis',
  'back',
  'upper-limb',
  'lower-limb',
];
const examples = [
  ['I.V.C.', 'Inferior vena cava'],
  ['svc', 'Superior vena cava'],
  ['RA', 'Right atrium'],
  ['rt atrium', 'Right atrium'],
  ['Left cardiac atrium', 'Left atrium'],
  ['LA', 'Left atrium'],
  ['right ventricle', 'Right ventricle'],
  ['LV', 'Left ventricle'],
  ['tricuspid', 'Tricuspid valve'],
  ['BICUSPID VALVE', 'Mitral valve'],
  ['pulmonic valve', 'Pulmonary valve'],
  ['LAD', 'Left anterior descending artery'],
  ['RCA', 'Right coronary artery'],
  ['LCx', 'Left circumflex artery'],
  ['arch of aorta', 'Aortic arch'],
  ['aortic arch', 'Aortic arch'],
  ['RPA', 'Right pulmonary artery'],
  ['LPA', 'Left pulmonary artery'],
  ['RSPV', 'Right superior pulmonary vein'],
  ['RIPV', 'Right inferior pulmonary vein'],
  ['LSPV', 'Left superior pulmonary vein'],
  ['LIPV', 'Left inferior pulmonary vein'],
  ['breastbone', 'Sternum'],
  ['windpipe', 'Trachea'],
  ['left pulmonary artery', 'Left pulmonary artery'],
  ['left thigh bone', 'Left femur'],
  ['right knee cap', 'Right patella'],
  ['Lt. kidney', 'Left kidney'],
  ['spine', 'Vertebral column'],
  ['left shoulder blade', 'Left scapula'],
  ['right collarbone', 'Right clavicle'],
  ['right shoulderblade', 'Right scapula'],
  ['back bone', 'Vertebral column'],
  ['jaw bone', 'Mandible'],
  ['caecum', 'Cecum'],
  ['vermiform appendix', 'Appendix'],
  ['bladder', 'Urinary bladder'],
];
// Whole-muscle explanations must not be presented as descriptions of individual deltoid parts.
assert.ok(plainSummary('Right deltoid'));
for (const part of ['Acromial', 'Clavicular', 'Spinal']) {
  assert.equal(plainSummary(`${part} part of right deltoid`), undefined);
  assert.equal(plainSummary(`Left ${part.toLowerCase()} part of deltoid`), undefined);
}
// Everyday words, typos and codes: [query, male top result, female top result].
// null means that the model lacks the structure, so the search must stay empty.
const everydayQueries = [
  ['tummy', 'Abdomen', 'Stomach'], ['guts', 'Small intestine'], ['six pack', 'Rectus abdominis'],
  ['abs', 'Rectus abdominis'], ['stomach muscles', 'Rectus abdominis'], ['obliques', 'External oblique'],
  ['pecs', 'Pectoralis major'], ['chest muscles', 'Pectoralis major'], ['lats', 'Latissimus dorsi'], ['rhomboids', 'Rhomboid major'],
  ['biceps', 'Biceps brachii'], ['bicep', 'Biceps brachii'], ['left biceps', 'Left biceps brachii'], ['triceps', 'Triceps brachii'],
  ['quads', 'Quadriceps femoris'], ['calves', 'Triceps surae'], ['calf muscles', 'Triceps surae'],
  ['delts', 'Deltoid'], ['shoulder muscles', 'Deltoid'], ['traps', 'Trapezius'], ['deltoid', 'Deltoid'], ['trapezius', 'Trapezius'],
  ['rotator cuff', 'Rotator cuff'], ['peroneals', 'Fibularis longus', 'Left peroneus longus'], ['back', 'Vertebral column'], ['tailbone', null, 'Coccyx'],
  ['pinky', 'Left little finger', 'Left little finger phalanges'], ['thumbs', 'Left thumb', 'Left thumb phalanges'],
  ['forefinger', 'Left index finger', 'Left index finger phalanges'], ['right forefinger', 'Right index finger', 'Right index finger phalanges'],
  ['right elbow', 'Right humerus'], ['left hand', 'Left hand', 'Left metacarpal 1'], ['forearm bones', 'Radius', 'Left radius'],
  ['ankle', 'Talus', 'Left talus'], ['big toe', 'Left big toe', 'Left great toe phalanges'], ['legs', 'Femur', 'Left femur'],
  ['bum', 'Gluteal muscles'], ['back of thigh', 'Hamstrings'], ['shin muscle', 'Tibialis anterior', 'Left tibialis anterior'],
  ['achilles heel', 'Calcaneal tendon', null], ['sit bones', 'Hip bone', 'Ischium'], ['head', 'Head', 'Skull'],
  ['neck', 'Neck', 'Cervical vertebra 1'], ['neck muscles', 'Muscle of neck', 'Sternocleidomastoid'], ['face muscles', null],
  ['temple', 'Temporal bone', null], ['lips', 'Lip', null], ['tonsils', null, 'Palatine tonsil'], ['teeth', 'Tooth', 'Tooth row'],
  ['voice box', 'Laryngeal cartilage'], ['ear', 'External ear', null], ['pee tube', 'Urethra', 'Female urethra'],
  ['backside', 'Gluteal muscles'], ['anklebone', 'Talus', 'Left talus'], ['left anklebone', 'Left talus'],
  ['birth canal', null, 'Vagina'], ['eye tooth', 'Canine tooth', null], ['eye teeth', 'Canine tooth', null],
  ['white of the eye', 'Sclera', 'Left sclera'], ['whites of the eyes', 'Sclera', 'Left sclera'], ['left white of eye', 'Left sclera'],
  ['butterfly gland', 'Thyroid gland'],
  ['wing bone', 'Scapula', 'Left scapula'], ['left wing bone', 'Left scapula'], ['right wing bone', 'Right scapula'],
  ['kidney left', 'Left kidney'], ['R kidney', 'Right kidney'], ['L femur', 'Left femur'], ['the heart', 'Heart'],
  ['CN II', 'Optic nerve', 'Left optic nerve'], ['CN I', null], ['CN V', 'Trigeminal nerve (V)', null],
  ['CN7', 'Facial nerve (VII)', null], ['7th cranial nerve', 'Facial nerve (VII)', null], ['CN X', 'Vagus nerve', null],
  // Spelling repair keeps the side and never swaps in another real structure.
  ['scapla', 'Scapula', 'Left scapula'], ['trachia', 'Trachea'], ['esophogus', 'Esophagus'], ['clavical', 'Clavicle', 'Left clavicle'],
  ['femer', 'Femur', 'Left femur'], ['pattela', 'Patella', 'Left patella'], ['left kidny', 'Left kidney'], ['diafram', 'Diaphragm'],
  ['achiles tendon', 'Calcaneal tendon', null], ['salivay', 'Salivary gland', 'Major salivary gland'], ['sternoclidomastoid', 'Sternocleidomastoid'],
  ['sternocleidomastiod', 'Sternocleidomastoid'], ['thyriod', 'Thyroid gland'],
  ['trapezious', 'Trapezius'], ['farynx', 'Muscle of pharynx', null], ['pharynx', 'Muscle of pharynx', null],
  ['uterus', null, 'Uterus'], ['coccix', null, 'Coccyx'], ['malleolus', null], ['fibia', null],
  // Short or unrelated words are not repaired.
  ['hart', 'Heart'], ['hello', null], ['pizza', null], ['zzzz', null], ['toString', null],
];
// Search tolerance must not reach quiz grading.
for (const [typed, answer] of [['femer', 'Femur'], ['scapla', 'Right scapula'], ['pinky', 'Little finger'], ['tummy', 'Stomach'],
  ['bum', 'Gluteus maximus'], ['shoulder', 'Scapula'], ['trachia', 'Trachea'], ['kidney left', 'Left kidney']]) {
  assert.ok(!matchRecallAnswer(typed, answer), 'quiz accepted ' + typed + ' for ' + answer);
}
// Structures bookmarked under an earlier everyday title show the anatomical name.
for (const [saved, shown] of [['Delts', 'Deltoid'], ['left traps', 'Left trapezius'], ['Quadriceps', 'Quadriceps femoris'], ['right calf muscles', 'Right triceps surae']]) {
  assert.equal(displayName(saved), shown);
}
// Verified upper-to-lower membership of the female HRA cord in the released frame.
const femaleCord = [
  ['REGION:female-cervical-spinal-cord', 'Cervical spinal cord', [353,354,355,356,357,358,359,360]],
  ['REGION:female-thoracic-spinal-cord', 'Thoracic spinal cord', [361,362,363,364,365,368,366,367,369,370,371,372]],
  ['REGION:female-lumbar-spinal-cord', 'Lumbar spinal cord', [373,374,375,376,377]],
  ['REGION:female-sacral-spinal-cord', 'Sacral spinal cord (S1–S4)', [378,379,380,381]],
].map(([id, name, numbers]) => ({ id, name, elements: numbers.map(n => 'HRAF0' + n) }));

for (const file of ['atlas.json', 'atlas-female.json']) {
  const raw = JSON.parse(await readFile(new URL('../public/models/' + file, import.meta.url), 'utf8'));
  const original = JSON.stringify(raw);
  const atlas = prepareAtlas(raw);
  const female = atlas.sex === 'female';
  const parts = new Map(atlas.parts.map((p) => [p.id, p]));
  const concepts = new Map(atlas.concepts.map((c) => [c.id, c]));
  const find = (q) => {
    const result = searchAtlas(atlas, q, 'en', 1)[0];
    assert.ok(result, atlas.sex + ' returned no match for ' + q);
    return result;
  };
  // Order is S1 to S10, independently checked against both source manifests.
  const segmentIds = female
    ? { r: [763,764,762,760,759,757,753,755,756,754], l: [743,744,742,741,745,746,750,748,749,747] }
    : { r: [23,24,25,14,15,22,20,18,19,21], l: [5,3,4,2,6,12,10,8,9,11] };
  const branchIds = {
    r: [7338,7339,7359,7361,7360,7366,7365,7364,7363,7362],
    l: [7385,7386,7373,7374,7375,7376,7377,7378,7379,7380],
  };
  const meshId = n => female ? 'HRAF0' + n : 'FIT:lung-' + String(n).padStart(2, '0');
  for (const [side, ids] of Object.entries(segmentIds)) {
    for (const [i,n] of ids.entries()) {
      for (const prefix of [side, side === 'l' ? 'left ' : 'right ']) {
        const matches = searchAtlas(atlas, prefix + 'S' + (i + 1));
        assert.deepEqual(matches[0]?.elements, [meshId(n)], file + ' ' + prefix + 'S' + (i + 1));
        const split = !female && side === 'l' && i === 1;
        assert.equal(matches.length, female ? 1 : split ? 3 : 2);
        const lobe = i >= 5 ? 'lower' : i >= 3 && side === 'r' ? 'middle' : 'upper';
        const location = (side === 'r' ? 'Right' : 'Left') + ' ' + lobe + ' lobe · S' + (i + 1);
        for (const [rank, match] of matches.entries()) {
          const kind = match.id === 'FMA68225' ? 'Bronchial tree'
            : match.id === 'FMA7386' ? 'Vessels' : rank ? 'Branches' : 'Surface';
          assert.equal(familiar(match.name, match.id).label, location + ' · ' + kind);
        }
        if (!female) assert.ok(matches.some(c => c.id === 'FMA' + branchIds[side][i]));
        if (split) assert.deepEqual(matches.find(c => c.id === 'FMA68225').elements, ['FJ2447','FJ2465','FJ2466']);
      }
    }
  }
  for (const [q, indices] of [['LS1+2',[0,1]], ['LS7+8',[6,7]]]) {
    const matches = searchAtlas(atlas,q);
    assert.deepEqual(new Set(matches.filter(c=>!c.id.startsWith('FMA')).flatMap(c=>c.elements)), new Set(indices.map(i=>meshId(segmentIds.l[i]))));
    if (!female) assert.deepEqual(new Set(matches.filter(c=>c.id.startsWith('FMA')).map(c=>c.id)),new Set([...indices.map(i=>'FMA'+branchIds.l[i]), ...(indices.includes(1) ? ['FMA68225'] : [])]));
  }
  assert.deepEqual(find('right superior segment of lower lobe').elements, [meshId(segmentIds.r[5])]);
  assert.deepEqual(find('left upper lobe superior lingular segment').elements, [meshId(segmentIds.l[3])]);
  const partNames = (concept) => concept.elements.map((id) => parts.get(id).name);
  assert.equal(prepareAtlas(raw), atlas);
  assert.equal(prepareAtlas(atlas), atlas);
  assert.equal(original, JSON.stringify(raw), 'source input mutated');
  assert.deepEqual(
    atlas.concepts.map((c) => c.id),
    [...raw.concepts.map((c) => c.id), ...(female ? femaleCord.map(c => c.id) : ['REVIEW:FJ2190'])],
  );
  for (const c of atlas.concepts) {
    assert.ok(c.elements.length && c.elements.every((id) => parts.has(id)), c.id + ' invalid selection');
    assert.ok(displayName(c.name, 'en').trim());
  }
  for (const p of atlas.parts) {
    assert.ok(concepts.get(p.conceptId)?.elements.includes(p.id), p.id + ' lost its source membership');
  }
  if (process.argv.includes('--exhaustive')) {
    const names = new Set();
    for (const c of atlas.concepts) {
      assert.equal(find(c.id).id, c.id, 'source ID did not resolve');
      // Some native and fitted structures share a name. Both should be
      // discoverable, with the native structure listed before its supplement.
      const matches = searchAtlas(atlas, c.name, 'en');
      assert.ok(matches.includes(c), 'missing source name ' + c.name);
      const key = c.name.toLowerCase();
      if (!names.has(key)) assert.equal(matches[0]?.id, c.id, c.name);
      names.add(key);
    }
    console.log(file + ': ' + concepts.size + ' IDs and ' + names.size + ' distinct names resolved.');
  }
  for (const [query, expected] of examples) {
    assert.equal(displayName(find(query).name, 'en'), expected, atlas.sex + ' search for ' + query);
  }
  for (const [query, male, femaleName = male] of everydayQueries) {
    const top = searchAtlas(atlas, query)[0];
    assert.equal(top ? displayName(top.name) : null, female ? femaleName : male, atlas.sex + ' everyday search for ' + query);
  }
  for (const query of ['l r', 'r l', 'left r', 'right l', 'l right', 'r left', 'left right', 'right left', 'left radius r']) {
    assert.deepEqual(searchAtlas(atlas, query), [], query);
  }
  for (const query of ['Left radius L', 'L radius left', 'L radius L', 'left radius left']) {
    assert.equal(displayName(find(query).name), 'Left radius', query);
  }
  if (female) assert.equal(find('Left lungs L').id, find('Left lungs (left)').id);
  const absent = female ? 'middle lobar bronchus' : 'lateral pectoral nerve';
  for (const query of ['L ' + absent, 'left ' + absent, absent + ' L', absent + ' left']) {
    assert.deepEqual(searchAtlas(atlas, query), [], query);
    assert.deepEqual(nearMatches(atlas, query), [], query);
  }
  for (const n of [1, 2, 3, 4, 5, 6, 7, 11]) {
    const compact = searchAtlas(atlas, 'L' + n);
    assert.equal(compact.length, n <= (female ? 6 : 5) ? 1 : 0);
    assert.deepEqual(searchAtlas(atlas, 'L ' + n), compact);
  }
  const numbers = 'first second third fourth fifth sixth seventh eighth ninth tenth eleventh twelfth'.split(' ');
  for (const [i, ordinal] of numbers.entries()) {
    for (const side of ['Left', 'Right']) {
      const name = female ? 'rib ' + (i + 1) : ordinal + ' rib';
      const expected = find(side + ' ' + name);
      assert.equal(displayName(expected.name), side + ' ' + name);
      for (const form of ['rib ' + (i + 1), ordinal + ' rib']) {
        assert.deepEqual(searchAtlas(atlas, form + ' ' + side[0]), [expected]);
      }
    }
  }
  const ribs = Array.from({ length: 12 }, (_, i) => 'rib ' + (i + 1));
  for (const part of ['kidney', 'radius', ...(female ? ['ring finger phalanges', ...ribs] : [])]) {
    for (const side of ['Left', 'Right']) {
      for (const word of [side, side[0]]) {
        for (const query of [part + ' ' + word, word + ' ' + part]) {
          assert.equal(displayName(find(query).name), side + ' ' + part, file + ' ' + query);
        }
      }
    }
  }
  for (const query of ['peroneals', 'left peroneals', 'peroneal muscles']) {
    const results = searchAtlas(atlas, query);
    assert.ok(results.length, `${atlas.sex}: missing lateral-compartment muscles`);
    assert.ok(results.every((result) => /(?:fibularis|peroneus) (?:longus|brevis)/i.test(result.name)), `${atlas.sex}: peroneals returned an unrelated structure`);
  }
  for (const query of ['masseter muscle', 'plantar fascia', 'scalp', ...(atlas.sex === 'female' ? ['latissimus dorsi'] : [])]) {
    const near = nearMatches(atlas, query);
    assert.ok(near.length && near.length <= 3, atlas.sex + ' near matches for ' + query);
  }
  assert.deepEqual(nearMatches(atlas, 'zzzz'), []);
  for (const side of ['left', 'right']) {
    for (const query of ['elbow', 'thigh', 'shoulder', 'kidny', 'femer', 'pinky']) {
      const results = searchAtlas(atlas, side + ' ' + query);
      assert.ok(results.length, side + ' ' + query);
      const other = side === 'left' ? 'right' : 'left';
      assert.ok(!results.some((c) => displayName(c.name).toLowerCase().split(' ').includes(other)), side + ' ' + query + ' lost its side');
    }
  }
  // Some models have a bilateral concept, others expose just the two sides.
  for (const [query, singular] of [
    ['collarbones', 'clavicle'], ['shoulderblades', 'scapula'], ['upper arm bones', 'humerus'],
    ['thigh bones', 'femur'], ['knee caps', 'patella'], ['shin bones', 'tibia'],
    ['calf bones', 'fibula'], ['heel bones', 'calcaneus'], ['feet', 'foot'],
    ['eyes', 'eye'], ['knees', 'knee'],
  ]) {
    const matches = searchAtlas(atlas, query);
    for (const side of ['left', 'right']) {
      assert.ok(matches.includes(find(side + ' ' + singular)), file + ' missing ' + side + ' ' + query);
    }
  }
  assert.equal(find('ribs').elements.length, 24);
  assert.deepEqual(searchAtlas(atlas, 'belly'), searchAtlas(atlas, 'abdomen'));
  assert.deepEqual(searchAtlas(atlas, 'hips'), searchAtlas(atlas, 'hip'));
  const hipBones = searchAtlas(atlas, 'hip bones').map(c => displayName(c.name));
  assert.deepEqual(hipBones, female ? ['Ilium', 'Ischium', 'Pubis'] : ['Hip bone', 'Left hip bone', 'Right hip bone']);
  for (const side of ['left', 'right']) {
    const results = searchAtlas(atlas, side + ' lower arm');
    assert.ok(results.includes(find(side + ' radius')) && results.includes(find(side + ' ulna')));
    assert.ok(results.every(c => displayName(c.name).toLowerCase().startsWith(side + ' ')));
  }
  assert.equal(find(female ? 'uterine tubes' : 'testicles').id, find(female ? 'fallopian tube' : 'testis').id);
  if (female) {
    assert.deepEqual(searchAtlas(atlas, 'cheekbone'), []);
    assert.deepEqual(searchBySource(atlas, 'collarbones', 'native'), []);
    assert.deepEqual(searchBySource(atlas, 'collarbones', 'registered'), searchAtlas(atlas, 'collarbones'));
  } else {
    assert.equal(find('left cheek bone').id, find('left zygomatic bone').id);
    assert.ok(searchAtlas(atlas, 'left forearm').includes(find('interosseous membrane of left forearm')));
  }
  for (const [query, expected] of [
    ['right lung', 'Right lung'],
    ['Left lung', 'Left lung'],
    ['RUL', 'Right upper lobe of lung'],
    ['RML', 'Right middle lobe of lung'],
    ['LLL', 'Left lower lobe of lung'],
  ]) {
    assert.equal(displayName(find(query).name, 'en'), expected);
  }
  assert.deepEqual(searchBySource(atlas, '', 'all'), searchAtlas(atlas, ''));
  const saved = [find('heart'), find('collarbones')];
  assert.deepEqual(searchBySource(atlas, 'collarbone', 'all', saved), [saved[1]]);
  assert.deepEqual(searchBySource(atlas, 'right kidney', 'all', saved), []);
  assert.deepEqual(searchBySource(atlas, '', 'all', saved), saved);
  // "ear" is inside "heart", but it does not start a word there.
  assert.deepEqual(searchBySource(atlas, 'hea', 'all', saved), [saved[0]]);
  assert.deepEqual(searchBySource(atlas, 'ear', 'all', saved), []);
  if (female) assert.deepEqual(searchBySource(atlas, 'collarbone', 'native', saved), []);
  if (!female) {
    const full = prepareAtlas(withGuides(raw));
    const diagrams = searchBySource(full, '', 'diagrams');
    assert.ok(diagrams.length && diagrams.every(c => c.id.startsWith('GUIDE:')));
    const nerves = searchBySource(full, 'nerve', 'diagrams');
    assert.ok(nerves.some(c => c.id === 'GUIDE:recurrent-laryngeal'));
    assert.deepEqual(searchBySource(full, '', 'diagrams', []), []);
    assert.deepEqual(searchBySource(full, '', 'native', diagrams), []);
    assert.deepEqual(searchBySource(full, '', 'diagrams', nerves), nerves);
  }
  assert.equal(searchAtlas(raw, '  ', 'en', 3).length, 3);
  assert.deepEqual(searchAtlas(atlas, 'heart', 'en', 0), []);
  assert.deepEqual(searchAtlas(atlas, '!?', 'en'), []);
  if (female) {
    assert.deepEqual(searchAtlas(atlas, 'pericardium', 'en'), []);
  } else {
    assert.equal(find('pericardium').id, 'FIT:fibrous-pericardium');
  }
  assert.deepEqual(
    searchAtlas(atlas, 'pleura', 'en').filter((c) => /^pleura$/i.test(c.name)),
    [],
  );
  for (const q of ['IVC', 'RA', 'LV', 'LAD', 'T1', 'T12', 'L5', 'C1', 'C2']) {
    assert.equal(searchAtlas(atlas, q, 'en').length, 1, 'ambiguous abbreviation ' + q);
  }
  for (const q of ['thorax', 'abdomen', 'hip', 'forearm', 'lungs', 'heart chambers', 'heart valves']) {
    const results = searchAtlas(atlas, q, 'en');
    assert.ok(
      results.length > 0 && results.every((c) => concepts.get(c.id) === c),
      'no source concept for ' + q,
    );
  }
  assert.equal(find('thyroid').id, 'FIT:thyroid-' + atlas.sex);
  const mitral = find('mitral valve');
  const aortic = find('aortic valve');
  assert.ok(mitral.elements.every((id) => !aortic.elements.includes(id)));
  assert.ok(partNames(mitral).every((name) => /mitral/i.test(name)));
  assert.deepEqual(searchAtlas(raw, mitral.id, 'en'), [mitral]);
  assert.deepEqual(searchAtlas(atlas, mitral.id.toLowerCase(), 'en'), [mitral]);
  const allVisible = new Set(atlas.parts.map((p) => p.id));
  for (const part of atlas.parts) {
    const group = resolveGroup(atlas, part.id, 'organ', allVisible);
    assert.ok(group.ids.includes(part.id), part.name + ' missing from its own drag group');
    assert.ok(
      group.ids.every((id) => allVisible.has(id)),
      part.name + ' group contains a missing mesh',
    );
  }
  for (const [query, count] of [
    ['hamstrings', 8],
    ['left hamstring', 4],
    ['right hamstrings', 4],
    ['quads', 8],
    ['glutes', 6],
    ['calves', 6],
  ]) {
    const group = find(query);
    assert.ok(group.id.startsWith('GROUP:'), query);
    assert.equal(new Set(group.elements).size, count, query);
    assert.ok(group.elements.every((id) => parts.has(id)));
    if (query.startsWith('left')) assert.ok(partNames(group).every((n) => /left/i.test(n)));
    if (query.startsWith('right')) assert.ok(partNames(group).every((n) => /right/i.test(n)));
  }
  if (!female) {
    for (const [query, count] of [
      ['rotator cuff', 8],
      ['biceps', 4],
      ['triceps', 6],
      ['pecs', 6],
      ['delts', 6],
      ['traps', 6],
    ])
      assert.equal(find(query).elements.length, count, query);
  }
  for (const [term, formal] of [
    ['windpipe', 'trachea'],
    ['kneecap', 'patella'],
    ['shoulder blade', 'scapula'],
    ['food pipe', 'esophagus'],
    ['collarbone', 'clavicle'],
  ])
    assert.ok(find(term).name.toLowerCase().includes(formal), term);
  assert.deepEqual(
    searchAtlas(atlas, 'hamstrings', 'en', 3).map((c) => c.id),
    ['GROUP:hamstrings', 'GROUP:hamstrings:left', 'GROUP:hamstrings:right'],
  );
  for (const name of [
    'Right semitendinosus',
    'Right biceps femoris',
    'Long head of right biceps femoris',
    'Biceps femoris short (left)',
    'Biceps femoris long head (right)',
  ]) {
    assert.equal(familiar(name).label, 'Part of the hamstrings', name);
  }
  assert.equal(familiar('Right gastrocnemius').label, familiar('Medial head of right gastrocnemius').label);
  assert.equal(familiar('Right biceps brachii').label, 'Biceps');
  for (const query of ['heart', 'hamstrings', 'right semitendinosus', 'kneecap']) {
    const result = find(query);
    const context = searchScene(atlas.sex, result, 1);
    assert.equal(context.isolate, false);
    assert.deepEqual(context.focus, result.elements);
    assert.deepEqual(context.selected, result.elements);
    assert.ok(visibleIds(atlas, context).length > result.elements.length);
    assert.deepEqual(visibleIds(atlas, { ...context, isolate: true }), result.elements);
    if (query === 'hamstrings' || query === 'right semitendinosus') assert.equal(context.view, 'back');
  }
  for (const query of ['right biceps femoris', 'left gastrocnemius']) {
    const whole = find(query);
    assert.equal(whole.elements.length, 2);
    assert.ok(whole.id.startsWith('MUSCLE:'));
    for (const piece of partNames(whole)) assert.equal(familiar(piece).label, familiar(whole.name).label);
  }
  const cards = ['heart', 'brain', 'spinal cord', 'small intestine'];
  if (!female) cards.push('brainstem', 'ventricular system', 'left visceral pleura', 'right visceral pleura');
  for (const query of cards) {
    const card = medicalCard(find(query).name);
    assert.ok(card?.explore && card.function, query + ' requires a direct study card');
    assert.equal(new URL(card.reading.url).hostname, 'openstax.org');
  }
  const heart = find('heart').elements;
  const hit = heart.at(-1);
  const subset = new Set([heart[0], hit]);
  for (const scope of ['organ', 'system', 'part']) {
    const target = resolveGroup(atlas, hit, scope, subset).concept;
    const start = { ...initial(atlas.sex), selected: ['prior'], dissection: true, moveParts: true };
    // Moving anatomy in Explore must preserve both an empty selection and an
    // existing inspector. Undo and redo must not select the dropped group.
    for (const selected of [[], start.selected]) {
      const drag = moveGroup({ ...start, selected, grabScope: scope }, target.elements, [0.1, 0, 0]);
      assert.deepEqual(drag.selected, selected);
      assert.equal(redoMove(undoMove(drag)).moveHistory.at(-1).scope, scope);
      assert.deepEqual(Object.keys(drag.offsets), target.elements);
      assert.deepEqual(undoMove(drag).selected, selected);
      assert.deepEqual(redoMove(undoMove(drag)).selected, selected);
    }
    // A guided study drag also identifies the original target.
    const moved = moveAndSelect(start, target, [0.1, 0, 0]);
    assert.ok(moved.selected.includes(hit));
    assert.deepEqual(moved.selected, target.elements);
    assert.deepEqual(Object.keys(moved.offsets), target.elements);
    assert.ok(moved.selected.every(id => subset.has(id)));
    assert.equal(moved.moveHistory.length, 1);
    assert.equal(Object.keys(undoMove(moved).offsets ?? {}).length, 0);
    assert.equal(Object.keys(restoreGroup(moved, moved.selected).offsets ?? {}).length, 0);
    const undone = undoMove(moved);
    assert.deepEqual(redoMove(undone).offsets, moved.offsets);
    const twice = moveAndSelect(moved, target, [0, 0.2, 0]);
    assert.deepEqual(redoMove(redoMove(undoMove(undoMove(twice)))).offsets, twice.offsets);
    const returned = restoreGroup(twice, target.elements);
    assert.deepEqual(undoMove(returned).offsets, twice.offsets);
    assert.deepEqual(redoMove(undoMove(returned)).offsets, returned.offsets);
    for (const changed of [moveAndSelect(undone, target, [0, 0, 0.2]), holdSelection(undone), { ...undone, ...clearMoves }]) {
      assert.equal(redoMove(changed), changed);
    }
    const quiz = { ...start, hideHints: true };
    assert.equal(moveAndSelect(quiz, target, [1, 0, 0]), quiz);
  }
  const native = nativeCatalog(atlas);
  if (female) assert.equal(searchAtlas(native, 'hamstrings').length, 0);
  if (female) {
    const cord = concepts.get('HRA:spinal_cord');
    const ordered = femaleCord.flatMap(c => c.elements);
    assert.equal(new Set(ordered).size, 29);
    assert.deepEqual(cord.elements, ordered);
    assert.deepEqual(new Set(ordered), new Set(raw.concepts.find(c => c.id === cord.id).elements));
    for (let i = 1; i < ordered.length; i++) {
      const previous = parts.get(ordered[i - 1]).bounds;
      const current = parts.get(ordered[i]).bounds;
      assert.ok(previous[0][1] + previous[1][1] > current[0][1] + current[1][1], ordered[i] + ' cord order');
    }
    for (const group of femaleCord) {
      assert.deepEqual(concepts.get(group.id), group);
      assert.deepEqual(find(group.name), group);
      assert.deepEqual(searchAtlas(native, group.name)[0], group);
      assert.ok(searchBySource(atlas, group.name, 'native').some(c => c.id === group.id));
      assert.equal(selectionKey(atlas, group), group.id);
      assert.equal(selectionKey(atlas, { ...group, elements: group.elements.slice(1) }), null);
      const url = new URL(structureURL('https://example.invalid/?lang=fr', group.id, 'female', false, true));
      assert.equal(url.searchParams.get('lang'), 'fr');
      assert.equal(url.searchParams.get('body'), 'female');
      assert.equal(url.searchParams.get('isolate'), '1');
      const restored = lookupSelection(native, url.searchParams.get('structure'));
      assert.deepEqual(restored, group);
      assert.deepEqual(visibleIds(native, {
        ...searchScene('female', restored, 1, true),
        isolate: true,
      }), group.elements);
      for (const side of ['left', 'right']) {
        assert.ok(!searchAtlas(atlas, side + ' ' + group.name).some(c => c.id === group.id));
      }
    }
    const wholeCordURL = new URL(structureURL('https://example.invalid/', cord.id, 'female', false, false));
    assert.deepEqual(lookupSelection(atlas, wholeCordURL.searchParams.get('structure')), cord);
    for (const id of ordered) {
      const p = parts.get(id);
      const expected = { id: p.conceptId, name: p.name, elements: [id] };
      assert.deepEqual(lookupSelection(atlas, id), expected);
      assert.deepEqual(lookupSelection(native, id), expected);
      assert.deepEqual(lookupSelection(atlas, selectionKey(atlas, expected)), expected);
      assert.deepEqual(find(p.name).elements, [id]);
    }
    for (const [name, number] of [
      ['Sixth thoracic spinal cord segment', 368],
      ['Seventh thoracic spinal cord segment', 366],
      ['Eighth thoracic spinal cord segment', 367],
      ['Fourth sacral spinal cord segment', 381],
    ]) assert.deepEqual(find(name).elements, ['HRAF0' + number]);
    assert.equal(find('Sacral spinal cord').id, 'REGION:female-sacral-spinal-cord');
    assert.ok(!searchAtlas(atlas, 'Fifth sacral spinal cord segment').some(c => c.elements.some(id => ordered.includes(id))));
  }
  // Two of the 964 HRA structures now have a mixed-source gingival fit.
  assert.equal(nativeCatalog(raw).parts.length, female ? 962 : 1993);
  assert.equal(native.parts.length, female ? 962 : 1985);
  if (female) {
    const ids = new Set(native.parts.map(p => p.id));
    for (const id of ['HRAF0456', 'HRAF0457']) assert.ok(!ids.has(id));
    for (const id of ['HRAF0453', 'HRAF0454', 'HRAF0465', 'HRAF0466']) assert.ok(ids.has(id));
  }
  if (!female) {
    assert.equal(atlas.parts.length, 2505);
    for (const [system, pair] of [
      ['muscular',['FJ1438','FJ1438M','FJ1532','FJ1532M','FJ2740','FJ2742','FJ2743','FJ2745','FJ2746','FJ2747','FJ2752','FJ2754','FJ2755','FJ2757','FJ2758','FJ2759']],
      ['connective',['FJ1471','FJ1471M','FJ1560','FJ3396','FJ3397','FJ3398','ZA:abd-greater-omentum','ZA:abd-lesser-omentum','ZA:abd-mesocolon']],
      ['skeletal',['FJ3265','FJ3371','FJ3263','FJ3369']],
      ['nervous',['FJ1755','FJ1803']],
      ['digestive',['FJ1252','FJ1253','FJ1254','FJ1281']],
      ['respiratory',['FJ2554','FJ2555','FJ2769','FJ2773','FJ2795','FJ2775','FJ2792','FJ2776','FJ2793','FJ2808']],
    ]) for (const id of pair) assert.equal(parts.get(id).system, system, id);
  }
  const allowed = new Set(native.parts.map((p) => p.id));
  for (const c of native.concepts) assert.ok(c.elements.length && c.elements.every((id) => allowed.has(id)));
  assert.ok(!native.parts.some((p) => /^(BP43:|BH:|ZA:|VHF|FIT:)/.test(p.id)));
  const stages = thoraxLayers(atlas.sex).map((_, i) => new Set(thoraxLayerElements(atlas, i)));
  for (const [i, stage] of stages.entries()) {
    assert.ok(stage.size > 0 && [...stage].every((id) => parts.has(id)));
    if (i) assert.ok(stage.size < stages[i - 1].size && [...stage].every((id) => stages[i - 1].has(id)));
  }
  if (female) {
    assert.equal(stages.length,5);
    assert.equal(stages[0].size-stages[1].size,16);
    assert.equal([...stages[1]].filter(id=>id.startsWith('BH:')).length,30);
    assert.ok(![...stages[2]].some(id=>id.startsWith('BH:')));
    for (const id of find('brachiocephalic veins').elements) assert.ok(stages[3].has(id)&&!stages[4].has(id));
    assert.equal(find('deep back muscles').elements.length, 2);
  } else {
    assert.equal(stages.length,8);
    assert.ok(stages[5].has('FIT:fibrous-pericardium') && !stages[6].has('FIT:fibrous-pericardium'));
    assert.ok(stages[5].has('ZA:lymph-pericardial-lat') && !stages[6].has('ZA:lymph-pericardial-lat'));
    // Thymus, prepericardial nodes, trachea, and main bronchi are superficial to pericardium / in airways, not posterior mediastinum.
    for (const id of ['FJ3150', 'FJ3151', 'ZA:lymph-prepericardial', 'FJ2541', 'FJ2450', 'FJ2539']) {
      assert.ok(stages[4].has(id) && !stages[5].has(id), id + ' expected in layer 4');
    }
    // Internal thoracic and posterior intercostal arteries are classified in thoracic ribcage vascular layer (1).
    for (const id of ['FJ1937', 'FJ1972', 'FJ1961', 'FJ1975']) {
      assert.ok(stages[1].has(id) && !stages[2].has(id), id + ' expected in layer 1');
    }
    // Cisterna chyli is subdiaphragmatic retroperitoneal (L1-L2), excluded from thorax posterior mediastinum.
    assert.ok(!stages[0].has('FIT:cisterna-chyli'));
    assert.ok(stages[2].has('ZA:pleura') && !stages[3].has('ZA:pleura'));
    for (const side of ['l', 'r']) {
      const id = 'FIT:visceral-pleura-' + side;
      assert.ok(stages[3].has(id) && !stages[4].has(id));
    }
    assert.ok(find('heart').elements.includes('FIT:interventricular-septum'));
    // Abdomen layers: secondarily retroperitoneal organs, major retroperitoneal vessels, cisterna chyli, and psoas major in layer 5.
    const abdStages = abdomenLayers(atlas.sex).map((_, i) => new Set(abdomenLayerElements(atlas, i)));
    assert.equal(abdStages.length, 6);
    for (const id of ['FJ2573', 'FJ2566', 'FJ2567', 'FJ3421', 'FJ1928', 'FJ3442', 'FJ3464', 'FJ3532', 'FJ1431', 'FJ1431M']) {
      assert.ok(abdStages[5].has(id), id + ' expected in abdomen retroperitoneum');
    }
    // Neck, back, and pelvis layered peel-back checks (male).
    for (const [label, layers, layerFn, expectedCount] of [
      ['neck', neckLayers(atlas.sex), neckLayerElements, 5],
      ['back', backLayers(atlas.sex), backLayerElements, 4],
      ['pelvis', pelvisLayers(atlas.sex), pelvisLayerElements, 4],
    ]) {
      assert.equal(layers.length, expectedCount, label + ' layer count');
      const regionStages = layers.map((_, i) => new Set(layerFn(atlas, i)));
      for (const [i, stage] of regionStages.entries()) {
        assert.ok(stage.size > 0 && [...stage].every((id) => parts.has(id)), label + ' layer ' + i);
        if (i) {
          assert.ok(
            stage.size < regionStages[i - 1].size && [...stage].every((id) => regionStages[i - 1].has(id)),
            label + ' layer ' + i + ' must strictly peel from layer ' + (i - 1),
          );
        }
      }
      const nativeStages = layers.map((_, i) => new Set(layerFn(atlas, i, { nativeOnly: true })));
      for (const [i, stage] of nativeStages.entries()) {
        assert.ok(stage.size > 0, label + ' native layer ' + i);
        if (i) {
          assert.ok(
            stage.size < nativeStages[i - 1].size && [...stage].every((id) => nativeStages[i - 1].has(id)),
            label + ' native layer ' + i + ' must strictly peel',
          );
        }
      }
    }
    // Spot-check anatomical depth placement in neck, back, and pelvis.
    const neckStages = neckLayers(atlas.sex).map((_, i) => new Set(neckLayerElements(atlas, i)));
    assert.ok(neckStages[0].has('FJ1558') && !neckStages[1].has('FJ1558'), 'platysma in neck layer 0');
    assert.ok(neckStages[1].has('FIT:thyroid-male') && !neckStages[2].has('FIT:thyroid-male'), 'thyroid in neck layer 1');
    assert.ok(neckStages[2].has('FJ3483') && !neckStages[3].has('FJ3483'), 'common carotid in neck layer 2');
    assert.ok(neckStages[3].has('FJ2541') && !neckStages[4].has('FJ2541'), 'trachea in neck layer 3');
    assert.ok(neckStages[4].has('FJ3176') && neckStages[4].has('FJ1570'), 'atlas & scalenus anterior in neck layer 4');
    const backStages = backLayers(atlas.sex).map((_, i) => new Set(backLayerElements(atlas, i)));
    assert.ok(backStages[0].has('FJ1520') && !backStages[1].has('FJ1520'), 'trapezius in back layer 0');
    assert.ok(backStages[1].has('FJ1536') && !backStages[2].has('FJ1536'), 'rhomboid major in back layer 1');
    assert.ok(backStages[2].has('FJ1526') && !backStages[3].has('FJ1526'), 'iliocostalis in back layer 2');
    assert.ok(backStages[3].has('FJ3393') && backStages[3].has('FJ3228'), 'sacrum & ribs in back layer 3');
    const pelvisStages = pelvisLayers(atlas.sex).map((_, i) => new Set(pelvisLayerElements(atlas, i)));
    assert.ok(pelvisStages[0].has('FJ3149') && !pelvisStages[1].has('FJ3149'), 'bladder in pelvis layer 0');
    assert.ok(pelvisStages[1].has('FJ2546') && !pelvisStages[2].has('FJ2546'), 'puborectalis in pelvis layer 1');
    assert.ok(pelvisStages[2].has('FJ3464') && !pelvisStages[3].has('FJ3464'), 'common iliac artery in pelvis layer 2');
    assert.ok(pelvisStages[3].has('FJ3152') && pelvisStages[3].has('FJ3393'), 'hip bone & sacrum in pelvis layer 3');
    // Dissection organ and multi-part muscle grouping checks.
    assert.equal(resolveGroup(atlas, 'FJ1451', 'organ', allVisible).ids.length, 6);
    assert.equal(resolveGroup(atlas, 'ZA:abd-rectus-abdominis-l', 'organ', allVisible).ids.length, 2);
    assert.equal(resolveGroup(atlas, 'FJ1526', 'organ', allVisible).ids.length, 7);
    assert.equal(resolveGroup(atlas, 'FJ1433', 'organ', allVisible).ids.length, 4);
    assert.equal(resolveGroup(atlas, 'FJ3411', 'organ', allVisible).concept.id, 'FMA3734');
  }
  const regions = getRegions(raw);
  assert.deepEqual(
    regions.map((r) => r.id),
    female ? regionIds : [...regionIds, 'cranial-nerve-trunks', 'facial-sensation', 'cervical-nerves', 'hand-nerves', 'right-shoulder-nerves', 'right-hand-nerves'],
  );
  if (!female) {
    assert.deepEqual(searchAtlas(raw, 'left CN VI').map(c => c.id), ['BP43:FJ3927']);
    assert.equal(find('FJ3894').id, 'BP43:FJ3894');
    const imported = raw.parts.filter(p => p.id.startsWith('BP43:FJ'));
    assert.equal(imported.length, 59);
    const right = regions.slice(-2).flatMap(r => r.focus);
    assert.equal(new Set(right).size, 12);
    assert.ok(right.every(id => id.startsWith('ZA:nerve-') && parts.get(id).bounds[1][0] < 0));
    assert.ok(right.every(id => medicalCard(parts.get(id).name)?.reading?.url), 'Missing right upper limb reference');
    assert.equal(find('right nerve to subclavius').id, 'ZA:nerve-subclavian-r');
    assert.equal(find('right AIN').id, 'ZA:nerve-ain-r');
    const featured = regions.slice(-6,-2).flatMap(r => r.focus);
    assert.deepEqual(featured.sort(), imported.map(p => p.id).sort());
    for (const [query, number] of [
      ['right CN III', 4033], ['left CN VI', 3927], ['right CN VIII', 3894],
      ['left V2', 3954], ['right V3', 3985], ['AIN', 4158], ['C8 nerve', 4267],
    ]) assert.equal(find(query).id, 'BP43:FJ' + number, query);
    for (const n of [3968,3927,3932,3954,3951,3942,3949,3956,4158]) {
      const p = parts.get('BP43:FJ' + n);
      assert.ok(medicalCard(p.name)?.reading?.url.includes('ncbi.nlm.nih.gov'), p.name);
    }
  }
  for (const region of regions) {
    const image = await readFile(new URL('../public/plates/' + atlas.sex + '-' + region.id + '.png', import.meta.url));
    assert.ok(image.length > 1024 && image.readUInt32BE(0) === 0x89504e47, 'Missing thumbnail for ' + region.id);
    const ids = new Set(region.elements);
    assert.ok(region.title && region.description && ids.size && ids.size === region.elements.length);
    assert.ok((region.focus ?? []).every((id) => ids.has(id)));
    for (const id of ids) {
      const p = parts.get(id);
      assert.ok(p, region.id + ' points outside the reference model');
      assert.ok(!['pregnancy', 'donor-muscle', 'integumentary'].includes(p.system));
      if (p.system === 'borrowed')
        assert.ok(female && region.id === 'upper-limb' && region.title.includes('male-derived'));
    }
  }
  const region = (name) => regions.find((r) => r.id === name);
  const includes = (regionId, query) => {
    assert.ok(
      find(query).elements.every((id) => region(regionId).elements.includes(id)),
      regionId + ' needs ' + query,
    );
  };
  for (const q of ['thyroid gland', 'thyroid cartilage', 'trachea']) includes('neck', q);
  for (const q of ['stomach', 'pancreas', 'spleen', 'duodenum']) includes('stomach', q);
  const back = region('back').elements.map((id) => parts.get(id));
  const left = back.find((p) => p.system === 'muscular' && /^left /i.test(p.name));
  const right = back.find((p) => p.system === 'muscular' && /^right /i.test(p.name));
  assert.ok(left && right);
  const pinnedBack = backSeparation(back, [left.id]);
  for (const [i, [x]] of backSeparation(back).entries()) {
    if (back[i].system === 'skeletal') assert.equal(x, 0);
    if (back[i] === left) assert.ok(x > 0 && pinnedBack[i][0] === 0);
    if (back[i] === right) assert.ok(x < 0 && pinnedBack[i][0] === x);
  }
  const gut = region('abdomen').elements.map((id) => parts.get(id));
  const offsets = abdominalSeparation(atlas, gut);
  for (const q of ['stomach', 'spleen', 'liver', 'pancreas', 'duodenum']) {
    const ids = find(q).elements;
    const shifts = gut.flatMap((p, i) => (ids.includes(p.id) ? [offsets[i]] : []));
    assert.equal(shifts.length, ids.length, q);
    assert.equal(new Set(shifts.map((s) => s.join())).size, 1, q + ' must stay together');
  }
  for (const q of ['lungs', 'trachea']) includes('lungs', q);
  const lungGroups = ['left lung', 'right lung'].map((q) => find(q).elements);
  for (const ids of lungGroups) {
    for (const id of ids) {
      assert.ok(region('lungs').elements.includes(id));
      assert.deepEqual(new Set(resolveGroup(atlas, id, 'organ').ids), new Set(ids), id);
      assert.deepEqual(resolveGroup(atlas, id, 'part').ids, [id]);
    }
  }
  {
    const surfaces = lungGroups.flat().filter((id) => female || id.startsWith('FIT:lung-'));
    assert.equal(new Set(surfaces).size, 27);
    assert.equal(lungGroups[0].filter((id) => surfaces.includes(id)).length, 13);
    assert.equal(lungGroups[1].filter((id) => surfaces.includes(id)).length, 14);
    const elements = region('lungs').elements.map((id) => parts.get(id));
    const branchParts = elements.filter((p) => !surfaces.includes(p.id));
    const branchShifts = lungSeparation(atlas, branchParts);
    assert.ok(branchShifts.some(([x]) => x < 0) && branchShifts.some(([x]) => x > 0));
    const shifts = lungSeparation(atlas, elements);
    const pinned = lungSeparation(atlas, elements, lungGroups[0]);
    for (const [i, part] of elements.entries()) {
      const left = lungGroups[0].includes(part.id);
      const right = lungGroups[1].includes(part.id);
      assert.equal(Math.sign(shifts[i][0]), left ? 1 : right ? -1 : 0);
      assert.equal(pinned[i][0], left ? 0 : shifts[i][0]);
    }
  }
  for (const q of ['heart', 'lungs', 'trachea', 'breastbone']) includes('thorax', q);
  for (const q of ['heart', 'SVC', 'MV', 'tricuspid valve', 'pulmonary trunk']) includes('heart', q);
  for (const q of ['brain', 'right eye']) includes('brain', q);
  for (const q of ['pancreas', 'kidneys', 'spleen']) includes('abdomen', q);
  for (const q of ['bladder', 'rectum']) includes('pelvis', q);
  for (const q of ['right clavicle', 'right humerus', 'right radius', 'right ulna'])
    includes('upper-limb', q);
  for (const q of ['right patella', 'right tibia', 'right fibula']) includes('lower-limb', q);
  assert.equal(region('upper-limb').elements.length, female ? 23 : 32);
  assert.ok(
    region('heart').elements.every((id) => ['cardiac', 'arterial', 'venous'].includes(parts.get(id).system)),
  );
  assert.ok(region('brain').elements.every((id) => parts.get(id).system !== 'cardiac'));
  if (female) {
    assert.deepEqual(find('inner cheek').elements, ['HRAF0452']);
    for (const [side, sheath, nerve] of [['right', 'HRAF0066', 'HRAF0067'], ['left', 'HRAF0068', 'HRAF0069']]) {
      const result = find(side + ' optic nerve sheath');
      assert.deepEqual(result.elements, [sheath]);
      assert.equal(displayName(result.name).toLowerCase(), side + ' optic nerve sheath');
      assert.deepEqual(find('dura mater ' + side).elements, [sheath]);
      assert.deepEqual(find(side + ' dural sheath').elements, [sheath]);
      assert.deepEqual(find(side + ' optic nerve').elements, [nerve]);
    }
    const overview = initial('female');
    const internal = { ...overview, visible: organSystems('female') };
    const organsView = (scene, inventory = false) => visibleIds(atlas, {
      ...scene, hidden: femaleOverviewExclusions(scene, inventory, 'organs'),
    });
    const internalParts = new Set(organsView(internal));
    for (const id of [
      'HRAF0023', 'HRAF0026', 'HRAF0046', 'HRAF0065', // optic discs and globes
      'HRAF0066', 'HRAF0067', 'HRAF0068', 'HRAF0069', 'HRAF0070', // sheaths, nerves, chiasm
      'HRAF0448', 'HRAF0449', 'HRAF0455', 'HRAF0458', 'HRAF0459', 'HRAF0460', 'HRAF0464',
    ]) assert.ok(internalParts.has(id), id + ' missing in Internal organs');
    for (const id of ['BH:SKULL_CRANIAL_MAXILLA', 'BH:SKULL_MANDIBLE'])
      assert.ok(!internalParts.has(id));
    const digestive = { ...overview, visible: ['digestive'] };
    for (const id of ['HRAF0452', 'HRAF0453', 'HRAF0454', 'HRAF0456', 'HRAF0457', 'HRAF0463', 'HRAF0465', 'HRAF0466']) {
      assert.ok(!internalParts.has(id), id + ' shown without support in Internal organs');
      assert.ok(organsView(internal, true).includes(id));
      assert.ok(organsView({ ...internal, selected: [id] }).includes(id));
      assert.ok(visibleIds(atlas, { ...digestive, hidden: femaleOverviewExclusions(digestive, false) }).includes(id));
    }
    assert.deepEqual(find('labial frenulum').elements, ['HRAF0453', 'HRAF0454']);
    for (const [label, id] of [['upper lip frenulum', 'HRAF0453'], ['lower lip frenulum', 'HRAF0454']]) {
      const fold = find(label);
      assert.deepEqual(fold.elements, [id]);
      assert.ok(femaleOverviewExclusions(overview, false).includes(id));
      assert.ok(!femaleOverviewExclusions(overview, true).includes(id));
      assert.ok(!femaleOverviewExclusions({ ...overview, visible: ['digestive'] }, false).includes(id));
      assert.ok(!femaleOverviewExclusions({ ...overview, only: [id] }, false).includes(id));
      const selected = searchScene('female', fold, 1);
      const hidden = femaleOverviewExclusions(selected, false);
      assert.ok(visibleIds(atlas, { ...selected, hidden }).includes(id));
    }
    for (const id of ['HRAF0456', 'HRAF0457', 'HRAF0465', 'HRAF0466'])
      assert.ok(!femaleOverviewExclusions(overview, false).includes(id), id + ' must remain visible');
    assert.equal(displayName(find('upper gums').name), 'Gingiva of upper jaw');
    assert.equal(displayName(find('epiglottic cartilage').name), 'Epiglottic cartilage');
    for (const [side, sign] of [['left', 1], ['right', -1]]) {
      const ligament = find(side + ' round ligament of uterus');
      assert.equal(displayName(ligament.name).toLowerCase(), side + ' round ligament of uterus');
      assert.equal(ligament.elements.length, 1);
      assert.ok(parts.get(ligament.elements[0]).bounds.every(v => sign * v[0] > 0));
    }
    assert.equal(find('IVC').id, 'HRA:inferior_vena_cava');
    assert.equal(find('HRAF0618').id, 'HRA:right_cardiac_atrium');
    assert.equal(find('uterine tube').id, 'HRA:fallopian_tube');
    assert.equal(find('right ACL').id, 'HRA:anterior_cruciate_ligament_of_knee_R');
    assert.equal(find('heart chambers').elements.length, 4);
    assert.equal(find('lungs').elements.length, 27);
    assert.equal(find('right lung').elements.length, 14);
    assert.equal(find('left lung').elements.length, 13);
    assert.deepEqual(partNames(find('breastbone')), ['Sternum', 'Manubrium']);
    assert.equal(find('aorta').elements.length, 4);
    assert.ok(partNames(find('aorta')).every((n) => /aort/i.test(n)));
    for (const q of ['womb', 'ovary', 'pubis', 'ischium', 'sacrum', 'coccyx']) includes('pelvis', q);
    includes('thorax', 'diaphragm');
    includes('abdomen', 'stomach');
    includes('abdomen', 'adrenal glands');
    assert.equal(find('stomach').id, 'FIT:stomach');
    assert.equal(find('esophagus').id, 'FIT:esophagus');
  } else {
    const liver = atlas.parts.filter((p) => /^hepatovenous segment /i.test(p.name));
    assert.equal(liver.length, 9);
    for (const p of liver) {
      assert.equal(p.system, 'digestive');
      assert.ok(find('liver').elements.includes(p.id));
      assert.ok(region('abdomen').elements.includes(p.id));
    }
    for (const id of find('brain').elements) assert.ok(organSystems('male').includes(parts.get(id).system));
    assert.equal(find('FMA: 10951').id, 'FMA10951');
    assert.equal(find('FJ3131').name, 'diaphragm');
    assert.equal(find('right main bronchus').id, 'FMA7395');
    assert.equal(find('Achilles tendon').name, 'calcaneal tendon');
    assert.equal(mitral.elements.length, 2);
    assert.ok(find('heart').elements.includes('FJ2428'));
    assert.ok(partNames(find('left atrium')).every((n) => !/aortic/.test(n)));
    for (const name of ['mediastinum', 'superior mediastinum', 'content of mediastinum', 'thorax']) {
      assert.ok(!partNames(find(name)).some((n) => /cerebral|carotid|iliac|brachial|femoral/i.test(n)));
    }
    includes('thorax', 'diaphragm');
    includes('abdomen', 'stomach');
    includes('pelvis', 'prostate');
    assert.ok(!region('thorax').elements.some((id) => ['FJ2041', 'FJ2044'].includes(id)));
    const maleOverview = initial('male');
    const maleHidden = maleOverviewExclusions(maleOverview);
    const maleShown = new Set(visibleIds(atlas, { ...maleOverview, hidden: maleHidden }));
    const maleWithRepro = { ...maleOverview, visible: [...maleOverview.visible, 'reproductive'] };
    const maleShownWithRepro = new Set(visibleIds(atlas, { ...maleWithRepro, hidden: maleOverviewExclusions(maleWithRepro) }));
    for (const id of MALE_REPRODUCTIVE_ASSOCIATED_IDS) {
      assert.ok(parts.has(id), id + ' missing from male atlas');
      assert.ok(maleHidden.includes(id), id + ' must be hidden when reproductive is off');
      assert.ok(!maleShown.has(id), id + ' shown when reproductive is off');
      assert.ok(maleShownWithRepro.has(id), id + ' hidden when reproductive is on');
      assert.ok(!maleOverviewExclusions({ ...maleOverview, selected: [id] }).includes(id), id + ' hidden when selected');
      assert.ok(!maleOverviewExclusions({ ...maleOverview, only: [id] }).includes(id), id + ' hidden in only view');
    }
  }
  console.log(file + ' passed anatomical search, attribution-aware region and source mapping checks.');
}
