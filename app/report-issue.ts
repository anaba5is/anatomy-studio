const REPO_ISSUES = 'https://github.com/anaba5is/anatomy-studio/issues/new';
const LIVE_BASE = 'https://anaba5is.github.io/anatomy-studio/';

export interface IssueContext {
  kind: 'structure' | 'lab';
  body?: 'male' | 'female';
  model?: string;
  structureId?: string;
  structureName?: string;
  provenance?: string;
  labId?: string;
  labTitle?: string;
  phase?: 'learn' | 'quiz' | 'results';
  step?: number;
  stepTitle?: string;
  deepLink: string;
}

export function buildInaccuracyUrl(ctx: IssueContext): string {
  let link = ctx.deepLink;
  try {
    const parsed = new URL(ctx.deepLink);
    if (
      parsed.protocol === 'file:' ||
      parsed.hostname === 'localhost' ||
      parsed.hostname === '127.0.0.1'
    ) {
      link = LIVE_BASE + parsed.search;
    }
  } catch {
    link = LIVE_BASE;
  }
  const title =
    ctx.kind === 'structure'
      ? `Anatomy correction: ${ctx.structureName ?? ctx.structureId ?? 'structure'}${ctx.body ? ` (${ctx.body})` : ''}`
      : `Lab correction: ${ctx.labTitle ?? ctx.labId ?? 'lab'}${
          ctx.phase === 'learn' && ctx.step
            ? ` — Step ${ctx.step}`
            : ctx.phase === 'quiz' && ctx.step
              ? ` — Q${ctx.step}`
              : ''
        }`;
  const lines = [
    '**Where were you?**',
    `- View link: ${link}`,
    ctx.body || ctx.model ? `- Model: ${ctx.body ?? 'reference'}${ctx.model ? ` (${ctx.model})` : ''}` : undefined,
    ctx.structureName ? `- Structure: ${ctx.structureName}${ctx.structureId ? ` (\`${ctx.structureId}\`)` : ''}` : undefined,
    ctx.provenance ? `- Source: ${ctx.provenance}` : undefined,
    ctx.labId
      ? `- Lab: ${ctx.labTitle ?? ctx.labId} (\`${ctx.labId}\`${ctx.phase ? `, ${ctx.phase}` : ''}${ctx.step ? ` #${ctx.step}` : ''}${ctx.stepTitle ? ` · ${ctx.stepTitle}` : ''})`
      : undefined,
    '',
    '**What happened, and what did you expect?**',
    '<!-- Describe the anatomical inaccuracy or viewer issue; a textbook or reference link helps. -->',
  ].filter((line): line is string => line !== undefined);

  const params = new URLSearchParams({
    template: 'feedback.md',
    title,
    body: lines.join('\n'),
  });
  return `${REPO_ISSUES}?${params.toString()}`;
}
