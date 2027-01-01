import { useCourseText } from './translations/useCourseText';
import { useLanguage } from './translations/LanguageProvider';
import { Picker } from './Picker';
import { LabCaption } from './LabCaption';
import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent } from 'react';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { displayName } from './discovery';
import { orderedLabs } from './curriculum';
import type { Part } from './anatomy';
import type { LandmarkDrill } from './landmark-drills';
import type { DrillState } from './drill-state';
import './landmark-practice.css';

type Props = {
  state: DrillState & { retryItems?: LandmarkDrill[] };
  items: LandmarkDrill[];
  parts: Map<string, Part>;
  visible: string[];
  ready: boolean;
  bodyContext: boolean;
  toggleContext?: () => void;
  change: (next: DrillState | null) => void;
  pick: (id: string) => void;
  reset: () => void;
  missedCount?: number;
  retryMissed?: () => void;
};

export function LandmarkPractice({
  state,
  items,
  parts,
  visible,
  ready,
  bodyContext,
  toggleContext,
  change,
  pick,
  reset,
  missedCount = 0,
  retryMissed,
}: Props) {
  const { t, locale, anatomy } = useLanguage();
  const { course } = useCourseText();
  const { item, picked, result } = state;
  const index = items.findIndex(
    (entry) => entry.labId === item.labId && entry.step === item.step && entry.prompt === item.prompt,
  );
  const number = index + 1;
  const next = index < 0 ? undefined : items[index + 1];
  const sequenceSpansSteps = items.some((entry) => entry.labId !== item.labId || entry.step !== item.step);
  const labTitle = sequenceSpansSteps ? orderedLabs.find((lab) => lab.id === item.labId)?.title : undefined;
  const heading = useRef<HTMLHeadingElement>(null);
  const feedback = useRef<HTMLDivElement>(null);
  const advanceFrom = useRef<HTMLElement | null>(null);
  const [choice, setChoice] = useState('');
  useLayoutEffect(() => {
    if (result) return;
    const source = advanceFrom.current;
    advanceFrom.current = null;
    // React may reuse the activated Next button as Show answer. Move focus
    // before the next key event, but do not override a deliberate focus move.
    if (source && document.activeElement === source) heading.current?.focus({ preventScroll: true });
  }, [item, result]);
  useEffect(() => {
    if (result) return;
    setChoice('');
    // The course dialog releases focus as it closes. Wait for that handoff
    // without taking focus back from a control the learner has reached.
    const frame = requestAnimationFrame(() => {
      if (document.activeElement === document.body || !document.activeElement?.isConnected)
        heading.current?.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(frame);
  }, [item, result]);
  useEffect(() => {
    if (result) feedback.current?.focus();
  }, [result]);

  const labels = new Map<string, string[]>();
  for (const id of visible) {
    const part = parts.get(id);
    if (!part || id === 'FJ2810' || id === 'HRAF0003') continue;
    const label = displayName(part.name, 'en');
    labels.set(label, [...(labels.get(label) ?? []), id]);
  }
  const pickedPart = picked && parts.get(picked);
  const place = items.length > 1 && index >= 0 ? t('{n} of {total}', { n: number, total: items.length }) : '';
  const advance = (go: () => void) => (event: MouseEvent<HTMLElement>) => {
    advanceFrom.current = event.currentTarget;
    go();
  };
  const onward = () => change(next ? { item: next } : null);
  return (
    <LabCaption
      label={t('Landmark practice')}
      title={t('Back to step')}
      place={place}
      onLibrary={() => change(null)}
      onClose={() => change(null)}
      more={
        <>
          {labTitle && <p><b>{course(labTitle)}</b>{t('Step')} {item.step}</p>}
          <button disabled={!ready} onClick={reset}>{t('Reset view')}</button>
          {toggleContext && (
            <button aria-pressed={bodyContext} disabled={!ready} onClick={toggleContext}>
              {bodyContext ? t('Hide orientation outlines') : t('Show orientation outlines')}
            </button>
          )}
        </>
      }
      next={result ? (
        !next && retryMissed && missedCount > 0 ? (
          <>
            <button className="name-mode" onClick={() => change(null)}>{t('Return to step')}</button>
            <button className="primary" onClick={advance(retryMissed)}>{t('Retry missed ({n})', { n: missedCount })}</button>
          </>
        ) : (
          <>
            <button className="name-mode" onClick={advance(() => { setChoice(''); change({ item }); })}>{t('Try again')}</button>
            {next
              ? <button className="primary caption-arrow" aria-label={t('Next landmark')} onClick={advance(onward)}><ArrowRight /></button>
              : <button className="primary" onClick={onward}>{t('Return to step')}</button>}
          </>
        )
      ) : (
        <>
          <button className="name-mode" disabled={!ready} onClick={onward}>{t('Skip')}</button>
          <button className="name-mode" disabled={!ready} onClick={() => change({ ...state, result: 'shown' })}>{t('Show answer')}</button>
        </>
      )}
    >
      {!result && <h2 ref={heading} tabIndex={-1}>{course(item.prompt)}</h2>}
      {!result && (
        <p className="caption-hint">
          {[state.retryItems ? t('Retry') : t('Practice'), place, t('Not scored')].filter(Boolean).join(' · ')}
        </p>
      )}
      <div id="drill-feedback" className="drill-feedback" role="status" ref={feedback} tabIndex={-1}>
        {result ? (
          <>
            <p className={`caption-verdict ${result === 'found' ? 'correct' : ''}`}>
              {result === 'found' && <CheckCircle2 />}{result === 'found' ? t('Correct') : t('Answer')} · {course(item.answer)}
            </p>
            <p className="caption-text">{course(item.explanation)}</p>
          </>
        ) : pickedPart ? (
          <p className="caption-hint">
            {t('You selected')} <b>{anatomy(displayName(pickedPart.name)) ?? displayName(pickedPart.name)}</b>. {t('Try again.')}
          </p>
        ) : null}
      </div>
      {!result && (
        <form
          className="drill-picker"
          onSubmit={(event) => {
            event.preventDefault();
            const ids = labels.get(choice);
            if (ready && ids) pick(ids.find((id) => item.ids.includes(id)) ?? ids[0]);
          }}
        >
          <Picker
            label={t('Structure in this view')}
            describedBy="drill-feedback"
            value={choice}
            disabled={!ready}
            onEscape={() => change(null)}
            onChange={setChoice}
            options={[
              { value: '', label: t('Choose a structure') },
              ...[...labels.keys()].map(value => ({ value, label: anatomy(value) ?? value }))
                .sort((a, b) => a.label.localeCompare(b.label, locale)),
            ]}
          />
          <button className="outline" disabled={!ready || !choice}>
            {t('Check')}
          </button>
        </form>
      )}
    </LabCaption>
  );
}
