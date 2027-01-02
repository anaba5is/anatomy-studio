import { buildInaccuracyUrl } from '../app/report-issue.ts';
import { PRACTICALS } from '../app/practicals.ts';
import { UNDERGRADUATE } from '../app/lessons/undergraduate.ts';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const built = process.argv.includes('--built');
// Git may check text files out with CRLF line endings (core.autocrlf on Windows).
const headers = read(built ? 'dist/_headers' : 'public/_headers').replace(/\r\n/g, '\n');
const globalHeaders = headers.split('\n/*\n')[1].split(/\n\S/)[0];
for (const name of [
  'Content-Security-Policy', 'Strict-Transport-Security', 'X-Content-Type-Options',
  'X-Frame-Options', 'Referrer-Policy', 'Permissions-Policy',
  'Cross-Origin-Opener-Policy', 'Cross-Origin-Resource-Policy',
]) {
  assert.match(globalHeaders, new RegExp(`^\\s+${name}: .+`, 'm'), `Missing global ${name}`);
}
assert.match(globalHeaders, /\bscript-src 'self';/);
assert.match(globalHeaders, /\bframe-ancestors 'none';/);
assert.match(globalHeaders, /X-Frame-Options: DENY/);
assert.match(globalHeaders, /X-Content-Type-Options: nosniff/);
for (const page of ['/', '/index.html', '/embed', '/embed.html']) {
  const rule = headers.split(`\n${page}\n`)[1]?.split(/\n\S/)[0];
  assert(rule?.includes('no-transform'), `${page}: prevent automatic edge script injection`);
}
for (const embedRoute of ['/embed', '/embed.html']) {
  const rule = headers.split(`\n${embedRoute}\n`)[1]?.split(/\n\S/)[0] ?? '';
  assert.match(rule, /^\s+! X-Frame-Options$/m, `${embedRoute}: must unset X-Frame-Options`);
  assert.match(rule, /^\s+! Content-Security-Policy$/m, `${embedRoute}: must replace global CSP`);
  assert.match(rule, /\bscript-src 'self';/, `${embedRoute}: must keep script-src 'self'`);
  assert.match(rule, /\bobject-src 'none';/, `${embedRoute}: must keep object-src 'none'`);
  assert.match(rule, /\bbase-uri 'none';/, `${embedRoute}: must keep base-uri 'none'`);
  assert.match(rule, /\bform-action 'none'(?:;|$)/m, `${embedRoute}: must keep form-action 'none'`);
  assert.match(rule, /\bframe-ancestors \*;/, `${embedRoute}: must allow frame-ancestors *`);
}
for (const openPath of ['/data/*', '/models/atlas.json', '/models/atlas-female.json', '/llms.txt']) {
  const rule = headers.split(`\n${openPath}\n`)[1]?.split(/\n\S/)[0] ?? '';
  assert.match(rule, /^\s+! Cross-Origin-Resource-Policy$/m, `${openPath}: must replace CORP`);
  assert.match(rule, /^\s+Cross-Origin-Resource-Policy: cross-origin$/m, `${openPath}: must allow cross-origin CORP`);
  assert.match(rule, /^\s+Access-Control-Allow-Origin: \*$/m, `${openPath}: must allow CORS`);
}

const sectionsHeaders = headers.split('\n/sections/*\n')[1]?.split(/\n\S/)[0];
assert.match(sectionsHeaders ?? '', /Cache-Control: public, max-age=604800, stale-while-revalidate=86400/);

const html = read(built ? 'dist/index.html' : 'web/index.html');
const scripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)];
assert(scripts.length >= 2, 'Expected the boot and application scripts');
for (const [, attributes, body] of scripts) {
  assert.match(attributes, /\bsrc=["'][^"']+["']/, 'Scripts require external sources');
  assert.equal(body.trim(), '', 'Inline scripts violate production CSP');
}
const bootPath = scripts[0][1].match(/\bsrc=["']([^"']+)["']/)[1];
assert.match(bootPath, built ? /^\.\/boot\.js$/ : /^\/boot\.js$/);
assert(read(built ? 'dist/boot.js' : 'public/boot.js').includes('atlas.studio.dark'));

