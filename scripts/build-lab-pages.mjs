// Plain pages for the undergraduate labs, written into dist/labs from the lesson
// files. The viewer builds labs in the browser, so search engines and link
// previews need a page they can read. Run by npm run build.
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { chaptersFor } from '../app/curriculum.ts';
import { connections } from '../app/question-links.ts';

const dist = new URL('../dist/', import.meta.url), site = 'https://anatomystudio.org/';
// Start with six and see whether they help people before adding more.
// `step` is the lab step in the picture, taken from the viewer.
const pages = {
  'ug-foot-drop': { slug: 'foot-drop', title: 'Foot drop and the common fibular nerve in 3D', alt: 'The common fibular nerve wrapping around the outer side of the knee in the 3D viewer' },
  'ug-rotator-cuff': { slug: 'rotator-cuff', title: 'Rotator cuff muscles in 3D', alt: 'The muscles around the right shoulder blade in the 3D viewer' },
  'ug-wrist-hand': { slug: 'carpal-tunnel', title: 'Carpal tunnel anatomy in 3D', alt: 'The tendons and median nerve passing through the wrist in the 3D viewer' },
  'ug-arm-network': { slug: 'brachial-plexus', title: 'Brachial plexus in 3D, in plain words', alt: 'The brachial plexus between the neck and the armpit in the 3D viewer' },
  'ug-cardiac-flow': { slug: 'heart-blood-flow', title: 'How blood flows through the heart in 3D', alt: 'The heart from the front in the 3D viewer' },
  'ug-brain-regions': { slug: 'brain-lobes', title: 'Lobes of the brain and what they do in 3D', alt: 'The left side of the brain with the frontal lobe highlighted in the 3D viewer' },
};
const html = (text) => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const review = 'No instructor or anatomist has reviewed this course yet, and some parts of the 3D models are estimates. It is for learning, not diagnosis.';

function labDescription(summary) {
  const full = `${summary} A free 3D lab in your browser, no account needed.`;
  return full.length <= 170 ? full : summary;
}

function page({ path, title, heading, description, image, alt, body }) {
  assert(title.length <= 65, title);
  assert(description.length >= 70 && description.length <= 170, `${path}: description is ${description.length} characters`);
  assert(existsSync(new URL(image, dist)), 'Missing picture ' + image);
  const up = '../'.repeat(path.split('/').length - 1);
  const folder = new URL(path, dist);
  mkdirSync(folder, { recursive: true });
  writeFileSync(new URL('index.html', folder), `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>${html(title)}</title>
  <link rel="canonical" href="${site}${path}">
  <meta name="description" content="${html(description)}">
  <meta property="og:site_name" content="Anatomy Studio">
  <meta property="og:type" content="website">
  <meta property="og:title" content="${html(heading)}">
  <meta property="og:url" content="${site}${path}">
  <meta property="og:description" content="${html(description)}">
  <meta property="og:image" content="${site}${image}">
  <meta property="og:image:alt" content="${html(alt)}">
  <meta name="twitter:card" content="summary_large_image">
  <link rel="icon" href="${up}favicon.svg">
  <link rel="stylesheet" href="${up}viewer/page.css">
</head>
<body>
<main>
${body(up)}
  <section>
    <h2>Limits</h2>
    <p>${review}</p>
  </section>
  <footer>
    <a href="${up}ATTRIBUTION.md">Model sources and licenses</a>
    <nav>
      ${path === 'labs/' ? '' : `<a href="${up}labs/">All labs</a>\n      `}<a href="${up}cross-section-anatomy/">Cross sections with CT</a>
      <a href="${up}pull-apart-anatomy/">Pull the body apart</a>
      <a href="https://github.com/anaba5is/anatomy-studio/issues" rel="noopener noreferrer">Report a mistake</a>
    </nav>
  </footer>
</main>
</body>
</html>
`);
  return site + path;
}

const undergraduate = '?lang=en&amp;level=undergraduate';
const blocks = chaptersFor('undergraduate');
const labs = blocks.flatMap((b) => b.labs);
const written = [];
for (const [id, { slug, title, alt }] of Object.entries(pages)) {
  const lab = labs.find((l) => l.id === id);
  assert(lab, id);
  const open = (up, step) => `${up}${undergraduate}&amp;practical=${id}${step ? `&amp;step=${step}` : ''}`;
  const near = blocks.find((b) => b.labs.includes(lab)).labs.filter((l) => l !== lab).slice(0, 4);
  const link = (l, up) => pages[l.id] ? `${up}labs/${pages[l.id].slug}/` : `${up}${undergraduate}&amp;practical=${l.id}`;
  written.push(page({
    path: `labs/${slug}/`, title: `${title}`, heading: lab.title, alt, image: `labs/${slug}.jpg`,
    description: labDescription(lab.summary),
    body: (up) => `  <a href="${up}">← Anatomy Studio</a>
  <h1>${html(lab.title)}</h1>
  <p>${html(lab.summary)}</p>
  <nav><a href="${open(up)}">Open this lab in 3D</a></nav>
  <figure>
    <a href="${open(up)}"><img src="${up}labs/${slug}.jpg" width="1200" height="750" alt="${html(alt)}"></a>
    <figcaption>Free, in your browser, with no account. Select the picture to open the lab.</figcaption>
  </figure>
  <section>
    <h2>What you will learn</h2>
    <ul>
${lab.objectives.map((o) => `      <li>${html(o)}</li>`).join('\n')}
    </ul>
  </section>
${lab.steps.map((s, i) => `  <section>
    <h2>${i + 1}. ${html(s.title)}</h2>
    <p>${html(s.text)}</p>
    <p><a href="${open(up, i + 1)}">See this step in 3D</a></p>
  </section>`).join('\n')}
  <section>
    <h2>Can you work it out?</h2>
    <p>${html(connections[id])}</p>
    <p>The lab ends with names to place on the model and a ${lab.questions.length}-question quiz.</p>
  </section>
  <section>
    <h2>Related labs</h2>
    <ul>
${near.map((l) => `      <li><a href="${link(l, up)}">${html(l.title)}</a></li>`).join('\n')}
    </ul>
  </section>
  <section>
    <h2>Read more</h2>
    <ul>
${lab.sources.map((s) => `      <li><a href="${html(s.url)}" rel="noopener noreferrer">${html(s.title)}</a></li>`).join('\n')}
    </ul>
  </section>`,
  }));
}

