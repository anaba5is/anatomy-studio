const DEFAULT_ORIGIN = 'https://anatomystudio.org';
const DEFAULT_HEIGHT = '520px';
const DEFAULT_TITLE = 'Anatomy Studio 3D Viewer';
const SAFE_LENGTH_RE = /^\d+(?:\.\d+)?(?:px|vh|em|rem|%)$/;
const STRING_PARAMS = ['fma', 'uberon', 'concept', 'structure', 'region', 'practical', 'lang'];
const BOOLEAN_PARAMS = ['isolate', 'fade'];
const STYLE =
  ':host{display:block;width:100%}' +
  '.frame{width:100%;border:1px solid rgba(23,22,21,0.12);border-radius:8px;overflow:hidden;background:#f7f6f2;box-sizing:border-box}' +
  'iframe{display:block;width:100%;height:100%;border:0}';

function isTruthyFlag(value) {
  if (value === true || value === '') return true;
  if (value === false || value == null) return false;
  const v = String(value).trim().toLowerCase();
  return v !== '' && v !== '0' && v !== 'false' && v !== 'no';
}

export function sanitizeOrigin(value) {
  if (typeof value !== 'string') return DEFAULT_ORIGIN;
  const trimmed = value.trim();
  if (!trimmed) return DEFAULT_ORIGIN;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') return parsed.origin;
  } catch {
    // Fall back to default origin.
  }
  return DEFAULT_ORIGIN;
}

export function sanitizeHeight(value) {
  if (typeof value !== 'string') return DEFAULT_HEIGHT;
  const trimmed = value.trim();
  return SAFE_LENGTH_RE.test(trimmed) ? trimmed : DEFAULT_HEIGHT;
}

export function buildViewerUrl(attrs = {}) {
  const url = new URL('/embed.html', sanitizeOrigin(attrs?.origin));
  const body = typeof attrs?.body === 'string' ? attrs.body.trim().toLowerCase() : '';
  if (body === 'male' || body === 'female') url.searchParams.set('body', body);

  for (const key of STRING_PARAMS) {
    const raw = attrs?.[key];
    if (typeof raw === 'string' && raw.trim()) url.searchParams.set(key, raw.trim());
  }
  for (const key of BOOLEAN_PARAMS) {
    if (isTruthyFlag(attrs?.[key])) url.searchParams.set(key, '1');
  }
  return url.toString();
}

const BaseElement = typeof HTMLElement !== 'undefined' ? HTMLElement : class {};

export class AnatomyViewerElement extends BaseElement {
  static observedAttributes = [
    'body', 'fma', 'uberon', 'concept', 'structure', 'region', 'practical',
    'lang', 'isolate', 'fade', 'height', 'title', 'origin',
  ];

  #frame = null;
  #iframe = null;
  #src = '';

  connectedCallback() {
    if (!this.shadowRoot) {
      const shadow = this.attachShadow({ mode: 'open' });
      const style = document.createElement('style');
      style.textContent = STYLE;
      const frame = document.createElement('div');
      frame.className = 'frame';
      const iframe = document.createElement('iframe');
      iframe.loading = 'lazy';
      iframe.referrerPolicy = 'strict-origin-when-cross-origin';
      iframe.allowFullscreen = true;
      frame.append(iframe);
      shadow.append(style, frame);
      this.#frame = frame;
      this.#iframe = iframe;
    }
    this.#sync();
  }

  attributeChangedCallback(_name, oldValue, newValue) {
    if (oldValue !== newValue && this.#iframe) this.#sync();
  }

  #sync() {
    const attrs = {};
    for (const name of AnatomyViewerElement.observedAttributes) {
      if (this.hasAttribute(name)) attrs[name] = this.getAttribute(name);
    }
    this.#frame.style.height = sanitizeHeight(attrs.height);
    const title = typeof attrs.title === 'string' && attrs.title.trim() ? attrs.title.trim() : DEFAULT_TITLE;
    if (this.#iframe.title !== title) this.#iframe.title = title;
    const nextSrc = buildViewerUrl(attrs);
    if (this.#src !== nextSrc) {
      this.#src = nextSrc;
      this.#iframe.src = nextSrc;
    }
  }
}

if (typeof customElements !== 'undefined' && !customElements.get('anatomy-viewer')) {
  customElements.define('anatomy-viewer', AnatomyViewerElement);
}
