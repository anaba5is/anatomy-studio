export const DEFAULT_ORIGIN = 'https://anatomystudio.org';

export type StructureUrlOptions = {
  origin?: string;
  sex?: 'male' | 'female';
  conceptId?: string;
  structureId?: string;
  isolate?: boolean;
  lang?: string;
};

export type EmbedSnippetOptions = StructureUrlOptions & {
  title?: string;
};

export type AnkiCard = {
  front: string;
  back: string;
  explanation?: string;
  tags?: string[];
  url?: string;
};

export function escapeHtml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function normalizeOrigin(origin?: string): string {
  return (origin?.trim() || DEFAULT_ORIGIN).replace(/\/+$/, '');
}

function applyStructureParams(url: URL, options: StructureUrlOptions): void {
  const conceptId = options.conceptId?.trim();
  const structureId = options.structureId?.trim();
  if (conceptId?.startsWith('FMA')) {
    url.searchParams.set('fma', conceptId);
  } else if (conceptId?.startsWith('UBERON:')) {
    url.searchParams.set('uberon', conceptId);
  } else if (structureId) {
    url.searchParams.set('structure', structureId);
  } else if (conceptId) {
    url.searchParams.set('structure', conceptId);
  }

  // Name the body every time. A visitor may have used the other one last.
  url.searchParams.set('body', options.sex ?? 'male');
  if (options.isolate) {
    url.searchParams.set('isolate', '1');
  }
  const lang = options.lang?.trim();
  if (lang && lang.toLowerCase() !== 'en') {
    url.searchParams.set('lang', lang);
  }
}

export function buildStructureUrl(options: StructureUrlOptions): string {
  const url = new URL(`${normalizeOrigin(options.origin)}/`);
  applyStructureParams(url, options);
  return url.href;
}

/** A question about an idea opens its lab, because no single part is the answer. */
export function buildLabUrl(lab: string, lang?: string): string {
  const url = new URL(`${DEFAULT_ORIGIN}/`);
  url.searchParams.set('practical', lab);
  if (lang && lang.toLowerCase() !== 'en') url.searchParams.set('lang', lang);
  return url.href;
}

export function buildEmbedSnippet(options: EmbedSnippetOptions): string {
  const url = new URL(`${normalizeOrigin(options.origin)}/embed.html`);
  applyStructureParams(url, options);
  // Deep parts would sit hidden behind muscle, so fade what surrounds them.
  if (!options.isolate) url.searchParams.set('fade', '1');
  const title = escapeHtml(options.title?.trim() || 'Anatomy Studio 3D');
  const src = escapeHtml(url.href);
  return `<iframe src="${src}" title="${title}" width="100%" height="520" loading="lazy" style="border:0;border-radius:8px;"></iframe>`;
}

function sanitizeAnkiText(text: string): string {
  return escapeHtml(text)
    .replace(/\t+/g, ' ')
    .replace(/\r\n|\r|\n/g, '<br>')
    .trim();
}

function sanitizeAnkiTag(tag: string): string {
  return tag
    .trim()
    .replace(/\s+/g, '-')
    .replace(/[^\p{L}\p{N}_:.-]+/gu, '')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

function sanitizeLinkUrl(url?: string): string {
  const trimmed = url?.trim();
  if (!trimmed) return `${DEFAULT_ORIGIN}/`;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.href;
    }
  } catch {
    // Fall back to the canonical Anatomy Studio URL when invalid.
  }
  return `${DEFAULT_ORIGIN}/`;
}

export function buildAnkiTsv(cards: AnkiCard[]): string {
  if (!cards.length) return '';
  return cards
    .map((card) => {
      const front = sanitizeAnkiText(card.front);
      const backParts: string[] = [];
      const backMain = sanitizeAnkiText(card.back);
      if (backMain) backParts.push(backMain);
      const explanation = card.explanation ? sanitizeAnkiText(card.explanation) : '';
      if (explanation) backParts.push(explanation);
      const linkHref = escapeHtml(sanitizeLinkUrl(card.url));
      backParts.push(`<a href="${linkHref}">View in 3D (Anatomy Studio)</a>`);
      const back = backParts.join('<br><br>');
      const tags = [...new Set((card.tags ?? []).map(sanitizeAnkiTag).filter(Boolean))].join(' ');
      return `${front}\t${back}\t${tags}`;
    })
    .join('\n');
}

export function downloadAnkiTsv(filename: string, content: string): void {
  if (typeof document === 'undefined' || typeof URL === 'undefined' || typeof Blob === 'undefined') return;
  const safeName = filename.endsWith('.tsv') ? filename : `${filename}.tsv`;
  const blob = new Blob([content], { type: 'text/tab-separated-values;charset=utf-8' });
  const href = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = href;
  link.download = safeName;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(href);
}
