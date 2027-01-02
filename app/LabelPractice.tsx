import { useEffect, useRef, type PointerEvent } from 'react';
import { ArrowLeft, ArrowRight, GripVertical, Keyboard, Tag } from 'lucide-react';
import { LabCaption, type Mark } from './LabCaption';
import { useLanguage } from './translations/LanguageProvider';
import { useCourseText } from './translations/useCourseText';
import { choiceOrder } from './choice-order';
import { noteFor, useLabelPractice } from './use-label-practice';

export { noteFor, useLabelPractice };

const lift = 44;
export function LabelPractice({ practice, lab, title, ready, quiz, back, onLibrary, onClose }: {
  practice: ReturnType<typeof useLabelPractice>;
  lab: string;
  title: string;
  ready: boolean;
  quiz: () => void;
  back: () => void;
  onLibrary: () => void;
  onClose: () => void;
}) {
  const { t } = useLanguage();
  const { course } = useCourseText();
  const { task, at, done, missed, picked, typing } = practice;
  const tasks = practice.tasks ?? [];
  const last = at === tasks.length - 1;
  const panel = useRef<HTMLElement>(null);
  // The pressed button or field is gone after each answer. Stay by the names, not at the top of the page.
  useEffect(() => {
    if (document.activeElement === document.body) panel.current?.focus({ preventScroll: true });
  }, [at, done]);
  const drag = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  // One mixed order for the whole round, unrelated to the order of the questions.
  const names = choiceOrder(tasks.map((item) => item.name), title).map((n) => tasks[n]);
  const over = (event: PointerEvent, name: HTMLElement) => {
    const slot = document.querySelector('.lab-label.is-slot')?.getBoundingClientRect();
    if (!slot) return false;
    const tile = name.getBoundingClientRect();
    const near = (x: number, y: number) => x > slot.left - 20 && x < slot.right + 20 && y > slot.top - 20 && y < slot.bottom + 20;
    return near(event.clientX, event.clientY) || near(tile.x + tile.width / 2, tile.y + tile.height / 2);
  };
  const release = (event: PointerEvent<HTMLButtonElement>) => {
    event.currentTarget.style.transform = '';
    event.currentTarget.classList.remove('is-moving');
    document.querySelector('.lab-label.is-slot')?.classList.remove('is-over');
  };
  const place = t('{n} of {total}', { n: (at ?? 0) + 1, total: tasks.length });
  return (
    <LabCaption
      panel={panel}
      title={course(title)}
      lab={lab}
      label={t('Practice the names')}
      place={place}
      note={practice.note}
      marks={tasks.map((_, i): Mark => (i < (at ?? 0) || (i === at && done) ? 'correct' : i === at ? 'now' : 'todo'))}
      more={<button type="button" onClick={quiz}>{t('Skip to quiz')}</button>}
      onLibrary={onLibrary}
      onClose={onClose}
      back={<button className="caption-arrow" aria-label={t('Previous step')} onClick={() => (at ? practice.open(at - 1) : back())}><ArrowLeft /></button>}
      next={done
        ? last
          ? <button key="quiz" className="primary" onClick={quiz}>{t('Start the quiz')}</button>
          : <button key="next" className="primary caption-arrow" aria-label={t('Next')} onClick={() => practice.open((at ?? 0) + 1)}><ArrowRight /></button>
        : <>
            <button key="type" className="name-mode" disabled={!ready} onClick={() => practice.type(!typing)}>
              {typing ? <Tag aria-hidden="true" /> : <Keyboard aria-hidden="true" />}{typing ? t('Use the names') : t('Type it')}
            </button>
            <button key="skip" className="name-mode" disabled={!ready} onClick={() => (last ? quiz() : practice.open((at ?? 0) + 1))}>{t('Skip')}</button>
          </>}
    >
      <div className={`caption-text${missed && !done ? ' is-missed' : ''}`}>
        <span aria-live="polite">
          {done ? course(task!.fact) : missed ? t('Not that one.') + ' ' + course(task!.hint) : practice.prompt}
        </span>{' '}
        <span className="practice-count" role="status">{place}</span>
      </div>
      {!done && !typing && (
        <div className="name-tiles">
          {names.map(({ name }) => (
            <button key={name} type="button" disabled={!ready} aria-pressed={picked === name}
              onClick={(event) => {
                // A touch drag may emit no click. Never consume the next keyboard activation.
                if (event.detail === 0 || !drag.current?.moved) practice.pick(picked === name ? '' : name);
                drag.current = null;
              }}
              onPointerDown={(event) => {
                if (!event.isPrimary || event.button !== 0) return;
                drag.current = { x: event.clientX, y: event.clientY, moved: false };
                event.currentTarget.setPointerCapture(event.pointerId);
              }}
              onPointerMove={(event) => {
                const start = drag.current;
                if (!start || !event.currentTarget.hasPointerCapture(event.pointerId)) return;
                const x = event.clientX - start.x, y = event.clientY - start.y;
                if (!start.moved && Math.hypot(x, y) < 6) return;
                start.moved = true;
                event.currentTarget.classList.add('is-moving');
                // A fingertip would hide the name, so carry it above the touch.
                event.currentTarget.style.transform = `translate(${x}px, ${y - (event.pointerType === 'mouse' ? 0 : lift)}px)`;
                document.querySelector('.lab-label.is-slot')?.classList.toggle('is-over', over(event, event.currentTarget));
              }}
              onPointerCancel={(event) => { release(event); drag.current = null; }}
              onPointerUp={(event) => {
                if (!drag.current?.moved) return;
                const hit = over(event, event.currentTarget);
                release(event);
                if (hit) practice.check(name);
              }}>
              <GripVertical aria-hidden="true" /><span>{course(name)}</span>
            </button>
          ))}
        </div>
      )}
    </LabCaption>
  );
}
