// Start the matching Explore catalogue alongside the application bundle.
// Other entry points choose their own smaller resources.
(() => {
  const params = new URLSearchParams(location.search);
  let savedBody;
  try {
    if (localStorage.getItem('atlas.studio.dark') === 'true') {
      document.documentElement.dataset.theme = 'dark';
      document.querySelector('meta[name="theme-color"]').content = '#202424';
    }
    savedBody = JSON.parse(localStorage.getItem('atlas.studio.body'));
  } catch { /* Storage can be disabled. */ }
  if (location.protocol === 'file:') return;
  if (['course', 'compare', 'model'].some(key => params.has(key))) return;
  const preload = (href, priority) => {
    const link = document.createElement('link');
    link.rel = 'preload';
    link.as = 'fetch';
    link.crossOrigin = 'anonymous';
    link.fetchPriority = priority;
    link.href = href;
    document.head.append(link);
  };
  // A link to one lab needs the course text and that body's list of lab files.
  // The page's own styles come first.
  if (params.has('practical')) {
    const { course, labs } = {/* lab start */};
    const body = Object.keys(labs ?? {}).find(sex => labs[sex].includes(params.get('practical')));
    if (!body) return;
    preload('./models/study-' + body + '.json', 'low');
    const link = document.createElement('link');
    link.rel = 'modulepreload';
    link.crossOrigin = 'anonymous';
    link.fetchPriority = 'low';
    link.href = course;
    document.head.append(link);
    return;
  }
  const female = (params.get('body') ?? savedBody) === 'female';
  preload(female ? './models/atlas-female.json' : './models/atlas.json', 'auto');
  // The build fills in the first skeleton of each body. A link to one structure
  // or region starts elsewhere, so leave the connection to it.
  const firstView = {/* first view */};
  const file = firstView[female ? 'female' : 'male'];
  const plain = [...params.keys()].every(key => /^(?:body|lang|utm_\w+)$/.test(key));
  if (file && plain && 'DecompressionStream' in window) preload('.' + file, 'low');
})();

// A visit during a release can find the page before all of its files. Browsers
// may keep that "not found" answer, so a plain reload would fail again. Fetch
// the files past the cache until they arrive, then reload the page. Ask for the
// page as well, because a newer one can name other files.
(() => {
  if (location.protocol === 'file:') return;
  const key = 'atlas.studio.recovery';
  let working = false;
  const starting = () => document.querySelector('.model-boot');
  const files = page => [...page.querySelectorAll('script[type="module"][src], link[rel="modulepreload"], link[rel="stylesheet"]')]
    .map(el => new URL(el.getAttribute('src') ?? el.getAttribute('href'), location.href).href)
    .filter(url => new URL(url).origin === location.origin);
  const newestFiles = () => fetch(location.pathname, { cache: 'reload' })
    .then(response => (response.ok ? response.text() : ''))
    .then(text => files(new DOMParser().parseFromString(text, 'text/html')))
    .catch(() => []);
  const arrived = url => fetch(url, { cache: 'reload' }).then(response => response.ok, () => false);
  const pause = ms => new Promise(done => setTimeout(done, ms));
  const words = {
    es: ['Sigue cargando. Puede tardar un momento.', 'El visor no se ha podido cargar.', 'Volver a intentarlo'],
    fr: ['Chargement en cours. Cela peut prendre un instant.', 'La visionneuse n’a pas pu se charger.', 'Réessayer'],
    pt: ['Ainda carregando. Isso pode levar um momento.', 'O visualizador não pôde ser carregado.', 'Tentar novamente'],
    zh: ['仍在加载，请稍候。', '查看器无法加载。', '重试'],
    de: ['Wird noch geladen. Das kann einen Moment dauern.', 'Der Atlas konnte nicht geladen werden.', 'Erneut versuchen'],
    it: ['Caricamento ancora in corso. Potrebbe volerci un momento.', 'Impossibile caricare il visualizzatore.', 'Riprova'],
    ru: ['Загрузка продолжается. Подождите немного.', 'Не удалось загрузить атлас.', 'Повторить'],
    uk: ['Завантаження триває. Зачекайте трохи.', 'Не вдалося завантажити атлас.', 'Спробувати ще раз'],
  }[(new URLSearchParams(location.search).get('lang') ?? navigator.language).slice(0, 2)] ??
    ['Still loading. This can take a moment.', 'The viewer could not load.', 'Try again'];

  function say(text) {
    const box = starting();
    if (!box) return;
    const line = box.querySelector('p') ?? box.appendChild(document.createElement('p'));
    line.textContent = text;
    return box;
  }

  function giveUp() {
    const box = say(words[1]);
    if (!box || box.querySelector('button')) return;
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = words[2];
    button.addEventListener('click', () => {
      try { sessionStorage.removeItem(key); } catch { /* Reload anyway. */ }
      location.reload();
    });
    box.append(button);
  }

  async function recover() {
    if (working) return;
    working = true;
    let tries = 0;
    try {
      const saved = JSON.parse(sessionStorage.getItem(key));
      if (saved && Date.now() - saved.at < 60000) tries = saved.tries;
      sessionStorage.setItem(key, JSON.stringify({ tries, at: Date.now() }));
    } catch { /* Without storage, explain the problem instead of looping. */ tries = 9; }
    // Every file is there and the app still does not start.
    if (tries > 2) return giveUp();
    const have = new Set(), start = Date.now();
    while (Date.now() - start < 300000) {
      await pause(Date.now() - start < 12000 ? 700 : 4000);
      const named = await newestFiles();
      const missing = (named.length ? named : files(document)).filter(url => !have.has(url));
      await Promise.all(missing.map(async url => { if (await arrived(url)) have.add(url); }));
      if (missing.every(url => have.has(url))) {
        try {
          sessionStorage.setItem(key, JSON.stringify({ tries: tries + 1, at: Date.now() }));
        } catch {
          return giveUp();
        }
        return location.reload();
      }
      // Offer a button after 45 seconds, and keep looking.
      if (Date.now() - start > 45000) giveUp();
      else if (Date.now() - start > 2500) say(words[0]);
    }
  }

  // The app can start without its styles. Keep it out of sight until they arrive.
  let opening = true;
  document.addEventListener('DOMContentLoaded', () => { opening = false; });
  async function restyle(link) {
    const page = opening && document.documentElement;
    if (page) page.style.visibility = 'hidden';
    for (const wait of [300, 700, 1000, 1500, 2500, 4000, 6000]) {
      await pause(wait);
      if (!link.isConnected) break;
      if (!await arrived(link.href)) continue;
      const fresh = link.cloneNode();
      await new Promise(done => {
        fresh.onload = fresh.onerror = done;
        link.replaceWith(fresh);
      });
      break;
    }
    if (page) page.style.visibility = '';
  }

  // Loading errors do not bubble. The app handles its own later code files.
  window.addEventListener('error', event => {
    const el = event.target;
    if (el instanceof HTMLScriptElement && starting()) void recover();
    else if (el instanceof HTMLLinkElement && el.rel === 'stylesheet' && !el.dataset.retried) {
      el.dataset.retried = '';
      void restyle(el);
    }
  }, true);
})();
