import { createContext, use, useContext, useEffect, useLayoutEffect, useState, type ReactNode } from 'react';
import { Check, Languages, X } from 'lucide-react';
import { ToolMenu } from '../ToolMenu';
import { readLocal, writeLocal } from '../studio';
import { languages, makeText, preferredLanguage, type Locale } from './language';
import './language.css';

const load = {
  es: () => import('./es'),
};
const english = makeText('en');
type Language = typeof english & { select: (locale: Locale) => void; notify: (message: string) => void; warning: string };
const Context = createContext<Language | null>(null);

export function useLanguage() {
  const language = useContext(Context);
  if (!language) throw new Error('Missing LanguageProvider');
  return language;
}

type Copy = Record<string, string>;
const sections = {
  course: () => import('./course-es').then(m => m.course),
  reference: () => import('./reference-es').then(m => m.reference),
};
const pending: Partial<Record<keyof typeof sections, Promise<Copy | null>>> = {};

// Keep the viewer usable if a secondary download fails after the language switch.
export function useSpanishCopy(section: keyof typeof sections, enabled = true) {
  const { locale, notify, t } = useLanguage();
  const copy = locale === 'es' && enabled
    ? use(pending[section] ??= sections[section]().catch(() => null))
    : undefined;
  useEffect(() => {
    if (copy === null) notify(t('Could not load the Spanish text. Showing English.'));
  }, [copy, notify, t]);
  return copy;
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [text, setText] = useState(english);
  const [warning, notify] = useState('');
  const [request, setRequest] = useState(() => ({
    locale: preferredLanguage(new URLSearchParams(location.search), readLocal('language', null), navigator.language),
    save: false,
  }));

  useLayoutEffect(() => { document.documentElement.lang = text.locale; }, [text.locale]);

  useEffect(() => {
    let cancelled = false;
    const { locale, save } = request;
    async function apply() {
      notify('');
      let next = english;
      if (locale !== 'en') {
        try {
          const catalog = await load[locale]();
          if (cancelled) return;
          next = makeText(locale, catalog);
        } catch {
          if (!cancelled) notify('No se pudo cargar el español. Revisa tu conexión y vuelve a cargar la página.');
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
    <div className="language-error float" role="alert" lang="es">
      <span>{warning}</span>
      <button type="button" className="icon-button" aria-label="Cerrar" onClick={() => notify('')}><X /></button>
    </div>
  );
}

export function LanguageMenu() {
  const { locale, t, select } = useLanguage();
  return (
    <>
      <ToolMenu className="language-menu" label={t('Language')}
        trigger={<><Languages aria-hidden="true" /><span>{locale.toUpperCase()}</span></>}>
        {(Object.keys(languages) as Locale[]).map(code => (
          <button type="button" key={code} lang={code} aria-pressed={locale === code} onClick={() => select(code)}>
            {languages[code]} {code === locale && <Check aria-hidden="true" />}
          </button>
        ))}
        <hr />
        <p>{locale === 'es' && t('Search in Spanish or English.') + ' '}{t('Switch languages without losing your place.')}</p>
      </ToolMenu>
    </>
  );
}
