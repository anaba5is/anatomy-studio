// Translations that volunteers keep as spreadsheets in translations/<language>/.
//   node scripts/translations.mjs          check every file, then write app/translations/generated/
//   node scripts/translations.mjs status   show what is left in each language
//   node scripts/translations.mjs update   add new English rows and move unused ones to retired.csv
//   node scripts/translations.mjs new pl   start a language
// Each CSV has two columns, the English text and its translation, and no header.
// One file covers one part of the site, so "Back" the button and "Back" the
// region can differ. See docs/translating.md.
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { messages } from '../app/translations/es.ts';
import { summaries, terms } from '../app/translations/anatomy-es.ts';
import { course } from '../app/translations/course-es.ts';
import { PLAIN_SUMMARIES } from '../app/plain-summaries.ts';

const root = new URL('../translations/', import.meta.url);
const output = new URL('../app/translations/generated/', import.meta.url);
const dataOutput = new URL('../public/data/', import.meta.url);
const reference = JSON.parse(readFileSync(new URL('reference-es.json', dataOutput), 'utf8'));
// Two structures can share one sentence.
const summaryKeys = Map.groupBy(Object.keys(summaries), (key) => PLAIN_SUMMARIES[key]);
// The Spanish catalogs are complete, so their keys are the list of English text to translate.
const needed = {
  viewer: Object.keys(messages), names: Object.keys(terms), summaries: [...summaryKeys.keys()],
  course: Object.keys(course), reference: Object.keys(reference),
};
// Extra spellings are optional and may be missing.
const optional = ['answers', 'search'];
const known = new Set(needed.names);

export function parseCSV(text) {
  const rows = [];
  let row = [], cell = '', quoted = false, closed = false;
  const source = text.replace(/^\uFEFF/, '');
  const endCell = () => { row.push(cell); cell = ''; closed = false; };
  const endRow = () => { endCell(); if (row.length > 1 || row[0]) rows.push(row); row = []; };
  for (let i = 0; i < source.length; i++) {
    const c = source[i];
    if (quoted) {
      if (c !== '"') cell += c;
      else if (source[i + 1] === '"') { cell += '"'; i++; }
      else { quoted = false; closed = true; }
    } else if (c === '"' && !cell && !closed) quoted = true;
    else if (c === ',') endCell();
    else if (c === '\n') endRow();
    else if (c !== '\r') {
      if (closed) throw new Error(`Row ${rows.length + 1}: text after a closing quote. Write quotes inside a cell twice.`);
      cell += c;
    }
  }
  if (quoted) throw new Error(`Row ${rows.length + 1}: a quote is never closed.`);
  if (cell || row.length) endRow();
  return rows;
}
const cell = (text) => '"' + text.replaceAll('"', '""') + '"';
export const writeCSV = (rows) => rows.map((row) => row.map(cell).join(',')).join('\n') + '\n';

const tokens = (text) => (text.match(/\{\w+\}/g) ?? []).sort().join();
const variants = (text) => text.split('|').map((x) => x.trim()).filter(Boolean);
const codes = () => readdirSync(root, { withFileTypes: true }).filter((f) => f.isDirectory()).map((f) => f.name).sort();

/** Read one language. Problems name the file and row, as a spreadsheet shows them. */
export function readLanguage(code) {
  const problems = [], data = {}, missing = {}, unused = {};
  for (const name of [...Object.keys(needed), ...optional]) {
    const file = new URL(`${code}/${name}.csv`, root), at = `translations/${code}/${name}.csv`;
    data[name] = new Map();
    unused[name] = [];
    if (!existsSync(file)) {
      if (needed[name]) missing[name] = needed[name];
      continue;
    }
    let rows;
    try {
      rows = parseCSV(readFileSync(file, 'utf8'));
    } catch (error) {
      problems.push(`${at}: ${error.message}`);
      continue;
    }
    const wanted = needed[name] && new Set(needed[name]);
    for (const [index, row] of rows.entries()) {
      const place = `${at} row ${index + 1}`;
      if (row.length !== 2) { problems.push(`${place}: expected 2 columns, found ${row.length}`); continue; }
      const [english, translated] = row;
      if (data[name].has(english)) { problems.push(`${place}: "${english.slice(0, 60)}" is already in this file`); continue; }
      if (wanted ? !wanted.has(english) : name === 'search' && !known.has(english)) unused[name].push(english);
      data[name].set(english, translated.trim());
      if (translated.trim() && tokens(english) !== tokens(translated))
        problems.push(`${place}: keep ${tokens(english) || 'no placeholders'} exactly as in the English text`);
    }
    if (wanted) missing[name] = needed[name].filter((english) => !data[name].get(english));
  }
  return { code, data, missing, unused, problems };
}

