import { fold } from './translations/language';
import { useCourseText } from './translations/useCourseText';
import { useLanguage } from './translations/LanguageProvider';
import './library.css';
import { labPlace } from './lab-place';
import { Fragment, useEffect, useLayoutEffect, useMemo, useRef, useState, type ChangeEvent, type ReactNode } from 'react';
import type { Practical } from './practicals';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  Ellipsis,
  ListFilter,
  Map as MapIcon,
  RotateCcw,
  Search,
  Upload,
} from 'lucide-react';
import type { DrillState } from './drill-state';
import { practiceItems, practiceSession, practiceState } from './practice-round';
import { connections } from './question-links';
import { Close, Modal } from './controls';
import { BrandMark } from './BrandMark';
import { ToolMenu } from './ToolMenu';
import { dropQuiz, readQuiz, readQuizSnapshot, savedRound, startOver, withQuizLock, type UnfinishedQuiz } from './quiz-resume';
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
  chaptersFor,
  everyLab,
  labsFor,
  plate,
  thumbnail,
  parseProgressBackup,
  type Level,
} from './curriculum';

type Filter = 'all' | 'open' | 'review';
export function Library({
  current,
  records,
  start,
  practice,
  onClose,
  maleOnly: maleFilter,
  onTrack,
  level,
  onLevel,
  onRestore,
  onReset,
  readProgress,
  onQuizConflict,
  isTemporary,
}: {
  level: Level;
  onLevel: (value: Level) => void;
  maleOnly: boolean;
  onTrack: (value: boolean) => void;
  current?: string;
  records: RecordsByLesson;
  start: (s: Session, typed?: boolean) => void;
  practice: (s: Session, state: DrillState) => void;
  onClose: () => void;
  onRestore?: (records: RecordsByLesson, approved: RecordsByLesson | undefined,
    signal: AbortSignal) => Promise<RecordsByLesson | null>;
  /** Clears one lab, or every lab when none is given. */
  onReset: (lab?: Practical) => Promise<void>;
  isTemporary: () => boolean;
  onQuizConflict: () => void;
  readProgress: () => Promise<RecordsByLesson>;
}) {
  const { t, locale } = useLanguage();
  const { course, matches, retryLabel } = useCourseText();
  const quizPlace = ({ session }: UnfinishedQuiz, capital = false) =>
    t(capital ? 'Question {step} of {total}' : 'question {step} of {total}', { step: session.index + 1, total: session.order.length });
  const beginner = level === 'undergraduate';
  const maleOnly = maleFilter && !beginner;
  const path = labsFor(level, maleOnly);
  const mixedKey = maleOnly ? 'mixed-male' : 'mixed';
  const allMissed = missedReviewSet(path, records);
  // A course left open can cross a review deadline or a quiz expiry.
  const [returnedAt, setReturnedAt] = useState(0);
  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState === 'visible') setReturnedAt(Date.now());
    };
    document.addEventListener('visibilitychange', refresh);
    window.addEventListener('focus', refresh);
    window.addEventListener('pageshow', refresh);
    return () => {
      document.removeEventListener('visibilitychange', refresh);
      window.removeEventListener('focus', refresh);
      window.removeEventListener('pageshow', refresh);
    };
  }, []);
  const quizzes = useMemo(() => {
    const now = Date.now();
    const snapshot = readQuizSnapshot();
    const labs = labsFor(level, maleOnly);
    const missed = missedReviewSet(labs, records);
    return {
      labs: new Map(everyLab.flatMap((l) => {
        const quiz = readQuiz(l, now, snapshot);
        return quiz ? [[l.id, quiz] as const] : [];
      })),
      course: beginner ? null : readQuiz(mixedSet(labs, savedRound(mixedKey, snapshot)), now, snapshot),
      missed: missed && readQuiz(missed, now, snapshot),
    };
  }, [beginner, level, maleOnly, mixedKey, records, returnedAt]);
  const resume = (quiz: UnfinishedQuiz) => start(quiz.session, quiz.typed);
  const restart = (quiz: UnfinishedQuiz) => {
    withQuizLock(() => {
      const live = readQuiz(quiz.session.lesson);
      if (!live || live.at !== quiz.at) return onQuizConflict();
      dropQuiz(live.session.lesson);
      if (readQuiz(live.session.lesson)) return onQuizConflict();
      start(startOver(live.session), live.typed);
    }, onQuizConflict);
  };
  // Return to whatever the learner left most recently, wherever it sits in the course.
  const leftAt = (l: Practical) => Math.max(quizzes.labs.get(l.id)?.at ?? 0, records[l.id]?.lastStudy ?? 0);
  // An unfinished quiz stays in reach when the model filter would hide its lab.
  const unfinished = labsFor(level, false)
    .filter((l) => path.includes(l) || quizzes.labs.has(l.id))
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
      : (upNext?.id ?? chaptersFor(level)[0].id);
  const [selected, setSelected] = useState(initial);
  const [filter, setFilter] = useState<Filter>('all');
  const [query, setQuery] = useState('');
  const [small, setSmall] = useState(() => !!current && !!chapterFor(current));
  const [backupNote, setBackupNote] = useState('');
  const scroll = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const back = useRef<HTMLButtonElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const [review, setReview] = useState<{
    parsed: RecordsByLesson; skipped: number; pending: RecordsByLesson;
  } | null>(null);
  const [busy, setBusy] = useState(false);
  const [resetting, setResetting] = useState<Practical | 'all' | null>(null);
  const operation = useRef<AbortController | null>(null);
  const noteTimer = useRef<number | undefined>(undefined);
  const cancel = useRef<HTMLButtonElement>(null);
  const courseBar = useRef<HTMLDivElement>(null);
  const returning = useRef(false);
  useLayoutEffect(() => () => {
    operation.current?.abort();
    window.clearTimeout(noteTimer.current);
  }, []);
  useLayoutEffect(() => {
    if (review || resetting) cancel.current?.focus();
    else if (returning.current) {
      courseBar.current?.querySelector<HTMLButtonElement>('.course-menu > .tool-trigger')?.focus({ preventScroll: true });
    }
    returning.current = !!review || !!resetting;
  }, [review, resetting]);
  const completed = path.filter((u) => records[u.id]?.score != null);
  // A due review shows at either level, or switching would hide it.
  const due = everyLab.filter((u) => isDueForReview(records[u.id]));
  const needle = fold(query);
  const allChapters = [...chaptersFor(level), ...chaptersFor(level === 'undergraduate' ? 'preclinical' : 'undergraduate')];
  const choices = (filter === 'review' ? allChapters : chaptersFor(level))
    .map((b) => {
      const blockMatch = matches([b.title, b.summary, ...b.systems, ...b.sections.flatMap((s) => [s.title, s.text])], needle);
      return {
        ...b,
        labs: b.labs.filter((u) => {
          if (filter === 'review' && !isDueForReview(records[u.id])) return false;
          if (filter !== 'review' && maleOnly && u.sex !== 'male' && !quizzes.labs.has(u.id)) return false;
          if (filter === 'open' && records[u.id]?.score != null) return false;
          return (
            blockMatch ||
            matches([u.title, u.region, u.summary, ...u.objectives, ...u.steps.flatMap((s) => [s.title, s.text])], needle)
          );
        }),
      };
    })
    .filter((b) => b.labs.length);
  const shown = choices.find((b) => b.id === selected || b.labs.some((l) => l.id === selected)) ?? choices[0];
  const matchCount = choices.reduce((sum, b) => sum + b.labs.length, 0);
  const block = chapterFor(shown?.id);
  const nextReading = block
    ? (chapters.some((b) => b.id === block.id) ? chapters : chaptersFor('undergraduate'))[block.index + 1]
    : undefined;
  const lab =
    shown?.labs.find((l) => l.id === selected) ?? (filter !== 'all' || needle ? shown?.labs[0] : undefined);
  const lead = lab ?? shown?.labs[0];
  const roundScope = lab ? 'lab' : 'block';
  // A block round covers every lab in the block, including preclinical ones.
  const round = lead && !(beginner && !lab) ? practiceItems(lead, roundScope, maleOnly) : [];
  const status = records[lead?.id ?? ''] ?? {};
  const results = records[maleOnly ? 'mixed-male' : 'mixed'];
  const mixedReview = beginner ? null : cumulativeRetry(path, results);
  const retryMixed = filter === 'review' && !needle ? mixedReview : null;
  const nextLab = shown?.labs.find((l) => records[l.id]?.score == null) ?? lead;
  // One recommended action per lab: finish the steps, then the quiz, then anything missed.
  const nextFor = (l: Practical) => {
    const r = records[l.id] ?? {};
    const quiz = quizzes.labs.get(l.id);
    if (quiz)
      return {
        label: t('Resume quiz, {place}', { place: quizPlace(quiz) }),
        run: () => resume(quiz),
      };
    if (r.score != null) {
      return r.misses?.length
        ? {
            label: retryLabel(r.misses.length),
            run: () => start(begin(l, 'quiz', 0, r.misses)),
          }
        : { label: t('Retake quiz'), run: () => start(beginRecall(l, r)) };
    }
    if (r.read)
      return { label: t('Take the quiz'), run: () => start(begin(l, 'quiz')) };
    const step = r.step ?? 0;
    return {
      label: step ? t('Resume at step {n}', { n: step + 1 }) : t('Start lab'),
      run: () => start(begin(l, 'learn', step)),
    };
  };
  const paneLab = lab ?? nextLab;
  const labQuiz = lab && quizzes.labs.get(lab.id);
  const upNextAction = upNext && nextFor(upNext);
  const paneAction = paneLab && nextFor(paneLab);
  const practiceButton = round.length > 0 && (
    <button className="mode-action" onClick={() => practice(practiceSession(round[0]), practiceState(round[0], roundScope))}>
      {t(round.length === 1 ? 'Practice 1 landmark' : 'Practice {n} landmarks', { n: round.length })}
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
      link.searchParams.set('level', level);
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
  }, [block?.id, lab?.id, filter, level, maleOnly]);
  // The recommended action sits after the whole lab list. Begin there, not dozens of Tabs away.
  useEffect(() => {
    if (matchMedia('(pointer: coarse)').matches) {
      // A lab link opens the lab itself on a phone. Start at its title, not at the back button.
      if (small) title.current?.focus({ preventScroll: true });
      return;
    }
    const actions = document.querySelectorAll<HTMLElement>('.course-dialog :is(.course-start, .unit-actions) .primary');
    // On a short screen it can start below the fold. Leave focus on the heading there.
    [...actions].find((el) => {
      const { x, y, width, height } = el.getBoundingClientRect();
      return el.contains(document.elementFromPoint(x + width / 2, y + height / 2));
    })?.focus({ preventScroll: true });
  }, []);
  const goToReading = () => {
    if (block) {
      setFilter('all');
      setQuery('');
      choose(block.id);
    }
  };
  const showBackupNote = (message: string) => {
    setBackupNote(message);
    window.clearTimeout(noteTimer.current);
    noteTimer.current = window.setTimeout(() => setBackupNote((curr) => (curr === message ? '' : curr)), 3000);
  };
  // A backup queued behind a replacement would contain the replacement itself.
  const runOperation = async (action: (signal: AbortSignal) => Promise<void>) => {
    if (operation.current) return;
    const request = new AbortController();
    operation.current = request;
    setBusy(true);
    setBackupNote('');
    try {
      await action(request.signal);
    } finally {
      if (operation.current === request) {
        operation.current = null;
        setBusy(false);
      }
    }
  };
  const exportProgress = () => runOperation(async signal => {
    const records = await readProgress();
    if (signal.aborted) return;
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
    showBackupNote(t('Backup downloaded'));
  });
  const dismissRestore = () => {
    operation.current?.abort();
    operation.current = null;
    setBusy(false);
    setReview(null);
    setBackupNote('');
  };
  const restore = (file?: File) => runOperation(async signal => {
    if (!onRestore || (!file && !review)) return;
    try {
      let parsed = review?.parsed;
      let skipped = review?.skipped ?? 0;
      if (file) {
        const raw = JSON.parse(await file.text());
        parsed = parseProgressBackup(raw) ?? undefined;
        if (!parsed) throw new Error('Invalid');
        skipped = Object.keys(raw.records ?? raw).length - Object.keys(parsed).length;
      }
      if (!parsed || signal.aborted) return;
      const pending = await onRestore(parsed, review?.pending, signal);
      if (signal.aborted) return;
      if (pending !== null) {
        if (!review) setReview({ parsed, skipped, pending });
        else {
          setReview(null);
          showBackupNote(t('Restore not confirmed. Keep the original file.') + ' ' + t('Start again'));
        }
        return;
      }
      setReview(null);
      if (isTemporary()) {
        showBackupNote(t('Restore not confirmed. Keep the original file.'));
        return;
      }
      const count = Object.keys(parsed).length;
      showBackupNote(t(count === 1 ? 'Restored 1 record' : 'Restored {n} records', { n: count })
        + (skipped ? ', ' + t('skipped {n}', { n: skipped }) : ''));
    } catch {
      if (!signal.aborted) {
        setReview(null);
        showBackupNote(t(review ? 'Restore not confirmed. Keep the original file.' : 'Invalid backup file'));
      }
    }
  });
  const confirmReset = async () => {
    if (!resetting) return;
    await onReset(resetting === 'all' ? undefined : resetting);
    setResetting(null);
    showBackupNote(t('Progress reset'));
  };
  const closeCourse = () => {
    dismissRestore();
    onClose();
  };
  const importProgress = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 512 * 1024) return showBackupNote(t('Backup file exceeds 512 KB'));
    void restore(file);
  };
  if (review) return (
    <Modal label={t('Replace saved quiz results?')} kind="course-dialog restore-review" onClose={dismissRestore}>
      <section>
        <h2>{t('Replace saved quiz results?')}</h2>
        <p id="restore-explanation">{t('This backup would change or remove quiz results saved on this device. You can download your current progress before replacing them.')}</p>
        <div role="status">{backupNote}</div>
        <footer>
          <button className="primary" ref={cancel} aria-describedby="restore-explanation" onClick={dismissRestore}>{t('Cancel')}</button>
          <button className="outline" disabled={busy} onClick={exportProgress}><Download /> {t('Back up progress')}</button>
          <button className="outline" disabled={busy} onClick={e => { if (e.detail < 2) void restore(); }}>{t('Replace results')}</button>
        </footer>
      </section>
    </Modal>
  );
  if (resetting) {
    const heading = resetting === 'all' ? t('Reset all lab progress?') : t('Reset this lab?');
    return (
      <Modal label={heading} kind="course-dialog restore-review" onClose={() => setResetting(null)}>
        <section>
          <h2>{heading}</h2>
          {resetting !== 'all' && <p><strong>{t('Lab')} {labPlace(resetting.id)?.number} · {course(resetting.title)}</strong></p>}
          <p id="reset-explanation">{resetting === 'all'
            ? t('This clears the saved steps, quiz scores, missed questions, review dates and unfinished quizzes for every lab at both levels, and the course quiz results. Bookmarks are kept.')
            : t('This clears the saved step, quiz score, best score, missed questions, review date and any unfinished quiz for this lab. Other labs and course quiz results are kept.')}</p>
          <div role="status">{backupNote}</div>
          <footer>
            <button className="primary" ref={cancel} aria-describedby="reset-explanation" onClick={() => setResetting(null)}>{t('Cancel')}</button>
            <button className="outline" disabled={busy} onClick={exportProgress}><Download /> {t('Back up progress')}</button>
            <button className="outline" disabled={busy} onClick={e => { if (e.detail < 2) void confirmReset(); }}>{t('Reset progress')}</button>
          </footer>
        </section>
      </Modal>
    );
  }
  return (
    <Modal label={t('Gross anatomy course')} kind="course-dialog" onClose={closeCourse}>
      <div ref={courseBar} data-notice={!!backupNote || undefined} className={`course-bar ${small ? 'detail-open' : ''}`}>
        <button className="back-to-course" ref={back} onClick={() => {
          setSmall(false);
          requestAnimationFrame(() => {
            const current = list.current?.querySelector<HTMLButtonElement>('[aria-current="page"]');
            (current ?? search.current)?.focus();
          });
        }}>
          <ChevronLeft /> {t('Course contents')}
        </button>
        <div className="course-brand">
          <BrandMark size={22} />
          <strong tabIndex={-1} data-autofocus>{t('Gross anatomy')}</strong>
        </div>
        <span className="course-status" role="status">
          {backupNote || (completed.length > 0 && t('{n} of {total} labs tested', { n: completed.length, total: path.length }))}
        </span>
        <ToolMenu className="course-menu" label={t('More options')} trigger={<Ellipsis aria-hidden="true" />}>
          <button disabled={busy} onClick={exportProgress} title={t('Download study progress as JSON')}>
            <Download /> {t('Back up progress')}
          </button>
          {onRestore && (
            <button disabled={busy} onClick={() => fileInput.current?.click()}
              title={t('Restore matching labs from JSON and keep other local progress')}>
              <Upload /> {t('Restore')}
            </button>
          )}
          <button disabled={busy} onClick={() => { setBackupNote(''); setResetting('all'); }}>
            <RotateCcw /> {t('Reset all progress')}
          </button>
          <hr />
          <a href="https://github.com/anaba5is/anatomy-studio/blob/main/docs/course-map.md" target="_blank" rel="noopener noreferrer">
            <MapIcon /> {t('Course map')}
          </a>
        </ToolMenu>
        {/* The menu closes before the file picker answers, so the input stays outside it. */}
        <input ref={fileInput} type="file" accept="application/json,.json" hidden onChange={importProgress} />
        <Close onClick={closeCourse} />
      </div>
      {isTemporary() && <strong className="progress-warning" role="alert">{t('Progress may only last in this tab. Download a backup before leaving.')}</strong>}
      <div className={`curriculum ${small ? 'detail-open' : ''}`}>
        <aside className="course-nav">
          {/* The undergraduate labs are written in English only for now. */}
          {locale === 'en' && <div className="course-level">
            <div className="track-select" role="group" aria-label={t('Level')}>
              <button aria-pressed={beginner} onClick={() => onLevel('undergraduate')}>
                {t('Undergraduate')}
              </button>
              <button aria-pressed={!beginner} onClick={() => onLevel('preclinical')}>
                {t('Preclinical')}
              </button>
            </div>
          </div>}
          <div className="course-search">
            <label>
            <Search />
            <input
              ref={search}
              type="search"
              value={query}
              placeholder={t('Find a system or topic')}
              aria-label={t('Search curriculum')}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.nativeEvent.isComposing || e.nativeEvent.keyCode === 229) return;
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
            <ToolMenu className={`course-filter${filter !== 'all' || maleOnly ? ' is-active' : ''}`} label={t('Filter')} trigger={<ListFilter aria-hidden="true" />}>
              {!beginner && (
                <>
                  <button aria-pressed={!maleOnly} onClick={() => onTrack(false)}>{t('All labs')} {!maleOnly && <Check />}</button>
                  <button aria-pressed={maleOnly} onClick={() => onTrack(true)}>{t('Male labs')} {maleOnly && <Check />}</button>
                  <hr />
                </>
              )}
              {([['all', 'Any progress'], ['open', 'Not tested'], ['review', 'Due']] as const).map(([id, label]) => (
                <button key={id} aria-pressed={filter === id} onClick={() => setFilter(id)}>
                  {t(label)} {filter === id && <Check />}
                </button>
              ))}
            </ToolMenu>
          </div>
          {due.length > 0 && (
            <button
              className="course-due"
              aria-pressed={filter === 'review'}
              onClick={() => setFilter(filter === 'review' ? 'all' : 'review')}
            >
              {t(due.length === 1 ? '1 lab due for review' : '{n} labs due for review', { n: due.length })}
              <span>{filter === 'review' ? t('Show all') : t('Show')}</span>
            </button>
          )}
          <div className="course-search-status" role="status" aria-live="polite">
            {needle && matchCount > 0 && t(matchCount === 1 ? '1 lab shown' : '{n} labs shown', { n: matchCount })}
          </div>
          {/* One Tab stop for the whole list. The arrow keys move through it. */}
          <div className="syllabus" ref={list} onKeyDown={(event) => {
            const rows = [...event.currentTarget.querySelectorAll<HTMLElement>('.block-link, .lab-link')];
            const at = rows.indexOf(event.target as HTMLElement);
            const to = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: rows.length - 1 }[event.key];
            if (at < 0 || to === undefined) return;
            event.preventDefault();
            rows[Math.max(0, Math.min(rows.length - 1, to))].focus();
          }}>
          {allMissed && (
            <div className="launch-row">
            <button className="mixed-launch" onClick={() => quizzes.missed ? resume(quizzes.missed) : start(begin(allMissed, 'quiz'))}>
              <span>
                {quizzes.missed ? t('Resume missed questions') : t('Retry all missed')}
                <small>{quizzes.missed ? quizPlace(quizzes.missed, true) : t(allMissed.questions.length === 1 ? '1 question from lab quizzes' : '{n} questions from lab quizzes', { n: allMissed.questions.length })}</small>
              </span>
            </button>
            {quizzes.missed && (
              <button className="start-over" aria-label={t('Start over: missed questions')} onClick={() => restart(quizzes.missed!)}>{t('Start over')}</button>
            )}
            </div>
          )}
            {choices.map((b, i) => (
              <Fragment key={b.id}>
              {'semester' in b && (b.semester !== (choices[i - 1] as typeof b | undefined)?.semester) && (
                <h3 className="course-semester">{t(b.semester === 1 ? 'First semester' : 'Second semester')}</h3>
              )}
              <div className={'course-group ' + (b.id === block?.id ? 'current-block' : '')}>
                <button
                  className="block-link"
                  aria-current={block?.id === b.id && !lab ? 'page' : undefined}
                  tabIndex={block?.id === b.id && !lab ? 0 : -1}
                  onClick={() => {
                    setFilter('all');
                    setQuery('');
                    choose(b.id);
                  }}
                >
                  <span>{course(b.title)}</span>
                  {b.labs.every((l) => records[l.id]?.score != null) && <Check className="good" />}
                </button>
                {b.labs.map((u) => {
                    const r = records[u.id];
                    const note = [
                      !beginner && !maleOnly && u.sex === 'female' && t('Female'),
                      quizzes.labs.has(u.id)
                        ? quizPlace(quizzes.labs.get(u.id)!)
                        : r?.score != null
                          ? ''
                          : r?.read
                            ? t('Quiz next')
                            : r?.step
                              ? t('Step {step} of {total}', { step: r.step + 1, total: u.steps.length })
                              : '',
                    ].filter(Boolean).join(', ');
                    return (
                      <button
                        key={u.id}
                        className="lab-link"
                        aria-current={lab?.id === u.id ? 'page' : undefined}
                        tabIndex={lab?.id === u.id ? 0 : -1}
                        onClick={() => choose(u.id)}
                      >
                        <img alt="" src={thumbnail(u.id)} loading="lazy" width={43} height={43} />
                        <span>
                          <i className="lab-number">{labPlace(u.id)?.number}</i>
                          {course(u.title)}
                          {note && <small>{note}</small>}
                        </span>
                        {r?.score != null && (
                          <span className="lab-badges">
                            {isDueForReview(r) && <em className="due-pill">{t('Due')}</em>}
                            <b className={r.misses?.length ? 'miss' : 'passed'}>
                              {r.score}/{u.questions.length}
                            </b>
                          </span>
                        )}
                      </button>
                    );
                  })}
              </div>
              </Fragment>
            ))}
            {!choices.length && (
              <div className="no-lessons">
                <p role="status">
                  {query
                    ? t('No matching lessons.')
                    : filter === 'review'
                      ? retryMixed
                        ? t('Only missed course quiz questions remain.')
                        : t('No labs due for review.')
                      : t('Every lab has been tested.')}
                </p>
                <button
                  className="quiet"
                  onClick={() => {
                    setFilter('all');
                    setQuery('');
                    requestAnimationFrame(() => search.current?.focus());
                  }}
                >
                  {query ? t('Clear search') : t('Return to course')}
                </button>
              </div>
            )}
          {!beginner && <div className="launch-row">
          <button className="mixed-launch" onClick={quizzes.course ? () => resume(quizzes.course!) : retryMixed ? () => start(retryMixed) : openMixed}>
            <span>
              {quizzes.course ? t('Resume course quiz') : t('Course quiz')}
              <small>
                {quizzes.course
                  ? quizPlace(quizzes.course, true)
                  : retryMixed
                  ? retryLabel(retryMixed.order.length)
                  : results?.score != null && results?.total === path.length
                    ? t('Last score {n} of {total} · New round', { n: results.score, total: path.length })
                    : t('One question per lab, scored')}
              </small>
            </span>
          </button>
          {quizzes.course && (
            <button className="start-over" aria-label={t('Start over: course quiz')} onClick={() => restart(quizzes.course!)}>{t('Start over')}</button>
          )}
          </div>}
            <p className="course-scope">
              {t('Not faculty-reviewed.')} {!isTemporary() && t('Progress is saved in this browser only.')}
            </p>
          </div>
          {upNext && upNextAction && (
            <div className="course-start glass-bar">
              <strong>{course(upNext.title)}</strong>
              <button className="primary" onClick={upNextAction.run}>{upNextAction.label}</button>
            </div>
          )}
        </aside>
        {block && lead && paneLab && paneAction ? (
          <section className="unit" aria-label={t('Lesson overview')}>
            {/* First in the pane, so the next action is a Tab away. It floats at the bottom. */}
            <div className="unit-actions glass-bar">
                {lab && !labQuiz && status.score != null ? (
                  <span>{t('Last {last} of {total} · Best {best} of {total}', { last: status.score, best: status.best ?? status.score, total: lab.questions.length })}</span>
                ) : !lab && <strong>{course(paneLab.title)}</strong>}
                <div>
                  {labQuiz && (
                    <button className="outline" onClick={() => restart(labQuiz)}>
                      {t('Start over')}
                    </button>
                  )}
                  {lab && !labQuiz && status.score == null && !!status.step && !status.read && (
                    <button title={t('Restart lab')} aria-label={t('Restart lab')} className="outline" onClick={() => start(begin(lab))}>
                      <RotateCcw />
                    </button>
                  )}
                  {lab && (labQuiz || status.score != null || status.read) && (
                    <button className="outline" onClick={() => start(begin(lab, 'learn', status.read ? 0 : status.step))}>
                      {labQuiz && !status.read ? t('Open lab') : t('Revisit lab')}
                    </button>
                  )}
                  {lab && !labQuiz && status.score == null && !status.read && (
                    <button className="outline" onClick={() => start(begin(lab, 'quiz'))}>
                      {t('Skip to quiz')}
                    </button>
                  )}
                  {lab && !labQuiz && status.score != null && !!status.misses?.length && (
                    <button
                      className="outline"
                      title={t('All questions in a new order. You name the highlighted structures.')}
                      onClick={() => start(beginRecall(lab, status))}
                    >
                      {t('Retake quiz')}
                    </button>
                  )}
                  <button className="primary" onClick={paneAction.run}>
                    {paneAction.label}
                  </button>
                </div>
            </div>
            <div ref={scroll} className="unit-scroll">
              {lab ? (
                <>
                  <header className="course-opener">
                    <div>
                      <p className="lab-place">{t('Lab')} {labPlace(lab.id)?.number} · {course(block.title)}</p>
                      <h2 ref={title} tabIndex={-1}>{course(lab.title)}</h2>
                      <p>{course(lab.summary)}</p>
                      <p className="course-facts">
                        {t('{steps} guided steps in 3D, about {min} min, then a {n}-question quiz', { steps: lab.steps.length, min: lab.minutes, n: lab.questions.length })}
                      </p>
                    </div>
                    <img src={plate(lab.id)} alt={t('{region} anatomy', { region: course(lab.region) })} />
                  </header>
                  <div className="unit-copy">
                    <ol className="step-links" aria-label={t('Steps')}>
                      {lab.steps.map((s, i) => (
                        <li key={s.title}>
                          <button onClick={() => start(begin(lab, 'learn', i))}>
                            <span>{i + 1}</span>
                            {course(s.title)}
                          </button>
                        </li>
                      ))}
                    </ol>
                    <div className="course-options">
                      {practiceButton}
                      {!labQuiz && status.score == null && lab.questions.some((q) => q.correctIds?.length) && (
                        <button className="mode-action" onClick={() => start(beginRecall(lab, status))}>
                          {t('Quiz by typing names')}
                        </button>
                      )}
                    </div>
                    <div className="case-scenario">
                      <strong>{t('Clinical question')}</strong>
                      <p>{course(connections[lab.id])}</p>
                    </div>
                    <details className="objectives">
                      <summary>{t('What you will learn')} <ChevronRight /></summary>
                      <ul>
                        {lab.objectives.map((o) => (
                          <li key={o}>{course(o)}</li>
                        ))}
                      </ul>
                    </details>
                    <References sources={lab.sources}>
                      <button onClick={goToReading}>{course(block.title)}</button>
                    </References>
                    {(records[lab.id] || labQuiz) && (
                      <button className="reset-lab" onClick={() => { setBackupNote(''); setResetting(lab); }}>{t('Reset this lab')}</button>
                    )}
                  </div>
                </>
              ) : (
                <article className="chapter-reading">
                  <header className="course-opener">
                    <div>
                      <h2 ref={title} tabIndex={-1}>{course(block.title)}</h2>
                      <p>{course(block.summary)}</p>
                      <p className="course-facts">
                        {Math.max(
                          1,
                          Math.ceil(
                            // Use the same estimate in every language, including those without word spaces.
                            block.sections.reduce((sum, s) => sum + s.text.split(/\s+/).length, 0) / 185,
                          ),
                        )}{' '}
                        {t('min read')}
                      </p>
                    </div>
                    <img alt="" src={plate(lead.id)} />
                  </header>
                  {block.sections.map((section) => (
                    <section key={section.title}>
                      <h3>{course(section.title)}</h3>
                      <p>{course(section.text)}</p>
                    </section>
                  ))}
                  <References sources={block.sources} />
                  <div className="block-practice">
                    <h3>{t('Labs in this block')}</h3>
                    {shown?.labs.map((u) => (
                      <button key={u.id} onClick={() => choose(u.id)}>
                        {course(u.title)}
                      </button>
                    ))}
                    {practiceButton && (
                      <p className="block-practice-note">
                        {t('Practice is not scored. Find this block’s landmarks without the highlight.')}
                        {practiceButton}
                      </p>
                    )}
                  </div>
                  {nextReading && (
                    <button className="next-reading" onClick={() => choose(nextReading.id)}>
                      {t('Next reading')}: {course(nextReading.title)}
                    </button>
                  )}
                </article>
              )}
            </div>
          </section>
        ) : (
          <div className="course-zero">
            <h2>
              {retryMixed
                ? t('Missed course quiz questions')
                : filter === 'review' && !query
                  ? t('Nothing due for review')
                  : t('No labs to show')}
            </h2>
            {!beginner && <button className="outline" onClick={retryMixed ? () => start(retryMixed) : openMixed}>
              {retryMixed ? retryLabel(retryMixed.order.length) : t('Start the course quiz')}
            </button>}
          </div>
        )}
      </div>
    </Modal>
  );
}

function References({ sources, children }: { sources: { title: string; url: string }[]; children?: ReactNode }) {
  const { t, label, locale } = useLanguage();
  return (
    <div className="reading-references">
      <h3>{t('Further reading')}</h3>
      {children}
      {sources.map((s) => (
        <a key={s.url} title={locale !== 'en' ? s.title : undefined} href={s.url} target="_blank" rel="noopener noreferrer">
          {label(s.title)}
        </a>
      ))}
    </div>
  );
}
