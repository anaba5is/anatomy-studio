// Compare localized catalogs to the Spanish coverage baseline and the English
// selection / grading identities. Run independently while reviewing a language.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { fold, languageCode, languages, makeText, preferredLanguage } from '../app/translations/language.ts';
import { editions } from '../app/translations/editions.ts';
import * as spanishUi from '../app/translations/es.ts';
import * as spanishAnatomy from '../app/translations/anatomy-es.ts';
const spanish = { ...spanishUi, ...spanishAnatomy };
import { course as courseSource } from '../app/translations/course-es.ts';
const referenceSource = JSON.parse(readFileSync(new URL('../public/data/reference-es.json', import.meta.url), 'utf8'));
import { commonGroups } from '../app/common-names.ts';
import { SYSTEMS } from '../app/anatomy.ts';
import { SECTION_LABELS } from '../app/section-labels.ts';
import { assembleThorax } from '../app/thorax-fit.ts';
import { assembleMaleJoints } from '../app/male-joints.ts';
import { assembleMaleCns } from '../app/male-cns.ts';
import { assembleMaleThoraxNerves } from '../app/male-thorax-nerves.ts';
import { withGuides } from '../app/guides.ts';
import { displayName, prepareAtlas, searchBySource } from '../app/discovery.ts';
import { lookupSelection, selectionKey, structureURL, spotterURL } from '../app/explorer-state.ts';
import { PRACTICALS } from '../app/practicals.ts';
import { captionFault } from '../app/captions.ts';
import { gradeRecallAnswer, matchRecallAnswer, recallNeedsSide, recallPrompt, spotterSet } from '../app/studio.ts';

const cases = {
  'pt-BR': { side: [/\besquerd[oa]s?\b/i, /\bdireit[oa]s?\b/i], heart: 'coração', wrong: 'artéria renal esquerda' },
  fr: { side: [/\bgauches?\b/i, /\bdroite?s?\b/i], heart: 'cœur', wrong: 'artère rénale gauche' },
  'zh-CN': { side: [/左侧?/, /右侧?/], heart: '心脏', wrong: '左肾动脉' },
};
Object.assign(cases, {
  de: { side: [/\blink(?:e[nmrs]?|s)\b/i, /\brecht(?:e[nmrs]?|s)\b/i], heart: 'Herz', wrong: 'Linke Nierenarterie' },
  it: { side: [/\bsinistr[aoie]\b/i, /\bdestr[aoie]\b/i], heart: 'Cuore', wrong: 'Arteria renale sinistra' },
  ru: {
    side: [/(?<!\p{L})лев(?:ый|ая|ое|ые|ой|ого|ую|ых|ом|ым|ыми|ому)(?!\p{L})/iu, /(?<!\p{L})прав(?:ый|ая|ое|ые|ой|ого|ую|ых|ом|ым|ыми|ому)(?!\p{L})/iu],
    heart: 'Сердце', wrong: 'Левая почечная артерия',
  },
  uk: {
    side: [/(?<!\p{L})лів(?:ий|а|е|і|ої|ого|у|их|ому|ій|им|ими)(?!\p{L})/iu, /(?<!\p{L})прав(?:ий|а|е|і|ої|ого|у|их|ому|ій|им|ими)(?!\p{L})/iu],
    heart: 'Серце', wrong: 'Ліва ниркова артерія',
  },
});
const variants = {
  de: ['de', 'de-DE', 'de-AT', 'DE_ch'],
  it: ['it', 'it-IT', 'it-CH'],
  ru: ['ru', 'ru-RU', 'RU_kz'],
  uk: ['uk', 'uk-UA', 'UK_ua'],
  es: ['es', 'es-MX', 'es-419'],
  'pt-BR': ['pt', 'pt-BR', 'PT_br'],
  fr: ['fr', 'fr-CA', 'fr-FR'],
  'zh-CN': ['zh', 'zh-Hans', 'zh-SG', 'zh-Hans-CN', 'zh-CN'],
};
assert.deepEqual(Object.keys(languages).sort(), ['en', 'es', ...Object.keys(cases)].sort());
assert.deepEqual(Object.keys(editions).sort(), Object.keys(variants).sort());
const contributors = new URL('../public/contribute/', import.meta.url);
const pages = readdirSync(contributors, { withFileTypes: true }).filter(f => f.isDirectory()).map(f => f.name);
assert.deepEqual(pages.sort(), Object.keys(editions).sort(), 'contributor languages');
for (const locale of Object.keys(languages)) {
  const location = new URL(locale === 'en' ? 'index.html' : locale + '/index.html', contributors);
  const page = readFileSync(location, 'utf8');
  assert.ok(page.includes('lang="' + locale + '"'), locale);
  if (locale !== 'en') assert.ok(page.includes('?lang=' + locale), locale + ' contributor link');
  for (const other of Object.keys(languages).filter(code => code !== locale)) {
    const path = (locale === 'en' ? '' : '../') + (other === 'en' ? '' : other + '/');
    assert.ok(page.includes('href="' + path + '" lang="' + other + '"'), locale + ' → ' + other);
  }
  assert.equal((page.match(/hreflang=/g) ?? []).length, Object.keys(languages).length - 1);
}
for (const [locale, names] of Object.entries(variants)) {
  for (const name of names) {
    assert.equal(languageCode(name), locale);
    assert.equal(preferredLanguage(new URLSearchParams(), null, name), locale);
    assert.equal(preferredLanguage(new URLSearchParams(), 'es', name), 'es');
    assert.equal(preferredLanguage(new URLSearchParams({ lang: name }), 'en', 'es'), locale);
    const origin = 'https://example.org/atlas/?course=1&lang=' + name;
    for (const link of [structureURL(origin, 'scope', 'male', false, true), spotterURL(origin, ['x'], 'female', true)]) {
      assert.equal(new URL(link).searchParams.get('lang'), locale);
    }
  }
}
for (const bad of ['zh-TW', 'zh-Hant', 'zh-HK', 'zh-CN/../', 'português', 'français', null, '']) {
  assert.equal(languageCode(bad), undefined);
}
assert.equal(matchRecallAnswer('错误C1', 'Atlas'), false);
assert.equal(fold('CŒUR'), 'coeur');
assert.equal(fold('L’ARTÈRE'), "l'artere");

