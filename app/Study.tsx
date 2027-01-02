import { useReferenceText } from './translations/useReferenceText';
import { useCourseText } from './translations/useCourseText';
import { useLanguage } from './translations/LanguageProvider';
import './course.css';
import { LandmarkPractice } from './LandmarkPractice';
import { advancePractice, practiceItems, practiceSession, practiceState, retryPractice } from './practice-round';
import type { DrillState } from './drill-state';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  Download,
  MinusCircle,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import type { Atlas, Part } from './anatomy';
import type { Practical, PartNote } from './practicals';
import { captionOf } from './captions';
import { choiceOrder } from './choice-order';
import { LabCaption, type Mark, type Stretch } from './LabCaption';
import { chapterFor, labsFor, levelOf, reviewIndex } from './curriculum';
import { MAX_ANSWER, readQuiz } from './quiz-resume';
import { buildAnkiTsv, buildStructureUrl, downloadAnkiTsv } from './anki-export';
import { buildInaccuracyUrl } from './report-issue';
import { begin, sourceLesson, mixedSet, recallNeedsSide, recallPrompt, reviewDemonstration, type Session } from './studio';

// The saved id and shared link keep their old names. Learners see one term.
const lessonTitle = (lesson: Practical) =>
  lesson.id === 'mixed' ? 'Course quiz' : lesson.id === 'spotter' ? 'Saved structures quiz' : lesson.id === 'missed-review' ? 'Missed questions' : lesson.title;

function Sources({ lesson }: { lesson: Practical }) {
  const { t, label, locale } = useLanguage();
  return (
    <details className="sources">
      <summary>
        {t(locale !== 'en' ? 'Sources in English' : 'Sources')} <ChevronDown />
      </summary>
      {lesson.sources.map((s) => (
        <a target="_blank" rel="noopener noreferrer" key={s.url} title={locale !== 'en' ? s.title : undefined} href={s.url}>
          {label(s.title)}
        </a>
      ))}
    </details>
  );
}