const count = (lists) => Object.values(lists).reduce((sum, list) => sum + list.length, 0);
const text = (map) => Object.fromEntries(map);
const lists = (map) => Object.fromEntries([...map].map(([key, value]) => [key, variants(value)]));
const module = (values) => '// Written by scripts/translations.mjs. Edit the CSV files in translations/ instead.\n' +
  Object.entries(values).map(([name, value]) => `export const ${name} = ${JSON.stringify(value)};`).join('\n') + '\n';

function build() {
  mkdirSync(output, { recursive: true });
  mkdirSync(dataOutput, { recursive: true });
  const problems = [];
  for (const code of codes()) {
    const language = readLanguage(code), { data } = language;
    problems.push(...language.problems);
    for (const [name, list] of Object.entries(language.missing)) if (list.length)
      problems.push(`translations/${code}/${name}.csv: ${list.length} not translated, starting with "${list[0].slice(0, 70)}"`);
    for (const [name, list] of Object.entries(language.unused)) if (list.length)
      problems.push(`translations/${code}/${name}.csv: ${list.length} no longer used, starting with "${list[0].slice(0, 70)}"`);
    if (problems.length) continue;
    const short = [...data.summaries].flatMap(([english, translated]) => summaryKeys.get(english).map((key) => [key, translated]));
    writeFileSync(new URL(code + '.ts', output), module({
      messages: text(data.viewer),
    }));
    writeFileSync(new URL(`anatomy-${code}.ts`, output), module({
      terms: lists(data.names), summaries: text(short),
      answers: lists(data.answers), searchOnly: lists(data.search),
    }).replace('export const answers = ', 'export const answers: Record<string, string[]> = ')
      .replace('export const searchOnly = ', 'export const searchOnly: Record<string, string[]> = ')
      .replace('export const terms = ', 'export const terms: Record<string, string[]> = ')
      .replace('export const summaries = ', 'export const summaries: Record<string, string> = '));
    writeFileSync(new URL(`course-${code}.ts`, output), module({ course: text(data.course) }).replace(' = ', ': Record<string, string> = '));
    writeFileSync(new URL(`reference-${code}.json`, dataOutput), JSON.stringify(text(data.reference)));
  }
  if (problems.length) {
    console.error(problems.slice(0, 40).join('\n') + (problems.length > 40 ? `\nand ${problems.length - 40} more` : ''));
    console.error('Run "node scripts/translations.mjs update" to add new rows, then fill them in.');
    process.exit(1);
  }
  console.log('Translations ready:', codes().join(', '));
}

function status() {
  const total = count(needed);
  for (const code of codes()) {
    const { missing, unused, problems } = readLanguage(code), left = count(missing);
    const parts = Object.entries(missing).filter(([, list]) => list.length).map(([name, list]) => `${name} ${list.length}`);
    console.log(`${code}  ${Math.floor((100 * (total - left)) / total)}% translated` +
      (left ? `, ${left} left (${parts.join(', ')})` : '') + (count(unused) ? `, ${count(unused)} no longer used` : '') +
      (problems.length ? `, ${problems.length} to fix` : ''));
  }
}

function update(only) {
  for (const code of only ? [only] : codes()) {
    const { data, missing, unused, problems } = readLanguage(code);
    if (problems.length) { console.error(problems.join('\n')); process.exitCode = 1; continue; }
    mkdirSync(new URL(code + '/', root), { recursive: true });
    for (const [name, keys] of Object.entries(needed))
      writeFileSync(new URL(`${code}/${name}.csv`, root), writeCSV(keys.map((key) => [key, data[name].get(key) ?? ''])));
    // English that changed slightly still has a useful translation. Keep it to copy from.
    const retired = new URL(`${code}/retired.csv`, root);
    const kept = new Map(existsSync(retired) ? parseCSV(readFileSync(retired, 'utf8')) : []);
    for (const name of Object.keys(needed)) for (const key of unused[name]) if (data[name].get(key)) kept.set(key, data[name].get(key));
    if (kept.size) writeFileSync(retired, writeCSV([...kept]));
    console.log(`${code}: ${count(missing)} rows to translate, ${count(unused)} moved to retired.csv`);
  }
}

if (import.meta.main) {
  const [command = 'build', code] = process.argv.slice(2);
  if (command === 'build') build();
  else if (command === 'status') status();
  else if (command === 'update') update(code);
  else if (command === 'new' && /^[a-z]{2,3}(-[A-Z][A-Za-z]+)?$/.test(code ?? '')) update(code);
  else { console.error('Use build, status, update or "new" with a language code such as pl.'); process.exit(1); }
}
