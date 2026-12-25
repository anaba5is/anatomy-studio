import { createContext, use, useContext, useEffect, useLayoutEffect, useState, type ReactNode } from 'react';
import { Check, Languages, X } from 'lucide-react';
import { ToolMenu } from '../ToolMenu';
import { readLocal, writeLocal } from '../studio';
import { languages, makeText, preferredLanguage, type Locale, type Translation } from './language';
import { editions, type Copy, type Edition } from './editions';
import './language.css';


const english = makeText('en');
type Warning = { locale: Translation; message: string };
type Language = typeof english & {
  select: (locale: Locale) => void;
  notify: (warning: Warning | null) => void;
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

export function useLocalizedCopy(section: Section, enabled = true) {
  const { locale, notify, t } = useLanguage();
  const copy = locale !== 'en' && enabled ? use(loadSection(editions[locale][section])) : undefined;
  useEffect(() => {
    if (copy === null && locale !== 'en') {
      notify({ locale, message: t('This text is unavailable in your language. Showing English.') });
    }
  }, [copy, locale, notify, t]);
  return copy;
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [text, setText] = useState(english);
  const [warning, notify] = useState<Warning | null>(null);
  const [request, setRequest] = useState(() => ({
    locale: preferredLanguage(new URLSearchParams(location.search), readLocal('language', null), navigator.language),
    save: false,
  }));

  useLayoutEffect(() => { document.documentElement.lang = text.locale; }, [text.locale]);

  useEffect(() => {
    let cancelled = false;
    const { locale, save } = request;
    async function apply() {
      notify(null);
      let next = english;
      if (locale !== 'en') {
        try {
          const catalog = await editions[locale].ui();
          if (cancelled) return;
          next = makeText(locale, catalog);
        } catch {
          if (!cancelled) notify({ locale, message: editions[locale].unavailable });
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
    <Context.Provider value={{ ...text, select: locale => setRequest({ locale, save: true }), notify, warning }}>
      {children}
      <LanguageWarning />
    </Context.Provider>
  );
}

// Native dialogs are in the browser's top layer, above the viewer.
export function LanguageWarning() {
  const { warning, notify } = useLanguage();
  if (!warning) return null;
  return (
    <div className="language-error float" role="alert" lang={warning.locale}>
      <span>{warning.message}</span>
      <button type="button" className="icon-button" aria-label={editions[warning.locale].close} onClick={() => notify(null)}><X /></button>
    </div>
  );
}

export function LanguageMenu() {
  const { locale, t, select } = useLanguage();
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
