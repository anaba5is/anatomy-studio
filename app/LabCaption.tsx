import { useImperativeHandle, useLayoutEffect, useRef, useState, type ReactNode, type Ref } from 'react';
import { ChevronLeft, Ellipsis } from 'lucide-react';
import { Close } from './controls';
import { useLanguage } from './translations/LanguageProvider';
import { useCourseText } from './translations/useCourseText';
import type { PartNote } from './practicals';
import type { LessonSet } from './studio';
import { labPlace } from './lab-place';
import './lab-caption.css';

// These labs put the words on the model and keep one short caption below it.
export const captioned = (lesson?: LessonSet) => !!lesson?.steps.length && lesson.steps.every((s) => s.beats?.length);

/** The undergraduate labs write their captions by hand, in English only for now. */
export const handwritten = (lesson?: LessonSet) => captioned(lesson) && !lesson!.steps[0].sizes;

/** One stretch of the lab. `filled` runs from 0 to 1. */
export type Stretch = { name: string; filled: number; now: boolean; go: () => void; peek: (on: boolean) => void };
export type Mark = 'now' | 'todo' | 'correct' | 'incorrect' | 'skipped';

function reserveHeight(bar: HTMLElement, studio: HTMLElement) {
  const height = bar.offsetHeight + 'px';
  if (studio.style.getPropertyValue('--reading-height') !== height) studio.style.setProperty('--reading-height', height);
}

export function LabCaption({ label, title, lab, path, keys, marks, place, note, more, chip, back, next, children, onLibrary, onClose, panel }: {
  panel?: Ref<HTMLElement>;
  label: string;
  title: string;
  /** The saved id of the lab on screen, to show its number and block. */
  lab?: string;
  path?: Stretch[];
  /** Show that the Left and Right keys work the arrows. */
  keys?: boolean;
  marks?: Mark[];
  place: string;
  note?: PartNote;
  more?: ReactNode;
  /** A view control that sits just above the bar. */
  chip?: ReactNode;
  back?: ReactNode;
  next: ReactNode;
  children: ReactNode;
  onLibrary: () => void;
  onClose: () => void;
}) {
  const { t, locale } = useLanguage();
  const { course } = useCourseText();
  const where = lab ? labPlace(lab) : undefined;
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const studio = toggle.current?.closest<HTMLElement>('.studio');
    if (!open || !studio) return;
    const outside = (e: Event) => {
      if (e.target instanceof Node && !toggle.current?.contains(e.target) && !menu.current?.contains(e.target)) setOpen(false);
    };
    studio.addEventListener('pointerdown', outside, true);
    studio.addEventListener('focusin', outside);
    return () => {
      studio.removeEventListener('pointerdown', outside, true);
      studio.removeEventListener('focusin', outside);
    };
  }, [open]);
  const shelf = useRef<HTMLElement>(null);
  useImperativeHandle(panel, () => shelf.current!);
  const reading = !!path;
  // Label practice supplies a Back action and progress marks. Graded quizzes do not.
  const practice = !reading && !!back && !!marks;
  useLayoutEffect(() => {
    const bar = shelf.current;
    const studio = bar?.closest<HTMLElement>('.studio');
    if (!bar || !studio) return;
    // React content changes are measured before paint, including the initial frame.
    reserveHeight(bar, studio);
  });
  useLayoutEffect(() => {
    const bar = shelf.current;
    const studio = bar?.closest<HTMLElement>('.studio');
    if (!bar || !studio) return;
    // Font and viewport changes can resize the shelf outside a React commit.
    // Never resize the observed aperture inside the browser's observer delivery.
    let frame = 0;
    const observer = new ResizeObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => reserveHeight(bar, studio));
    });
    observer.observe(bar, { box: 'border-box' });
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      studio.style.removeProperty('--reading-height');
    };
  }, []);
  const facts = note?.facts.map(([term, value]) => (
    <div key={term}><dt>{course(term)}</dt><dd>{course(value)}</dd></div>
  ));
  return (
    <>
      <div className="caption-head float" onKeyDown={(e) => {
        if (!open || e.defaultPrevented) return;
        // Keep vertical scrolling inside More instead of rotating the model.
        if ((e.key === 'ArrowUp' || e.key === 'ArrowDown') && menu.current?.contains(e.target as Node)) e.stopPropagation();
        // Let links and the Sources disclosure handle their own activation.
        if (e.key === 'Enter' || e.key === ' ') e.stopPropagation();
        if (e.key === 'Escape') {
          e.preventDefault();
          setOpen(false);
          toggle.current?.focus();
        }
      }}>
        <button className="caption-course" onClick={onLibrary}>
          <ChevronLeft />
          <span>
            {title}
            {where && <small>{t('Lab')} {where.number}<em> · {course(where.block)}</em></small>}
          </span>
        </button>
        {more && (
          <button ref={toggle} className="caption-icon" aria-expanded={open} aria-controls={open ? 'caption-more' : undefined} aria-label={t('More')} title={t('More')}
            onClick={(e) => { e.currentTarget.focus(); setOpen(!open); }}>
            <Ellipsis />
          </button>
        )}
        {open && more && <div ref={menu} tabIndex={-1} className="caption-more" id="caption-more">{more}</div>}
        <Close onClick={onClose} />
      </div>
      {note && (
        <div className="lab-note" lang={locale}>
          <h3>{course(note.name)}</h3>
          <dl>{facts}</dl>
        </div>
      )}
      <aside ref={shelf} tabIndex={-1} data-reading={reading || undefined} data-practice={practice || undefined} data-quiz={(!reading && !practice) || undefined} className="lab-caption float" aria-label={label} dir="ltr" lang={locale}>
        {chip && <div className="caption-chip">{chip}</div>}
        {back}
        <div className="caption-body">
          {children}
          {note && <dl className="caption-facts">{facts}</dl>}
        </div>
        <div className="caption-next">{next}</div>
        {path ? (
          <nav className="caption-path" aria-label={t('Steps')}>
            {path.map((s) => (
              <button key={s.name} aria-current={s.now ? 'step' : undefined} onClick={s.go}
                onPointerEnter={() => s.peek(true)} onPointerLeave={() => s.peek(false)}>
                <i><b style={{ width: `${Math.round(s.filled * 100)}%` }} /></i>
                <span>{s.name}</span>
              </button>
            ))}
            {keys && <span className="caption-keys" aria-hidden="true"><kbd>←</kbd><kbd>→</kbd></span>}
            <span className="sr-only" aria-live="polite">{place}</span>
          </nav>
        ) : practice ? null : (
          <div className="caption-path is-quiz">
            {/* A quiz across the whole course has too many questions for separate marks. */}
            {marks && marks.length > 12 ? <span>{place}</span> : <>
              {marks?.map((mark, i) => <i key={i} className={mark} />)}
              <span className="sr-only">{place}</span>
            </>}
          </div>
        )}
      </aside>
    </>
  );
}
