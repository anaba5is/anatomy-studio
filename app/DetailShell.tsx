import { lazy, Suspense, useEffect, useRef, useState, type ComponentProps, type ReactNode } from 'react';
import { Bookmark, BookmarkCheck, ChevronLeft, ChevronRight, Ellipsis } from 'lucide-react';
import { useLanguage } from './translations/LanguageProvider';
import { Close, IconButton, SystemGlyph } from './controls';
import { systemName, type Atlas } from './anatomy';
import { displayName } from './discovery';
import { loadAgain } from './load-again';

const Reading = lazy(() => loadAgain(() => import('./Details')));
type Props = Omit<ComponentProps<typeof Reading>, 'more' | 'moreButton' | 'closeTools' | 'setMore' | 'onTools'> & {
  partLookup: ReadonlyMap<string, Atlas['parts'][number]>;
  onClose: () => void;
  canGoBack?: boolean;
  canGoForward?: boolean;
  onBack?: () => void;
  onForward?: () => void;
  actions: ReactNode;
  pinned: boolean;
  pin: () => void;
};

export default function DetailShell({
  partLookup,
  onClose,
  canGoBack,
  canGoForward,
  onBack,
  onForward,
  actions,
  pinned,
  pin,
  ...reading
}: Props) {
  const { concept, scene } = reading;
  const { t, label: ui, anatomy, locale } = useLanguage();
  const [expanded, setExpanded] = useState(false);
  const [tools, setTools] = useState<HTMLDivElement | null>(null);
  const [more, setMore] = useState(false);
  const moreButton = useRef<HTMLDivElement>(null);
  const dragStart = useRef<number | null>(null);
  const swiped = useRef(false);
  useEffect(() => { setMore(false); }, [concept]);
  useEffect(() => {
    if (!more) return;
    const outside = (event: PointerEvent) => {
      if (event.target instanceof Element && !event.target.closest('.detail-tools, .detail-more')) setMore(false);
    };
    document.addEventListener('pointerdown', outside, true);
    return () => document.removeEventListener('pointerdown', outside, true);
  }, [more]);
  const closeTools = () => {
    setMore(false);
    moreButton.current?.querySelector('button')?.focus({ preventScroll: true });
  };
  const closeInspector = () => {
    onClose();
    requestAnimationFrame(() => {
      if (document.activeElement !== document.body) return;
      const target = document.querySelector<HTMLButtonElement>('.open-search:not(:disabled)') ??
        document.querySelector<HTMLButtonElement>('.open-layers, .brand');
      target?.focus();
    });
  };
  const first = partLookup.get(concept.elements[0]);
  if (!first) return null;
  const singleSystem = concept.elements.length === 1 ||
    concept.elements.every(id => partLookup.get(id)?.system === first.system);
  const english = displayName(concept.name);
  const translated = anatomy(english) ?? (locale !== 'en' && ui(english) !== english ? ui(english) : undefined);

  return (
    <aside className="details panel reader" data-expanded={expanded} aria-label={t('Selected structure')} onKeyDown={(event) => {
      if (event.key !== 'Escape' || event.defaultPrevented ||
          event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement ||
          event.target instanceof HTMLSelectElement) return;
      event.preventDefault();
      event.stopPropagation();
      if (more && event.target instanceof Element && event.target.closest('.detail-tools, .detail-more')) {
        closeTools();
        return;
      }
      closeInspector();
    }}>
      <button
        type="button"
        className="detail-grip"
        aria-label={expanded ? t('Collapse details') : t('Expand details')}
        aria-expanded={expanded}
        onPointerDown={(event) => {
          if (!event.isPrimary || event.button !== 0) return;
          event.currentTarget.setPointerCapture(event.pointerId);
          dragStart.current = event.clientY;
          swiped.current = false;
        }}
        onPointerUp={(event) => {
          if (!event.isPrimary || dragStart.current === null) return;
          const distance = dragStart.current - event.clientY;
          dragStart.current = null;
          if (Math.abs(distance) < 18) return;
          swiped.current = true;
          setExpanded(distance > 0);
        }}
        onPointerCancel={() => { dragStart.current = null; }}
        onClick={(event) => {
          if (!swiped.current || event.detail === 0) setExpanded((open) => !open);
          swiped.current = false;
        }}
      />
      <div className="panel-head">
        <span className="detail-type">
          <SystemGlyph id={first.system} />
          {scene.isolate ? <strong role="status">{t('Shown alone')} · </strong> : scene.ghost ? <strong role="status">{t('Rest faded')} · </strong> : null}
          {singleSystem ? ui(systemName(first.system)) : t('Anatomy')}
        </span>
        {(canGoBack || canGoForward) && (
          <>
            <IconButton title={t('Previous structure (Alt+←)')} disabled={!canGoBack} onClick={() => onBack?.()}>
              <ChevronLeft />
            </IconButton>
            <IconButton title={t('Next structure (Alt+→)')} disabled={!canGoForward} onClick={() => onForward?.()}>
              <ChevronRight />
            </IconButton>
          </>
        )}
        <IconButton title={pinned ? t('Remove bookmark') : t('Save structure')} onClick={pin} active={pinned}>
          {pinned ? <BookmarkCheck /> : <Bookmark />}
        </IconButton>
        <div className="detail-more" ref={moreButton}>
          <button type="button" className="icon-button" title={t('More tools')} aria-label={t('More tools')}
            disabled={!tools} aria-expanded={more} aria-controls="detail-tools" onClick={() => setMore(!more)}>
            <Ellipsis />
          </button>
        </div>
        <Close label={t('Clear selection')} onClick={closeInspector} />
      </div>
      <Suspense fallback={
        <div className="reader-scroll">
          <div className="structure-heading" role="status">
            <h2 lang={translated ? undefined : 'en'}>{translated ?? english}</h2>
          </div>
        </div>
      }>
        <Reading {...reading} more={more} setMore={setMore} moreButton={moreButton}
          closeTools={closeTools} onTools={setTools} />
      </Suspense>
      {actions}
    </aside>
  );
}
