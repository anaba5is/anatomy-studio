// Start the matching Explore catalogue alongside the application bundle.
// Lessons and other entry points choose their own smaller resources.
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
  if (['course', 'practical', 'compare', 'model'].some(key => params.has(key))) return;
  const female = (params.get('body') ?? savedBody) === 'female';
  const link = document.createElement('link');
  link.rel = 'preload';
  link.as = 'fetch';
  link.crossOrigin = 'anonymous';
  link.href = female ? './models/atlas-female.json' : './models/atlas.json';
  document.head.append(link);
})();