const fields = source => source.match(/\{\w+\}/g)?.sort() ?? [];
function checkKeys(code, section, data, source) {
  assert.deepEqual(Object.keys(data).sort(), Object.keys(source).sort(), code + ' ' + section + ' source keys differ');
  for (const [k, value] of Object.entries(data)) {
    if (section === 'terms') {
      assert.ok(Array.isArray(value) && value.length && value.every(v => typeof v === 'string' && v.trim()), k);
      continue;
    }
    assert.ok(typeof value === 'string' && value.trim(), code + ' empty ' + k);
    assert.deepEqual(fields(k), fields(value), code + ' placeholders: ' + k);
  }
}

assert.deepEqual(await editions.es.reference(), referenceSource, 'es reference loader');
const catalogs = [];
for (const [locale, rules] of Object.entries(cases)) {
  const edition = editions[locale];
  const [uiPack, termsPack, course, reference] = await Promise.all([edition.ui(), edition.terms(), edition.course(), edition.reference()]);
  const uiOnly = makeText(locale, uiPack);
  assert.equal(uiOnly.terms, undefined, locale + ' ui-only terms');
  assert.ok(uiOnly.label('Language'), locale + ' ui-only label');
  const pack = { ...uiPack, ...termsPack };
  for (const key of ['messages', 'terms', 'summaries']) checkKeys(locale, key, pack[key], spanish[key]);
  checkKeys(locale, 'course', course, courseSource);
  checkKeys(locale, 'reference', reference, referenceSource);
  for (const key of Object.keys(pack.searchOnly ?? {})) assert.ok(Object.hasOwn(pack.terms, key), key);
  const language = makeText(locale, pack);
  const sectionGroups = Object.values(SECTION_LABELS).flat().filter(c => c.ids?.length > 1);
  for (const item of [...SYSTEMS, ...sectionGroups]) {
    const name = displayName(item.name);
    const localized = language.anatomy(name);
    assert.ok(localized && language.acceptsAnswer(localized, name), locale + ' saved group: ' + name);
  }
  for (const [key, [primary]] of Object.entries(pack.terms)) {
    assert.ok(language.acceptsAnswer(primary, key), locale + ' saved label: ' + key);
  }
  for (const [key, hints] of Object.entries(pack.searchOnly ?? {})) {
    for (const hint of hints) assert.ok(!language.acceptsAnswer(hint, key), locale + ' search hint: ' + hint);
  }
  for (const direction of ['Medial', 'Lateral', 'Anterosuperior', 'Anteroinferior', 'Anteromedial',
    'Anterolateral', 'Posterosuperior', 'Posteroinferior', 'Posteromedial', 'Posterolateral',
    'Superomedial', 'Superolateral', 'Inferomedial', 'Inferolateral']) {
    assert.ok(pack.messages[direction], locale + ' ' + direction);
  }
  assert.equal(language.searchTerm(rules.heart), 'Heart', locale);
  assert.equal(language.searchTerm(fold(rules.heart)), 'Heart', locale);
  assert.equal(language.searchTerm('FJ2769'), 'FJ2769');
  assert.ok(!language.acceptsAnswer(rules.wrong, 'Left renal vein'));
  assert.ok(!language.acceptsAnswer('', 'Heart'));
  let count = 0;
  for (const lab of PRACTICALS) {
    for (const step of lab.steps) {
      if (step.sizes) assert.equal(captionFault(course[step.text], step.sizes), undefined, `${locale} ${lab.id} / ${step.title}`);
    }
    for (const q of lab.questions) {
      if (q.correctIds?.length) {
        const answer = course[q.answer];
        const where = [locale, lab.id, q.answer, answer].join(' / ');
        assert.ok(course[recallPrompt(q)], where);
        assert.ok(language.acceptsAnswer(answer, q.answer), where);
        assert.ok(language.acceptsAnswer(fold(answer), q.answer), where);
        if (recallNeedsSide(q.answer)) {
          const expectedSide = /^left /i.test(q.answer) ? 0 : 1;
          const side = rules.side[expectedSide];
          assert.match(answer, side, where);
          assert.ok(!language.acceptsAnswer(answer.replace(side, ''), q.answer), where);
          const other = q.answer.replace(/^(?:Left|Right) /, expectedSide ? 'Left ' : 'Right ');
          const oppositeName = language.anatomy(other);
          if (oppositeName) assert.ok(!language.acceptsAnswer(oppositeName, q.answer), where);
        }
      } else {
        const options = q.options.map(opt => course[opt]);
        assert.equal(new Set(options.map(fold)).size, options.length, locale + ' ' + q.prompt);
        assert.equal(options[q.correctIndex], course[q.answer], q.prompt);
      }
      count++;
    }
  }
  catalogs.push(language);
  console.log(locale, 'passed', Object.keys(pack.terms).length, 'term keys,', Object.keys(reference).length,
    'reference passages,', Object.keys(course).length, 'course entries and', count, 'questions.');
}

