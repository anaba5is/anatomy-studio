import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  AnatomyViewerElement,
  buildViewerUrl,
  sanitizeHeight,
  sanitizeOrigin,
} from '../public/embed-element.js';

const sourcePath = new URL('../public/embed-element.js', import.meta.url);
const source = readFileSync(sourcePath, 'utf8');
const rawBytes = Buffer.byteLength(source, 'utf8');

// 1. Verify pure ESM, zero external dependencies, and < 4 KB size budget.
assert(rawBytes < 4096, `Expected embed-element.js < 4096 bytes, got ${rawBytes}`);
assert.match(source, /\bexport\s+function\s+buildViewerUrl\b/, 'Must export buildViewerUrl as ESM');
assert.match(source, /\bexport\s+class\s+AnatomyViewerElement\b/, 'Must export AnatomyViewerElement as ESM');
assert.doesNotMatch(source, /^\s*import\s+/m, 'embed-element.js must have zero external imports');
assert.doesNotMatch(source, /\brequire\s*\(/, 'embed-element.js must not use CommonJS require');

// 2. Verify observedAttributes list.
const expectedAttrs = [
  'body',
  'fma',
  'uberon',
  'concept',
  'structure',
  'region',
  'practical',
  'lang',
  'isolate',
  'fade',
  'height',
  'title',
  'origin',
];
assert.deepEqual(AnatomyViewerElement.observedAttributes, expectedAttrs);

// 3. Default URL.
assert.equal(buildViewerUrl(), 'https://anatomystudio.org/embed.html');
assert.equal(buildViewerUrl({}), 'https://anatomystudio.org/embed.html');

// 4. Combined parameters and boolean attributes.
const combined = buildViewerUrl({
  body: 'female',
  fma: 'FMA7088',
  isolate: '',
  fade: true,
  lang: 'es',
});
assert.equal(
  combined,
  'https://anatomystudio.org/embed.html?body=female&fma=FMA7088&lang=es&isolate=1&fade=1',
);
const combinedUrl = new URL(combined);
assert.equal(combinedUrl.searchParams.get('body'), 'female');
assert.equal(combinedUrl.searchParams.get('fma'), 'FMA7088');
assert.equal(combinedUrl.searchParams.get('isolate'), '1');
assert.equal(combinedUrl.searchParams.get('fade'), '1');
assert.equal(combinedUrl.searchParams.get('lang'), 'es');

// 5. Ontology, region, practical, concept, and structure parameters.
const uberonUrl = new URL(buildViewerUrl({ uberon: 'UBERON:0000948' }));
assert.equal(uberonUrl.origin + uberonUrl.pathname, 'https://anatomystudio.org/embed.html');
assert.equal(uberonUrl.searchParams.get('uberon'), 'UBERON:0000948');

assert.equal(
  buildViewerUrl({ region: 'thorax' }),
  'https://anatomystudio.org/embed.html?region=thorax',
);
assert.equal(
  buildViewerUrl({ practical: 'bronchial-tree' }),
  'https://anatomystudio.org/embed.html?practical=bronchial-tree',
);
assert.equal(
  buildViewerUrl({ body: 'male', concept: 'HRA:heart', structure: 'FJ3411', isolate: false, fade: '0' }),
  'https://anatomystudio.org/embed.html?body=male&concept=HRA%3Aheart&structure=FJ3411',
);
assert.equal(
  buildViewerUrl({ body: 'unknown', isolate: 'false', fade: 'no' }),
  'https://anatomystudio.org/embed.html',
);

// 6. Safe origin validation (prevents javascript: and other unsafe schemes).
assert.equal(sanitizeOrigin('javascript:alert(1)'), 'https://anatomystudio.org');
assert.equal(sanitizeOrigin('JAVASCRIPT:alert(1)'), 'https://anatomystudio.org');
assert.equal(sanitizeOrigin('data:text/html,<script>alert(1)</script>'), 'https://anatomystudio.org');
assert.equal(sanitizeOrigin('ftp://example.org'), 'https://anatomystudio.org');
assert.equal(sanitizeOrigin('not a url'), 'https://anatomystudio.org');
assert.equal(sanitizeOrigin('https://example.edu/custom/path?x=1#y'), 'https://example.edu');
assert.equal(sanitizeOrigin('http://127.0.0.1:3016/'), 'http://127.0.0.1:3016');
assert.equal(
  buildViewerUrl({ origin: 'javascript:alert(1)', fma: 'FMA7088' }),
  'https://anatomystudio.org/embed.html?fma=FMA7088',
);
assert.equal(
  buildViewerUrl({ origin: 'https://atlas.example.org/', fma: 'FMA7088' }),
  'https://atlas.example.org/embed.html?fma=FMA7088',
);

// 7. Safe height validation.
assert.equal(sanitizeHeight(undefined), '520px');
assert.equal(sanitizeHeight(''), '520px');
assert.equal(sanitizeHeight('480px'), '480px');
assert.equal(sanitizeHeight('65vh'), '65vh');
assert.equal(sanitizeHeight('32.5rem'), '32.5rem');
assert.equal(sanitizeHeight('40em'), '40em');
assert.equal(sanitizeHeight('100%'), '100%');
assert.equal(sanitizeHeight('500px; background: red'), '520px');
assert.equal(sanitizeHeight('calc(100vh - 20px)'), '520px');
assert.equal(sanitizeHeight('-10px'), '520px');
assert.equal(sanitizeHeight('auto'), '520px');

// 8. Verify Cloudflare headers for /embed-element.js.
const headers = readFileSync(new URL('../public/_headers', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const embedRule = headers.split('\n/embed-element.js\n')[1]?.split(/\n\S/)[0] ?? '';
assert.match(embedRule, /^\s+! Cross-Origin-Resource-Policy$/m);
assert.match(embedRule, /^\s+Cross-Origin-Resource-Policy: cross-origin$/m);
assert.match(embedRule, /^\s+Access-Control-Allow-Origin: \*$/m);
assert.match(embedRule, /^\s+Cache-Control: public, max-age=3600, stale-while-revalidate=86400$/m);

console.log(`Validated <anatomy-viewer> Web Component (${rawBytes} bytes, zero dependencies).`);
