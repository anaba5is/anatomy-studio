import type { Catalog } from './language.ts';

export type Copy = Record<string, string>;
export type Edition = {
  name: string;
  matches: RegExp;
  tidy: (name: string) => string;
  ui: () => Promise<Catalog>;
  course: () => Promise<Copy>;
  reference: () => Promise<Copy>;
  unavailable: string;
  close: string;
};

// One registration controls the menu, locale detection and all three lazy imports.
// The failure notice must remain usable even when the catalog cannot load.
export const editions = {
  es: {
    name: 'Español',
    matches: /^es(?:-[a-z]{2}|-419)?$/,
    tidy: name => name.replace(/^(?:el|la|los|las) /, ''),
    ui: () => import('./es.ts'),
    course: () => import('./course-es.ts').then(m => m.course),
    reference: () => import('./reference-es.ts').then(m => m.reference),
    unavailable: 'No se pudo cargar el español. Revisa tu conexión y vuelve a cargar la página.',
    close: 'Cerrar',
  },
  'pt-BR': {
    name: 'Português (Brasil)',
    matches: /^pt(?:-[a-z]{2})?$/,
    tidy: name => name.replace(/^(?:o|a|os|as) /, ''),
    ui: () => import('./pt-BR.ts'),
    course: () => import('./course-pt-BR.ts').then(m => m.course),
    reference: () => import('./reference-pt-BR.ts').then(m => m.reference),
    unavailable: 'Não foi possível carregar o conteúdo em português. Verifique a conexão e recarregue a página.',
    close: 'Fechar',
  },
  fr: {
    name: 'Français',
    matches: /^fr(?:-[a-z]{2})?$/,
    tidy: name => name.replace(/^(?:l'\s*|(?:le|la|les) )/, ''),
    ui: () => import('./fr.ts'),
    course: () => import('./course-fr.ts').then(m => m.course),
    reference: () => import('./reference-fr.ts').then(m => m.reference),
    unavailable: 'Impossible de charger le contenu en français. Vérifiez votre connexion et rechargez la page.',
    close: 'Fermer',
  },
  'zh-CN': {
    name: '简体中文',
    // Do not automatically select Simplified Chinese for Traditional locales.
    matches: /^zh(?:-hans)?(?:-cn|-sg|-my)?$/,
    tidy: name => name.replace(/\s+/g, ''),
    ui: () => import('./zh-CN.ts'),
    course: () => import('./course-zh-CN.ts').then(m => m.course),
    reference: () => import('./reference-zh-CN.ts').then(m => m.reference),
    unavailable: '无法加载简体中文内容。请检查网络连接，然后刷新页面。',
    close: '关闭',
  },
} satisfies Record<string, Edition>;
