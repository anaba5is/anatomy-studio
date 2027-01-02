import type { TermsCatalog, UiCatalog } from './language.ts';

export type Copy = Record<string, string>;
export type Edition = {
  name: string;
  matches: RegExp;
  tidy: (name: string) => string;
  ui: () => Promise<UiCatalog>;
  terms: () => Promise<TermsCatalog>;
  course: () => Promise<Copy>;
  reference: () => Promise<Copy>;
  unavailable: string;
  close: string;
};

async function loadReference(locale: string): Promise<Copy> {
  if (typeof process !== 'undefined' && typeof process.getBuiltinModule === 'function') {
    const fs = process.getBuiltinModule('node:fs') as typeof import('node:fs');
    const base = import.meta.url;
    return JSON.parse(
      fs.readFileSync(new URL(`../../public/data/reference-${locale}.json`, base), 'utf8'),
    ) as Copy;
  }
  const res = await fetch(`./data/reference-${locale}.json`);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json() as Promise<Copy>;
}

// One registration controls the menu, locale detection and all lazy imports.
// The failure notice must remain usable even when the catalog cannot load.
export const editions = {
  es: {
    name: 'Español',
    matches: /^es(?:-[a-z]{2}|-419)?$/,
    tidy: name => name.replace(/^(?:el|la|los|las) /, ''),
    ui: () => import('./es.ts'),
    terms: () => import('./anatomy-es.ts'),
    course: () => import('./course-es.ts').then(m => m.course),
    reference: () => loadReference('es'),
    unavailable: 'No se pudo cargar el español. Revisa tu conexión y vuelve a cargar la página.',
    close: 'Cerrar',
  },
  'pt-BR': {
    name: 'Português (Brasil)',
    matches: /^pt(?:-[a-z]{2})?$/,
    tidy: name => name.replace(/^(?:o|a|os|as) /, ''),
    ui: () => import('./pt-BR.ts'),
    terms: () => import('./anatomy-pt-BR.ts'),
    course: () => import('./course-pt-BR.ts').then(m => m.course),
    reference: () => loadReference('pt-BR'),
    unavailable: 'Não foi possível carregar o conteúdo em português. Verifique a conexão e recarregue a página.',
    close: 'Fechar',
  },
  fr: {
    name: 'Français',
    matches: /^fr(?:-[a-z]{2})?$/,
    tidy: name => name.replace(/^(?:l'\s*|(?:le|la|les) )/, ''),
    ui: () => import('./fr.ts'),
    terms: () => import('./anatomy-fr.ts'),
    course: () => import('./course-fr.ts').then(m => m.course),
    reference: () => loadReference('fr'),
    unavailable: 'Impossible de charger le contenu en français. Vérifiez votre connexion et rechargez la page.',
    close: 'Fermer',
  },
  'zh-CN': {
    name: '简体中文',
    // Do not automatically select Simplified Chinese for Traditional locales.
    matches: /^zh(?:-hans)?(?:-cn|-sg|-my)?$/,
    tidy: name => name.replace(/\s+/g, ''),
    ui: () => import('./zh-CN.ts'),
    terms: () => import('./anatomy-zh-CN.ts'),
    course: () => import('./course-zh-CN.ts').then(m => m.course),
    reference: () => loadReference('zh-CN'),
    unavailable: '无法加载简体中文内容。请检查网络连接，然后刷新页面。',
    close: '关闭',
  },
  // Kept as spreadsheets in translations/ and written by scripts/translations.mjs.
  de: {
    name: 'Deutsch',
    matches: /^de(?:-[a-z]{2})?$/,
    tidy: name => name.replace(/^(?:der|die|das) /, ''),
    ui: () => import('./generated/de.ts'),
    terms: () => import('./generated/anatomy-de.ts'),
    course: () => import('./generated/course-de.ts').then(m => m.course),
    reference: () => loadReference('de'),
    unavailable: 'Die deutsche Version konnte nicht geladen werden. Prüfe die Verbindung und lade die Seite neu.',
    close: 'Schließen',
  },
  it: {
    name: 'Italiano',
    matches: /^it(?:-[a-z]{2})?$/,
    tidy: name => name.replace(/^(?:l'\s*|(?:il|lo|la|i|gli|le) )/, ''),
    ui: () => import('./generated/it.ts'),
    terms: () => import('./generated/anatomy-it.ts'),
    course: () => import('./generated/course-it.ts').then(m => m.course),
    reference: () => loadReference('it'),
    unavailable: 'Impossibile caricare la versione italiana. Controlla la connessione e ricarica la pagina.',
    close: 'Chiudi',
  },
  ru: {
    name: 'Русский',
    matches: /^ru(?:-[a-z]{2})?$/,
    tidy: name => name,
    ui: () => import('./generated/ru.ts'),
    terms: () => import('./generated/anatomy-ru.ts'),
    course: () => import('./generated/course-ru.ts').then(m => m.course),
    reference: () => loadReference('ru'),
    unavailable: 'Не удалось загрузить русскую версию. Проверьте подключение и перезагрузите страницу.',
    close: 'Закрыть',
  },
  uk: {
    name: 'Українська',
    matches: /^uk(?:-[a-z]{2})?$/,
    tidy: name => name,
    ui: () => import('./generated/uk.ts'),
    terms: () => import('./generated/anatomy-uk.ts'),
    course: () => import('./generated/course-uk.ts').then(m => m.course),
    reference: () => loadReference('uk'),
    unavailable: 'Не вдалося завантажити українську версію. Перевірте з’єднання та перезавантажте сторінку.',
    close: 'Закрити',
  },
} satisfies Record<string, Edition>;
