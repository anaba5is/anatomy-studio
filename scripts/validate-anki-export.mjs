import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  buildAnkiTsv,
  buildEmbedSnippet,
  buildLabUrl,
  buildStructureUrl,
  downloadAnkiTsv,
} from '../app/anki-export.ts';
import { resolveOntology } from '../app/ontology.ts';

// 1. buildStructureUrl
{
  const fma = buildStructureUrl({
    sex: 'male',
    conceptId: 'FMA7088',
    structureId: 'FJ2769',
    lang: 'en',
  });
  assert.equal(fma, 'https://anatomystudio.org/?fma=FMA7088&body=male');

  const uberon = buildStructureUrl({
    sex: 'female',
    conceptId: 'UBERON:0000948',
    structureId: 'HRAF001',
    isolate: true,
    lang: 'es',
  });
  const uberonUrl = new URL(uberon);
  assert.equal(uberonUrl.origin, 'https://anatomystudio.org');
  assert.equal(uberonUrl.pathname, '/');
  assert.equal(uberonUrl.searchParams.get('uberon'), 'UBERON:0000948');
  assert.equal(uberonUrl.searchParams.get('structure'), null);
  assert.equal(uberonUrl.searchParams.get('body'), 'female');
  assert.equal(uberonUrl.searchParams.get('isolate'), '1');
  assert.equal(uberonUrl.searchParams.get('lang'), 'es');

  const fallbackStructure = buildStructureUrl({
    origin: 'https://example.edu/',
    sex: 'male',
    conceptId: 'HRA:heart',
    structureId: 'HRAF001',
  });
  assert.equal(fallbackStructure, 'https://example.edu/?structure=HRAF001&body=male');

  const fallbackConcept = buildStructureUrl({
    sex: 'female',
    conceptId: 'HRA:heart',
  });
  assert.equal(fallbackConcept, 'https://anatomystudio.org/?structure=HRA%3Aheart&body=female');
}

assert.equal(buildLabUrl('ug-eye', 'en'), 'https://anatomystudio.org/?practical=ug-eye');
assert.equal(buildLabUrl('rotator-cuff', 'es'), 'https://anatomystudio.org/?practical=rotator-cuff&lang=es');

// 2. buildEmbedSnippet
{
  const snippet = buildEmbedSnippet({
    sex: 'female',
    conceptId: 'FMA7088',
    isolate: true,
    lang: 'es',
    title: 'Heart & "Left" <Ventricle>',
  });
  assert.equal(
    snippet,
    '<iframe src="https://anatomystudio.org/embed.html?fma=FMA7088&amp;body=female&amp;isolate=1&amp;lang=es" title="Heart &amp; &quot;Left&quot; &lt;Ventricle&gt;" width="100%" height="520" loading="lazy" style="border:0;border-radius:8px;"></iframe>',
  );

  const defaultTitleSnippet = buildEmbedSnippet({
    sex: 'male',
    structureId: 'FJ2769',
  });
  assert.match(defaultTitleSnippet, /^<iframe src="https:\/\/anatomystudio\.org\/embed\.html\?structure=FJ2769&amp;body=male&amp;fade=1" title="Anatomy Studio 3D"/);
}

