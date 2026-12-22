import './course.css';
import { LandmarkPractice } from './LandmarkPractice';
import { advancePractice, practiceItems, practiceSession, practiceState, retryPractice } from './practice-round';
import type { DrillState } from './drill-state';
import { connections } from './question-links';
import { useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Crosshair,
  Move,
  RotateCcw,
  SlidersHorizontal,
  User,
  X,
  XCircle,
} from 'lucide-react';
import type { Atlas, Part } from './anatomy';
import { displayName } from './discovery';
import { medicalCard } from './medical-notes';
import type { Practical } from './practicals';
import { chapterFor, labNumber, orderedLabs, ordinal, reviewIndex } from './curriculum';
import { Close } from './controls';
import { dropQuiz, quizPlace, readQuiz, saveQuiz } from './quiz-resume';
import { buildInaccuracyUrl } from './report-issue';
import { begin, sourceLesson, mixedSet, recallNeedsSide, recallPrompt, reviewDemonstration, type Session } from './studio';

type StructureGroup = {
  label: string;
  rawName: string;
  ids: string[];
  isTarget: boolean;
};

// The saved id and shared link keep their old names. Learners see one term.
const lessonTitle = (lesson: Practical) =>
  lesson.id === 'mixed' ? 'Course quiz' : lesson.id === 'spotter' ? 'Saved structures quiz' : lesson.id === 'missed-review' ? 'Missed questions' : lesson.title;

const touch = matchMedia('(pointer: coarse)');
const watchTouch = (update: () => void) => {
  touch.addEventListener('change', update);
  return () => touch.removeEventListener('change', update);
};

function Sources({ lesson }: { lesson: Practical }) {
  return (
    <details className="sources">
      <summary>
        Sources <ChevronDown />
      </summary>
      {lesson.sources.map((s) => (
        <a target="_blank" rel="noopener noreferrer" key={s.url} href={s.url}>
          {s.title}
        </a>
      ))}
    </details>
  );
}

function formatTargetSummary(names: string[]) {
  if (!names.length) return 'highlighted structure';
  if (names.length === 1) return names[0];
  if (names.length === 2) return `${names[0]} or ${names[1]}`;
  return `${names[0]}, ${names[1]}, and ${names.length - 2} more`;
}

