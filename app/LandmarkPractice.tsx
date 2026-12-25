import { useCourseText } from './i18n/useCourseText';
import { useLanguage } from './i18n/LanguageProvider';
import { Picker } from './Picker';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ArrowRight, ChevronLeft, RotateCcw, User } from 'lucide-react';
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
  const reader = useRef<HTMLDivElement>(null);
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
    if (reader.current) reader.current.scrollTop = 0;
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
  return (
    <aside className="study reader panel drill" aria-label={t('Landmark practice')}>
      <header className="panel-head">
        <button className="back-link" onClick={() => change(null)}>
          <ChevronLeft /> {t('Back to step')}
        </button>
        {toggleContext && (
          <button
            className="drill-context"
            disabled={!ready}
            onClick={toggleContext}
            aria-label={t('Body outline')}
            aria-pressed={bodyContext}
            title={bodyContext ? t('Hide orientation outlines') : t('Show orientation outlines')}
          >
            <User size={16} />
            <span>{t('Outline')}</span>
          </button>
        )}
        <button className="back-link" disabled={!ready} onClick={reset}>
          <RotateCcw /> {t('Reset view')}
        </button>
      </header>
      <div className="reader-scroll" ref={reader}>
        <span className="category">
          {state.retryItems ? t('Retry') : t('Practice')}{items.length > 1 && index >= 0 && ' ' + t('{n} of {total}', { n: number, total: items.length })} · {t('Not scored')}
        </span>
        {sequenceSpansSteps && (
          <span className="drill-reference">
            {labTitle && (
              <>
                <span className="drill-reference-name" title={course(labTitle)}>
                  {course(labTitle)}
                </span>
                <span aria-hidden="true">·</span>
              </>
            )}
            <span>{t('Step')} {item.step}</span>
          </span>
        )}
        <h2 ref={heading} tabIndex={-1}>
          {course(item.prompt)}
        </h2>
        {!result && <p className="drill-how">{t('Select it on the 3D model, or choose its name below.')}</p>}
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
        <div id="drill-feedback" className="drill-feedback" role="status" ref={feedback} tabIndex={-1}>
          {result ? (
            <>
              <strong>
                {result === 'found' ? t('Correct') : t('Answer')} · {course(item.answer)}
              </strong>
              <p>{course(item.explanation)}</p>
            </>
          ) : pickedPart ? (
            <p>
              {t('You selected')} <strong>{anatomy(displayName(pickedPart.name)) ?? displayName(pickedPart.name)}</strong>. {t('Try again.')}
            </p>
          ) : null}
        </div>
      </div>
      <footer className="study-actions">
        {result ? (
          <>
            {!next && retryMissed && missedCount > 0 ? (
              <>
                <button className="primary" onClick={(event) => {
                  advanceFrom.current = event.currentTarget;
                  retryMissed();
                }}>
                  {t('Retry missed ({n})', { n: missedCount })} <ArrowRight />
                </button>
                <button className="quiet" onClick={() => change(null)}>{t('Return to step')}</button>
              </>
            ) : (
              <>
                <button className="primary" onClick={(event) => {
                  if (next) advanceFrom.current = event.currentTarget;
                  change(next ? { item: next } : null);
                }}>
                  {next ? t('Next landmark') : t('Return to step')} <ArrowRight />
                </button>
                <button className="quiet" onClick={(event) => {
                  advanceFrom.current = event.currentTarget;
                  setChoice('');
                  change({ item });
                }}>
                  {t('Try again')}
                </button>
              </>
            )}
          </>
        ) : (
          <button className="outline" disabled={!ready} onClick={() => change({ ...state, result: 'shown' })}>
            {t('Show answer')}
          </button>
        )}
      </footer>
    </aside>
  );
}