export function Study({
  run,
  drill,
  changeDrill,
  pickDrill,
  transition,
  answer,
  skip,
  onClose,
  onLibrary,
  maleOnly,
  beat,
  onBeat,
  onCaptionNext,
  note,
  onPeek,
  onNames,
  onReview,
  onShowResult,
  atlas,
  onResetView,
  onWidenView,
  labMove,
  onToggleLabMove,
  bodyContext,
  onToggleBodyContext,
  ready,
  recallMode,
  onRecallMode,
  answerRecall,
}: {
  run: Session;
  drill: DrillState | null;
  changeDrill: (state: DrillState | null, session?: Session) => void;
  pickDrill: (id: string) => void;
  transition: (s: Session, typed?: boolean) => void;
  answer: (index: number) => void;
  skip: () => void;
  onClose: () => void;
  onLibrary: (target?: string) => void;
  maleOnly: boolean;
  beat: number;
  onBeat: (beat: number, step?: number) => void;
  onCaptionNext?: () => void;
  note?: PartNote;
  onPeek: (ids: string[] | null) => void;
  onNames?: () => void;
  onReview: (index?: number) => void;
  /** Show the part behind one result, or none. The lab step covers answers that are not parts. */
  onShowResult: (question: number | null, step?: number) => void;
  atlas: Atlas | null;
  onResetView: () => void;
  onWidenView?: () => void;
  labMove?: boolean;
  onToggleLabMove?: () => void;
  bodyContext: boolean;
  onToggleBodyContext?: () => void;
  ready: boolean;
  recallMode: boolean;
  onRecallMode: (value: boolean) => void;
  answerRecall: (typed: string) => void;
}) {
  const { t, label: ui, locale, anatomy, namesReady } = useLanguage();
  const { course, retryLabel } = useCourseText();
  const { lesson, phase, index, order, attempts } = run;
  const referenced = sourceLesson(run);
  const onRoute = levelOf(referenced.id) === 'undergraduate';
  const path = labsFor(onRoute ? 'undergraduate' : 'preclinical', maleOnly);
  const block = chapterFor(referenced.id);
  const nextUnit = !lesson.steps.length || lesson.modules ? undefined : path[path.indexOf(lesson) + 1];
  const nextBlock = chapterFor(nextUnit?.id);
  const newBlock = nextBlock?.id !== block?.id;
  const result = useRef<HTMLDivElement>(null);
  const recallInputRef = useRef<HTMLInputElement>(null);
  const questionHeading = useRef<HTMLHeadingElement>(null);
  const [recallInput, setRecallInput] = useState('');
  const isLearn = phase === 'learn',
    isResult = phase === 'results';
  const step = lesson.steps[index];
  const q = lesson.questions[order[index]];
  const count = isLearn ? lesson.steps.length : order.length;
  const last = index === count - 1;
  const response = attempts[index];
  const submitted = (attempt: Session['attempts'][number]) => attempt.typed ? attempt.label : course(attempt.label);
  const questionIndex = lesson.modules ? referenced.questions.indexOf(q) : order[index];
  const [reviewing, setReviewing] = useState(false);
  const [shown, setShown] = useState<number | null>(null);
  useEffect(() => setShown(null), [lesson, phase, order]);
  const taughtAt = isLearn || isResult ? 0 : reviewIndex(referenced, questionIndex);
  const reviewStep = response && referenced.steps[taughtAt] ? reviewDemonstration(referenced.steps[taughtAt], q) : undefined;
  // Links and lab steps can open a fresh quiz while an earlier one is unfinished.
  const earlier = useMemo(
    () => (phase === 'quiz' && !attempts.length ? readQuiz(lesson) : null),
    [phase, attempts.length, lesson],
  );
  const missed = order.filter((_, i) => !attempts[i]?.ok);
  const skipped = attempts.filter((a) => a.skipped).length;

  const partMap = useMemo(() => {
    const map = new Map<string, Part>();
    if (atlas) {
      for (const p of atlas.parts) map.set(p.id, p);
    }
    return map;
  }, [atlas]);

  const savedQuiz = lesson.id === 'spotter';
  const refText = useReferenceText(savedQuiz && (!!response || isResult));
  const answerText = (answer: string) => savedQuiz ? anatomy(answer) ?? ui(answer) : course(answer);
  const questionText = (item: typeof q) => savedQuiz
    ? t('Identify the {name}.', { name: answerText(item.answer) })
    : course(item.prompt);
  const explanationText = savedQuiz ? refText : course;
  useEffect(() => {
    setReviewing(false);
    setRecallInput('');
  }, [lesson, phase, index]);

  // A footer button can be reused as Show answer when the phase changes.
  // Move keyboard focus to the prompt before another key can activate it.
  useLayoutEffect(() => {
    if (phase === 'learn' || (phase === 'quiz' && response)) return;
    const current = document.activeElement;
    if (current === document.body || current?.closest('.caption-next'))
      questionHeading.current?.focus({ preventScroll: true });
  }, [lesson, phase, index, response]);

  // Starting from Course returns focus to the Course tab, where Enter would open Course again.
  // Move it to the lab, unless the learner has already gone elsewhere.
  const panel = useRef<HTMLElement>(null);
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const at = document.activeElement;
      if (at === document.body || at?.closest('.mode-tabs'))
        (questionHeading.current ?? panel.current)?.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    setRecallInput('');
    const coarse = typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches;
    if (!coarse && phase === 'quiz' && !response && !!q?.correctIds?.length && recallMode && ready) {
      recallInputRef.current?.focus();
    }
  }, [lesson, phase, index, recallMode, ready, response, q]);

  useEffect(() => {
    if (response && !isResult) {
      result.current?.focus({ preventScroll: true });
      result.current?.scrollIntoView({ block: 'nearest' });
    }
  }, [response, isResult]);

  const seek = (i: number) => transition({ ...run, index: i });
  const goNext = () => {
    if (!last) seek(index + 1);
    else if (isLearn) transition(begin(lesson, 'quiz'));
    else transition({ ...run, phase: 'results' });
  };

  const scope = drill?.scope ?? 'step';
  const drills = drill?.retryItems ?? (isLearn ? practiceItems(lesson, scope, maleOnly, index + 1) : []);
  const practiceButton = useRef<HTMLButtonElement>(null);
  const previousDrill = useRef<DrillState | null>(null);
  useEffect(() => {
    if (!drill && previousDrill.current) practiceButton.current?.focus();
    previousDrill.current = drill;
  }, [drill]);

  if (isLearn && drill) {
    const retry = drills.at(-1) === drill.item ? retryPractice(drill) : null;
    const open = (next: DrillState) => {
      const moved = next.item.labId !== lesson.id || next.item.step !== index + 1;
      changeDrill(next, moved ? practiceSession(next.item) : undefined);
    };
    return (
      <LandmarkPractice
        state={drill}
        items={drills}
        parts={partMap}
        visible={step.only}
        ready={ready}
        bodyContext={bodyContext}
        toggleContext={onToggleBodyContext}
        missedCount={retry?.retryItems?.length ?? 0}
        retryMissed={retry ? () => open(retry) : undefined}
        change={next => next ? open(advancePractice(drill, next)) : changeDrill(null)}
        pick={pickDrill}
        reset={onResetView}
      />
    );
  }

  const onward = nextUnit
    ? {
        label: newBlock ? t('Next block') : t('Next lab'),
        run: () => (newBlock ? onLibrary(nextBlock?.id) : transition(begin(nextUnit))),
      }
    : onRoute
    ? { label: t('Back to course'), run: () => onLibrary() }
    : lesson.steps.length && !lesson.modules
      ? { label: t('Course quiz'), run: () => transition(begin(mixedSet(path), 'quiz')) }
      : null;
  const retryButton = (
    <button
      className="primary"
      onClick={() =>
        transition(
          begin(
            lesson.id === 'mixed' && !missed.length ? mixedSet(path, (lesson.round ?? 0) + 1) : lesson,
            'quiz',
            0,
            missed.length ? missed : undefined,
          ),
        )
      }
    >
      <RotateCcw />{' '}
      {missed.length ? retryLabel(missed.length) : lesson.id === 'mixed' ? t('New course quiz') : t('Retake quiz')}
    </button>
  );

  const reportUrl = buildInaccuracyUrl({
    kind: 'lab', locale, phase,
    catalog: onRoute ? path : block?.labs, labId: referenced.id,
    index: isLearn ? index : questionIndex,
    recall: recallMode,
    review: reviewing && reviewStep ? taughtAt : undefined,
  });

  const shared = {
    title: course(lessonTitle(lesson)),
    lab: lesson.modules ? undefined : referenced.id,
    panel,
    onLibrary: () => onLibrary(),
    onClose,
  };
  const credits = (
    <>
      {referenced.sources.length > 0 && !(isResult && lesson.modules) && <Sources lesson={referenced} />}
      <a className="ref-link" href={reportUrl} target="_blank" rel="noopener noreferrer">{t('Report an inaccuracy')}</a>
    </>
  );
  if (isLearn) {
    const beats = step.beats!;
    const sum = (steps: typeof lesson.steps) => steps.reduce((n, s) => n + s.beats!.length, 0);
    const at = sum(lesson.steps.slice(0, index)) + beat;
    const total = sum(lesson.steps);
    const back = () => {
      if (beat) return onBeat(beat - 1);
      seek(index - 1);
      onBeat(lesson.steps[index - 1].beats!.length - 1, index - 1);
    };
    const path = lesson.steps.map((s, i): Stretch => ({
      name: course(s.short ?? s.title),
      filled: i < index ? 1 : i > index ? 0 : (beat + 1) / beats.length,
      now: i === index,
      go: () => { onPeek(null); seek(i); },
      peek: (on) => onPeek(on && i !== index ? s.highlight : null),
    }));
    return (
      <LabCaption
        {...shared}
        label={t('Lab')}
        place={t('{n} of {total}', { n: at + 1, total })}
        path={path}
        note={note}
        more={
          <>
            {step.cue && <p><b>{t('Try it')}</b>{course(step.cue)}</p>}
            {step.clinical && <p><b>{t('Clinical')}</b>{course(step.clinical)}</p>}
            <button onClick={onResetView} disabled={!ready}>{t('Reset view')}</button>
            {onWidenView && <button onClick={onWidenView} disabled={!ready}>{t('Wider view')}</button>}
            {onToggleLabMove && <button aria-pressed={labMove} onClick={onToggleLabMove} disabled={!ready}>{labMove ? t('Finish moving') : t('Move parts')}</button>}
            {onToggleBodyContext && (
              <button aria-pressed={bodyContext} onClick={onToggleBodyContext}>
                {bodyContext ? t('Hide orientation outlines') : t('Show orientation outlines')}
              </button>
            )}
            {drills.length > 0 && (
              <button ref={practiceButton} type="button" disabled={!ready} onClick={() => changeDrill(practiceState(drills[0], 'step'))}>
                {t('Practice this step')}
                <small style={{ display: 'block', color: 'var(--muted)' }}>{t('Not scored')}</small>
              </button>
            )}
            {onNames && (
              <button type="button" disabled={!ready} onClick={onNames}>
                {t('Practice the names')}
                <small style={{ display: 'block', color: 'var(--muted)' }}>
                  {t(lesson.id === 'ug-rotator-cuff' ? '{n} muscles · Unscored' : '{n} structures · Unscored', {
                    n: lesson.names!.length,
                  })}
                </small>
              </button>
            )}
            <button onClick={() => transition(begin(lesson, 'quiz'))}>{t('Skip to quiz')}</button>
            {credits}
          </>
        }
        back={<button className="caption-arrow" disabled={!at} aria-label={t('Previous step')} aria-keyshortcuts="ArrowLeft" onClick={back}><ArrowLeft /></button>}
        next={at === total - 1
          ? <button className="primary" disabled={!ready} onClick={onNames ?? goNext}>{onNames ? t('Practice the names') : t('Start the quiz')}</button>
          : <button className="primary caption-arrow" disabled={!ready} aria-label={t('Next')} aria-keyshortcuts="ArrowRight"
              onClick={onCaptionNext ?? (() => (beat < beats.length - 1 ? onBeat(beat + 1) : goNext()))}><ArrowRight /></button>}
      >
        <p className="caption-text" aria-live="polite">{step.sizes ? captionOf(course(step.text), step.sizes, beat) : course(beats[beat]?.text ?? '')}</p>
      </LabCaption>
    );
  }
  const marks = order.map((_, i): Mark => (attempts[i] ? (attempts[i].ok ? 'correct' : attempts[i].skipped ? 'skipped' : 'incorrect') : i === index ? 'now' : 'todo'));
  const teaches = (n: number) => lesson.modules?.[n] ?? (lesson as Practical);
  const shownQuestion = shown === null ? undefined : lesson.questions[order[shown]];
  const shownAttempt = shown === null ? undefined : attempts[shown];
  const exportAnki = () => {
    const cards = order.map((n) => {
      const item = lesson.questions[n];
      const source = teaches(n);
      const structureId = item.correctIds?.[0] ?? item.focus?.[0] ?? item.only?.[0];
      const part = structureId ? partMap.get(structureId) : undefined;
      const url = buildStructureUrl({
        sex: source.sex ?? lesson.sex,
        conceptId: part?.conceptId,
        structureId,
        isolate: Boolean(item.correctIds?.length),
        lang: locale,
      });
      const tags = ['anatomy-studio', `anatomy-studio::${source.id}`];
      if (source.region) tags.push(source.region.toLowerCase());
      return {
        front: questionText(item),
        back: answerText(item.answer),
        explanation: explanationText(item.explanation),
        tags,
        url,
      };
    });
    const tsv = buildAnkiTsv(cards);
    if (!tsv) return;
    const slug = lesson.id.replace(/[^a-z0-9-]+/gi, '-').replace(/^-|-$/g, '') || 'quiz';
    downloadAnkiTsv(`anatomy-studio-${slug}.tsv`, tsv);
  };
  if (isResult) return (
    <LabCaption
      {...shared}
      label={t('Quiz results')}
      layout="results"
      place={t('{n} answered', { n: count - skipped })}
      more={credits}
      next={
        <>
          {order.length > 0 && (
            <button key="anki" type="button" className="outline" onClick={exportAnki}>
              <Download aria-hidden="true" /> {t('Anki')}
            </button>
          )}
          {onward && <button key="onward" className={missed.length ? 'outline' : 'primary'} onClick={onward.run}>{onward.label} <ArrowRight /></button>}
          {(missed.length > 0 || !onward) && retryButton}
        </>
      }
      below={
        <>
          <div className="result-tiles">
            {order.map((n, i) => {
              const { ok, skipped: left } = attempts[i];
              return (
                <button key={n} type="button" title={answerText(lesson.questions[n].answer)} className={ok ? 'correct' : left ? undefined : 'incorrect'} aria-pressed={shown === i} disabled={!ready && shown !== i}
                  onClick={() => {
                    const pick = shown === i ? null : i;
                    setShown(pick);
                    onShowResult(pick, pick === null || !teaches(n).steps.length ? undefined : reviewIndex(teaches(n), teaches(n).questions.indexOf(lesson.questions[n])));
                  }}>
                  {ok ? <CheckCircle2 aria-hidden="true" /> : left ? <MinusCircle aria-hidden="true" /> : <XCircle aria-hidden="true" />}
                  <span>{answerText(lesson.questions[n].answer)}<span className="sr-only">. {ok ? t('Correct') : left ? t('Skipped') : t('Incorrect')}</span></span>
                </button>
              );
            })}
          </div>
          <div aria-live="polite">
            {shownQuestion && shownAttempt && (
              <div className="result-why">
                <p className="result-asked">{questionText(shownQuestion)}</p>
                <p>{explanationText(shownQuestion.explanation)}</p>
                {!shownAttempt.ok && !shownAttempt.skipped && shownAttempt.option !== -1 && <p className="result-asked">{t('Your answer')} · {submitted(shownAttempt)}</p>}
              </div>
            )}
          </div>
        </>
      }
    >
      <h2 ref={questionHeading} tabIndex={-1}>{t(locale !== 'en' && count === 1 ? '{n} of 1 correct' : '{n} of {total} correct', { n: count - missed.length, total: count })}</h2>
      <p className="caption-hint">{t('Select an answer to see it on the model.')}</p>
    </LabCaption>
  );
  const onModel = !!q.correctIds?.length;
  return (
    <LabCaption
      {...shared}
      label={t('Quiz')}
      layout="question"
      place={t(run.retry ? 'Retry · Question {step} of {total}' : 'Question {step} of {total}', { step: index + 1, total: count })}
      more={response ? credits : undefined}
      marks={marks}
      next={response ? (
        <>
          {reviewStep && (
            <button key="review" className="name-mode" aria-pressed={reviewing} disabled={!ready} onClick={() => { onReview(reviewing ? undefined : taughtAt); setReviewing(!reviewing); }}>
              {reviewing ? t('Return to question') : t('Review in 3D')}
            </button>
          )}
          {last
            ? <button key="results" className="primary" disabled={!ready} onClick={goNext}>{t('See results')}</button>
            : <button key="next" className="primary caption-arrow" disabled={!ready} aria-label={t('Next')} onClick={goNext}><ArrowRight /></button>}
        </>
      ) : (
        <>
          {onModel && (
            <button key="mode" className="name-mode" disabled={!ready} onClick={() => onRecallMode(!recallMode)}>
              {recallMode ? t('Use the model') : t('Type the name')}
            </button>
          )}
          <button key="skip" className="name-mode" disabled={!ready} onClick={skip}>{t('Skip')}</button>
          <button key="show" className="name-mode" disabled={!ready} onClick={() => answer(-1)}>
            {t('Show answer')}
          </button>
        </>
      )}
    >
      {response ? (
        <div ref={result} tabIndex={-1} role="status">
          <p className={`caption-verdict ${response.ok ? 'correct' : 'incorrect'}`}>
            {response.ok ? <CheckCircle2 /> : <XCircle />}
            {response.ok ? t('Correct') : response.option === -1 ? t('Counted as missed') : t('Incorrect')}
            {!response.ok && response.option !== -1 && <span>{t('Your answer')} · {submitted(response)}</span>}
          </p>
          {!response.ok && !onModel && <p className="caption-hint">{t('Correct answer')} · <b>{answerText(q.answer)}</b></p>}
          <p className="caption-text">{reviewing && reviewStep ? course(reviewStep.text) : explanationText(q.explanation)}</p>
        </div>
      ) : (
        <>
          {earlier && (
            <p className="caption-hint">
              {t('You left this quiz at {place}.', { place: t('question {step} of {total}', { step: earlier.session.index + 1, total: earlier.session.order.length }) })}{' '}
              <button type="button" disabled={!ready} onClick={() => transition(earlier.session, earlier.typed)}>{t('Resume')}</button>
            </p>
          )}
          <h2 ref={questionHeading} tabIndex={-1}>{onModel && recallMode ? course(recallPrompt(q)) : questionText(q)}</h2>
          {!onModel ? (
            <div className="caption-choices">
              {q.options && choiceOrder(q.options, q.prompt).map((i) => (
                <button key={q.options![i]} disabled={!ready} onClick={() => answer(i)}>{course(q.options![i])}</button>
              ))}
            </div>
          ) : (
            <>
              {recallMode && (
                <form className="recall-form" onSubmit={(e) => {
                  e.preventDefault();
                  if (ready && namesReady && recallInput.trim()) answerRecall(recallInput);
                }}>
                  <div className="recall-input-row">
                    <input ref={recallInputRef} type="text" maxLength={MAX_ANSWER} value={recallInput} onChange={(e) => setRecallInput(e.target.value)}
                      placeholder={t('Structure name')} aria-label={recallNeedsSide(q.answer) ? t('Structure name and side') : t('Structure name')}
                      autoComplete="off" autoCorrect="off" autoCapitalize="none" enterKeyHint="done" spellCheck={false} disabled={!ready} />
                    <button className="primary" type="submit" disabled={!ready || !namesReady || !recallInput.trim()}>{t('Check')}</button>
                  </div>
                </form>
              )}
            </>
          )}
        </>
      )}
    </LabCaption>
  );
}
