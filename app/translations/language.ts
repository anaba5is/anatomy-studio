import { SYSTEMS } from '../anatomy.ts';
import { editions } from './editions.ts';

type Message = keyof typeof import('./es.ts').messages;

export type Translation = keyof typeof editions;
export type Locale = 'en' | Translation;
const codes = Object.keys(editions) as Translation[];
export const languages = {
  en: 'English',
  ...Object.fromEntries(codes.map(code => [code, editions[code].name])),
} as Record<Locale, string>;

export type UiCatalog = {
  messages: Record<Message, string> & Record<string, string>;
};

export type TermsCatalog = {
  terms: Record<string, string[]>;
  searchOnly?: Record<string, string[]>;
  summaries: Record<string, string>;
  answers: Record<string, string[]>;
};

export type Catalog = UiCatalog & Partial<TermsCatalog>;

export function languageCode(value: unknown): Locale | undefined {
  if (typeof value !== 'string') return;
  const code = value.toLowerCase().replaceAll('_', '-');
  if (/^en(?:-[a-z]{2})?$/.test(code)) return 'en';
  return codes.find(locale => editions[locale].matches.test(code));
}

export function preferredLanguage(url: URLSearchParams, saved: unknown, browser: string): Locale {
  return languageCode(url.get('lang')) ?? languageCode(saved) ?? languageCode(browser) ?? 'en';
}

export function preserveLanguage(source: string, target: URL) {
  const locale = languageCode(new URL(source).searchParams.get('lang'));
  if (locale) target.searchParams.set('lang', locale);
}

export function fold(text: string) {
  return text.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase()
    .replaceAll('œ', 'oe').replaceAll('æ', 'ae').replace(/[’‘]/g, "'")
    .replace(/[‐‑]/g, '-').trim().replace(/\s+/g, ' ');
}

function tidyName(text: string, locale: Locale) {
  const name = fold(text).replace(/[.。]$/, '').trim();
  return locale === 'en' ? name : editions[locale].tidy(name);
}

type Values = Record<string, string | number>;

export function makeText(locale: Locale, catalog?: Catalog) {
  const names = new Map<string, string>();
  const queries = new Map<string, string | null>();
  // A saved system or multi-part section label keeps its own name even when
  // that name is absent from the underlying model's list of concepts.
  const labels = catalog && { ...catalog.terms };
  if (catalog && labels) {
    for (const name of [...SYSTEMS.map(s => s.name), 'Brachiocephalic trunk', 'Right ilium']) {
      if (catalog.messages[name] && !labels[name]) labels[name] = [catalog.messages[name]];
    }
    for (const [english, variants] of Object.entries(labels)) {
      names.set(fold(english), variants[0]);
      for (const variant of variants) {
        // Different reference models sometimes use different English names
        // for the same localized term. Let the active model resolve these.
        const key = tidyName(variant, locale);
        queries.set(key, queries.has(key) && queries.get(key) !== english ? null : english);
      }
    }
  }

  // Never modify the atlas, stored IDs, grading keys or English search index.
  function anatomy(english: string) {
    return catalog ? names.get(fold(english)) : undefined;
  }
  function searchTerm(input: string) {
    if (!catalog) return input;
    const key = tidyName(input, locale);
    // A shared code like C5 can also identify a nerve. Respect the existing index.
    if (/^[a-z]+[0-9]+$/.test(key)) return input;
    return queries.get(key) ?? (/\p{Script=Han}/u.test(key) ? key : input);
  }
  // A quiz checks the complete answer, independently of search and its guesses.
  function answerNames(answer: string) {
    if (!catalog || !labels) return;
    if (catalog.answers && Object.hasOwn(catalog.answers, answer)) return catalog.answers[answer];
    if (Object.hasOwn(labels, answer)) return labels[answer];
  }
  function acceptsAnswer(input: string, answer: string) {
    if (!catalog) return false;
    const candidate = tidyName(input, locale);
    return !!candidate && (answerNames(answer)?.some(name => tidyName(name, locale) === candidate) ?? false);
  }
  function label(text: string, values?: Values) {
    const translated = catalog && Object.hasOwn(catalog.messages, text)
      ? catalog.messages[text] : text;
    if (!values) return translated;
    return translated.replace(/\{(\w+)\}/g, (token, key) => {
      const value = values[key];
      return typeof value === 'number' ? value.toLocaleString(locale) : value ?? token;
    });
  }
  function t(text: Message, values?: Values) {
    return label(text, values);
  }
  // A regional query can suggest several structures, but must never grade as one.
  const terms = catalog?.terms && labels ? { ...labels } : undefined;
  if (terms && catalog?.searchOnly) {
    for (const [name, extra] of Object.entries(catalog.searchOnly)) {
      if (terms[name]) terms[name] = [...terms[name], ...extra];
    }
  }
  return { locale, t, label, anatomy, searchTerm, acceptsAnswer, answerNames, terms, summaries: catalog?.summaries,
    // A typed answer waits until the translated names have arrived.
    namesReady: !catalog || !!catalog.terms };
}