written.push(page({
  path: 'labs/', title: 'Free 3D anatomy labs for beginners | Anatomy Studio', heading: 'Free 3D anatomy labs for beginners',
  description: 'Short anatomy labs in 3D for a first course, from the shoulder to the brain. Plain words, names to place on the model and a quiz. No account needed.',
  image: 'labs/brain-lobes.jpg', alt: pages['ug-brain-regions'].alt,
  body: (up) => `  <a href="${up}">← Anatomy Studio</a>
  <h1>Free 3D anatomy labs for beginners</h1>
  <p>Each lab takes about ten minutes. You turn a real 3D model, read a few short captions, place names on the parts and take a five-question quiz. No background is needed.</p>
  <nav><a href="${up}${undergraduate}&amp;course=1">Open the course</a><a href="${up}?course=1&amp;level=preclinical">Labs for medical students</a></nav>
${blocks.map((b) => `  <section>
    <h2>${html(b.title)}</h2>
    <p>${html(b.summary)}</p>
    <ul>
${b.labs.map((l) => `      <li><a href="${pages[l.id] ? `${pages[l.id].slug}/` : `${up}${undergraduate}&amp;practical=${l.id}`}">${html(l.title)}</a>. ${html(l.summary)}</li>`).join('\n')}
    </ul>
  </section>`).join('\n')}`,
}));

const map = new URL('sitemap.xml', dist), listed = readFileSync(map, 'utf8');
const added = written.filter((url) => !listed.includes(`<loc>${url}</loc>`));
writeFileSync(map, listed.replace('</urlset>', added.map((url) => `  <url><loc>${url}</loc></url>\n`).join('') + '</urlset>'));

// Build the root embed entry point from dist/index.html so relative ./models/
// and ./data/ paths resolve identically with zero <base> tag or inline scripts.
const rootIndex = readFileSync(new URL('index.html', dist), 'utf8');
assert(rootIndex.includes('<html lang="en">'), 'Expected <html lang="en"> in dist/index.html');
writeFileSync(new URL('embed.html', dist), rootIndex.replace('<html lang="en">', '<html lang="en" data-embed="1">'));

// Generate a compact ontology concept index from the male and female manifests.
const publicDir = new URL('../public/', import.meta.url);
const conceptMap = new Map();
for (const [sex, file] of [['male', 'models/atlas.json'], ['female', 'models/atlas-female.json']]) {
  const manifest = JSON.parse(readFileSync(new URL(file, publicDir), 'utf8'));
  for (const concept of manifest.concepts) {
    let entry = conceptMap.get(concept.id);
    if (!entry) {
      const param = concept.id.startsWith('FMA') ? 'fma' : concept.id.startsWith('UBERON:') ? 'uberon' : 'structure';
      entry = { name: concept.name, sexes: [], maleIds: undefined, femaleIds: undefined, url: `${site}?body=${sex}&${param}=${encodeURIComponent(concept.id)}` };
      conceptMap.set(concept.id, entry);
    }
    if (!entry.sexes.includes(sex)) entry.sexes.push(sex);
    const ids = [...new Set(concept.elements)].sort();
    if (sex === 'male') entry.maleIds = ids;
    else entry.femaleIds = ids;
  }
}
const sortedConcepts = {};
for (const id of [...conceptMap.keys()].sort()) {
  const { name, sexes, maleIds, femaleIds, url } = conceptMap.get(id);
  const record = { name, sexes };
  if (maleIds) record.maleIds = maleIds;
  if (femaleIds) record.femaleIds = femaleIds;
  record.url = url;
  sortedConcepts[id] = record;
}
const ontologyJson = JSON.stringify({
  version: 1,
  site,
  count: conceptMap.size,
  concepts: sortedConcepts,
});
mkdirSync(new URL('data/', dist), { recursive: true });
writeFileSync(new URL('data/ontology-index.json', dist), ontologyJson);
const publicOntologyPath = new URL('data/ontology-index.json', publicDir);
if (!existsSync(publicOntologyPath) || readFileSync(publicOntologyPath, 'utf8') !== ontologyJson) {
  writeFileSync(publicOntologyPath, ontologyJson);
}
console.log('Wrote', written.length, 'lab pages, embed.html, and', conceptMap.size, 'ontology concepts.');
