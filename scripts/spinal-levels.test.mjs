import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { nativeCatalog, prepareAtlas, searchAtlas } from '../app/discovery.ts';

const model = (name) => prepareAtlas(JSON.parse(readFileSync(new URL(`../public/models/${name}.json`, import.meta.url))));
const female = model('atlas-female');
const male = model('atlas');
const expected = {
  c: [353, 354, 355, 356, 357, 358, 359, 360],
  t: [361, 362, 363, 364, 365, 368, 366, 367, 369, 370, 371, 372],
  l: [373, 374, 375, 376, 377],
  s: [378, 379, 380, 381],
};
const ids = (a, q) => searchAtlas(a, q).map(c => c.id);

test('explicit cord queries resolve the corresponding female source part', () => {
  for (const atlas of [female, nativeCatalog(female)]) {
    for (const [region, parts] of Object.entries(expected)) parts.forEach((n, i) => {
      const code = region.toUpperCase() + (i + 1);
      for (const query of [`${code} spinal cord`, `${code} spinal cord segment`, `Spinal cord segment ${code}`]) {
        assert.deepEqual(searchAtlas(atlas, query).map(c => c.elements), [[`HRAF0${n}`]], query);
      }
    });
    for (const query of ['C9 spinal cord', 'T13 spinal cord segment', 'L6 spinal cord', 'S5 spinal cord segment', 'Co1 spinal cord']) {
      assert.deepEqual(searchAtlas(atlas, query), [], query);
    }
  }
  assert.ok(!searchAtlas(male, 'T6 spinal cord segment').some(c => c.elements.includes('HRAF0368')));
  const partial = prepareAtlas({
    ...female, parts: female.parts.filter(p => p.id !== 'HRAF0368'),
  });
  assert.deepEqual(searchAtlas(partial, 'T6 spinal cord'), []);
});

test('bare female level codes retain their original anatomy results', () => {
  for (const level of [6, 7, 8]) assert.deepEqual(ids(female, `T${level}`), [`HRA:thoracic_vertebra_${level}`]);
  assert.deepEqual(ids(female, 'S4'), ['HRA:right_lateral_bronchopulmonary_segmennt', 'HRA:lingula_superior_bronchopulmonary_segment']);
});