export function Study({
  run,
  drill,
  changeDrill,
  pickDrill,
  transition,
  answer,
  onClose,
  onLibrary,
  maleOnly,
  onReview,
  inspect,
  inspectIds,
  atlas,
  onFocusIds,
  onResetView,
  onWidenView,
  labMove,
  onToggleLabMove,
  bodyContext,
  onToggleBodyContext,
  unselect,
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
  onClose: () => void;
  onLibrary: (target?: string) => void;
  maleOnly: boolean;
  onReview: (index?: number) => void;
  inspect: string;
  inspectIds: string[];
  atlas: Atlas | null;
  onFocusIds: (ids: string[], label: string) => void;
  onResetView: () => void;
  onWidenView?: () => void;
  labMove?: boolean;
  onToggleLabMove?: () => void;
  bodyContext: boolean;
  onToggleBodyContext?: () => void;
  unselect: () => void;
  ready: boolean;
  recallMode: boolean;
  onRecallMode: (value: boolean) => void;
  answerRecall: (typed: string) => void;
}) {
  const { lesson, phase, index, order, attempts } = run;
  const referenced = sourceLesson(run);
  const path = orderedLabs.filter((u) => !maleOnly || u.sex === 'male');
  const block = chapterFor(referenced.id);
  const nextUnit = !lesson.steps.length || lesson.modules ? undefined : path[path.indexOf(lesson) + 1];
  const nextBlock = chapterFor(nextUnit?.id);
  const newBlock = nextBlock?.id !== block?.id;
  const [reviewing, setReviewing] = useState(false);
  const [foundIn3d, setFoundIn3d] = useState(false);
  const [skipped, setSkipped] = useState(false);
  const task = useRef<HTMLElement>(null);
  const coarse = useSyncExternalStore(watchTouch, () => touch.matches);
  const reviewText = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (reviewing) reviewText.current?.scrollIntoView({ block: 'nearest' });
  }, [reviewing]);
  const scroll = useRef<HTMLDivElement>(null);
  const result = useRef<HTMLDivElement>(null);
  const selection = useRef<HTMLDivElement>(null);
  const recallInputRef = useRef<HTMLInputElement>(null);
  const questionHeading = useRef<HTMLHeadingElement>(null);
  const [confirm, setConfirm] = useState(false);
  const [recallInput, setRecallInput] = useState('');
  const isLearn = phase === 'learn',
    isResult = phase === 'results';
  const step = lesson.steps[index];
  const q = lesson.questions[order[index]];
  const count = isLearn ? lesson.steps.length : order.length;
  const last = index === count - 1;
  const response = attempts[index];
  const questionIndex = lesson.modules ? referenced.questions.indexOf(q) : order[index];
  const stepIndex = isLearn || isResult ? 0 : reviewIndex(referenced, questionIndex);
  const reviewStep = response && !isResult && referenced.steps[stepIndex] ? reviewDemonstration(referenced.steps[stepIndex], q) : undefined;
  const review = () => {
    onReview(reviewing ? undefined : stepIndex);
    setReviewing(!reviewing);
  };
  useEffect(() => {
    if (phase === 'quiz') saveQuiz(run, recallMode);
    else if (phase === 'results') dropQuiz(lesson);
  }, [run, recallMode, phase, lesson]);
  // Links and lab steps can open a fresh quiz while an earlier one is unfinished.
  const earlier = useMemo(
    () => (phase === 'quiz' && !attempts.length ? readQuiz(lesson) : null),
    [phase, attempts.length, lesson],
  );
  const missed = order.filter((_, i) => !attempts[i]?.ok);

  const partMap = useMemo(() => {
    const map = new Map<string, Part>();
    if (atlas) {
      for (const p of atlas.parts) map.set(p.id, p);
    }
    return map;
  }, [atlas]);

  const highlightSet = useMemo(() => new Set(step?.highlight ?? []), [step]);

  const { targets, landmarks } = useMemo(() => {
    if (!isLearn || !step || !atlas) return { targets: [] as StructureGroup[], landmarks: [] as StructureGroup[] };
    const groups = new Map<string, StructureGroup>();
    const addIds = (ids: string[]) => {
      for (const id of ids) {
        if (id === 'FJ2810' || id === 'HRAF0003') continue;
        const part = partMap.get(id);
        if (!part) continue;
        const label = displayName(part.name, 'en');
        const key = label.toLowerCase();
        const isTarget = highlightSet.has(id);
        const existing = groups.get(key);
        if (existing) {
          if (!existing.ids.includes(id)) existing.ids.push(id);
          if (isTarget) existing.isTarget = true;
        } else {
          groups.set(key, { label, rawName: part.name, ids: [id], isTarget });
        }
      }
    };
    addIds(step.highlight);
    addIds(step.only);
    const targetList: StructureGroup[] = [];
    const landmarkList: StructureGroup[] = [];
    for (const group of groups.values()) {
      if (group.isTarget) targetList.push(group);
      else landmarkList.push(group);
    }
    return { targets: targetList, landmarks: landmarkList };
  }, [isLearn, step, atlas, partMap, highlightSet]);

  const inspectIsTarget = useMemo(
    () => isLearn && inspectIds.some((id) => highlightSet.has(id)),
    [isLearn, inspectIds, highlightSet],
  );

  const inspectCard = useMemo(() => {
    if (!inspect) return undefined;
    const direct = medicalCard(inspect);
    if (direct) return direct;
    for (const id of inspectIds) {
      const part = partMap.get(id);
      if (!part) continue;
      const card = medicalCard(part.name) ?? medicalCard(displayName(part.name, 'en'));
      if (card) return card;
    }
    return undefined;
  }, [inspect, inspectIds, partMap]);

  useEffect(() => {
    if (scroll.current) scroll.current.scrollTop = 0;
    setConfirm(false);
    setReviewing(false);
    setRecallInput('');
    setFoundIn3d(false);
    setSkipped(false);
  }, [lesson, phase, index]);

  // A footer button can be reused as Show answer when the phase changes.
  // Move keyboard focus to the prompt before another key can activate it.
  useLayoutEffect(() => {
    if (phase === 'learn' || (phase === 'quiz' && response)) return;
    const current = document.activeElement;
    if (current === document.body || current?.closest('.study-actions'))
      questionHeading.current?.focus({ preventScroll: true });
  }, [lesson, phase, index, response]);

  useEffect(() => {
    if (inspectIsTarget) setFoundIn3d(true);
  }, [inspectIsTarget]);

  const [viewTools, setViewTools] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const dragStart = useRef<number | null>(null);
  const swiped = useRef(false);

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

  useEffect(() => {
    if (inspect) (inspectIsTarget ? task : selection).current?.scrollIntoView({ block: 'nearest' });
  }, [inspect, inspectIsTarget]);

  const seek = (i: number) => transition({ ...run, index: i });
  const goNext = () => {
    if (!last) seek(index + 1);
    else if (isLearn) transition(begin(lesson, 'quiz'));
    else transition({ ...run, phase: 'results' });
  };

  const phases = lesson.modules || !lesson.steps.length
    ? [
        { id: 'quiz', label: 'Quiz' },
        { id: 'results', label: 'Results' },
      ]
    : [
        { id: 'learn', label: 'Lab' },
        { id: 'quiz', label: 'Quiz' },
        { id: 'results', label: 'Results' },
      ];
  const activePhaseIdx = phases.findIndex((p) => p.id === phase);
  const targetNames = targets.map((t) => t.label);
  const activeInspectKey = inspect.toLowerCase();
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
        label: newBlock ? 'Next block' : 'Next lab',
        name: newBlock ? nextBlock?.title : nextUnit.title,
        run: () => (newBlock ? onLibrary(nextBlock?.id) : transition(begin(nextUnit))),
      }
    : lesson.steps.length && !lesson.modules
      ? { label: 'Course quiz', name: undefined, run: () => transition(begin(mixedSet(path), 'quiz')) }
      : null;
  const retryButton = (kind: 'primary' | 'quiet') => (
    <button
      className={kind}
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
      {missed.length ? `Retry ${missed.length} missed` : lesson.id === 'mixed' ? 'New course quiz' : 'Retake quiz'}
    </button>
  );

  const reportUrl = buildInaccuracyUrl({
    kind: 'lab',
    body: referenced.sex,
    labId: referenced.id,
    labTitle: referenced.title,
    phase,
    step: isResult ? undefined : isLearn ? index + 1 : questionIndex + 1,
    stepTitle: isLearn ? step?.title : q?.answer,
    deepLink: lesson.modules
      ? new URL('?practical=' + encodeURIComponent(referenced.id) + '&quiz=1', location.href).href
      : location.href,
  });

  return (
    <aside className={`study reader panel${phase === 'quiz' ? ' is-quiz' : ''}`} data-collapsed={collapsed} dir="ltr" lang="en" aria-label={isLearn ? 'Lab' : isResult ? 'Quiz results' : 'Quiz'}
      onKeyDown={(event) => {
        // Enter and Space on a disclosure or link must not also advance the lab.
        if ((event.key === 'Enter' || event.key === ' ') && (event.target as Element).closest('summary, a'))
          event.stopPropagation();
      }}
    >
      <button
        type="button"
        className="detail-grip"
        aria-label={collapsed ? 'Expand study panel' : 'Collapse study panel'}
        aria-expanded={!collapsed}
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
          setCollapsed(distance < 0);
        }}
        onPointerCancel={() => { dragStart.current = null; }}
        onClick={(event) => {
          if (!swiped.current || event.detail === 0) setCollapsed((c) => !c);
          swiped.current = false;
        }}
      />
      <header className="panel-head">
        <button className="back-link" onClick={() => onLibrary()}>
          <ChevronLeft /> Course
        </button>
        {!isResult && (
          <button
            type="button"
            className="view-tools-toggle"
            aria-expanded={viewTools || !!labMove}
            aria-controls="lab-view-tools"
            onClick={() => setViewTools(!viewTools)}
          >
            <SlidersHorizontal /> Display
          </button>
        )}
        <Close label={isLearn ? 'Exit lab' : 'Exit quiz'} onClick={onClose} />
      </header>
      <div className="lesson-progress">
        <ol className="phase-stepper" aria-label="Lab stages">
          {phases.map((stage, i) => {
            // The quiz can be opened directly, so an earlier lab is not marked complete.
            const done = i < activePhaseIdx && stage.id !== 'learn';
            const current = i === activePhaseIdx;
            return (
              <li
                key={stage.id}
                className={`phase-step${current ? ' is-active' : ''}${done ? ' is-done' : ''}`}
                aria-current={current ? 'step' : undefined}
              >
                <span className="phase-badge" aria-hidden="true">
                  {done ? <Check /> : i + 1}
                </span>
                <span>{stage.label}</span>
              </li>
            );
          })}
        </ol>
        <div className="study-index">
          <span>
            {isLearn
              ? `Step ${index + 1} of ${count}`
              : isResult
                ? `${count} answered`
                : run.retry
                  ? `Retry · Question ${index + 1} of ${count}`
                  : `Question ${index + 1} of ${count}`}
          </span>
        </div>
        <div className="progress-line">
          {Array.from({ length: count }, (_, i) =>
            isLearn && !coarse ? (
              <button
                key={i}
                onClick={() => seek(i)}
                aria-label={`Step ${i + 1}: ${lesson.steps[i].title}`}
                aria-current={i === index ? 'step' : undefined}
                className={i <= index ? 'done' : ''}
              />
            ) : (
              <i
                key={i}
                className={
                  isLearn ? (i <= index ? 'done' : '') : attempts[i] ? (attempts[i].ok ? 'correct' : 'incorrect') : index === i ? 'current' : ''
                }
              />
            ),
          )}
        </div>
      </div>
      {!isResult && (viewTools || labMove) && (
        <div className="lab-view-toolbar" id="lab-view-tools" role="toolbar" aria-label="Display options">
          <button type="button" onClick={onResetView} disabled={!ready} title="Restore the starting view">
            {!onWidenView && <RotateCcw />}
            <span>{onWidenView ? 'Close-up' : 'Reset view'}</span>
          </button>
          {onWidenView && (
            <button type="button" onClick={onWidenView} disabled={!ready}>
              Wider view
            </button>
          )}
          {onToggleBodyContext && (
            <button
              type="button"
              aria-pressed={bodyContext}
              disabled={!ready}
              onClick={onToggleBodyContext}
              title={bodyContext ? 'Hide orientation outlines' : 'Show orientation outlines'}
            >
              <User />
              <span>Body outline</span>
            </button>
          )}
          {onToggleLabMove && (
            <button
              type="button"
              className="lab-move-mobile"
              aria-pressed={labMove}
              disabled={!ready}
              onClick={onToggleLabMove}
              title="Move parts in this step (M)"
            >
              <Move />
              <span>{labMove ? 'Done' : 'Move parts'}</span>
            </button>
          )}
        </div>
      )}
      <div className="reader-scroll" ref={scroll}>
        <div aria-live="polite" className="study-heading">
          <div className="study-caption">
            <span className="category">
              {lesson.modules
                ? isResult
                  ? lessonTitle(lesson)
                  : referenced.region
                : !lesson.steps.length ? lessonTitle(lesson) : 'Lab ' + labNumber(lesson.id) + ' · ' + lesson.title}
            </span>
          </div>
          {earlier && (
            <p className="quiz-earlier">
              You left this quiz at {quizPlace(earlier)}.{' '}
              <button type="button" disabled={!ready} onClick={() => transition(earlier.session, earlier.typed)}>
                Resume
              </button>
            </p>
          )}
          <h2 ref={questionHeading} tabIndex={phase === 'learn' ? undefined : -1}>
            {isLearn
              ? step.title
              : isResult
                ? `${count - missed.length} of ${count} correct`
                : recallMode && q.correctIds?.length
                  ? recallPrompt(q)
                  : q.prompt}
          </h2>
          {!isLearn && !isResult && !response && (
            <p className="quiz-how">
              {!q.correctIds?.length
                ? 'Choose one answer.'
                : recallMode
                  ? 'Type the name of the highlighted structure.'
                  : 'Select it on the 3D model. Rotate first if you need to: your first selection is your answer.'}
            </p>
          )}
        </div>
        {isLearn ? (
          <div className="reading" key={index}>
            <section className="lab-task-card" aria-label="Your task" ref={task}>
              <p className="lab-task-label" role="status">
                {foundIn3d ? (
                  <span className="task-status is-found">
                    <Check /> Found{step.cue ? '. Now:' : ''}
                  </span>
                ) : skipped ? 'Look for this' : 'Your task · Optional'}
              </p>
              {foundIn3d || skipped ? (
                step.cue && <p className="lab-task-primary">{step.cue}</p>
              ) : (
                <>
                  <p className="lab-task-primary">
                    {targetNames.length > 1 ? 'Select one of the highlighted structures' : 'Select the highlighted structure'}
                    {targetNames.length > 0 && (
                      <>
                        : <strong>{formatTargetSummary(targetNames)}</strong>
                      </>
                    )}
                    .
                  </p>
                  {step.cue && (
                    <button type="button" className="answer-mode" onClick={() => setSkipped(true)}>
                      Skip this task
                    </button>
                  )}
                </>
              )}
            </section>
            {inspect && (
              <div className="lab-quick-card" ref={selection} aria-live="polite">
                <div className="quick-card-head">
                  <div>
                    <strong>{inspect}</strong>
                  </div>
                </div>
                <p className="quick-card-body">
                  {inspectCard?.function ??
                    inspectCard?.summary ??
                    "Part of this step's anatomical view. Rotate or zoom to inspect its spatial relations."}
                </p>
                {inspectCard?.clinical && (
                  <p className="quick-card-clinical">
                    <b>Clinical:</b> {inspectCard.clinical}
                  </p>
                )}
                <button type="button" className="quick-restore-link" onClick={unselect}>
                  <X /> Clear selection
                </button>
              </div>
            )}
            <p>{step.text}</p>
            {step.clinical && (
              <div className="clinical-note">
                <b>Clinical</b>
                <p>{step.clinical}</p>
              </div>
            )}
            {last && (
              <div className="transfer">
                <b>Before the quiz</b>
                <p>{connections[lesson.id]}</p>
                <details className="self-check">
                  <summary>
                    Can you find these? <ChevronDown />
                  </summary>
                  <p className="self-check-lead">
                    Rotate the model. Locate and explain each item before you start the quiz.
                  </p>
                  <ul>
                    {lesson.objectives.map((o) => (
                      <li key={o}>{o}</li>
                    ))}
                  </ul>
                </details>
              </div>
            )}
            <div className="lab-extras">
              {drills.length > 0 && (
                <button ref={practiceButton} className="drill-launch" disabled={!ready}
                  onClick={() => changeDrill(practiceState(drills[0], 'step'))}>
                  <Crosshair />
                  <span>
                    Practice this step
                    <small>Not scored. Find {drills.length === 1 ? 'the landmark' : `${drills.length} landmarks`} without the highlight.</small>
                  </span>
                  <ChevronRight />
                </button>
              )}
              {targets.length + landmarks.length > 0 && (
                <details className="lab-structures">
                  <summary>
                    <span>Structures in this view <small>{targets.length + landmarks.length}</small></span> <ChevronDown />
                  </summary>
                  <div className="structure-chips">
                    {[...targets, ...landmarks].map((group) => {
                      const pressed = activeInspectKey === group.label.toLowerCase();
                      return (
                        <button
                          key={group.label}
                          type="button"
                          className={`structure-chip${group.isTarget ? ' is-target' : ''}`}
                          aria-pressed={pressed}
                          disabled={!ready}
                          onClick={() => (pressed ? unselect() : onFocusIds(group.ids, group.label))}
                        >
                          {group.label}
                        </button>
                      );
                    })}
                  </div>
                </details>
              )}
              <details className="lab-about">
                <summary>
                  <span>About this lab</span> <ChevronDown />
                </summary>
                <p>{lesson.summary}</p>
                {lesson.objectives.length > 0 && (
                  <>
                    <b>What you will learn</b>
                    <ul className="lab-goals-list">
                      {lesson.objectives.map((o) => (
                        <li key={o}>{o}</li>
                      ))}
                    </ul>
                  </>
                )}
                {block && (
                  <button className="lab-context" onClick={() => onLibrary(block.id)}>
                    <BookOpen />
                    Read block {ordinal(block.index)} · {block.title}
                    <ChevronRight />
                  </button>
                )}
              </details>
              <Sources lesson={lesson} />
              <a className="ref-link" href={reportUrl} target="_blank" rel="noopener noreferrer">
                Report an inaccuracy
              </a>
            </div>
          </div>
        ) : isResult ? (
          <>
            <p className="score-note">
              {missed.length
                ? 'Open a missed question to see why, then retry.'
                : run.retry
                  ? 'You answered every missed question correctly.'
                  : 'You answered every question correctly.'}
              {missed.length > 0 && lesson.id !== 'spotter' && ' Missed questions are also saved in Course.'}
              {!missed.length && lesson.steps.length > 0 && ' Course will show when this lab is due for review.'}
            </p>
            {[...order.keys()].sort((a, b) => Number(!!attempts[a]?.ok) - Number(!!attempts[b]?.ok)).map((i) => {
              const n = order[i];
              return (
              <details className="answer-review" key={n}>
                <summary>
                  {attempts[i].ok ? <CheckCircle2 className="good" /> : <XCircle className="bad" />}
                  <span>{lesson.questions[n].answer}</span>
                  <ChevronDown />
                </summary>
                <strong>{lesson.questions[n].prompt}</strong>
                {!attempts[i].ok && <p>{attempts[i].option === -1 ? 'You asked for the answer.' : `Your answer · ${attempts[i].label}`}</p>}
                <p>{lesson.questions[n].explanation}</p>
                {(lesson.modules?.[n] ?? lesson).steps.length > 0 && (
                  <button
                    className="review-step"
                    onClick={() => {
                      const parent = lesson.modules?.[n] ?? lesson;
                      transition(
                        begin(
                          parent,
                          'learn',
                          reviewIndex(parent, parent.questions.indexOf(lesson.questions[n])),
                        ),
                      );
                    }}
                  >
                    <BookOpen />
                    Go to this step in the lab
                    <ArrowRight />
                  </button>
                )}
              </details>
              );
            })}
            {!lesson.modules && lesson.sources.length > 0 && <Sources lesson={lesson} />}
            <a className="ref-link" href={reportUrl} target="_blank" rel="noopener noreferrer">
              Report an inaccuracy
            </a>
          </>
        ) : (
          <>
            {q.correctIds?.length ? (
              !response && (
                <>
                  {recallMode ? (
                    <form
                      className="recall-form"
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (!ready || !recallInput.trim()) return;
                        answerRecall(recallInput);
                      }}
                    >
                      <div className="recall-input-row">
                        <input
                          ref={recallInputRef}
                          type="text"
                          value={recallInput}
                          onChange={(e) => setRecallInput(e.target.value)}
                          placeholder="Structure name"
                          aria-label={recallNeedsSide(q.answer) ? 'Structure name and side' : 'Structure name'}
                          autoComplete="off"
                          autoCorrect="off"
                          autoCapitalize="none"
                          enterKeyHint="done"
                          spellCheck={false}
                          disabled={!ready}
                        />
                        <button className="primary" type="submit" disabled={!ready || !recallInput.trim()}>
                          Check
                        </button>
                      </div>
                    </form>
                  ) : null}
                  <button
                    type="button"
                    className="answer-mode"
                    disabled={!ready}
                    onClick={() => onRecallMode(!recallMode)}
                  >
                    {recallMode ? 'Select on the 3D model instead' : 'Type the name instead'}
                  </button>
                </>
              )
            ) : (
              <div className="options">
                {q.options?.map((choice, i) => (
                  <button
                    key={choice}
                    disabled={!!response || !ready}
                    className={
                      response
                        ? i === q.correctIndex
                          ? 'correct'
                          : i === response.option
                            ? 'incorrect'
                            : ''
                        : ''
                    }
                    onClick={() => answer(i)}
                  >
                    <span>{String.fromCharCode(i + 65)}</span>
                    {choice}
                  </button>
                ))}
              </div>
            )}
            {response && (
              <div ref={result} tabIndex={-1} role="status" className={`feedback ${response.ok ? 'correct' : 'incorrect'}`}>
                <strong>
                  {response.ok ? <CheckCircle2 /> : <XCircle />}
                  {response.ok ? 'Correct' : response.option === -1 ? 'Counted as missed' : 'Incorrect'}
                </strong>
                {!response.ok && response.option !== -1 && <p className="your-answer">Your answer · {response.label}</p>}
                {!response.ok && <p className="right-answer">Correct answer · <b>{q.answer}</b></p>}
                {response.ok && <b>{q.answer}</b>}
                <p>{q.explanation}</p>
                {reviewStep && (
                  <button className="outline review-3d" aria-pressed={reviewing} onClick={review}
                    title={reviewing ? undefined : 'Show the lab step that teaches this: ' + reviewStep.title}>
                    {reviewing ? 'Return to question' : 'Review in 3D'}
                  </button>
                )}
                {reviewing && reviewStep && (
                  <div ref={reviewText} className="lesson-review">
                    <b>
                      {q.correctIds?.length ? q.answer : `Step ${stepIndex + 1}`} · {reviewStep.title}
                    </b>
                    <p>{reviewStep.text}</p>
                    {reviewStep.cue && <p>{reviewStep.cue}</p>}
                    {reviewStep.clinical && <p>{reviewStep.clinical}</p>}
                  </div>
                )}
              </div>
            )}
            {response && (
              <>
                {referenced.sources.length > 0 && <Sources lesson={referenced} />}
                <a className="ref-link" href={reportUrl} target="_blank" rel="noopener noreferrer">
                  Report an inaccuracy
                </a>
              </>
            )}
          </>
        )}
      </div>
      <footer className="study-actions">
        {isLearn ? (
          <>
            <div className="actions-row">
              <button
                className="outline"
                disabled={!index}
                aria-label="Previous step"
                onClick={() => seek(index - 1)}
              >
                <ArrowLeft />
              </button>
              <button className="primary" onClick={goNext} disabled={!ready}>
                {last ? 'Start the quiz' : 'Next step'}
                <ArrowRight />
              </button>
            </div>
            {!last && (
              <button className="quiet" onClick={() => transition(begin(lesson, 'quiz'))}>
                Skip to quiz
                <ChevronRight />
              </button>
            )}
          </>
        ) : isResult ? (
          <>
            {missed.length > 0 || !onward ? retryButton('primary') : null}
            {onward && (
              <button className={missed.length ? 'quiet' : 'primary'} onClick={onward.run}>
                <span>
                  {onward.label}
                  {onward.name && <span className="onward-name">: {onward.name}</span>}
                </span>
                <ArrowRight />
              </button>
            )}
            {!missed.length && onward && retryButton('quiet')}
          </>
        ) : response ? (
          <button className="primary" disabled={!ready} onClick={goNext}>
            {last ? 'See results' : 'Next question'}
            <ArrowRight />
          </button>
        ) : (
          <button className="outline show-answer" disabled={!ready} onClick={() => (confirm ? answer(-1) : setConfirm(true))}>
            {confirm ? 'Show answer and count as missed' : 'Show answer'}
          </button>
        )}
      </footer>
    </aside>
  );
}
