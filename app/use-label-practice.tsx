import { useMemo, useRef, useState } from 'react';
import { Check, CornerDownLeft, Tag } from 'lucide-react';
import { useLanguage } from './translations/LanguageProvider';
import { useCourseText } from './translations/useCourseText';
import type { Label } from './StructureLabels';
import type { NameTask, Practical } from './practicals';
import { matchRecallAnswer, withoutShownSide } from './studio';

/** The note a guided step shows for this structure. A question about a plane or direction has none of its own. */
export function noteFor({ notes }: Practical, { name, at, ids, prompt }: NameTask) {
  return notes?.find((note) => note.name === name) ?? (prompt ? undefined
    : notes?.find((note) => note.ids.includes(at ?? ids[0])) ?? notes?.find((note) => note.ids.some((id) => ids.includes(id))));
}

function NameField({ check, focus }: { focus: boolean; check: (name: string) => void }) {
  const { t, namesReady } = useLanguage();
  const [text, setText] = useState('');
  const field = useRef<HTMLInputElement>(null);
  return (
    <form onSubmit={(event) => {
      event.preventDefault();
      if (!namesReady || !text.trim()) return;
      check(text);
      field.current?.select();
    }}>
      <input ref={field} autoFocus={focus} value={text} onChange={(event) => setText(event.target.value)} maxLength={80}
        placeholder={t('Structure name')} aria-label={t('Structure name')} style={{ width: `${Math.min(24, Math.max(13, text.length + 2))}ch` }}
        autoComplete="off" autoCorrect="off" autoCapitalize="none" spellCheck={false} enterKeyHint="done" />
      <button type="submit" disabled={!namesReady || !text.trim()} aria-label={t('Check')}><CornerDownLeft aria-hidden="true" /></button>
    </form>
  );
}

/** Placing names on the model, between the captions and the quiz. No practice answers are graded or stored. */
export function useLabelPractice(lesson: Practical | undefined, show: (task: NameTask) => void,
  partName: (id: string) => string | undefined) {
  const { t } = useLanguage();
  const { course } = useCourseText(Boolean(lesson?.names?.length));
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