// Check literal new-tab links in the app, including multiline JSX anchors.
for (const name of readdirSync(new URL('../app/', import.meta.url), { recursive: true })) {
  if (!name.endsWith('.tsx')) continue;
  const source = read('app/' + name);
  for (const match of source.matchAll(/<a\b(?:(?!<a\b|<\/a>)[\s\S])*?target=["']_blank["'](?:(?!<a\b|<\/a>)[\s\S])*?>/g)) {
    const rel = match[0].match(/\brel=["']([^"']+)["']/)?.[1]?.split(/\s+/) ?? [];
    assert(rel.includes('noopener') && rel.includes('noreferrer'), `${name}: unsafe new-tab link`);
  }
}

// Inspect draft URLs locally. A report must come from the current public catalog.
function draft(context) {
  const url = new URL(buildInaccuracyUrl({
    deepLink: 'https://PRIVATE:PRIVATE@example.invalid/PRIVATE?token=PRIVATE#PRIVATE',
    stepTitle: 'PRIVATE', structureName: 'PRIVATE', provenance: 'PRIVATE', ...context,
  }));
  assert.equal(url.origin + url.pathname, 'https://github.com/anaba5is/anatomy-studio/issues/new');
  assert.equal(url.searchParams.get('template'), 'feedback.md');
  assert(!url.href.includes('PRIVATE'));
  const body = url.searchParams.get('body');
  assert(body.includes('GitHub issues are public') && body.includes('viewer issue'));
  return body.split('\n').find(line => line.startsWith('- View link: ')).slice(13);
}
const lab = { kind: 'lab', catalog: PRACTICALS, labId: 'bronchial-tree', phase: 'learn', index: 1 };
for (const locale of ['en', 'es', 'fr', 'pt-BR', 'zh-CN']) {
  assert.equal(draft({ ...lab, locale }), `https://anatomystudio.org/?lang=${locale}&practical=bronchial-tree&step=2`);
}
assert.equal(draft({ ...lab, locale: 'PRIVATE', labId: 'PRIVATE' }), 'https://anatomystudio.org/?course=1');
const atlas = JSON.parse(read('public/models/atlas.json'));
const structure = { kind: 'structure', atlas, concept: { id: 'PRIVATE', name: 'PRIVATE', elements: ['FJ1506'] } };
assert.equal(draft(structure), 'https://anatomystudio.org/?body=male&structure=FJ1506');
assert.equal(draft({ ...structure, concept: { ...structure.concept, elements: ['PRIVATE'] } }), 'https://anatomystudio.org/?body=male');

// The build writes plain lab pages. They must stay static and say what is unreviewed.
if (built) {
  const embedHtml = read('dist/embed.html');
  assert(embedHtml.includes('<html lang="en" data-embed="1">'), 'dist/embed.html must set data-embed="1"');
  assert.doesNotMatch(embedHtml, /<base\b/i, 'dist/embed.html must not use <base> under base-uri none');
  const embedScripts = [...embedHtml.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)];
  assert(embedScripts.length >= 2, 'dist/embed.html requires boot and application scripts');
  for (const [, attributes, body] of embedScripts) {
    assert.match(attributes, /\bsrc=["'][^"']+["']/, 'dist/embed.html scripts require external sources');
    assert.equal(body.trim(), '', 'dist/embed.html must have zero inline scripts');
  }
  assert.match(embedScripts[0][1].match(/\bsrc=["']([^"']+)["']/)[1], /^\.\/boot\.js$/);

  const ontologyIndex = JSON.parse(read('dist/data/ontology-index.json'));
  assert(ontologyIndex.count > 0 && ontologyIndex.concepts?.FMA7088, 'dist/data/ontology-index.json must index atlas concepts');

  const sitemap = read('dist/sitemap.xml'), titles = new Set(), about = new Set();
  const labPages = [...sitemap.matchAll(/<loc>https:\/\/anatomystudio\.org\/(labs\/[^<]*)<\/loc>/g)].map((m) => m[1]);
  assert.equal(labPages.length, 7);
  for (const path of labPages) {
    const page = read(`dist/${path}index.html`);
    assert(page.includes(`<link rel="canonical" href="https://anatomystudio.org/${path}">`), path);
    assert.doesNotMatch(page, /<script|style=|undefined|\[object/, path);
    assert.match(page, /No instructor or anatomist has reviewed/, path);
    assert.equal(page.match(/<h1>/g).length, 1, path);
    titles.add(page.match(/<title>([^<]+)/)[1]);
    about.add(page.match(/name="description" content="([^"]+)/)[1]);
    // Every link inside the site must lead somewhere.
    for (const [, href] of page.matchAll(/(?:href|src)="((?!https?:)[^"]+)"/g)) {
      const target = new URL(href.replaceAll('&amp;', '&'), 'https://x/' + path);
      const lab = target.searchParams.get('practical');
      if (lab) assert(UNDERGRADUATE.some((l) => l.id === lab), `${path}: no lab ${lab}`);
      const file = target.pathname.slice(1);
      assert(readdirSync(new URL('../dist/' + (file.includes('/') ? file.slice(0, file.lastIndexOf('/')) : ''), import.meta.url)).includes(
        file.endsWith('/') || !file ? 'index.html' : file.slice(file.lastIndexOf('/') + 1)), `${path}: broken link ${href}`);
    }
  }
  assert.equal(titles.size, 7);
  assert.equal(about.size, 7);
}

const manifest = JSON.parse(read('package.json'));
const lock = JSON.parse(read('package-lock.json'));
const version = manifest.devDependencies.wrangler;
assert.match(version, /^\d+\.\d+\.\d+$/);
assert.equal(lock.packages[''].devDependencies.wrangler, version);
assert.equal(lock.packages['node_modules/wrangler'].version, version);
assert.match(lock.packages['node_modules/wrangler'].integrity, /^sha512-/);
const workflow = read('.github/workflows/atlas.yml');
const deploy = workflow.split('  publish-cloudflare:')[1];
assert.match(deploy, /name: cloudflare-production/);
assert.match(deploy, /npm ci --ignore-scripts/);
assert.match(deploy, /tar --no-same-owner --no-same-permissions/);
assert.match(deploy, /\.\/node_modules\/\.bin\/wrangler deploy/);
assert(!/\bnpx\b/.test(deploy), 'Deploy must use the lockfile-installed CLI');
const install = deploy.indexOf('npm ci --ignore-scripts');
const publish = deploy.indexOf('      - name: Publish to Cloudflare');
assert(install >= 0 && install < publish, 'Install must precede credentialed deploy');
assert(!deploy.slice(0, publish).includes('secrets.CLOUDFLARE_API_TOKEN'), 'Deploy token must be confined to publishing');
console.log(`Validated ${built ? 'built' : 'source'} security headers, scripts, external links and deployment guards.`);