// 3. buildAnkiTsv
{
  assert.equal(buildAnkiTsv([]), '');

  const tsv = buildAnkiTsv([
    {
      front: 'Identify\tthe <left> coronary artery\n(LAD)',
      back: 'Left anterior descending & "diagonal" branch',
      explanation: 'Runs in the anterior\r\ninterventricular sulcus.\tSupplies LV.',
      tags: ['anatomy-studio', 'anatomy-studio::coronary', 'Thorax & Heart', 'anatomy-studio'],
      url: 'https://anatomystudio.org/?fma=FMA3862&isolate=1',
    },
    {
      front: 'Unsafe link fallback',
      back: 'Right kidney',
      url: 'javascript:alert(1)',
    },
  ]);

  const lines = tsv.split('\n');
  assert.equal(lines.length, 2, 'Each card must occupy exactly one TSV line');

  const [front1, back1, tags1] = lines[0].split('\t');
  assert.equal(lines[0].split('\t').length, 3);
  assert.equal(front1, 'Identify the &lt;left&gt; coronary artery<br>(LAD)');
  assert.equal(
    back1,
    'Left anterior descending &amp; &quot;diagonal&quot; branch<br><br>Runs in the anterior<br>interventricular sulcus. Supplies LV.<br><br><a href="https://anatomystudio.org/?fma=FMA3862&amp;isolate=1">View in 3D (Anatomy Studio)</a>',
  );
  assert.equal(tags1, 'anatomy-studio anatomy-studio::coronary Thorax-Heart');

  const [front2, back2, tags2] = lines[1].split('\t');
  assert.equal(lines[1].split('\t').length, 3);
  assert.equal(front2, 'Unsafe link fallback');
  assert.equal(
    back2,
    'Right kidney<br><br><a href="https://anatomystudio.org/">View in 3D (Anatomy Studio)</a>',
  );
  assert.equal(tags2, '');
}

// 4. downloadAnkiTsv is safe in Node (no DOM)
downloadAnkiTsv('test', 'a\tb\tc');

// 5. Ontology resolution across male FMA and female HRA concepts
{
  const maleAtlas = JSON.parse(readFileSync(new URL('../public/models/atlas.json', import.meta.url), 'utf8'));
  const femaleAtlas = JSON.parse(readFileSync(new URL('../public/models/atlas-female.json', import.meta.url), 'utf8'));

  const femaleHeart = resolveOntology(femaleAtlas, 'FMA7088', 'fma');
  assert(femaleHeart && femaleHeart.parts.length > 0, 'FMA7088 must resolve female heart parts');
  assert.equal(femaleHeart.concept.id, 'HRA:heart');

  const femaleHeartBare = resolveOntology(femaleAtlas, '7088', 'fma');
  assert(femaleHeartBare && femaleHeartBare.concept.id === 'HRA:heart', 'Bare 7088 with fma scheme must resolve female heart');

  const expectedCrossMap = [
    ['FMA7197', 'HRA:liver'],
    ['FMA7203', 'HRA:kidney'],
    ['FMA7195', 'HRA:lungs'],
    ['FMA7196', 'HRA:spleen'],
    ['FMA7198', 'HRA:pancreas'],
    ['FMA15900', 'HRA:urinary_bladder'],
    ['FMA7148', 'FIT:stomach'],
    ['FMA50801', 'HRA:brain'],
    ['FMA7394', 'HRA:trachea'],
    ['FMA7199', 'HRA:colon'],
    ['FMA17558', 'HRA:uterus'],
    ['FMA7209', 'HRA:ovary'],
    ['FMA7194', 'HRA:gallbladder'],
    ['FMA3768', 'HRA:aortic_arch'],
    ['FMA3734', 'HRA:aorta'],
  ];
  for (const [fma, expectedId] of expectedCrossMap) {
    const match = resolveOntology(femaleAtlas, fma, 'fma');
    assert(match && match.parts.length > 0, `${fma} must resolve on female atlas`);
    assert.equal(match.concept.id, expectedId, `${fma} must map to ${expectedId}`);
  }

  // Normalized-name fallback using male atlas for an unmapped FMA concept
  const thyroidCartilage = resolveOntology(femaleAtlas, 'FMA55099', 'fma', maleAtlas);
  assert(thyroidCartilage && thyroidCartilage.parts.length > 0, 'FMA55099 should resolve via normalized-name fallback');
  assert.equal(thyroidCartilage.concept.id, 'HRA:thyroid_cartilage');
}

console.log('Verified Anki TSV export, structure deep-links, iframe embed snippets, and FMA-to-female ontology cross-mapping.');
