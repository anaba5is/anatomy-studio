import { createContext, use, useCallback, useContext, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { Check, Languages, X } from 'lucide-react';
import { ToolMenu } from '../ToolMenu';
import { readLocal, writeLocal } from '../studio';
import { languages, makeText, preferredLanguage, type Locale, type Translation } from './language';
import { editions, type Copy, type Edition } from './editions';
import './language.css';


const english = makeText('en');
type Warning = { locale: Translation; message: string; load?: Promise<Copy | null> };
type Language = typeof english & {
  /** The visitor's own choice, also while a lab is shown in English. */
  chosen: Locale;
  select: (locale: Locale) => void;
  notify: (warning: Warning) => void;
  dismiss: () => void;
  showEnglish: (on: boolean) => void;
  warning: Warning | null;
};
const Context = createContext<Language | null>(null);

export function useLanguage() {
  const language = useContext(Context);
  if (!language) throw new Error('Missing LanguageProvider');
  return language;
}

type Section = 'course' | 'reference';
const pending = new Map<Edition[Section], Promise<Copy | null>>();
function loadSection(load: Edition[Section]) {
  const existing = pending.get(load);
  if (existing) return existing;
  const result = load().catch(() => null);
  pending.set(load, result);
  return result;
}

/** Show the whole page in English while `on`, for labs that have no translation yet. */
export function useEnglishOnly(on: boolean) {
  const { showEnglish } = useLanguage();
  useLayoutEffect(() => {
    showEnglish(on);
    return () => showEnglish(false);
  }, [on, showEnglish]);
}

export function useLocalizedCopy(section: Section, enabled = true) {
  const { locale, notify, t } = useLanguage();
  const load = locale !== 'en' && enabled ? loadSection(editions[locale][section]) : undefined;
  const copy = load && use(load);
  useEffect(() => {
    if (copy === null && locale !== 'en') {
      notify({ locale, load, message: t('This text is unavailable in your language. Showing English.') });
    }
  }, [copy, load, locale, notify, t]);
  return copy;
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [text, setText] = useState(english);
  const [warning, setWarning] = useState<Warning | null>(null);
  const [englishOnly, showEnglish] = useState(false);
  const page = englishOnly ? english : text;
  // Several consumers can observe the same failed import at different times.
  const dismissed = useRef(new WeakSet<Promise<Copy | null>>());
  const notify = useCallback((next: Warning) => {
    if (!next.load || !dismissed.current.has(next.load)) setWarning(next);
  }, []);
  function dismiss() {
    if (warning?.load) dismissed.current.add(warning.load);
    setWarning(null);
  }
  const [request, setRequest] = useState(() => ({
    locale: preferredLanguage(new URLSearchParams(location.search), readLocal('language', null), navigator.language),
    save: false,
  }));

  useLayoutEffect(() => { document.documentElement.lang = page.locale; }, [page.locale]);

  // Say why the page changed, in the visitor's language.
  useEffect(() => {
    if (!englishOnly || text.locale === 'en') return;
    const next = { locale: text.locale, message: text.t('This lab is in English for now.') };
    setWarning(next);
    return () => setWarning((shown) => (shown === next ? null : shown));
  }, [englishOnly, text]);

  useEffect(() => {
    let cancelled = false;
    const { locale, save } = request;
    async function apply() {
      setWarning(null);
      let next = english;
      if (locale !== 'en') {
        try {
          const catalog = await editions[locale].ui();
          if (cancelled) return;
          next = makeText(locale, catalog);
        } catch {
          if (!cancelled) setWarning({ locale, message: editions[locale].unavailable });
          return;
        }
      }
      if (save) {
        writeLocal('language', locale);
        const url = new URL(location.href);
        url.searchParams.set('lang', locale);
        history.replaceState(history.state, '', url);
      }
      setText(next);
    }
    void apply();
    return () => { cancelled = true; };
  }, [request]);

  return (
    <Context.Provider value={{ ...page, chosen: text.locale, showEnglish, select: locale => setRequest({ locale, save: true }), notify, dismiss, warning }}>
      {children}
      <LanguageWarning />
    </Context.Provider>
  );
}

// Native dialogs are in the browser's top layer, above the viewer.
export function LanguageWarning() {
  const { warning, dismiss } = useLanguage();
  if (!warning) return null;
  return (
    <div className="language-error float" role="alert" lang={warning.locale}>
      <span>{warning.message}</span>
      <button type="button" className="icon-button" aria-label={editions[warning.locale].close} onClick={dismiss}><X /></button>
    </div>
  );
}

export function LanguageMenu() {
  const { chosen: locale, t, select } = useLanguage();
  return (
    <ToolMenu className="language-menu" label={t('Language')}
      trigger={<><Languages aria-hidden="true" /><span>{locale.slice(0, 2).toUpperCase()}</span></>}>
      {(Object.keys(languages) as Locale[]).map(code => (
        <button type="button" key={code} lang={code} aria-pressed={locale === code} onClick={() => select(code)}>
          {languages[code]} {code === locale && <Check aria-hidden="true" />}
        </button>
      ))}
      <hr />
      <p>{locale !== 'en' && t('Search in your language or English.') + ' '}{t('Switch languages without losing your place.')}</p>
    </ToolMenu>
  );
}
