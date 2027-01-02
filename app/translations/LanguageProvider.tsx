import { createContext, use, useCallback, useContext, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { Check, Languages, X } from 'lucide-react';
import { ToolMenu } from '../ToolMenu';
import { plainVisit } from '../first-hints';
import { readLocal, writeLocal } from '../studio';
import { languages, makeText, preferredLanguage, type Locale, type TermsCatalog, type Translation, type UiCatalog } from './language';
import { editions, type Copy, type Edition } from './editions';
import './language.css';

const loadedUi = new Map<Translation, UiCatalog>();
const loadedTerms = new Map<Translation, TermsCatalog>();
const pendingTerms = new Map<Translation, Promise<TermsCatalog>>();

function loadTerms(locale: Translation) {
  const existing = pendingTerms.get(locale);
  if (existing) return existing;
  const promise = editions[locale].terms().then((catalog) => {
    loadedTerms.set(locale, catalog);
    return catalog;
  }, (error) => {
    pendingTerms.delete(locale);
    throw error;
  });
  pendingTerms.set(locale, promise);
  return promise;
}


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
    let cancelDeferred: (() => void) | undefined;
    const { locale, save } = request;
    async function apply() {
      setWarning(null);
      let uiCatalog: UiCatalog | undefined;
      if (locale !== 'en') {
        try {
          uiCatalog = loadedUi.get(locale) ?? await editions[locale].ui();
          loadedUi.set(locale, uiCatalog);
          if (cancelled) return;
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
      if (locale === 'en' || !uiCatalog) {
        setText(english);
        return;
      }
      const readyTerms = loadedTerms.get(locale);
      if (readyTerms) {
        setText(makeText(locale, { ...uiCatalog, ...readyTerms }));
        return;
      }
      // Paint localized UI chrome first, then load the anatomical name dictionary
      // on first interaction or when the main thread is idle.
      setText(makeText(locale, uiCatalog));
      let started = false;
      const startTerms = () => {
        if (started || cancelled) return;
        started = true;
        cleanup();
        void loadTerms(locale).then((termsCatalog) => {
          if (!cancelled && uiCatalog) setText(makeText(locale, { ...uiCatalog, ...termsCatalog }));
        }, () => {
          // Half-translated anatomy would refuse correct answers, so show English and say why.
          if (cancelled) return;
          setText(english);
          setWarning({ locale, message: editions[locale].unavailable });
        });
      };
      const onInteract = () => startTerms();
      window.addEventListener('pointerdown', onInteract, { once: true, passive: true });
      window.addEventListener('keydown', onInteract, { once: true, passive: true });
      window.addEventListener('focusin', onInteract, { once: true, passive: true });
      let idleId: number | undefined;
      let timerId: ReturnType<typeof setTimeout> | undefined;
      if (typeof window.requestIdleCallback === 'function') {
        idleId = window.requestIdleCallback(startTerms, { timeout: 8000 });
      } else {
        timerId = setTimeout(startTerms, 4000);
      }
      const cleanup = () => {
        window.removeEventListener('pointerdown', onInteract);
        window.removeEventListener('keydown', onInteract);
        window.removeEventListener('focusin', onInteract);
        if (idleId !== undefined && typeof window.cancelIdleCallback === 'function') {
          window.cancelIdleCallback(idleId);
          idleId = undefined;
        }
        if (timerId !== undefined) {
          clearTimeout(timerId);
          timerId = undefined;
        }
      };
      cancelDeferred = cleanup;
      // A lab, quiz or structure link needs the names at once.
      if (!plainVisit(new URLSearchParams(window.location.search))) startTerms();
    }
    void apply();
    return () => {
      cancelled = true;
      cancelDeferred?.();
    };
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
