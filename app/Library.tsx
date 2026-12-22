import './course.css';
import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import type { Practical } from './practicals';
import {
  ArrowRight,
  BookOpen,
  ChevronDown,
  ChevronRight,
  Download,
  GraduationCap,
  RotateCcw,
  Search,
  Shuffle,
  Upload,
  ListFilter,
  Check,
  X,
} from 'lucide-react';
import type { DrillState } from './drill-state';
import { practiceItems, practiceSession, practiceState } from './practice-round';
import { connections } from './question-links';
import { Close, Modal } from './controls';
import { BrandMark } from './BrandMark';
import { dropQuiz, quizPlace, readQuiz, savedRound, startOver, type UnfinishedQuiz } from './quiz-resume';
import {
  begin,
  beginRecall,
  cumulativeRetry,
  isDueForReview,
  missedReviewSet,
  mixedSet,
  type Session,
  type RecordsByLesson,
} from './studio';
import {
  chapterFor,
  chapters,
  orderedLabs,
  labNumber,
  ordinal,
  parseProgressBackup,
} from './curriculum';

type Filter = 'all' | 'open' | 'review';
export function Library({
  current,
  records,
  start,
  practice,
  onClose,
  maleOnly,
  onTrack,
  onRestore,
}: {
  maleOnly: boolean;
  onTrack: (value: boolean) => void;
  current?: string;
  records: RecordsByLesson;
  start: (s: Session, typed?: boolean) => void;
  practice: (s: Session, state: DrillState) => void;
  onClose: () => void;
  onRestore?: (records: RecordsByLesson) => void;
}) {
  const path = orderedLabs.filter((l) => !maleOnly || l.sex === 'male');
  const mixedKey = maleOnly ? 'mixed-male' : 'mixed';
  const allMissed = missedReviewSet(path, records);
  const quizzes = useMemo(() => {
    const labs = orderedLabs.filter((l) => !maleOnly || l.sex === 'male');
    const missed = missedReviewSet(labs, records);
    return {
      labs: new Map(labs.flatMap((l) => {
        const quiz = readQuiz(l);
        return quiz ? [[l.id, quiz] as const] : [];
      })),
      course: readQuiz(mixedSet(labs, savedRound(mixedKey))),
      missed: missed && readQuiz(missed),
    };
  }, [maleOnly, mixedKey, records]);
  const resume = (quiz: UnfinishedQuiz) => start(quiz.session, quiz.typed);
  const restart = (quiz: UnfinishedQuiz) => {
    dropQuiz(quiz.session.lesson);
    start(startOver(quiz.session), quiz.typed);
  };
  // Return to whatever the learner left most recently, wherever it sits in the course.
  const leftAt = (l: Practical) => Math.max(quizzes.labs.get(l.id)?.at ?? 0, records[l.id]?.lastStudy ?? 0);
  const unfinished = path
    .filter((l) => quizzes.labs.has(l.id) || (records[l.id]?.score == null && (records[l.id]?.read || !!records[l.id]?.step)))
    .sort((a, b) => leftAt(b) - leftAt(a))[0];
  const latest = path
    .filter((l) => records[l.id]?.score != null)
    .sort((a, b) => (records[b.id].lastTest ?? 0) - (records[a.id].lastTest ?? 0))[0];
  const untested = (labs: Practical[]) => labs.find((l) => records[l.id]?.score == null);
  const following = untested(path.slice(path.indexOf(latest) + 1)) ?? untested(path);
  const upNext = unfinished ?? following ?? path.find((l) => isDueForReview(records[l.id]));
  // A new block opens on its reading. Anything already begun opens on the lab.
  const block0 = upNext && chapterFor(upNext.id);
  const initial = chapterFor(current)
    ? current!
    : upNext && upNext === following && upNext !== unfinished && block0?.labs[0] === upNext
      ? block0.id
      : (upNext?.id ?? chapters[0].id);
  const [selected, setSelected] = useState(initial);
  const [filter, setFilter] = useState<Filter>('all');
  const [query, setQuery] = useState('');
  const [small, setSmall] = useState(() => !!current && !!chapterFor(current));
  const [showBackup, setShowBackup] = useState(false);
  const [backupNote, setBackupNote] = useState('');
  const scroll = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const back = useRef<HTMLButtonElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const completed = path.filter((u) => records[u.id]?.score != null);
  const due = path.filter((u) => isDueForReview(records[u.id]));
  const needle = query.toLowerCase().trim();
  const choices = chapters
    .map((b) => {
      const blockMatch = [b.title, b.summary, ...b.systems, ...b.sections.flatMap((s) => [s.title, s.text])]
        .join(' ')
        .toLowerCase()
        .includes(needle);
      return {
        ...b,
        blockMatch: !!needle && blockMatch,
        labs: b.labs.filter((u) => {
          if (maleOnly && u.sex !== 'male') return false;
          if (filter === 'review' && !isDueForReview(records[u.id])) return false;
          if (filter === 'open' && records[u.id]?.score != null) return false;
          return (
            blockMatch ||
            [u.title, u.region, u.summary, ...u.objectives, ...u.steps.flatMap((s) => [s.title, s.text])]
              .join(' ')
              .toLowerCase()
              .includes(needle)
          );
        }),
      };
    })
    .filter((b) => b.labs.length);
  const shown = choices.find((b) => b.id === selected || b.labs.some((l) => l.id === selected)) ?? choices[0];
  const matchCount = choices.reduce((sum, b) => sum + b.labs.length, 0);
  const block = chapters.find((b) => b.id === shown?.id);
  const lab =
    shown?.labs.find((l) => l.id === selected) ?? (filter !== 'all' || needle ? shown?.labs[0] : undefined);
  const lead = lab ?? shown?.labs[0];
  const roundScope = lab ? 'lab' : 'block';
  const round = lead ? practiceItems(lead, roundScope, maleOnly) : [];
  const status = records[lead?.id ?? ''] ?? {};
  const results = records[maleOnly ? 'mixed-male' : 'mixed'];
  const mixedReview = cumulativeRetry(path, results);
  const retryMixed = filter === 'review' && !needle ? mixedReview : null;
  const nextLab = shown?.labs.find((l) => records[l.id]?.score == null) ?? lead;
  // One recommended action per lab: finish the steps, then the quiz, then anything missed.
  const nextFor = (l: Practical) => {
    const r = records[l.id] ?? {};
    const questions = `${l.questions.length} questions, scored`;
    const quiz = quizzes.labs.get(l.id);
    if (quiz)
      return {
        kicker: 'Quiz not finished',
        label: `Resume quiz, ${quizPlace(quiz)}`,
        hint: 'Your answers so far are kept.',
        run: () => resume(quiz),
      };
    if (r.score != null) {
      return r.misses?.length
        ? {
            kicker: 'Retry',
            label: `Retry ${r.misses.length} missed`,
            hint: `Last score ${r.score} of ${l.questions.length}`,
            run: () => start(begin(l, 'quiz', 0, r.misses)),
          }
        : { kicker: 'Review', label: 'Retake quiz', hint: questions, run: () => start(beginRecall(l, r)) };
    }
    if (r.read)
      return { kicker: 'Lab done, quiz next', label: 'Take the quiz', hint: questions, run: () => start(begin(l, 'quiz')) };
    const step = r.step ?? 0;
    return {
      kicker: step ? 'Continue' : Object.keys(records).length ? 'Next lab' : 'Start here',
      label: step ? `Resume at step ${step + 1}` : `Start lab ${labNumber(l.id)}`,
      hint: `${l.steps.length} guided steps in 3D, about ${l.minutes} min, then a ${l.questions.length}-question quiz`,
      run: () => start(begin(l, 'learn', step)),
    };
  };
  const paneLab = lab ?? nextLab;
  const labQuiz = lab && quizzes.labs.get(lab.id);
  const upNextAction = upNext && nextFor(upNext);
  const paneAction = paneLab && nextFor(paneLab);
  const practiceButton = round.length > 0 && (
    <button className="mode-action" onClick={() => practice(practiceSession(round[0]), practiceState(round[0], roundScope))}>
      Practice {round.length} {round.length === 1 ? 'landmark' : 'landmarks'}
    </button>
  );
  const choose = (key: string) => {
    setSelected(key);
    setSmall(true);
    if (!small && window.matchMedia('(max-width: 730px)').matches) {
      requestAnimationFrame(() => back.current?.focus());
    }
    const link = new URL(location.href);
    if (link.searchParams.has('course')) {
      const chapter = chapterFor(key);
      if (chapter) link.searchParams.set('block', chapter.id);
      if (chapter?.id === key) link.searchParams.delete('lab');
      else link.searchParams.set('lab', key);
      history.replaceState(null, '', link);
    }
  };
  const openMixed = () =>
    start(begin(mixedSet(path, (records[maleOnly ? 'mixed-male' : 'mixed']?.round ?? -1) + 1), 'quiz'));
  useEffect(() => {
    if (scroll.current) scroll.current.scrollTop = 0;
  }, [block?.id, lab?.id]);
  useEffect(() => {
    list.current?.querySelector('[aria-current=page]')?.scrollIntoView({ block: 'nearest' });
  }, [block?.id, lab?.id, filter]);
  const goToReading = () => {
    if (block) {
      setFilter('all');
      setQuery('');
      choose(block.id);
    }
  };
  const showBackupNote = (message: string) => {
    setBackupNote(message);
    window.setTimeout(() => setBackupNote((curr) => (curr === message ? '' : curr)), 3000);
  };
  const exportProgress = () => {
    const payload = {
      app: 'Anatomy-Studio',
      version: 1,
      exportedAt: new Date().toISOString(),
      records,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `anatomy-studio-progress-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
    showBackupNote('Backup downloaded');
  };
  const importProgress = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !onRestore) return;
    if (file.size > 512 * 1024) {
      showBackupNote('Backup file exceeds 512 KB');
      return;
    }
    try {
      const raw = JSON.parse(await file.text());
      const parsed = parseProgressBackup(raw);
      if (!parsed) throw new Error('Invalid');
      onRestore({ ...records, ...parsed });
      const count = Object.keys(parsed).length;
      const skipped = Object.keys(raw.records ?? raw).length - count;
      showBackupNote(`Restored ${count} ${count === 1 ? 'record' : 'records'}${skipped ? `, skipped ${skipped}` : ''}`);
    } catch {
      showBackupNote('Invalid backup file');
    }
  };
  return (
    <Modal label="Gross anatomy course" kind="course-dialog" onClose={onClose}>
      <div className="course-bar">
        <div className="course-brand">
          <BrandMark size={22} />
          <strong tabIndex={-1} data-autofocus>Gross anatomy</strong>
          <span>
            {chapters.length} blocks · {path.length} labs · {path.reduce((n, l) => n + l.questions.length, 0)}{' '}
            questions
          </span>
        </div>
        <div className="course-status">
          <span>
            {completed.length} of {path.length} labs tested
          </span>
        </div>
        <Close onClick={onClose} />
      </div>
      <div className={`curriculum ${small ? 'detail-open' : ''}`}>
        <aside className="course-nav">
          <label className="course-search">
            <Search />
            <input
              ref={search}
              type="search"
              value={query}
              placeholder="Find a system or topic"
              aria-label="Search curriculum"
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                const first = choices[0]?.labs[0];
                if (e.key !== 'Enter' || !needle || !first) return;
                e.preventDefault();
                choose(lab?.id ?? first.id);
                // The result is already on screen beside the list. On phones it opens first.
                title.current?.focus();
                requestAnimationFrame(() => title.current?.focus());
              }}
            />
          </label>
          {due.length > 0 && (
            <button
              className="course-due"
              aria-pressed={filter === 'review'}
              onClick={() => setFilter(filter === 'review' ? 'all' : 'review')}
            >
              {due.length} {due.length === 1 ? 'lab' : 'labs'} due for review
              <span>{filter === 'review' ? 'Show all' : 'Show'}</span>
            </button>
          )}
          <details className="course-filter">
          <summary>
            <ListFilter />
            <span>
              Filter <small>{[maleOnly ? 'Male labs' : 'All labs', filter === 'open' && 'Not tested', filter === 'review' && 'Due for review'].filter(Boolean).join(' · ')}</small>
            </span>
            <ChevronDown />
          </summary>
          <div className="track-select" role="group" aria-label="Model">
            <button aria-pressed={!maleOnly} onClick={() => onTrack(false)}>
              All labs
            </button>
            <button aria-pressed={maleOnly} onClick={() => onTrack(true)}>
              Male labs
            </button>
          </div>
          <div className="course-filters" role="group" aria-label="Progress">
            {(
              [
                ['all', 'Any progress', path.length],
                ['open', 'Not tested', path.length - completed.length],
                ['review', 'Due', due.length + (mixedReview ? 1 : 0)],
              ] as const
            ).map(([id, label, count]) => (
              <button key={id} aria-pressed={filter === id} onClick={() => setFilter(id)}>
                {label} <span>{count}</span>
              </button>
            ))}
          </div>
          </details>
          <div className="course-search-status" role="status" aria-live="polite">
            {needle && matchCount > 0 && `${matchCount} ${matchCount === 1 ? 'lab' : 'labs'} shown`}
          </div>
          <div className="syllabus" ref={list}>
            {choices.map((b) => (
              <div key={b.id} className={'course-group ' + (b.id === block?.id ? 'current-block' : '')}>
                <button
                  className="block-link"
                  aria-current={block?.id === b.id && !lab ? 'page' : undefined}
                  onClick={() => {
                    setFilter('all');
                    setQuery('');
                    choose(b.id);
                  }}
                >
                  <span className="block-ordinal">{ordinal(b.index)}</span>
                  <span>
                    {b.title}
                    <small>
                      {b.labs.length} {b.labs.length === 1 ? 'lab' : 'labs'} ·{' '}
                      {b.blockMatch ? 'Block matches search' : b.systems.slice(0, 2).join(' / ')}
                    </small>
                  </span>
                  {b.labs.every((l) => records[l.id]?.score != null) ? (
                    <Check className="good" />
                  ) : (
                    <ChevronRight />
                  )}
                </button>
                {(b.id === block?.id || !!needle || filter !== 'all') &&
                  b.labs.map((u) => {
                    const r = records[u.id];
                    return (
                      <button
                        key={u.id}
                        className="lab-link"
                        aria-label={u.title}
                        aria-current={lab?.id === u.id ? 'page' : undefined}
                        onClick={() => choose(u.id)}
                      >
                        <img alt="" src={`./plates/${u.id}.png`} />
                        <span>
                          <small>
                            Lab {labNumber(u.id)}
                            {!maleOnly && (u.sex === 'male' ? ' · Male' : ' · Female')} ·{' '}
                            {quizzes.labs.has(u.id)
                              ? `Quiz ${quizPlace(quizzes.labs.get(u.id)!)}`
                              : r?.score == null && r?.read
                              ? 'Quiz next'
                              : r?.score == null && r?.step
                                ? `Step ${r.step + 1} of ${u.steps.length}`
                                : `${u.minutes} min`}
                          </small>
                          {u.title}
                        </span>
                        {r?.score != null ? (
                          <span className="lab-badges">
                            {isDueForReview(r) && <em className="due-pill">Due</em>}
                            <b className={r.misses?.length ? 'miss' : 'passed'}>
                              {r.score}/{u.questions.length}
                            </b>
                          </span>
                        ) : (
                          <ChevronRight />
                        )}
                      </button>
                    );
                  })}
              </div>
            ))}
            {!choices.length && (
              <div className="no-lessons">
                <p role="status">
                  {query
                    ? 'No matching lessons.'
                    : filter === 'review'
                      ? retryMixed
                        ? 'Only missed course quiz questions remain.'
                        : 'No labs due for review.'
                      : 'Every lab has been tested.'}
                </p>
                <button
                  className="quiet"
                  onClick={() => {
                    setFilter('all');
                    setQuery('');
                    requestAnimationFrame(() => search.current?.focus());
                  }}
                >
                  {query ? 'Clear search' : 'Return to course'}
                </button>
              </div>
            )}
          </div>
          {allMissed && (
            <div className="launch-row">
            <button className="mixed-launch" onClick={() => quizzes.missed ? resume(quizzes.missed) : start(begin(allMissed, 'quiz'))}>
              <RotateCcw />
              <span>
                {quizzes.missed ? 'Resume missed questions' : 'Retry all missed'}
                <small>{quizzes.missed ? quizPlace(quizzes.missed).replace('q', 'Q') : <>{allMissed.questions.length} {allMissed.questions.length === 1 ? 'question' : 'questions'} from lab quizzes</>}</small>
              </span>
              <ArrowRight />
            </button>
            {quizzes.missed && (
              <button className="start-over" aria-label="Start over: missed questions" onClick={() => restart(quizzes.missed!)}>Start over</button>
            )}
            </div>
          )}
          <div className="launch-row">
          <button className="mixed-launch" onClick={quizzes.course ? () => resume(quizzes.course!) : retryMixed ? () => start(retryMixed) : openMixed}>
            {retryMixed ? <RotateCcw /> : <Shuffle />}
            <span>
              {quizzes.course ? 'Resume course quiz' : 'Course quiz'}
              <small>
                {quizzes.course
                  ? quizPlace(quizzes.course).replace('q', 'Q')
                  : retryMixed
                  ? 'Retry ' + retryMixed.order.length + ' missed'
                  : results?.score != null && results?.total === path.length
                    ? `Last score ${results.score} of ${path.length} · New round`
                    : 'One question per lab, scored'}
              </small>
            </span>
            <ArrowRight />
          </button>
          {quizzes.course && (
            <button className="start-over" aria-label="Start over: course quiz" onClick={() => restart(quizzes.course!)}>Start over</button>
          )}
          </div>
          {upNext && upNextAction && (
            <div className={`course-start${paneLab === upNext ? ' in-pane' : ''}`}>
              <span>
                <small>{upNextAction.kicker}</small>
                <strong>{upNext.title}</strong>
                <small>{upNextAction.hint}</small>
              </span>
              <button className={paneLab === upNext ? 'primary' : 'primary browse'} onClick={upNextAction.run}>
                {upNextAction.label} <ArrowRight />
              </button>
            </div>
          )}
        </aside>
        {block && lead && paneLab && paneAction ? (
          <section className="unit" aria-label="Lesson overview">
            <button className="back-to-course" ref={back} onClick={() => {
              setSmall(false);
              requestAnimationFrame(() => {
                const current = list.current?.querySelector<HTMLButtonElement>('[aria-current="page"]');
                (current ?? search.current)?.focus();
              });
            }}>
              ‹ Course contents
            </button>
            <div ref={scroll} className="unit-scroll">
              {lab ? (
                <>
                  <div className="unit-image">
                    <div>Lab {labNumber(lab.id)}</div>
                    <img src={`./plates/${lab.id}.png`} alt={lab.region + ' anatomy'} />
                    <span>
                      {lab.sex === 'female' ? 'Human Reference Atlas · Female' : 'BodyParts3D · Male'}
                    </span>
                  </div>
                  <div className="unit-copy">
                    <button className="chapter-return" onClick={goToReading}>
                      <BookOpen />
                      Block {ordinal(block.index)} · {block.title}
                      <ChevronRight />
                    </button>
                    <h2 ref={title} tabIndex={-1}>{lab.title}</h2>
                    <p>{lab.summary}</p>
                    <dl className="study-modes">
                      <div>
                        <dt>Lab</dt>
                        <dd>{lab.steps.length} guided steps on the 3D model, about {lab.minutes} min.</dd>
                      </div>
                      {practiceButton && (
                        <div>
                          <dt>Practice</dt>
                          <dd>
                            Not scored. Find landmarks without the highlight.
                            {practiceButton}
                          </dd>
                        </div>
                      )}
                      <div>
                        <dt>Quiz</dt>
                        <dd>
                          {lab.questions.length} questions, scored. Missed questions come back for review.
                          {!labQuiz && status.score == null && lab.questions.some((q) => q.correctIds?.length) && (
                            <button className="mode-action" onClick={() => start(beginRecall(lab, status))}>
                              Quiz by typing names
                            </button>
                          )}
                        </dd>
                      </div>
                    </dl>
                    <h3 className="lab-route">Steps</h3>
                    <ol className="step-links">
                      {lab.steps.map((s, i) => (
                        <li key={s.title}>
                          <button onClick={() => start(begin(lab, 'learn', i))}>
                            <span>{i + 1}</span>
                            {s.title}
                          </button>
                        </li>
                      ))}
                    </ol>
                    <h3 className="lab-route">What you will learn</h3>
                    <ul className="objectives">
                      {lab.objectives.map((o) => (
                        <li key={o}>{o}</li>
                      ))}
                    </ul>
                    <div className="case-scenario">
                      <strong>Clinical question</strong>
                      <p>{connections[lab.id]}</p>
                    </div>
                    <References sources={lab.sources} />
                  </div>
                </>
              ) : (
                <article className="chapter-reading">
                  <div className="chapter-opener">
                    <div>
                      <div className="overline">
                        Block {ordinal(block.index)} ·{' '}
                        {Math.max(
                          1,
                          Math.ceil(
                            block.sections.reduce((sum, s) => sum + s.text.split(' ').length, 0) / 185,
                          ),
                        )}{' '}
                        min read
                      </div>
                      <h2 ref={title} tabIndex={-1}>{block.title}</h2>
                      <p>{block.summary}</p>
                    </div>
                    <img alt="" src={`./plates/${lead.id}.png`} />
                  </div>
                  <div className="chapter-systems">{block.systems.join('  ·  ')}</div>
                  {block.sections.map((section) => (
                    <section key={section.title}>
                      <h3>{section.title}</h3>
                      <p>{section.text}</p>
                    </section>
                  ))}
                  <References sources={block.sources} />
                  <div className="block-practice">
                    <h3>Labs in this block</h3>
                    {shown?.labs.map((u) => (
                      <button key={u.id} onClick={() => choose(u.id)}>
                        Lab {labNumber(u.id)} · {u.title}
                        <ChevronRight />
                      </button>
                    ))}
                    {practiceButton && (
                      <p className="block-practice-note">
                        Practice is not scored. Find this block’s landmarks without the highlight.
                        {practiceButton}
                      </p>
                    )}
                  </div>
                  {chapters[block.index + 1] && (
                    <button className="next-reading" onClick={() => choose(chapters[block.index + 1].id)}>
                      Next reading · {chapters[block.index + 1].title}
                      <ArrowRight />
                    </button>
                  )}
                </article>
              )}
            </div>
            <div className="unit-actions">
              <div className={`next-action${labQuiz ? ' has-quiz' : ''}`}>
                <span>
                  <small>{lab && !labQuiz && status.score != null ? 'Your scores' : paneAction.kicker}</small>
                  {lab && !labQuiz && status.score != null ? (
                    <strong>
                      Last {status.score} of {lab.questions.length} · Best {status.best ?? status.score} of{' '}
                      {lab.questions.length}
                    </strong>
                  ) : (
                    <>
                      {!lab && <strong>{paneLab.title}</strong>}
                      <small>{paneAction.hint}</small>
                    </>
                  )}
                </span>
                <div>
                  {labQuiz && (
                    <button className="outline" onClick={() => restart(labQuiz)}>
                      Start over
                    </button>
                  )}
                  {lab && !labQuiz && status.score == null && !!status.step && !status.read && (
                    <button title="Restart lab" aria-label="Restart lab" className="outline" onClick={() => start(begin(lab))}>
                      <RotateCcw />
                    </button>
                  )}
                  {lab && (labQuiz || status.score != null || status.read) && (
                    <button className="outline" onClick={() => start(begin(lab, 'learn', status.read ? 0 : status.step))}>
                      {labQuiz && !status.read ? 'Open lab' : 'Revisit lab'}
                    </button>
                  )}
                  {lab && !labQuiz && status.score == null && !status.read && (
                    <button className="outline" onClick={() => start(begin(lab, 'quiz'))}>
                      Skip to quiz
                    </button>
                  )}
                  {lab && !labQuiz && status.score != null && !!status.misses?.length && (
                    <button
                      className="outline"
                      title="All questions in a new order. You name the highlighted structures."
                      onClick={() => start(beginRecall(lab, status))}
                    >
                      Retake quiz
                    </button>
                  )}
                  <button className="primary" onClick={paneAction.run}>
                    {paneAction.label}
                    <ArrowRight />
                  </button>
                </div>
              </div>
            </div>
          </section>
        ) : (
          <div className="course-zero">
            <GraduationCap />
            <h2>
              {retryMixed
                ? 'Missed course quiz questions'
                : filter === 'review' && !query
                  ? 'Nothing due for review'
                  : 'No labs to show'}
            </h2>
            <button className="outline" onClick={retryMixed ? () => start(retryMixed) : openMixed}>
              {retryMixed ? 'Retry ' + retryMixed.order.length + ' missed' : 'Start the course quiz'}
            </button>
          </div>
        )}
      </div>
      <div className="course-note">
        <span className="course-scope">
          <a
            href="https://github.com/anaba5is/anatomy-studio/blob/main/docs/course-map.md"
            target="_blank"
            rel="noopener noreferrer"
          >
            Course map
          </a>
          <span>Not faculty-reviewed.</span>
          <span>Progress is saved in this browser only.</span>
        </span>
        <span className="course-backup">
          {backupNote && (
            <em role="status" className="backup-note">
              {backupNote}
            </em>
          )}
          <button type="button" aria-expanded={showBackup} onClick={() => setShowBackup(!showBackup)}>
            Back up progress
            {showBackup ? <X /> : <ChevronDown />}
          </button>
          {showBackup && (
            <button type="button" onClick={exportProgress} title="Download study progress as JSON">
              <Download />
              Download
            </button>
          )}
          {onRestore && showBackup && (
            <>
              <button
                type="button"
                onClick={() => fileInput.current?.click()}
                title="Restore matching labs from JSON and keep other local progress"
              >
                <Upload />
                Restore
              </button>
              <input
                ref={fileInput}
                type="file"
                accept="application/json,.json"
                hidden
                onChange={importProgress}
              />
            </>
          )}
        </span>
      </div>
    </Modal>
  );
}

function References({ sources }: { sources: { title: string; url: string }[] }) {
  return (
    <div className="reading-references">
      <h3>Further reading</h3>
      {sources.map((s) => (
        <a key={s.url} href={s.url} target="_blank" rel="noopener noreferrer">
          {s.title}
        </a>
      ))}
    </div>
  );
}
