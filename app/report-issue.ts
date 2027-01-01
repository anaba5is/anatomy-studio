import { edition, provenanceLabel, type Atlas, type Concept } from './anatomy.ts';
import { displayName } from './discovery.ts';
import { lookupSelection, selectionKey } from './explorer-state.ts';
import { languageCode, type Locale } from './translations/language.ts';
import { boneSource } from './osteology.ts';
import type { Practical } from './practicals.ts';

const REPO_ISSUES = 'https://github.com/anaba5is/anatomy-studio/issues/new';
const LIVE_BASE = 'https://anatomystudio.org/';

// Use the active public catalogs. Never accept a page URL, saved label or learner response.
export type IssueContext = { locale: Locale } & (
  | { kind: 'structure'; atlas: Atlas; concept: Concept; isolated: boolean; thorax: boolean }
  | { kind: 'lab'; catalog?: Practical[]; labId: string; phase: 'learn' | 'quiz' | 'results'; index: number; recall: boolean; review?: number }
);

export function buildInaccuracyUrl(ctx: IssueContext): string {
  const view = new URL(LIVE_BASE);
  const params = view.searchParams;
  const locale = languageCode(ctx.locale);
  if (locale) params.set('lang', locale);
  let title = 'Anatomy Studio feedback';
  const details: string[] = [];
  const lab = ctx.kind === 'lab' && ctx.catalog?.find((item) => item.id === ctx.labId);
  if (ctx.kind === 'structure' && ctx.atlas && ctx.concept) {
    const { atlas, concept } = ctx;
    const body = atlas.sex === 'female' ? 'female' : 'male';
    const bones = atlas.version === boneSource.dataset;
    params.set('body', body);
    if (bones) params.set('model', 'bonehub');
    details.push(`- Model: ${body} (${bones ? boneSource.dataset : edition(body).dataset})`);
    const key = selectionKey(atlas, concept);
    const part = key && lookupSelection(atlas, key);
    if (key && part) {
      params.set('structure', key);
      if (ctx.isolated === true) params.set('isolate', '1');
      if (ctx.thorax === true && body === 'male') params.set('region', 'thorax');
      const name = displayName(part.name);
      title = `Anatomy correction: ${name} (${body})`;
      details.push(`- Structure: ${name} (\`${key}\`)`, `- Source: ${provenanceLabel(body, part.elements, bones).label}`);
    }
  } else if (ctx.kind === 'lab' && lab) {
    const { phase, index, review } = ctx;
    params.set('practical', lab.id);
    const step = phase === 'learn' ? index : review;
    const learning = step != null && Number.isInteger(step) && lab.steps[step];
    if (learning) params.set('step', String(step + 1));
    else if (phase === 'quiz' || phase === 'results') params.set('quiz', ctx.recall === true ? 'recall' : '1');
    const question = phase === 'quiz' && Number.isInteger(index) && lab.questions[index];
    const position = learning ? `Step ${step + 1} · ${learning.title}` : question ? `Question ${index + 1}` : '';
    title = `Lab correction: ${lab.title}`;
    details.push(`- Model: ${lab.sex}`, `- Lab: ${lab.title} (\`${lab.id}\`)`);
    if (position) details.push(`- View: ${position}`);
  } else {
    // A custom spotter can reveal private bookmarks.
    params.set('course', '1');
    title = 'Course feedback';
  }
  const body = [
    '**Where were you?**',
    `- View link: ${view.href}`,
    ...details,
    '',
    '**What happened, and what did you expect?**',
    'For a viewer issue, include your browser, device and steps to reproduce. For an anatomy correction, include a reference if available.',
    '',
    'GitHub issues are public. Please omit personal information, patient data, private images and study exports.',
  ].join('\n');
  return REPO_ISSUES + '?' + new URLSearchParams({ template: 'feedback.md', title, body });
}
