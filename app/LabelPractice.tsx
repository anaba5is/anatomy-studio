import { useEffect, useMemo, useRef, useState, type PointerEvent } from 'react';
import { ArrowLeft, ArrowRight, Check, CornerDownLeft, GripVertical, Keyboard, Tag } from 'lucide-react';
import { LabCaption, type Mark } from './LabCaption';
import { useLanguage } from './translations/LanguageProvider';
import { useCourseText } from './translations/useCourseText';
import type { Label } from './StructureLabels';
import type { NameTask, Practical } from './practicals';
import { choiceOrder } from './choice-order';
import { matchRecallAnswer, withoutShownSide } from './studio';
import './label-practice.css';

/** The note a guided step shows for this structure. A question about a plane or direction has none of its own. */
export function noteFor({ notes }: Practical, { name, at, ids, prompt }: NameTask) {
  return notes?.find((note) => note.name === name) ?? (prompt ? undefined
    : notes?.find((note) => note.ids.includes(at ?? ids[0])) ?? notes?.find((note) => note.ids.some((id) => ids.includes(id))));
}

/** Placing names on the model, between the captions and the quiz. No practice answers are graded or stored. */
export function useLabelPractice(lesson: Practical | undefined, show: (task: NameTask) => void,
  partName: (id: string) => string | undefined) {
  const { t } = useLanguage();
  const { course } = useCourseText();
  const tasks = lesson?.names;
  const [at, setAt] = useState<number | null>(null);
  const [picked, setPicked] = useState('');
  const [typing, setTyping] = useState<boolean | 'restored'>(false);
  const [missed, setMissed] = useState(false);
  const [done, setDone] = useState(false);
  const task = at == null ? undefined : tasks?.[at];
  const open = (n: number, restoreTyping = false) => {
    setTyping(previous => restoreTyping ? 'restored' : !!previous);
    setAt(n);
    setPicked('');
    setMissed(false);
    setDone(false);
    if (tasks) show(tasks[n]);
  };
  const check = (name: string) => {
    if (!task || done) return;
    const right = matchRecallAnswer(name, task.name, task.aliases) ||
      matchRecallAnswer(withoutShownSide(name, task.name, task.ids.map(partName)), task.name, task.aliases);
    setDone(right);
    setMissed(!right);
    setPicked('');
  };
  const label = useMemo((): Label | undefined => task && {
    id: task.at ?? task.ids[0],
    name: '',
    target: done,
    slot: done
      ? <strong><Check aria-hidden="true" />{course(task.name)}</strong>
      : typing
        ? <NameField key={task.name} check={check} focus={typing !== 'restored'} />
        : <button type="button" className={picked ? 'is-ready' : ''} onClick={() => (picked ? check(picked) : setTyping(true))}>
            <Tag aria-hidden="true" />{picked ? t('Place it here') : t('Drop a name here')}
          </button>,
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [task, done, typing, picked, t]);
  return {
    prompt: task?.prompt ? course(task.prompt) : t(lesson?.id === 'ug-rotator-cuff' ? 'Name the muscle.' : 'Name the highlighted structure.'),
    tasks,
    task,
    // The lab's notes on the structure, only once its name is in place.
    note: done && task ? noteFor(lesson!, task) : undefined,
    at,
    done,
    missed,
    picked,
    typing: !!typing,
    label,
    open,
    check,
    pick: setPicked,
    type: (on: boolean) => { setTyping(on); setPicked(''); setMissed(false); },
    stop: () => { setAt(null); setTyping(false); },
    // A tap on the model places the picked name.
    tap: (id: string) => {
      if (!picked || !task) return;
      if (task.at || task.ids.includes(id)) check(picked);
      else setMissed(true);
    },
  };
}

function NameField({ check, focus }: { focus: boolean; check: (name: string) => void }) {
  const { t } = useLanguage();
  const [text, setText] = useState('');
  const field = useRef<HTMLInputElement>(null);
  return (
    <form onSubmit={(event) => {
      event.preventDefault();
      if (!text.trim()) return;
      check(text);
      field.current?.select();
    }}>
      <input ref={field} autoFocus={focus} value={text} onChange={(event) => setText(event.target.value)} maxLength={80}
        placeholder={t('Structure name')} aria-label={t('Structure name')} style={{ width: `${Math.min(24, Math.max(13, text.length + 2))}ch` }}
        autoComplete="off" autoCorrect="off" autoCapitalize="none" spellCheck={false} enterKeyHint="done" />
      <button type="submit" disabled={!text.trim()} aria-label={t('Check')}><CornerDownLeft aria-hidden="true" /></button>
    </form>
  );
}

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