let searches = 0;
for (const file of ['atlas', 'atlas-female', 'bonehub']) {
  const raw = JSON.parse(readFileSync(new URL('../public/models/' + file + '.json', import.meta.url)));
  const base = prepareAtlas(file === 'atlas' ? assembleMaleThoraxNerves(assembleMaleCns(assembleMaleJoints(assembleThorax(raw)))) : raw);
  const atlas = file === 'atlas' ? withGuides(base) : base;
  if (file === 'atlas') {
    const skeleton = { id: 'SYS:skeletal', name: 'Skeleton', elements: atlas.parts.filter(p => p.system === 'skeletal').map(p => p.id) };
    for (const ui of [makeText('es', spanish), ...catalogs]) {
      const name = ui.anatomy(skeleton.name);
      assert.ok(ui.acceptsAnswer(name, skeleton.name));
      for (const query of [name, name.slice(0, 2)]) {
        assert.equal(searchBySource(atlas, ui.searchTerm(query), 'all', [skeleton], ui.terms)[0]?.id, skeleton.id);
      }
    }
    // This ventricular wall and the mitral leaflet share a mesh in the source.
    const wall = lookupSelection(atlas, 'FMA9561');
    const lesson = spotterSet(atlas, [wall]);
    const question = lesson.questions[0];
    const surface = atlas.parts.find(p => p.id === question.correctIds[0]).name;
    assert.equal(question.answer, 'Inferior wall of left ventricle');
    assert.equal(displayName(surface), 'Posterior leaflet of mitral valve');
    for (const ui of [makeText('en'), makeText('es', spanish), ...catalogs]) {
      const grade = answer => gradeRecallAnswer(answer, lesson, question, surface, ui.acceptsAnswer);
      assert.ok(grade(ui.anatomy(question.answer) ?? question.answer), ui.locale);
      assert.ok(!grade(ui.anatomy(displayName(surface)) ?? surface), ui.locale);
      assert.ok(!grade(surface), ui.locale);
    }
  }
  if (!catalogs.length) continue;
  const names = new Set([...atlas.concepts, ...commonGroups(atlas)].map(c => displayName(c.name)));
  for (const name of names) {
    const source = searchBySource(atlas, name, 'all')[0];
    for (const ui of catalogs) {
      const label = ui.anatomy(name);
      const hit = searchBySource(atlas, ui.searchTerm(label), 'all', undefined, ui.terms)[0];
      const context = [file, ui.locale, name, label].join(' / ');
      assert.equal(hit?.id, source.id, context);
      assert.deepEqual(hit.elements, source.elements, context);
      searches++;
    }
  }
  for (const c of atlas.concepts) {
    if (c.elements.length !== 1) continue;
    const linked = lookupSelection(atlas, selectionKey(atlas, c));
    for (const ui of catalogs) assert.equal(ui.anatomy(displayName(linked.name)), ui.anatomy(displayName(c.name)), c.id);
  }
}
// People type part of a word, in lower case and often without its accents.
const partial = {
  de: [['nier', /niere/i], ['oberschenkel', /oberschenkel/i], ['schädel', /schädel/i]],
  it: [['ren', /ren/i], ['femor', /femor/i], ['polmon', /polmon/i]],
  ru: [['поч', /поч/i], ['бедрен', /б[её]др/i], ['легк', /л[её]гк/i]],
  uk: [['нирк', /нирк/i], ['стегн', /стегн/i], ['леген', /леген/i]],
};
{
  const male = prepareAtlas(JSON.parse(readFileSync(new URL('../public/models/atlas.json', import.meta.url))));
  for (const ui of catalogs) for (const [query, expected] of partial[ui.locale] ?? []) {
    const hits = searchBySource(male, ui.searchTerm(query), 'all', undefined, ui.terms).slice(0, 5);
    assert.ok(hits.length, ui.locale + ' finds nothing for ' + query);
    assert.match(ui.anatomy(displayName(hits[0].name)), expected, ui.locale + ' ' + query);
  }
}
if (catalogs.length) console.log('Verified', searches, 'translated lookups against the original geometry across', catalogs.length, 'additional languages.');
