type Message = keyof typeof import('./es.ts').messages;

export const languages = {
  en: 'English',
  es: 'Español',
} as const;
export type Locale = keyof typeof languages;
export type Catalog = {
  messages: Record<Message, string>;
  terms: Record<string, string[]>;
  searchOnly?: Record<string, string[]>;
  summaries: Record<string, string>;
  answers: Record<string, string[]>;
};

export function languageCode(value: unknown): Locale | undefined {
  if (typeof value !== 'string') return;
  const code = value.toLowerCase();
  const base = /^(en|es)(?:-[a-z]{2}|-419)?$/.exec(code)?.[1];
  if (base === 'en' || base === 'es') return base;
}

export function preferredLanguage(url: URLSearchParams, saved: unknown, browser: string): Locale {
  return languageCode(url.get('lang')) ?? languageCode(saved) ?? languageCode(browser) ?? 'en';
}

export function preserveLanguage(source: string, target: URL) {
  const locale = languageCode(new URL(source).searchParams.get('lang'));
  if (locale) target.searchParams.set('lang', locale);
}

export function fold(text: string) {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim().replace(/\s+/g, ' ');
}

type Values = Record<string, string | number>;

export function makeText(locale: Locale, catalog?: Catalog) {
  const names = new Map<string, string>();
  const queries = new Map<string, string | null>();
  if (catalog) {
    for (const [english, variants] of Object.entries(catalog.terms)) {
      names.set(fold(english), variants[0]);
      for (const variant of variants) {
        // Different reference models sometimes use different English names
        // for the same Spanish term. Let the active model resolve these.
        const key = fold(variant);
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
    const key = fold(input);
    // A shared code like C5 can also identify a nerve. Respect the existing index.
    if (/^[a-z]+[0-9]+$/.test(key)) return input;
    return queries.get(key) ?? input;
  }
  // A quiz checks the complete answer, independently of search and its guesses.
  function answerNames(answer: string) {
    if (!catalog) return;
    if (Object.hasOwn(catalog.answers, answer)) return catalog.answers[answer];
    if (Object.hasOwn(catalog.terms, answer)) return catalog.terms[answer];
  }
  function acceptsAnswer(input: string, answer: string) {
    if (!catalog) return false;
    const clean = (s: string) => fold(s).replace(/^(el|la|los|las) /, '').replace(/[.]$/, '');
    const candidate = clean(input);
    return answerNames(answer)?.some(name => clean(name) === candidate) ?? false;
  }
  function label(text: string, values?: Values) {
    const translated = catalog && Object.hasOwn(catalog.messages, text)
      ? catalog.messages[text as Message] : text;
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
  const terms = catalog && { ...catalog.terms };
  if (terms && catalog?.searchOnly) {
    for (const [name, extra] of Object.entries(catalog.searchOnly)) {
      terms[name] = [...terms[name], ...extra];
    }
  }
  return { locale, t, label, anatomy, searchTerm, acceptsAnswer, answerNames, terms, summaries: catalog?.summaries };
}
