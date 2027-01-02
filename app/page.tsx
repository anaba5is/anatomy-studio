import { planRestore } from './progress-restore';
import { leaveNames, takeNames } from './name-reload';
import DetailShell from './DetailShell';
import { DetailActions } from './DetailActions';
import { LanguageMenu, useEnglishOnly, useLanguage } from './translations/LanguageProvider';
import { ToolMenu } from './ToolMenu';
import { useStructureLabels } from './StructureLabels';
import { frameWider } from './study-framing';
import { studyContextIds } from './study-context';
import { shareLessonURL } from './lesson-share';
import { drillView, pickLandmark, type DrillState } from './drill-state';
import { Suspense, lazy, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  Grid2x2,
  Blend,
  Check,
  ChevronDown,
  BookOpen,
  CircleHelp,
  Code2,
  UsersRound,
  Ellipsis,
  ExternalLink,
  Columns2,
  Compass,
  Copy,
  EyeOff,
  GraduationCap,
  Hand,
  Info,
  Layers3,
  Maximize,
  Minimize,
  Minus,
  Moon,
  Move,
  Pause,
  Plus,
  RotateCcw,
  RotateCw,
  ScanLine,
  Scissors,
  Search,
  Sun,
  Undo2,
  Redo2,
  X,
} from 'lucide-react';
import {
  clearMoves,
  moveAndSelect,
  holdSelection,
  resolveGroup,
  restoreGroup,
  undoMove,
  redoMove,
  spread,
  type Offset,
} from './dissection';
import { editBookmark } from './pin-store';
import {
  type Atlas,
  type CameraCommand,
  type Concept,
  type Part,
  type SceneState,
  type Sex,
  type SystemId,
  type View,
  systemName,
  edition,
  nativeExclusions,
  missingVesselSource,
} from './anatomy';

import { displayName, getRegions, nativeCatalog, prewarmSearchIndex } from './discovery';
import { SYSTEM_SPREAD, EXPLORE_END } from './explosion-layout';
import { Inventory, SeparationDock, type PartFilter, filterParts, emptyFilter } from './Inventory';
import { Close, IconButton, Modal, ViewCube } from './controls';
import { Picker } from './Picker';
import { Layers, ModelPicker, SearchDialog, type PeelRegion, type RegionDepthState } from './Explore';
import {
  type Session,
  type RecordsByLesson,
  type Region,
  begin,
  beginRecall,
  initial,
  lessonScene,
  linkedLesson,
  gradeRecallAnswer,
  sourceLesson,
  mixedSet,
  spotterSet,
  recordSession,
  advanceReading,
  readLocal,
  createProgressStore,
  writeLocal,
  organSystems,
  searchScene,
  femaleOverviewExclusions,
  maleOverviewExclusions,
  visibleIds,
  verifiedScene,
  canReuseExplorer,
  reviewScene,
  resultScene,
  answerParts,
} from './studio';
import { dropAllQuizzes, dropQuiz, quizCursor, readQuiz, withQuizLock } from './quiz-resume';
import AnatomyScene from './scene';
import { activeSystems, focusSelection, parseComparePreset, parseSection, sectionName, resolvePin, sanitizePins, lookupSelection, resolveSpotter, selectionKey, spotterURL, structureURL, type ComparePresetId } from './explorer-state';
import { normalizeOntologyCode, resolveOntology, type OntologyScheme } from './ontology';
import { boneSource, boneRegions } from './osteology';
import { cubeRotation } from './scene-math';
import { abdomenLayers, abdomenLayerElements } from './abdomen-layers';
import {
  lowerLimbLayers,
  lowerLimbLayerElements,
  upperLimbLayers,
  upperLimbLayerElements,
} from './limb-layers';
import {
  backLayers,
  backLayerElements,
  neckLayers,
  neckLayerElements,
  pelvisLayers,
  pelvisLayerElements,
} from './region-layers';
import { thoraxLayers, thoraxLayerElements } from './thorax-layers';
import { guides, guideFor, hiddenGuides, toggleGuideContext, withGuides } from './guides';
import { studyInThorax, thoraxTopicFor, thoraxTopics } from './thorax-topics';
import { BrandMark } from './BrandMark';
import { ModelProgress, useModel, useViewReady } from './model-resource';
import { basics, more, shortcuts, type GuideRow } from './guide-controls';
import { bodyIncomplete, wholeBody } from './whole-body';
import { canPairCT, initialCut } from './ct-reference';
import { freshHints, plainVisit, type HintProgress } from './first-hints';
import type { Level } from './curriculum';
import type { NameTask, Practical } from './practicals';
import { captioned, handwritten, wholeNames } from './captions';
import { choiceOrder } from './choice-order';
import { useLabelPractice } from './use-label-practice';
import type { TurnListener } from './FirstHints';
import { loadAgain } from './load-again';

const FirstHints = lazy(() => loadAgain(() => import('./FirstHints').then((m) => ({ default: m.FirstHints }))));
const EarStudy = lazy(() => loadAgain(() => import('./EarStudy')));
const Library = lazy(() => loadAgain(() => import('./Library').then((m) => ({ default: m.Library }))));
const Study = lazy(() => loadAgain(() => import('./Study').then((m) => ({ default: m.Study }))));
const LabelPractice = lazy(() => loadAgain(() => import('./LabelPractice').then((m) => ({ default: m.LabelPractice }))));
const Compare = lazy(() => loadAgain(() => import('./Compare').then((m) => ({ default: m.Compare }))));
const CrossSection = lazy(() => loadAgain(() => import('./CrossSection').then((m) => ({ default: m.CrossSection }))));

const ROUTE_PARAMS = [
  'structure', 'fma', 'uberon', 'concept', 'spotter', 'isolate', 'fade',
  'practical', 'practice', 'landmark', 'step', 'quiz', 'region', 'body',
  'layout', 'section', 'course', 'round', 'model', 'track', 'level',
  'block', 'lab', 'ear', 'compare',
];

const urlParams = new URLSearchParams(location.search);
const isEmbed = document.documentElement.dataset.embed === '1' || urlParams.get('embed') === '1';
if (isEmbed && document.documentElement.dataset.embed !== '1') {
  document.documentElement.dataset.embed = '1';
}
const hasPracticalParam = urlParams.has('practical');
const startMaleOnly =
  urlParams.get('track') === 'male' ||
  (!hasPracticalParam && urlParams.get('track') !== 'all' && readLocal('coreOnly', true));
// A shared course link opens at the preclinical level unless it names one, as it did before levels existed.
const linkedLevel = urlParams.get('level');
const startLevel: Level = linkedLevel === 'undergraduate' || linkedLevel === 'preclinical'
  ? linkedLevel
  : ['lab', 'block', 'track'].some((name) => urlParams.has(name))
    ? 'preclinical'
    : readLocal<Level>('courseLevel', Object.keys(readLocal('lessons', {})).length ? 'preclinical' : 'undergraduate');
// Remember the starting level, so a new learner's first score does not move them to the preclinical one.
if (startLevel !== linkedLevel && !['lab', 'block', 'track'].some((name) => urlParams.has(name))) writeLocal('courseLevel', startLevel);
const startBones = urlParams.get('model') === 'bonehub' && !hasPracticalParam;
const initialCompare = !hasPracticalParam ? parseComparePreset(urlParams.get('compare')) : null;
const canOpenStructure = !urlParams.get('spotter') && !hasPracticalParam && !initialCompare && !urlParams.has('course');
const initialStructure = canOpenStructure ? urlParams.get('structure') : null;
const initialOntology: { raw: string; scheme?: OntologyScheme } | null =
  canOpenStructure && !initialStructure
    ? urlParams.get('fma')
      ? { raw: urlParams.get('fma')!, scheme: 'fma' }
      : urlParams.get('uberon')
        ? { raw: urlParams.get('uberon')!, scheme: 'uberon' }
        : urlParams.get('concept')
          ? { raw: urlParams.get('concept')! }
          : null
    : null;
const initialSpotter = !hasPracticalParam && !initialCompare && !urlParams.has('course')
  ? urlParams.get('spotter') : null;
const startingSex: Sex = startBones
  ? 'female'
  : (urlParams.get('body') ?? readLocal('body', 'male' as Sex)) === 'female'
    ? 'female'
    : 'male';
const compactQuery = '(max-width: 850px), (max-height: 550px)';
const startEar = !hasPracticalParam && !initialCompare && urlParams.get('model') === 'ear';
type Overlay = 'copy' | 'search' | 'library' | 'info' | 'ear' | null;
const cache = new Map<string, Atlas>();
const arrivedPlain = plainVisit(urlParams);
const hintsSeen = readLocal('hintsSeen', false);
// Anyone with a saved model, progress or bookmarks has been here before.
const firstVisit = !isEmbed && arrivedPlain && !hintsSeen && ['body', 'lessons', 'undergraduateLessons', 'pins'].every((key) => readLocal(key, null) === null);

function GuideRows({ rows, touch, exploring }: { rows: GuideRow[]; touch: boolean; exploring: boolean }) {
  const { label } = useLanguage();
  return (
    <div className="control-rows">
      {rows.filter((row) => exploring || !row.explore).map((row) => (
        <div key={label(row.does)} className="control-row">
          <span>{label(row.does)}</span>
          <span>{label(touch && row.touch ? row.touch : row.how)}</span>
        </div>
      ))}
    </div>
  );
}

export default function Home() {
  const { t, label: ui, searchTerm, acceptsAnswer, locale, anatomy, terms } = useLanguage();
  const contribute = locale === 'en' ? './contribute/' : `./contribute/${locale}/`;
  const [maleOnly, setMaleOnly] = useState(startMaleOnly);
  const [courseSelection, setCourseSelection] = useState<string | undefined>(
    urlParams.get('lab') ?? urlParams.get('block') ?? undefined,
  );
  function openCourse(id?: string) {
    setCourseSelection(id);
    setOverlay('library');
  }
  function setTrack(value: boolean) {
    setMaleOnly(value);
    writeLocal('coreOnly', value);
    const url = new URL(location.href);
    if (url.searchParams.has('course')) {
      url.searchParams.set('track', value ? 'male' : 'all');
      history.replaceState(null, '', url);
    }
  }
  const [level, setLevel] = useState<Level>(startLevel);
  function chooseLevel(value: Level) {
    setLevel(value);
    writeLocal('courseLevel', value);
    const url = new URL(location.href);
    if (url.searchParams.has('course')) {
      url.searchParams.set('level', value);
      history.replaceState(null, '', url);
    }
  }
  const [sex, setSex] = useState<Sex>(startingSex);
  const [boneMode, setBoneMode] = useState(startBones);
  const [compareMode, setCompareMode] = useState(!!initialCompare);
  const [comparePreset, setComparePreset] = useState<ComparePresetId>(initialCompare ?? 'pelvis-bones');

  const [dark, setDark] = useState(() => readLocal('dark', false));
  const [room, setRoom] = useState(() => matchMedia(compactQuery).matches);
  const [closed, setClosed] = useState(room);
  const layersShell = useRef<HTMLDivElement>(null);
  const openLayersButton = useRef<HTMLButtonElement>(null);
  const exploreTab = useRef<HTMLButtonElement>(null);
  const lastFocusInLayers = useRef(false);
  const wasMobileLayersOpen = useRef(false);
  const [dualPanels, setDualPanels] = useState(() => window.innerWidth >= 960);
  const [earStart, setEarStart] = useState(urlParams.get('ear') ?? 'ZA:ear-l');
  const [overlay, setOverlay] = useState<Overlay>(
    startEar ? 'ear' : urlParams.has('course') && !hasPracticalParam && !initialCompare ? 'library' : null,
  );
  const [bootingPractical, setBootingPractical] = useState(hasPracticalParam);
  const [run, setRun] = useState<Session | null>(null);
  const cursor = useRef<ReturnType<typeof quizCursor> | null>(null);
  const grading = useRef(false);
  const copyTimer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(copyTimer.current), []);
  const [progressStore] = useState(createProgressStore);
  const [records, setRecords] = useState<RecordsByLesson>(progressStore.read);
  const saveProgress = (change: (latest: RecordsByLesson) => RecordsByLesson) =>
    progressStore.save(change).then(setRecords);
  const [showHint, setShowHint] = useState(() => readLocal('controlsHint', true));
  const [infoTab, setInfoTab] = useState<'controls' | 'sources'>('controls');
  const [isTouch] = useState(() => matchMedia('(pointer: coarse)').matches);
  const [hints, setHints] = useState<HintProgress | null>(() => showHint && firstVisit ? freshHints : null);
  const turnListener = useRef<TurnListener | null>(null);
  const cameraFacing = useRef<[number, number, number] | null>(null);
  const toggleHint = (next: boolean) => {
    setShowHint(next);
    writeLocal('controlsHint', next);
    if (!next) endHints();
  };
  function endHints() {
    setHints(null);
    writeLocal('hintsSeen', true);
  }
  const openInfo = (tab: 'controls' | 'sources' = 'controls') => {
    setInfoTab(tab);
    setOverlay('info');
  };
  const unit = run ? sourceLesson(run) : null;
  const body = unit?.sex ?? sex;
  const [reuseExplorer, setReuseExplorer] = useState(false);
  const pack = !!run && run.lesson.id !== 'spotter' && !reuseExplorer && import.meta.env.PROD;
  const bones = boneMode && (!run || run.lesson.id === 'spotter') && sex === 'female';
  const studyBlock = pack && !run?.lesson.modules ? unit?.blockId : undefined;
  const assetKey = pack ? 'study-' + body + '-' + (studyBlock ?? 'mixed') : bones ? 'bonehub' : body;
  const deferExplorer =
    compareMode || bootingPractical || (startEar && overlay === 'ear') || (!run && overlay === 'library' && urlParams.has('course'));
  // The undergraduate labs are written in English only for now.
  useEnglishOnly(!!run && handwritten(run.lesson) && overlay !== 'library');
  const [reload, setReload] = useState(0);
  const source = bones ? boneSource : edition(body);
  const manifest = pack ? './models/study-' + body + '.json' : source.manifest;
  const { atlas: baseAtlas, switching, error, setError, progress } = useModel(
    cache, assetKey, deferExplorer ? null : manifest, reload, studyBlock,
  );
  // Preserve the WebGL scene when a loaded explorer opens a compatible lab.
  // The lesson's explicit list of visible IDs excludes diagram guides.
  const atlas = useMemo(() => baseAtlas && !pack && body === 'male'
    ? withGuides(baseAtlas) : baseAtlas, [baseAtlas, pack, body]);
  const [scene, setScene] = useState<SceneState>(() => initial(sex));
  const [recallMode, setRecallMode] = useState(false);
  const [chosen, setChosen] = useState<Concept | null>(null);
  const [draggingPart, setDraggingPart] = useState(false);
  const previewBridge = useRef<((ids: string[] | null) => void) | null>(null);
  const setHoverPreview = useCallback((ids: string[] | null) => {
    previewBridge.current?.(ids);
  }, []);
  const [selectionHistory, setSelectionHistory] = useState<{ items: Concept[]; index: number }>({
    items: [],
    index: -1,
  });
  const skipHistoryRef = useRef(false);
  useEffect(() => {
    setHoverPreview(null);
  }, [chosen, !!run, compareMode, body, setHoverPreview]);
  useEffect(() => {
    if (!chosen || run || compareMode) return;
    if (skipHistoryRef.current) {
      skipHistoryRef.current = false;
      return;
    }
    const key = `${chosen.id}:${chosen.elements.join(',')}`;
    setSelectionHistory((prev) => {
      const current = prev.items[prev.index];
      if (current && `${current.id}:${current.elements.join(',')}` === key) return prev;
      const base = prev.items.slice(0, prev.index + 1);
      const next = [...base, chosen].slice(-25);
      return { items: next, index: next.length - 1 };
    });
  }, [chosen, !!run, compareMode]);
  useEffect(() => {
    setSelectionHistory({ items: [], index: -1 });
  }, [body, bones]);
  const stepSelectionHistory = (delta: -1 | 1) => {
    const targetIndex = delta === -1 ? previousSelection : nextSelection;
    const target = selectionHistory.items[targetIndex];
    if (!target || !atlas || run || compareMode) return;
    skipHistoryRef.current = true;
    setSelectionHistory((prev) => ({ ...prev, index: targetIndex }));
    setHoverPreview(null);
    setChosen(target);
    setScene((s) => ({
      ...s,
      selected: target.elements,
      focus: s.isolate ? undefined : target.elements,
      rotate: false,
      reset: s.reset + 1,
    }));
  };
  // Derive temporary teaching views without resetting a dissection, offsets,
  // hidden parts or a clip plane. Selecting a new concept ends the preview.
  const [preview, setPreview] = useState<{
    owner: Concept; ids: string[]; highlight: string[]; reset: number; landmark?: boolean;
  } | null>(null);
  const activePreview = preview && preview.owner === chosen && !run && !compareMode ? preview : null;
  useEffect(() => {
    setPreview(null);
  }, [chosen, !!run, compareMode, body]);
  const [drill, setDrill] = useState<DrillState | null>(null);
  function changeDrill(next: DrillState | null, destination?: Session) {
    if (destination && next) return transition(destination, false, next);
    if (next?.item !== drill?.item) setLink(run, next);
    setDrill(next);
    // Practice hides the highlight, so a faded view from the step must not carry over.
    setScene(s => ({ ...s, ghost: false, reset: s.reset + 1 }));
  }
  const [inspect, setInspect] = useState('');
  const [inspectIds, setInspectIds] = useState<string[]>([]);
  const [bodyContext, setBodyContext] = useState(() => readLocal('bodyContext', true));
  const toggleBodyContext = () => {
    setBodyContext(!bodyContext);
    writeLocal('bodyContext', !bodyContext);
  };
  const [regionId, setRegionId] = useState<string>();
  const [regionDepth, setRegionDepth] = useState<RegionDepthState>(null);
  const [regionTab, setRegionTab] = useState(false);
  const [presetId, setPresetId] = useState('default');
  const [pins, setPins] = useState(() => sanitizePins(readLocal('pins', null)));
  const [hidden, setHidden] = useState<string[]>([]);
  const [filter, setFilter] = useState<PartFilter>(emptyFilter);
  const rangeRef = useRef<HTMLSpanElement>(null);
  const [gridStart, setGridStart] = useState(0);
  const inventory = !run && scene.explode === 1;
  const dissect = !run && !inventory && !scene.isolate && !!scene.dissection;
  const slicing = !run && !inventory && !!scene.clip;
  const labMove = !drill && run?.phase === 'learn' && !!scene.moveParts;
  const labMoved = !drill && run?.phase === 'learn' && Object.keys(scene.offsets ?? {}).length > 0;
  const skinId = body === 'female' ? 'HRAF0003' : 'FJ2810';
  const hasSkin = !!atlas?.parts.some((p) => p.id === skinId);
  function toggleStudyMove() {
    if (run?.phase !== 'learn' || drill) return;
    setInspect('');
    setInspectIds([]);
    setScene((s) =>
      s.moveParts
        // Leave the parts and the view as they are. Restore brings the step back.
        ? { ...s, moveParts: false }
        : { ...s, hideHints: false, moveParts: true, pan: false, rotate: false },
    );
  }
  const latestEntry = scene.moveHistory?.at(-1);
  const lastMovedIds = latestEntry?.batch?.map((b) => b.id) ?? (latestEntry ? [latestEntry.id] : []);
  const lastPart =
    latestEntry && lastMovedIds.some((id) => !!scene.offsets?.[id]) ? latestEntry.id : undefined;
  const partName = (raw: string) => {
    const name = displayName(raw);
    return anatomy(name) ?? ui(name);
  };
  const putBack = dissect && !!lastPart && (!chosen || !scene.selected.includes(lastPart));
  const grid = inventory && !scene.isolate;
  const pendingStructure = useRef(initialStructure);
  const pendingOntology = useRef(initialOntology);
  const pendingSpotter = useRef(initialSpotter);
  const requestedLayout = useRef(!initialSpotter && !hasPracticalParam ? urlParams.get('layout') : null);
  const requestedSection = useRef(
    !initialSpotter && !hasPracticalParam && !initialCompare && !urlParams.has('course') ? parseSection(urlParams.get('section')) : null,
  );
  const updateRange = (first: number, last: number, total: number) => {
    if (first > 0) setGridStart(Math.floor((first - 1) / 60));
    if (rangeRef.current)
      rangeRef.current.textContent = total
        ? t('{start}–{end} of {n}', { start: first, end: last, n: total })
        : '';
  };
  const [fullscreen, setFullscreen] = useState(false);
  const [manualLink, setManualLink] = useState('');
  const [copied, setCopied] = useState(false);
  const [notice, setNotice] = useState('');
  const temporaryStudy = !!run && progressStore.isTemporary();
  useEffect(() => {
    if (temporaryStudy) setNotice('Progress may only last in this tab. Download a backup before leaving.');
  }, [temporaryStudy]);
  const [wipOpen, setWipOpen] = useState(() => {
    if (isEmbed) return false;
    try {
      return sessionStorage.getItem('anatomy-wip-dismissed') !== '1';
    } catch {
      return true;
    }
  });
  const dismissWip = () => {
    setWipOpen(false);
    try {
      sessionStorage.setItem('anatomy-wip-dismissed', '1');
    } catch {}
  };
  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(''), 3600);
    return () => window.clearTimeout(timer);
  }, [notice]);
  const [frame, setFrame] = useState({ top: 72, left: 20, right: 20, bottom: 100 });
  const aperture = useRef<HTMLDivElement>(null);
  const dock = useRef<HTMLDivElement>(null);
  const cube = useRef<HTMLDivElement>(null);
  const counter = useRef(1);
  const priorScene = useRef<SceneState>(initial(sex));
  const pendingRegion = useRef<string | undefined>(
    hasPracticalParam ? undefined : (urlParams.get('region') ?? undefined),
  );

  // Keep the camera aperture stable while the pointer owns the drag.
  const detail = !!chosen && !run;
  const hasModelControls = !!atlas || (switching && !run && !inventory);
  const showLayers = !run && !closed && !(detail && (room || !dualPanels));
  const openLayers = () => {
    setClosed(false);
    if (room || !dualPanels) clear();
  };
  const closeLayers = () => {
    setClosed(true);
    if (room) requestAnimationFrame(() => openLayersButton.current?.focus());
  };
  useEffect(() => {
    if (!room || !showLayers || compareMode || overlay || !hasModelControls) return;
    const shell = layersShell.current;
    const panel = shell?.querySelector<HTMLElement>('.layers:not(.collapsed)');
    if (!panel) return;
    const focusable = () => Array.from(panel.querySelectorAll<HTMLElement>(
      'button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), a[href], details > summary:first-of-type, [tabindex]:not([tabindex="-1"])',
    )).filter((element) => element.getClientRects().length > 0);
    (panel.querySelector<HTMLElement>('.collapse') ?? focusable()[0])?.focus();
    const trapTab = (event: KeyboardEvent) => {
      if (event.key !== 'Tab') return;
      const items = focusable();
      if (!items.length) return;
      const index = items.indexOf(document.activeElement as HTMLElement);
      if (event.shiftKey && index <= 0) {
        event.preventDefault();
        items[items.length - 1].focus();
      } else if (!event.shiftKey && (index < 0 || index === items.length - 1)) {
        event.preventDefault();
        items[0].focus();
      }
    };
    document.addEventListener('keydown', trapTab);
    return () => document.removeEventListener('keydown', trapTab);
  }, [room, showLayers, compareMode, overlay, inventory, hasModelControls]);
  useEffect(() => {
    const trackFocus = (event: FocusEvent) => {
      lastFocusInLayers.current = !!layersShell.current?.contains(event.target as Node);
    };
    document.addEventListener('focusin', trackFocus);
    return () => document.removeEventListener('focusin', trackFocus);
  }, []);
  useEffect(() => {
    if (wasMobileLayersOpen.current && room && !showLayers && !overlay && !compareMode && !run && !detail && lastFocusInLayers.current) {
      requestAnimationFrame(() => openLayersButton.current?.focus());
    }
    wasMobileLayersOpen.current = room && showLayers && !compareMode;
  }, [room, showLayers, overlay, compareMode, !!run, detail]);
  const parts = useMemo(() => new Map(atlas?.parts.map((p) => [p.id, p])), [atlas]);
  const native = presetId === 'native' && !bones && !run;
  const catalog = useMemo(() => atlas && native ? nativeCatalog(atlas) : atlas, [atlas, native]);
  const historyIndex = (delta: -1 | 1) => {
    let i = selectionHistory.index + delta;
    while (catalog && selectionHistory.items[i] && missingVesselSource(catalog, selectionHistory.items[i])) i += delta;
    return i;
  };
  const previousSelection = historyIndex(-1), nextSelection = historyIndex(1);
  const canGoBack = !run && !compareMode && previousSelection >= 0;
  const canGoForward = !run && !compareMode && nextSelection < selectionHistory.items.length;
  const regions = useMemo(
    () => catalog ? (bones ? boneRegions(catalog) : getRegions(catalog)).filter(r => r.elements.length) : [],
    [catalog, bones],
  );
  const linkKey = useMemo(() => catalog && chosen && !run
    ? selectionKey(catalog, chosen) : null, [catalog, chosen, run]);
  const guide = sex === 'male' && !run ? guides.find(g=>g.id===regionId) : undefined;
  const linkedThorax = guide && thoraxTopics.find(t => t.guide.id === guide.id);
  const region = guide ?? regions.find((r) => r.id === regionId);
  const lungSurfaces = useMemo(
    () =>
      new Set(atlas?.concepts.find((c) => c.id === (sex === 'male' ? 'FIT:lungs' : 'HRA:lungs'))?.elements),
    [atlas, sex],
  );
  const suppressed = useMemo(() => {
    if (run) return [];
    if (native && atlas) return [
      ...hidden, ...nativeExclusions(atlas),
      ...(sex === 'female' ? femaleOverviewExclusions(scene, inventory) : maleOverviewExclusions(scene)),
    ];
    if (sex==='male' && !scene.only) {
      const excluded = hiddenGuides(guide);
      return [...hidden, ...excluded, ...maleOverviewExclusions(scene)];
    }
    if (scene.regionLayout === 'lungs' && scene.only && scene.lungLayer !== 'Both') {
      const excluded = scene.only.filter((id) =>
        scene.lungLayer === 'Branches'
          ? lungSurfaces.has(id)
          : !lungSurfaces.has(id) && !/trachea|carina|main bronchus/i.test(parts.get(id)?.name ?? ''),
      );
      return [...hidden, ...excluded];
    }
    if (sex === 'female' && !scene.only) {
      return [...hidden, ...femaleOverviewExclusions(scene, inventory, presetId)];
    }
    return hidden;
  }, [
    hidden,
    native, atlas, guide, presetId,
    scene.visible,
    scene.selected,
    scene.only,
    inventory,
    run,
    sex,
    scene.regionLayout,
    scene.lungLayer,
    lungSurfaces,
    parts,
  ]);
  const inventoryParts = useMemo(() => {
    if (!inventory || !atlas) return [];
    const visibleSet = new Set(
      visibleIds(atlas, { ...scene, isolate: false, selected: [], hidden: suppressed }),
    );
    return atlas.parts.filter((p) => visibleSet.has(p.id));
  }, [inventory, atlas, scene.only, scene.visible, suppressed]);
  const filtered = useMemo(
    () => (atlas && inventory ? filterParts(atlas, inventoryParts, { ...filter, query: searchTerm(filter.query) }, terms) : []),
    [atlas, inventory, inventoryParts, filter, searchTerm, terms],
  );
  const gridIds = useMemo(() => filtered.map((p) => p.id), [filtered]);
  const sceneState = useMemo(() => {
    if (activePreview) return {
      ...initial(sex),
      only: activePreview.ids,
      selected: activePreview.highlight,
      focus: activePreview.ids,
      hideHints: !!activePreview.landmark,
      monochrome: !!activePreview.landmark && !activePreview.highlight.length,
      reset: activePreview.reset + scene.reset,
      view: scene.view,
      angle: scene.angle,
      command: scene.command,
      pan: scene.pan,
      rotate: scene.rotate,
    };
    if (run?.phase === 'learn' && drill) return drillView(run, scene, drill);
    if (run || scene.isolate) return scene;
    if (grid) return { ...scene, only: gridIds, focus: undefined, hidden: undefined };
    return suppressed.length ? { ...scene, hidden: suppressed } : scene;
  }, [scene, suppressed, grid, gridIds, run, activePreview, sex, drill]);
  const exploring = !run && !activePreview && !compareMode;
  const ready = useViewReady(progress, atlas, sceneState, exploring ? 'usable' : 'complete') && !error;
  useEffect(() => {
    if (!atlas || !ready) return;
    const warm = () => prewarmSearchIndex(atlas);
    if (typeof requestIdleCallback === 'function') {
      const id = requestIdleCallback(warm, { timeout: 2000 });
      return () => cancelIdleCallback(id);
    }
    const id = window.setTimeout(warm, 300);
    return () => clearTimeout(id);
  }, [atlas, ready]);
  // On a slow visit, more files arrive after the body is ready.
  const settled = useViewReady(progress, atlas, sceneState, exploring ? 'settled' : 'complete');
  const complete = useViewReady(progress, atlas, sceneState) && !error;
  const contextIds = useMemo(() =>
    bodyContext && hasSkin && unit && run
      ? studyContextIds(unit, sceneState, run.phase === 'learn' || !!run.attempts[run.index])
      : [],
    [bodyContext, hasSkin, unit, run, sceneState],
  );
  const visible = useMemo(() => (atlas ? visibleIds(atlas, sceneState) : []), [atlas, sceneState]);
  const active = useMemo(() => activeSystems(scene, parts), [scene, parts]);
  const [beat, setBeat] = useState(0);
  const previewTail = useRef(false);
  const inBar = !!run && (run.phase !== 'learn' || captioned(run.lesson));
  const captions = inBar && !drill;
  // The note follows the lesson while it is open. A tapped part takes over until the next caption.
  const [noteOpen, setNoteOpen] = useState(false);
  const noteFor = (id?: string) => (id ? run?.lesson.notes?.find((n) => n.ids.includes(id)) : undefined);
  const beatLabels = captions && run.phase === 'learn' ? (run.lesson.steps[run.index].beats?.[beat]?.labels ?? []) : [];
  const note = captions && noteOpen && run.phase === 'learn'
    ? (noteFor(inspectIds[0]) ?? beatLabels.map(([id]) => noteFor(id)).find((n) => n))
    : undefined;
  const openNote = (id: string) => {
    const next = noteFor(id);
    if (!next) return;
    if (next === note) return setNoteOpen(false);
    setNoteOpen(true);
    setInspect(next.name);
    setInspectIds([id]);
  };
  // Practice keeps the reading cursor in place, even when the target uses another step.
  function learningScene(active: Session, reset: number, task?: NameTask): SceneState {
    if (task) {
      const base = lessonScene({ ...active, index: task.step - 1 }, reset);
      return { ...base, selected: task.at ? [] : task.ids, sheets: task.sheets, angle: task.angle ?? base.angle };
    }
    const base = lessonScene(active, reset);
    const caption = active.lesson.steps[active.index].beats?.[beat];
    return caption ? { ...base, selected: caption.highlight ?? base.selected, angle: caption.angle ?? base.angle, sheets: caption.sheets ?? base.sheets } : base;
  }
  const naming = useLabelPractice(captions ? run.lesson as Practical : undefined, (task) => {
    setInspect('');
    setInspectIds([]);
    setScene((s) => learningScene(run!, s.reset + 1, task));
  }, (id) => parts.get(id)?.name);
  const placing = captions && run.phase === 'learn' && !!naming.task;
  const names = captions && run.phase === 'learn' ? naming.tasks : undefined;
  useLayoutEffect(() => {
    if (bootingPractical) return;
    const saved = takeNames(run?.lesson.id, run?.index ?? -1, run?.lesson.steps[run.index]?.beats?.length ?? 0, names);
    if (saved) {
      previewTail.current = saved.previewTail;
      setBeat(saved.beat);
      naming.open(saved.at, saved.typing);
    }
  }, [bootingPractical]);
  useLayoutEffect(() => {
    const at = naming.at;
    if (!run || !names || at == null || overlay || (naming.done && at === names.length - 1)) return;
    const hide = (e: PageTransitionEvent) => {
      if (!e.persisted) leaveNames(run.lesson.id, names[at].ids[0], { step: run.index, beat, at, typing: naming.typing, previewTail: previewTail.current });
    };
    window.addEventListener('pagehide', hide);
    return () => window.removeEventListener('pagehide', hide);
  }, [names, run, beat, naming.at, naming.done, naming.typing, overlay]);
  // Name the parts on the model: what the caption describes, or the answer once a question is graded.
  const taught = useMemo(() => {
    if (drill?.result) {
      const { item, picked, result } = drill;
      const id = result === 'found' && picked && item.ids.includes(picked) ? picked : item.ids[0];
      return [{ id, name: item.answer, target: true }];
    }
    if (!run || !captions) return [];
    if (placing) return naming.label ? [naming.label] : [];
    const { lesson, phase, index } = run;
    if (phase === 'learn') {
      const step = lesson.steps[index];
      const now = step.beats?.[beat];
      const lit = new Set(now?.highlight ?? step.highlight);
      const mark = (id: string) => {
        const has = lesson.notes?.find((n) => n.ids.includes(id));
        return has && (has === note ? 'open' as const : 'closed' as const);
      };
      const names = (now?.labels ?? []).map(([id, name]) => ({ id, name, target: lit.has(id), note: mark(id) }));
      // Labs captioned from their own text name what the step highlights, in the reader's language.
      if (step.sizes) {
        const own = step.highlight.map((id) => displayName(parts.get(id)?.name ?? ''));
        const whole = wholeNames(own);
        for (const [i, id] of step.highlight.entries()) {
          // Fall back to the part's own name where the whole has no translation yet.
          const english = whole[i];
          const name = anatomy(english) ?? (locale === 'en' ? english : anatomy(own[i]) ?? own[i]);
          if (english && names.length < 3 && !names.some((n) => n.name === name)) names.push({ id, name, target: true, note: undefined });
        }
      }
      const tapped = inspectIds[0];
      return tapped && inspect && !names.some((n) => n.id === tapped)
        ? [...names, { id: tapped, name: inspect, target: false, note: mark(tapped) }]
        : names;
    }
    const q = lesson.questions[run.order[index]];
    if (phase !== 'quiz' || !run.attempts[index] || !q.correctIds?.length) return [];
    // A review step can show only some of the accepted structures.
    const id = q.correctIds.find((key) => scene.selected.includes(key)) ?? q.correctIds[0];
    return [{ id, name: q.answer, target: true }];
  }, [run, captions, drill, beat, inspect, inspectIds, note, placing, naming.label, parts, anatomy, scene.selected]);
  const labels = useStructureLabels(chosen, visible, exploring && !grid && !scene.clip, taught, openNote);
  useEffect(() => { labels.clear(); }, [assetKey, compareMode, !!run]);
  const valid = useMemo(() => !unit || !atlas || verifiedScene(unit, atlas), [unit, atlas]);
  const issue =
    error || (!valid ? t('This practical does not match the loaded reference. Please return to Explore.') : '');
  // Model progress already occupies the loading position during cold starts.
  const opening = (name: string) => ready || deferExplorer
    ? <div className="loading" role="status">{ui(`Opening ${name}…`)}</div>
    : null;
  const pinEntries = useMemo(() => catalog ? pins[sex].map(saved => ({
    saved, current: resolvePin(catalog, saved),
  })) : [], [pins, sex, catalog]);
  const compatiblePins = useMemo(() => pinEntries.flatMap(({current}) => current ? [current] : []), [pinEntries]);
  const pinKeys = useMemo(() => {
    if (!catalog || !compatiblePins.length) return null;
    const keys = compatiblePins.map(c => selectionKey(catalog, c));
    return keys.every((key): key is string => !!key) ? keys : null;
  }, [compatiblePins, catalog]);
  const pinnedEntry = chosen && pinEntries.find(({ current }) =>
    current?.id === chosen.id && current.elements.join() === chosen.elements.join());
  const pinned = !!pinnedEntry;

  useEffect(() => {
    if (!hasPracticalParam) return;
    let cancelled = false;
    loadAgain(() => Promise.all([import('./curriculum'), urlParams.has('practice') ? import('./practice-round') : null]))
      .then(([{ orderedLabs, labById }, practice]) => {
        if (cancelled) return;
        const param = urlParams.get('practical');
        const lesson =
          param === 'mixed'
            ? mixedSet(
                orderedLabs.filter((l) => !startMaleOnly || l.sex === 'male'),
                Number(urlParams.get('round')),
              )
            : labById(param);
        if (lesson) {
          const linked = practice && lesson.id !== 'mixed' ? practice.linkedPractice(lesson, urlParams, startMaleOnly) : null;
          const next = linked && practice ? practice.practiceSession(linked.item) : linkedLesson(lesson, urlParams);
          const recall = next.recallRound != null;
          setRecallMode(recall);
          if (next.phase === 'quiz') cursor.current = quizCursor(next);
          setRun(next);
          setDrill(linked);
          if (urlParams.has('practice')) setLink(next, linked);
          setScene(lessonScene(next, 0, { recallMode: recall, randomizeAngle: true }));
        } else {
          setLink(null);
          setNotice('This lab is unavailable. Open Course to choose another.');
        }
        setBootingPractical(false);
      })
      .catch(() => {
        if (!cancelled) {
          setNotice('The lab could not load. Reload the page to retry.');
          setBootingPractical(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    document.querySelector('meta[name=theme-color]')?.setAttribute('content', dark ? '#202424' : '#f7f6f2');

    writeLocal('dark', dark);
  }, [dark]);
  useEffect(() => {
    const query = matchMedia(compactQuery);
    const adjust = () => {
      const focusWasInLayers = layersShell.current?.contains(document.activeElement) ||
        (lastFocusInLayers.current && document.activeElement === document.body);
      setRoom(query.matches);
      setClosed(query.matches);
      if (query.matches && focusWasInLayers) {
        requestAnimationFrame(() => openLayersButton.current?.focus());
      }
    };
    const wide = matchMedia('(min-width: 960px)');
    const onWide = () => setDualPanels(wide.matches);
    wide.addEventListener('change', onWide);
    const full = () => setFullscreen(!!document.fullscreenElement);
    query.addEventListener('change', adjust);
    document.addEventListener('fullscreenchange', full);
    return () => {
      query.removeEventListener('change', adjust);
      wide.removeEventListener('change', onWide);
      document.removeEventListener('fullscreenchange', full);
    };
  }, []);
  useLayoutEffect(() => {
    const node = aperture.current;
    if (!node) return;
    // Translated hints can wrap. Keep the resting body above the bottom controls.
    const controls = !detail && !run && !grid && !dissect && !slicing && !compareMode ? dock.current : null;
    const measure = () => {
      const r = node.getBoundingClientRect();
      const bottom = controls ? Math.min(r.bottom, controls.getBoundingClientRect().top) : r.bottom;
      const f = {
        top: r.top,
        left: r.left,
        right: window.innerWidth - r.right,
        bottom: window.innerHeight - bottom,
      };
      setFrame((old) =>
        old.left === f.left && old.right === f.right && old.top === f.top && old.bottom === f.bottom
          ? old
          : f,
      );
    };
    const observer = new ResizeObserver(measure);
    measure();
    observer.observe(node);
    if (controls) observer.observe(controls);
    window.addEventListener('resize', measure);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [showLayers, detail, !!run, room, grid, dissect, slicing, compareMode]);
  const command = (type: CameraCommand) => {
    const key = counter.current++;
    setScene((s) => ({ ...s, rotate: false, command: { key, type } }));
  };
  const setView = (view: View, angle?: number) => {
    if (drill) {
      setDrill({ ...drill, orientation: { view, angle } });
      setScene(s => ({ ...s, rotate: false, reset: s.reset + 1 }));
    } else {
      setScene(s => ({ ...s, view, angle, rotate: false, reset: s.reset + 1 }));
    }
  };
  const spinning = () => setScene((s) => ({ ...s, rotate: !s.rotate, pan: false }));
  const panning = () => setScene((s) => ({ ...s, rotate: false, moveParts: false, pan: !s.pan }));
  const toggleSlice = () =>
    setScene((s) => ({
      ...s,
      rotate: false,
      clip: s.clip ? undefined : { axis: 'y', position: initialCut(parts, visible, s), flip: false },
    }));
  // The layers panel steps aside for the image and comes back afterwards.
  const makeSectionRoom = () => {
    const before = closed;
    setClosed(true);
    return () => setClosed(before);
  };
  const reset = () => {
    labels.clear();
    if (drill) {
      setDrill({ ...drill, orientation: undefined });
      setScene(s => ({ ...s, pan: false, rotate: false, reset: s.reset + 1 }));
      return;
    }
    if (run) {
      setInspect('');
      setInspectIds([]);
      setScene((s) =>
        run.phase === 'learn'
          ? learningScene(run, s.reset + 1, naming.task)
          : { ...s, rotate: false, pan: false, reset: s.reset + 1,
              ...(run.recallRound && !run.attempts[run.index]
                ? { angle: run.lesson.questions[run.order[run.index]].angle ?? 0 } : {}) },
      );
      return;
    }
    setFilter(emptyFilter);
    setScene((s) => ({ ...initial(sex), reset: s.reset + 1 }));
    setChosen(null);
    setHidden([]);
    setRegionId(undefined);
    setRegionDepth(null);
    setPresetId('default');
  };
  const clear = () => {
    setChosen(null);
    setScene((s) => ({ ...s, selected: [], isolate: false, focus: region?.focus }));
  };
  const switchBones = (value: boolean) => {
    if (value === bones) return;
    setBoneMode(value);
    setRegionTab(value);
    setRegionId(undefined);
    setRegionDepth(null);
    setPresetId('default');
    pendingRegion.current = undefined;
    setFilter(emptyFilter);
    setHidden([]);
    setChosen(null);
    setScene(initial('female'));
    if (room) setClosed(true);
  };
  const changeSex = (next: Sex) => {
    if (next === sex) return;
    pendingRegion.current = bones ? undefined : regionId;
    if (scene.dissection) requestedLayout.current = scene.spreadBy === 'part' ? 'parts' : 'explode';
    setBoneMode(false);
    setFilter(emptyFilter);
    setChosen(null);
    setHidden([]);
    setRegionId(undefined);
    setRegionDepth(null);
    setPresetId('default');
    setScene(initial(next));
    setSex(next);
    writeLocal('body', next);
  };
  useLayoutEffect(() => {
    if (!atlas || run || !pendingRegion.current || pendingStructure.current || pendingOntology.current) return;
    const match = regions.find((r) => r.id === pendingRegion.current)
      ?? (sex==='male' ? guides.find(g=>g.id===pendingRegion.current) : undefined);
    pendingRegion.current = undefined;
    if (match) {
      setRegionTab(true);
      goRegion(match);
    }
  }, [atlas, regions, !!run]);
  useLayoutEffect(() => {
    if (atlas && !run && requestedLayout.current && !pendingStructure.current && !pendingOntology.current) {
      const mode = requestedLayout.current;
      requestedLayout.current = null;
      if (mode === 'inventory' || mode === 'parts') changeLayout(EXPLORE_END, false, 'part');
      else if (mode === 'explode' || mode === 'systems') changeLayout(SYSTEM_SPREAD, false, 'system');
    }
  }, [atlas, !!run]);
  useEffect(() => {
    if (!atlas || run || compareMode) return;
    const url = new URL(location.href);
    if (bones) url.searchParams.set('model', 'bonehub');
    else url.searchParams.delete('model');
    if (inventory) url.searchParams.set('layout', 'inventory');
    else if (scene.dissection && scene.spreadBy === 'part') url.searchParams.set('layout', 'parts');
    else if (scene.dissection) url.searchParams.set('layout', 'explode');
    else url.searchParams.delete('layout');
    if (scene.clip) url.searchParams.set('section', sectionName(scene.clip.axis));
    else if (!requestedSection.current) url.searchParams.delete('section');
    // A pasted structure link is consumed once. Remove it as soon as the
    // learner changes the selection, and never carry it into another mode.
    if (!pendingStructure.current && !pendingOntology.current) {
      if (url.searchParams.has('structure')) {
        if (!linkKey || linkKey !== url.searchParams.get('structure')) {
          url.searchParams.delete('structure');
          url.searchParams.delete('isolate');
          url.searchParams.delete('fade');
        } else {
          if (scene.isolate) url.searchParams.set('isolate', '1');
          else url.searchParams.delete('isolate');
          if (scene.ghost) url.searchParams.set('fade', '1');
          else url.searchParams.delete('fade');
        }
      }
      const ontologyParam = url.searchParams.get('fma')
        ? { raw: url.searchParams.get('fma')!, scheme: 'fma' as OntologyScheme }
        : url.searchParams.get('uberon')
          ? { raw: url.searchParams.get('uberon')!, scheme: 'uberon' as OntologyScheme }
          : url.searchParams.get('concept')
            ? { raw: url.searchParams.get('concept')! }
            : null;
      if (ontologyParam) {
        const normalizedParam = normalizeOntologyCode(ontologyParam.raw, ontologyParam.scheme);
        const resolvedParam = catalog
          ? resolveOntology(catalog, ontologyParam.raw, ontologyParam.scheme, cache.get('male'))?.concept
          : undefined;
        const stillMatches = !!chosen && (
          chosen.id.toLowerCase() === normalizedParam.toLowerCase()
          || (resolvedParam != null && chosen.id === resolvedParam.id)
        );
        if (!stillMatches) {
          url.searchParams.delete('fma');
          url.searchParams.delete('uberon');
          url.searchParams.delete('concept');
          url.searchParams.delete('isolate');
          url.searchParams.delete('fade');
        } else {
          if (scene.isolate) url.searchParams.set('isolate', '1');
          else url.searchParams.delete('isolate');
          if (scene.ghost) url.searchParams.set('fade', '1');
          else url.searchParams.delete('fade');
        }
      }
    }
    if (sex === 'female' || regionId || inventory || scene.dissection || url.searchParams.has('body'))
      url.searchParams.set('body', sex);
    if (regionId) url.searchParams.set('region', regionId);
    else url.searchParams.delete('region');
    if (url.href !== location.href) history.replaceState(null, '', url);
  }, [sex, regionId, atlas, catalog, !!run, inventory, bones, scene.dissection, scene.spreadBy, linkKey, chosen, scene.isolate, scene.ghost, scene.clip?.axis]);
  function changeLayout(value: number, sliding = false, spreadBy?: 'system' | 'part') {
    if (run) return;
    if (value === 1 || inventory) setChosen(null);
    if (value === 1) {
      if (!inventory) setFilter(emptyFilter);
      if (!room) setClosed(false);
    } else if (value > 0 && !sliding) {
      if (room) setClosed(true);
    } else if (!sliding && !room) {
      setClosed(false);
    }
    setScene((s) => {
      const next = spread(s, value, sliding && value === 0 && !!s.dissection);
      const updated = spreadBy ? { ...next, spreadBy } : next;
      return value === 1 ? { ...updated, clip: undefined } : updated;
    });
  }
  function onMoveGroup(target: Concept, delta: Offset) {
    if (run && run.phase !== 'learn') return;
    if (!target.elements.length || !target.elements.every(id => parts.has(id))) return;
    setScene(s => moveAndSelect(s, target, delta));
    if (run) {
      setInspect(displayName(target.name));
      setInspectIds(target.elements);
    } else {
      // A drag selects the part without opening its details over the layout bar.
      setChosen((open) => open && !room ? target : null);
    }
  }
  function restoreSelection(ids: string[]) {
    setScene((s) => restoreGroup(s, ids));
  }
  function restoreAll() {
    setScene((s) => ({ ...s, ...clearMoves }));
  }
  function frameSelected() {
    if (!chosen || run) return;
    setScene((s) => focusSelection(s, chosen));
  }
  function applyFilter(value: PartFilter) {
    setChosen(null);
    setFilter(value);
    setScene((s) => ({
      ...s,
      selected: [],
      focus: undefined,
      locate: undefined,
      isolate: false,
      reset: s.reset + 1,
    }));
  }
  function locate(p: Part) {
    if (room) setClosed(true);
    setChosen({ id: p.conceptId, name: p.name, elements: [p.id] });
    const key = counter.current++;
    setScene((s) => ({ ...s, selected: [p.id], locate: { key, id: p.id }, isolate: false }));
  }
  function openEar(id = 'ZA:ear-l') {
    setEarStart(id);
    setOverlay('ear');
  }
  const showSearchResult = (c: Concept) => {
    if (c.id.startsWith('ZA:ear-')) { openEar(c.id); return; }
    if (run) return;
    const illustration=guideFor(c);
    if(illustration && sex==='male'){
      setOverlay(null);
      goRegion(illustration,c);
      return;
    }
    const nativeOnly = presetId === 'native';
    setOverlay(null);
    setChosen(c);
    setRegionId(undefined);
    setRegionDepth(null);
    setHidden([]);
    setFilter(emptyFilter);
    setPresetId(nativeOnly ? 'native' : 'default');
    if (room) setClosed(true);
    setScene(s => searchScene(sex, c, s.reset + 1, nativeOnly));
  };
  const choose = (c: Concept, isolate: boolean) => {
    if (run) return;
    setOverlay(null);
    setChosen(c);
    if (room) setClosed(true);
    const outside = !!scene.only && c.elements.some((id) => !scene.only!.includes(id));
    if (outside) {
      setRegionId(undefined);
      setRegionDepth(null);
      setHidden([]);
      setPresetId('default');
    } else if (isolate) setHidden((old) => old.filter((id) => !c.elements.includes(id)));
    setScene((s) => ({
      ...s,
      ...clearMoves,
      dissection: false,
      moveParts: false,
      only: outside ? undefined : s.only,
      regionLayout: outside ? undefined : s.regionLayout,
      selected: c.elements,
      isolate,
      focus: undefined,
      rotate: false,
      explode: 0,
      pan: false,
    }));
  };
  const selectExactPart = (id: string) => {
    const p = parts.get(id);
    if (!p) return;
    if (activePreview?.landmark) {
      if (activePreview.ids.includes(id)) setPreview({...activePreview, highlight:[id]});
      return;
    }
    if (activePreview) {
      showSearchResult({ id: p.conceptId, name: p.name, elements: [id] });
      return;
    }
    if (guide?.elements.includes(id)) {
      setHidden(old => old.filter(key => key !== id));
      setChosen({ id: p.conceptId, name: p.name, elements: [id] });
      setScene(s => ({ ...s, selected: [id], isolate: false, rotate: false, focus: [id] }));
      return;
    }
    if (scene.dissection || scene.explode > 0) {
      setChosen({ id: p.conceptId, name: p.name, elements: [id] });
      setScene((s) => ({ ...s, selected: [id], rotate: false }));
      return;
    }
    const member = { id: p.conceptId, name: p.name, elements: [id] };
    if (!scene.isolate && scene.focus?.length) showSearchResult(member);
    else choose(member, scene.isolate);
  };
  const selectPart = (id: string, scope = scene.grabScope ?? 'organ') => {
    const p = parts.get(id);
    if (!p) return;
    if (run) {
      if (run.phase === 'quiz' && !recallMode) grade(id);
      if (run.phase === 'learn') {
        if (id === 'FJ2810' || id === 'HRAF0003') return;
        if (placing) return naming.tap(id);
        if (drill) {
          setDrill(pickLandmark(drill, id));
          return;
        }
        setInspect(displayName(p.name, 'en'));
        setInspectIds([id]);
        setScene((s) => ({ ...s, selected: [id], rotate: false }));
      }
      return;
    }
    if (activePreview?.landmark) {
      if (activePreview.ids.includes(id)) setPreview({...activePreview, highlight:[id]});
      return;
    }
    if (activePreview) {
      showSearchResult({ id: p.conceptId, name: p.name, elements: [id] });
      return;
    }
    if (scene.isolate || !atlas) {
      selectExactPart(id);
      return;
    }
    const group = resolveGroup(atlas, id, scope, new Set(visible));
    if (scene.dissection || scene.explode > 0) {
      setChosen(group.concept);
      setScene((s) => ({ ...s, selected: group.ids, rotate: false }));
      return;
    }
    choose(group.concept, scene.isolate);
  };
  useEffect(() => {
    if (!catalog || run || compareMode) return;
    const context = (document as Document & { modelContext?: { registerTool?: unknown } }).modelContext;
    if (!context?.registerTool) return;
    let active = true;
    let cleanup: (() => void) | undefined;
    void import('./agent-tools').then(({ registerAtlasTools }) => {
      if (active) cleanup = registerAtlasTools(catalog, showSearchResult);
    });
    return () => {
      active = false;
      cleanup?.();
    };
  }, [catalog, !!run, room, sex, presetId]);

  const applyLayers = (ids: SystemId[], preset: string) => {
    setChosen(null);
    setRegionId(undefined);
    setRegionDepth(null);
    setHidden([]);
    setPresetId(preset);
    setScene((s) => ({
      ...s,
      ...clearMoves,
      dissection: false,
      moveParts: false,
      pan: false,
      visible: ids,
      selected: [],
      isolate: false,
      only: undefined,
      regionLayout: undefined,
      focus: undefined,
      rotate: false,
      explode: 0,
      reset: s.reset + 1,
    }));
  };
  const toggle = (id: SystemId, solo: boolean) => {
    if (solo) {
      if (active.length === 1 && active[0] === id && !scene.only) {
        if (native) preset('native');
        else reset();
      } else applyLayers([id], native ? 'native' : 'custom');
      if (room) setClosed(true);
    } else {
      let next = active.includes(id) ? active.filter((x) => x !== id) : [...active, id];
      if (scene.only && region) {
        const allowed = new Set(next);
        const withinRegion = region.elements.filter((k) => {
          const p = parts.get(k);
          return p && allowed.has(p.system);
        });
        if (!active.includes(id) && !withinRegion.some((k) => parts.get(k)?.system === id)) {
          applyLayers(next, native ? 'native' : 'custom');
          return;
        }
        setChosen(null);
        setRegionDepth(null);
        setScene((s) => ({ ...s, only: withinRegion, selected: [], isolate: false, focus: region.elements }));
        return;
      }
      setChosen(null);
      setPresetId(native ? 'native' : 'custom');
      setScene((s) => ({
        ...s,
        visible: next,
        selected: [],
        isolate: false,
        focus: undefined,
        only: undefined,
        regionLayout: undefined,
        rotate: false,
      }));
    }
  };
  const preset = (id: string) => {
    if (id === 'default') {
      reset();
      return;
    }
    const present = new Set(atlas?.parts.map((p) => p.system));
    const sets: Record<string, SystemId[]> = {
      all: Array.from(present).filter((k) => k !== 'borrowed' && k !== 'donor-muscle'),
      none: [],
      organs: organSystems(sex),
      skeleton: ['skeletal'],
      vascular: ['arterial', 'venous', 'cardiac'],
      native: initial(sex).visible.filter((k) => k !== 'borrowed' && k !== 'donor-muscle'),
    };
    applyLayers(
      sets[id].filter((x) => present.has(x)),
      id === 'none' ? 'custom' : id,
    );
  };
  const defaults = initial(sex).visible.filter((id) =>
    catalog?.parts.some((p) => p.system === id) && !(native && (id === 'borrowed' || id === 'donor-muscle')));
  const altered = !!scene.only || defaults.some((id) => !scene.visible.includes(id));
  const soloSystem = !bones && !scene.only && scene.visible.length === 1 && defaults.length > 1
    ? scene.visible[0] : undefined;
  const showAll = () => applyLayers(defaults, native ? 'native' : 'default');
  const incomplete = bodyIncomplete(scene, defaults, hidden.length);
  function showWholeBody() {
    if (run) return;
    if (inventory) changeLayout(0);
    if (altered) {
      setRegionId(undefined);
      setRegionDepth(null);
      setPresetId(native ? 'native' : 'default');
    }
    // A diagram belongs to its own view.
    if (guide) setChosen(null);
    setHidden([]);
    setScene(wholeBody(guide ? { ...scene, selected: [] } : scene, defaults, hidden.length));
  }

  const goRegion = (r?: Region, result?: Concept) => {
    if (room) setClosed(true);
    if (!r) {
      if (native) {
        applyLayers(initial(sex).visible.filter(k=>k!=='borrowed' && k!=='donor-muscle'), 'native');
        return;
      }
      reset();
      return;
    }
    const topic=guides.find(g=>g.id===r.id);
    const target=topic && (result ?? topic.target);
    setChosen(target ?? null);
    setHidden([]);
    setRegionId(r.id);
    setRegionDepth(null);
    setPresetId(native && !topic ? 'native' : 'region');
    setScene((s) => ({
      ...initial(sex),
      view: topic?.view ?? (r.id === 'back' ? 'back' : 'front'),
      selected: target?.elements ?? [],
      angle: bones
        ? (
            { 'left-hand': 41, 'right-hand': -45, 'left-foot': 82, 'right-foot': -85 } as Record<
              string,
              number
            >
          )[r.id]
        : undefined,
      ...(s.dissection && !topic
        ? {
            dissection: true,
            moveParts: true,
            explode: s.explode,
            spreadBy: s.spreadBy,
            grabScope: s.grabScope,
          }
        : {}),
      regionLayout: r.id === 'lungs' || r.id === 'stomach' || r.id === 'abdomen' || r.id === 'back' ? r.id : undefined,
      lungLayer: r.id === 'lungs' && sex === 'male' && !native ? 'Surfaces' : 'Both',
      only: r.elements,
      focus: target?.elements ?? r.focus,
      reset: s.reset + 1,
    }));
  };
  useEffect(() => {
    const id = pendingStructure.current;
    const ontology = pendingOntology.current;
    if (!catalog || (!id && !ontology) || run || compareMode) return;
    pendingStructure.current = null;
    pendingOntology.current = null;
    const inThorax = pendingRegion.current === 'thorax';
    pendingRegion.current = undefined;
    requestedLayout.current = null;
    const refAtlas = sex === 'female' ? cache.get('male') : cache.get('female');
    const match = id
      ? (lookupSelection(catalog, id) ?? resolveOntology(catalog, id, undefined, refAtlas)?.concept)
      : resolveOntology(catalog, ontology!.raw, ontology!.scheme, refAtlas)?.concept;
    if (!match) {
      setNotice('This structure is unavailable in the selected reference.');
      return;
    }
    if (inThorax && sex === 'male' && thoraxTopicFor(match)) {
      setRegionTab(true);
      inspectThorax(match.id);
    } else showSearchResult(match);
    if (urlParams.get('isolate') === '1') setScene(s => ({ ...s, isolate: true, ghost: false }));
    else if (urlParams.get('fade') === '1') setScene(s => ({ ...s, ghost: true }));
  }, [catalog, run, compareMode]);
  // Runs after a linked region, layout or structure so the cut suits that view.
  useEffect(() => {
    const axis = requestedSection.current;
    if (!atlas || !axis || run || compareMode) return;
    requestedSection.current = null;
    setScene((s) => ({
      ...s,
      rotate: false,
      clip: { axis, position: axis === 'y' ? initialCut(parts, visibleIds(atlas, s), s) : 0.5, flip: false },
    }));
  }, [atlas, parts, run, compareMode]);
  useEffect(() => {
    const raw = pendingSpotter.current;
    if (!catalog || !raw || run || compareMode) return;
    pendingSpotter.current = null;
    const resolved = resolveSpotter(catalog, raw);
    if (!resolved.length) {
      setNotice('This spotter includes unavailable structures. Check the shared link and model.');
      const url = new URL(location.href);
      url.searchParams.delete('spotter');
      url.searchParams.delete('quiz');
      history.replaceState(null, '', url);
      return;
    }
    const lesson = spotterSet(catalog, resolved);
    if (!lesson.questions.length) return;
    const useRecall = urlParams.get('quiz') === 'recall';
    transition(useRecall ? beginRecall(lesson, {}) : begin(lesson, 'quiz'), false);
  }, [catalog, run, compareMode]);
  const setRegionLayer = (target: PeelRegion, depth?: number) => {
    if (!baseAtlas || !catalog || bones || regionId !== target) return;
    const layers =
      target === 'thorax'
        ? thoraxLayers(sex)
        : target === 'abdomen'
          ? abdomenLayers(sex)
          : target === 'upper-limb'
            ? upperLimbLayers(sex)
            : target === 'lower-limb'
              ? lowerLimbLayers(sex)
              : target === 'neck'
                ? neckLayers(sex)
                : target === 'back'
                  ? backLayers(sex)
                  : pelvisLayers(sex);
    if (!layers.length) return;
    setChosen(null);
    setHidden([]);
    if (depth === undefined) {
      const match = regions.find((r) => r.id === target);
      setRegionDepth(null);
      setScene((s) => ({
        ...s,
        ...clearMoves,
        only: match?.elements ?? s.only,
        selected: [],
        isolate: false,
        focus: match?.focus,
      }));
      return;
    }
    const clamped = Math.max(0, Math.min(layers.length - 1, Math.round(depth)));
    const opts = { nativeOnly: presetId === 'native' };
    const nextElements =
      target === 'thorax'
        ? thoraxLayerElements(baseAtlas, clamped)
        : target === 'abdomen'
          ? abdomenLayerElements(baseAtlas, clamped, opts)
          : target === 'upper-limb'
            ? upperLimbLayerElements(baseAtlas, clamped, opts)
            : target === 'lower-limb'
              ? lowerLimbLayerElements(baseAtlas, clamped, opts)
              : target === 'neck'
                ? neckLayerElements(baseAtlas, clamped, opts)
                : target === 'back'
                  ? backLayerElements(baseAtlas, clamped, opts)
                  : pelvisLayerElements(baseAtlas, clamped, opts);
    const allowed = new Set(catalog.parts.map(p => p.id));
    const available = nextElements.filter(id => allowed.has(id));
    if (!available.length) {
      setNotice('This layer needs the composite model. Choose Standard view in More layer options to see it.');
      return;
    }
    setRegionDepth({ region: target, depth: clamped });
    setScene((s) => ({
      ...s,
      ...clearMoves,
      only: available,
      selected: [],
      isolate: false,
      focus: undefined,
    }));
  };
  function inspectThorax(id: string) {
    if (!catalog || sex !== 'male' || native || run) return;
    const chest = regions.find(r=>r.id==='thorax');
    if (!chest) return;
    const base = regionDepth?.region === 'thorax'
      ? thoraxLayerElements(catalog, regionDepth.depth) : chest.elements;
    const target = catalog.concepts.find(c=>c.id===id);
    if (target && !thoraxTopicFor(target)) return;
    setRegionTab(true);
    setRegionId('thorax');
    setPresetId('region');
    setChosen(target ?? null);
    if (room) setClosed(true);
    setHidden(old=>old.filter(key=>!key.startsWith('GUIDE:') && !target?.elements.includes(key)));
    setScene(s=>target ? studyInThorax(catalog,s,base,target) :
      {...s, only:base, selected:[], focus:undefined, isolate:false, reset:s.reset+1});
  }
  const hideChosen = () => {
    if (!chosen) return;
    setHidden((h) => Array.from(new Set([...h, ...chosen.elements])));
    clear();
  };
  const bookmark = async () => {
    if (!chosen || !catalog) return;
    const result = await editBookmark(catalog, sex, pins[sex], chosen, pinnedEntry?.saved);
    if (result) setPins(result.pins);
    if (!result?.ok) setNotice('Try again.');
  };
  const setLink = (next: Session | null, practice: DrillState | null = null, recall = false) => {
    const url = new URL(location.href);
    for (const name of ROUTE_PARAMS) url.searchParams.delete(name);
    if (next) {
      if (next.lesson.id === 'spotter') {
        const keys = next.lesson.spotterKeys;
        if (keys?.length) {
          history.replaceState(null, '', spotterURL(url.href, keys, next.lesson.sex, recall, bones));
          return;
        }
      } else if (next.lesson.id !== 'missed-review') {
        url.searchParams.set('practical', next.lesson.id);
        // Keep the course context on reload without changing the learner's saved preference.
        if (handwritten(next.lesson) || linkedLevel === 'undergraduate' || linkedLevel === 'preclinical')
          url.searchParams.set('level', level);
        if (maleOnly && next.lesson.sex === 'male') url.searchParams.set('track', 'male');
        if (next.lesson.round != null) url.searchParams.set('round', String(next.lesson.round));
        if (next.phase === 'learn') url.searchParams.set('step', String(next.index + 1));
        else url.searchParams.set('quiz', recall && next.lesson.id !== 'mixed' ? 'recall' : '1');
        if (practice && next.phase === 'learn') {
          url.searchParams.set('practice', practice.scope ?? 'step');
          if (practice.slot && practice.slot > 1) url.searchParams.set('landmark', String(practice.slot));
        }
      }
    }
    history.replaceState(null, '', url);
  };
  const quizConflict = () => {
    if (run) leaveStudy();
    else setOverlay(null);
    setRecords({ ...progressStore.read() });
    setNotice('This quiz changed or is unavailable. Open Course to check your progress.');
  };
  function checkpoint(next: Session, typed: boolean, accept: () => void) {
    const active = cursor.current;
    if (next.lesson.id === 'spotter') {
      grading.current = false;
      return accept();
    }
    if (!active) {
      grading.current = false;
      return quizConflict();
    }
    withQuizLock(() => {
      if (active !== cursor.current) return;
      if (!active(next, typed)) return quizConflict();
      accept();
    }, () => { if (active === cursor.current) quizConflict(); }, () => {
      grading.current = false;
    });
  }
  const transition = (next: Session, save = true, practice: DrillState | null = null, typed?: boolean) => {
    if (run?.phase === 'quiz' && next.order === run.order && next.phase !== 'learn') {
      return checkpoint(next, typed ?? recallMode, () => enter(next, save, practice, typed));
    }
    if (next.phase === 'quiz' && next.attempts.length) {
      // A menu can remain open while a different tab advances or completes the quiz.
      return withQuizLock(() => {
        const live = readQuiz(next.lesson);
        if (!live) return quizConflict();
        cursor.current = quizCursor(live.session);
        enter(live.session, save, practice, live.typed);
      }, quizConflict);
    }
    cursor.current = next.phase === 'quiz' ? quizCursor(next) : null;
    enter(next, save, practice, typed);
  };
  const enter = (next: Session, save = true, practice: DrillState | null = null, typed?: boolean) => {
    grading.current = false;
    if (!run) priorScene.current = scene;
    urlParams.delete('course');
    setReuseExplorer(canReuseExplorer(next.lesson, assetKey, atlas, complete));
    setCompareMode(false);
    setRun(next);
    previewTail.current = false;
    setBeat(0);
    naming.stop();
    setDrill(practice);
    setOverlay(null);
    setInspect('');
    setInspectIds([]);
    setCopied(false);
    const { lesson, phase } = next;
    const enteringRecall = next.recallRound != null && run?.recallRound !== next.recallRound;
    // Retrying missed questions keeps the answer mode. A resumed quiz supplies its own.
    const retrying = next.retry && run?.lesson.id === lesson.id;
    const useRecall = typed ??
      (enteringRecall || (recallMode && (retrying || !(run?.recallRound && !next.recallRound))));
    setLink(next, practice, useRecall);
    if (useRecall !== recallMode) setRecallMode(useRecall);
    if (phase !== 'results') {
      const base = lessonScene(next, scene.reset + 1, { recallMode: useRecall, randomizeAngle: true });
      const keepWide = scene.studyWide && phase === 'learn' && run?.lesson.id === lesson.id && !practice;
      if (phase === 'quiz' && next.attempts[next.index])
        setScene({ ...base, selected: lesson.questions[next.order[next.index]].correctIds ?? [], monochrome: false });
      else setScene(keepWide ? frameWider(base, lesson.steps[next.index]) : base);
    }
    // An inspector jump is a preview. Merely opening a final step must not
    // mark the entire lesson read or overwrite a prior resume position.
    if (!save || practice || lesson.id === 'spotter') return;
    // For captioned labs, only the guided Next handler saves a reading.
    if (phase === 'learn' && captioned(lesson)) return;
    if (lesson.id === 'missed-review') {
      if (phase !== 'results' || !lesson.modules) return;
      const modules = lesson.modules;
      void saveProgress((latest) => {
        const updated = { ...latest };
        next.order.forEach((n, i) => {
          if (!next.attempts[i]?.ok) return;
          const parent = modules[n];
          const qIdx = parent.questions.indexOf(lesson.questions[n]);
          const prev = updated[parent.id];
          if (!prev?.misses?.length || qIdx < 0) return;
          const remaining = prev.misses.filter((m) => m !== qIdx);
          if (remaining.length !== prev.misses.length) {
            updated[parent.id] = { ...prev, misses: remaining };
          }
        });
        return updated;
      });
      return;
    }
    const recordKey =
      lesson.modules && lesson.modules.every((l) => l.sex === 'male') ? 'mixed-male' : lesson.id;
    void saveProgress((latest) => ({
      ...latest,
      [recordKey]: recordSession(latest[recordKey], next),
    }));
  };
  const showBeat = (n: number, at = run?.index ?? 0, fresh = false) => {
    const step = run?.lesson.steps[at];
    const next = step?.beats?.[n];
    if (!step || !next) return;
    // Back across a section boundary lands at its last caption. Do not let
    // Next from there advance the saved step until its first caption is seen.
    if (at !== run?.index) previewTail.current = n > 0;
    else if (n === 0) previewTail.current = false;
    setBeat(n);
    setInspect('');
    setInspectIds([]);
    setScene((s) => ({
      ...(fresh && run ? lessonScene({ ...run, index: at }, s.reset + 1) : s),
      selected: next.highlight ?? step.highlight,
      sheets: next.sheets ?? step.sheets,
      ...(next.angle != null && { view: 'front' as const, angle: next.angle, reset: s.reset + 1 }),
    }));
  };
  const advanceCaption = () => {
    if (!run || run.phase !== 'learn') return;
    const { lesson, index } = run;
    if (!previewTail.current) {
      void saveProgress((latest) => {
        const old = latest[lesson.id];
        const record = advanceReading(old, run, beat);
        return record && record !== old ? { ...latest, [lesson.id]: record } : latest;
      });
    }
    if (beat + 1 < lesson.steps[index].beats!.length) showBeat(beat + 1);
    else transition({ ...run, index: index + 1 }, false);
  };
  const leaveStudy = () => {
    cursor.current = null;
    grading.current = false;
    naming.stop();
    setLink(null);
    setRun(null);
    setReuseExplorer(false);
    setDrill(null);
    if (run?.recallRound) setRecallMode(false);
    setScene(priorScene.current);
    setInspect('');
    setInspectIds([]);
    setOverlay(null);
  };
  const syncCompareUrl = (preset: ComparePresetId | null) => {
    const url = new URL(location.href);
    if (preset) {
      for (const name of ROUTE_PARAMS) url.searchParams.delete(name);
      url.searchParams.set('compare', preset);
    } else {
      url.searchParams.delete('compare');
    }
    history.replaceState(null, '', url);
  };
  const enterCompare = () => {
    if (run) leaveStudy();
    setDraggingPart(false);
    setOverlay(null);
    setCompareMode(true);
    syncCompareUrl(comparePreset);
  };
  const exitCompare = (restoreFocus = false) => {
    if (!compareMode) return;
    setCompareMode(false);
    syncCompareUrl(null);
    if (restoreFocus) requestAnimationFrame(() => exploreTab.current?.focus());
  };
  const handleComparePreset = (next: ComparePresetId) => {
    setComparePreset(next);
    syncCompareUrl(next);
  };
  const toggleRecallMode = (next: boolean) => {
    if (run?.phase === 'quiz') return checkpoint(run, next, () => switchMode(next));
    switchMode(next);
  };
  const switchMode = (next: boolean) => {
    setRecallMode(next);
    if (run?.phase === 'quiz') setLink(run, null, next);
    if (run && run.phase === 'quiz' && !run.attempts[run.index]) {
      const q = run.lesson.questions[run.order[run.index]];
      if (q.correctIds?.length) {
        setScene((s) => ({
          ...s,
          selected: next ? q.correctIds! : [],
          monochrome: true,
          hideHints: true,
        }));
      }
    }
  };
  const grade = (value: number | string) => {
    if (grading.current || !run || !ready || !valid || run.phase !== 'quiz' || run.attempts[run.index]) return;
    const q = run.lesson.questions[run.order[run.index]];
    const tap = typeof value === 'string';
    if (tap && !q.correctIds?.length) return;
    const ok = tap ? q.correctIds!.includes(value) : value >= 0 && q.correctIndex === value;
    const label = tap
      ? displayName(parts.get(value)?.name ?? 'Structure', 'en')
      : (q.options?.[value] ?? 'Revealed');
    const answered = { ...run, attempts: [...run.attempts, { ok, label, option: tap ? undefined : value }] };
    grading.current = true;
    checkpoint(answered, recallMode, () => {
      setRun(answered);
      setScene((s) => ({ ...s, selected: answerParts(sourceLesson(run), q), monochrome: false, rotate: false }));
    });
  };
  // A skipped question stays unanswered. It earns nothing and comes back for review.
  const skipQuestion = () => {
    if (grading.current || !run || !ready || !valid || run.phase !== 'quiz' || run.attempts[run.index]) return;
    const attempts = [...run.attempts, { ok: false, label: 'Skipped', option: -1, skipped: true }];
    const last = run.index === run.order.length - 1;
    grading.current = true;
    transition({ ...run, attempts, phase: last ? 'results' : 'quiz', index: last ? run.index : run.index + 1 });
  };
  const gradeRecall = (typed: string) => {
    if (grading.current || !run || !ready || !valid || run.phase !== 'quiz' || run.attempts[run.index]) return;
    const trimmed = typed.trim();
    if (!trimmed) return;
    const q = run.lesson.questions[run.order[run.index]];
    if (!q.correctIds?.length) return;
    const ok = gradeRecallAnswer(trimmed, run.lesson, q, parts.get(q.correctIds[0])?.name, acceptsAnswer,
      q.correctIds.map((id) => parts.get(id)?.name));
    const answered = { ...run, attempts: [...run.attempts, { ok, label: trimmed, typed: true }] };
    grading.current = true;
    checkpoint(answered, recallMode, () => {
      setRun(answered);
      setScene((s) => ({ ...s, selected: answerParts(sourceLesson(run), q), monochrome: false, rotate: false }));
    });
  };
  const copyLink = async (link: string, lesson = false) => {
    try {
      await navigator.clipboard.writeText(link);
      if (lesson) {
        setCopied(true);
        window.clearTimeout(copyTimer.current);
        copyTimer.current = window.setTimeout(() => setCopied(false), 1800);
      } else setNotice('Structure link copied');
    } catch {
      setManualLink(link);
      setOverlay('copy');
    }
  };
  const full = () => {
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
    else document.documentElement.requestFullscreen?.().catch(() => {});
  };
  const closeOverlay = () => {
    if (overlay === 'ear' && startEar) {
      const url = new URL(location.href);
      url.searchParams.delete('model');
      url.searchParams.delete('ear');
      history.replaceState(null, '', url);
    }
    if (overlay === 'library' && urlParams.has('course')) {
      urlParams.delete('course');
      const url = new URL(location.href);
      url.searchParams.delete('course');
      url.searchParams.delete('block');
      url.searchParams.delete('track');
      url.searchParams.delete('level');
      url.searchParams.delete('lab');
      history.replaceState(null, '', url);
    }
    setOverlay(null);
  };
  const keydownRef = useRef<(e: KeyboardEvent) => void>(() => {});
  keydownRef.current = (e: KeyboardEvent) => {
    if (!overlay && !e.defaultPrevented && e.key === 'Escape' && room && showLayers && !compareMode) {
      e.preventDefault();
      closeLayers();
      return;
    }
    if (!overlay && !e.defaultPrevented && compareMode && e.key === 'Escape') {
      e.preventDefault();
      exitCompare(true);
      return;
    }
    if (
      overlay ||
      e.defaultPrevented ||
      e.target instanceof HTMLInputElement ||
      e.target instanceof HTMLTextAreaElement ||
      e.target instanceof HTMLSelectElement
    )
      return;
    if (compareMode) {
      if (e.key === '?') openInfo('controls');
      return;
    }
    if (catalog && !run && (e.key === '/' || ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k'))) {
      e.preventDefault();
      setOverlay('search');
      return;
    }
    if ((dissect || labMove || labMoved) && (e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
      e.preventDefault();
      setScene(e.shiftKey ? redoMove : undoMove);
      return;
    }
    if (!run && !compareMode && e.altKey && !e.metaKey && !e.ctrlKey && !e.shiftKey) {
      if (e.key === 'ArrowLeft' && canGoBack) {
        e.preventDefault();
        stepSelectionHistory(-1);
        return;
      }
      if (e.key === 'ArrowRight' && canGoForward) {
        e.preventDefault();
        stepSelectionHistory(1);
        return;
      }
    }
    if (e.metaKey || e.ctrlKey || e.altKey || e.isComposing) return;
    // In guided steps, Left and Right press the Previous and Next arrows instead of turning the model.
    if (captions && run.phase === 'learn' && !naming.task && !labMove && !e.shiftKey && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
      const menu = '.app-header, .tool-panel, [role=menu], [role=listbox], [role=dialog], [contenteditable], .reader, .system-list';
      if (document.querySelector('.caption-more') || (e.target instanceof Element && e.target.closest(menu))) return;
      e.preventDefault();
      const arrow = e.key === 'ArrowLeft' ? '> .caption-arrow' : '.caption-next > .caption-arrow';
      if (!e.repeat) document.querySelector<HTMLButtonElement>(`.lab-caption[data-reading] ${arrow}`)?.click();
      return;
    }
    if (e.repeat && !['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','-','='].includes(e.key)) return;
    if (run?.phase === 'learn' && e.key.toLowerCase() === 'm') {
      toggleStudyMove();
      return;
    }
    if (!run && !scene.isolate && !inventory && e.key.toLowerCase() === 'm') {
      setScene((s) => ({
        ...s,
        moveParts: !s.moveParts || s.pan,
        pan: false,
        rotate: false,
        dissection: true,
      }));
      return;
    }
    if (!run && !scene.isolate && !inventory) {
      const k = e.key.toLowerCase();
      if (k === 'o') {
        e.preventDefault();
        setScene((s) => ({ ...s, moveParts: false, pan: false }));
        return;
      }
      if (k === 'q' || k === 'w' || k === 'e') {
        e.preventDefault();
        const scope = k === 'q' ? 'system' : k === 'w' ? 'organ' : 'part';
        setScene((s) => ({ ...s, grabScope: scope, dissection: true, moveParts: true, pan: false, rotate: false }));
        return;
      }
      if (k === 'x' && (Object.keys(scene.offsets ?? {}).length || scene.anchor?.length)) {
        e.preventDefault();
        restoreAll();
        return;
      }
    }
    if ((!run && !scene.isolate && !inventory) || labMove) {
      const k = e.key.toLowerCase();
      if (k === 'z' && scene.moveHistory?.length) {
        e.preventDefault();
        setScene(undoMove);
        return;
      }
      if (k === 'y' && scene.redoHistory?.length) {
        e.preventDefault();
        setScene(redoMove);
        return;
      }
    }
    if (e.key === 'Escape') {
      if (drill) changeDrill(null);
      else if (labMove) toggleStudyMove();
      else if (run) leaveStudy();
      else if (chosen || scene.selected.length) clear();
      else if (scene.clip) setScene((s) => ({ ...s, clip: undefined }));
      else if (scene.dissection || scene.explode > 0) changeLayout(0);
      else if (regionId) reset();
      return;
    }
    if (run && run.phase === 'quiz' && !run.attempts[run.index] && /^[a-dA-D]$/.test(e.key)) {
      // Letters follow the choices as they are shown.
      const { options, prompt } = run.lesson.questions[run.order[run.index]];
      const option = options && choiceOrder(options, prompt)[e.key.toUpperCase().charCodeAt(0) - 65];
      if (option !== undefined) grade(option);
      return;
    }
    if (!run && (e.key === '1' || (!scene.isolate && ['2', '3'].includes(e.key)))) {
      e.preventDefault();
      if (e.key === '1') showWholeBody();
      else if (e.key === '2') changeLayout(SYSTEM_SPREAD, false, 'system');
      else changeLayout(EXPLORE_END, false, 'part');
      return;
    }
    if (run && !drill && ready && !e.repeat && !e.shiftKey && !(e.target instanceof HTMLButtonElement)) {
      if (e.key === 'Enter' || e.key === ' ') {
        if (run.phase === 'learn' || (run.phase === 'quiz' && run.attempts[run.index])) {
          e.preventDefault();
          document.querySelector<HTMLButtonElement>('.caption-next .primary')?.click();
          return;
        }
      }
    }
    if (e.key === '?') {
      openInfo('controls');
      return;
    }
    if (e.key === ' ' && e.target instanceof HTMLButtonElement) return;
    if (e.key === '0') {
      command('fit');
      return;
    }
    if (e.key === 'f' || e.key === 'F') {
      if (chosen && !run) frameSelected();
      else command('fit');
      return;
    }
    if (e.key === 'h' || e.key === 'H') {
      if (chosen && !run) hideChosen();
      return;
    }
    if (!run && !compareMode && (e.key === 'i' || e.key === 'I')) {
      if (chosen) {
        e.preventDefault();
        toggleIsolate();
      }
      return;
    }
    if (!run && !compareMode && (e.key === 'g' || e.key === 'G')) {
      if (chosen && !scene.isolate) {
        e.preventDefault();
        setScene((s) => ({ ...s, ghost: !s.ghost }));
      }
      return;
    }
    if (!run && !compareMode && !grid && (e.key === 's' || e.key === 'S')) {
      e.preventDefault();
      toggleSlice();
      return;
    }
    if (!run && !compareMode && (e.key === 'l' || e.key === 'L')) {
      e.preventDefault();
      if (showLayers) closeLayers();
      else openLayers();
      return;
    }
    if (!run && !compareMode && (e.key === 'b' || e.key === 'B')) {
      if (chosen) {
        e.preventDefault();
        bookmark();
      }
      return;
    }
    if (!run && !compareMode && !bones && (e.key === '[' || e.key === ']')) {
      const peelIds: PeelRegion[] = ['thorax', 'abdomen', 'upper-limb', 'lower-limb', 'neck', 'back', 'pelvis'];
      if (regionId && peelIds.includes(regionId as PeelRegion)) {
        const target = regionId as PeelRegion;
        const layers =
          target === 'thorax'
            ? thoraxLayers(sex)
            : target === 'abdomen'
              ? abdomenLayers(sex)
              : target === 'upper-limb'
                ? upperLimbLayers(sex)
                : target === 'lower-limb'
                  ? lowerLimbLayers(sex)
                  : target === 'neck'
                    ? neckLayers(sex)
                    : target === 'back'
                      ? backLayers(sex)
                      : pelvisLayers(sex);
        if (layers.length) {
          e.preventDefault();
          const cur = regionDepth?.region === target ? regionDepth.depth : undefined;
          if (e.key === ']') {
            const next = cur === undefined ? 0 : Math.min(layers.length - 1, cur + 1);
            setRegionLayer(target, next);
          } else {
            const next = cur === undefined ? undefined : cur > 0 ? cur - 1 : undefined;
            setRegionLayer(target, next);
          }
          return;
        }
      }
    }
    if (e.key === 'p' || e.key === 'P') {
      panning();
      return;
    }
    if (e.key === 'r' || e.key === 'R') {
      reset();
      return;
    }
    const action: Record<string, CameraCommand> = {
      '=': 'in',
      '+': 'in',
      '-': 'out',
      ArrowLeft: 'left',
      ArrowRight: 'right',
      ArrowUp: 'up',
      ArrowDown: 'down',
    };
    if (action[e.key] && !(e.target instanceof HTMLElement && e.target.closest('.reader,.system-list'))) {
      e.preventDefault();
      command(action[e.key]);
    }
  };
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => keydownRef.current(e);
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);
  function syncCube(x: number, y: number, z: number) {
    turnListener.current?.(x, y, z);
    cameraFacing.current = [x, y, z];
    const { pitch, yaw } = cubeRotation(x, y, z);
    if (!cube.current) return;
    cube.current.style.transform = `rotateX(${pitch}rad) rotateY(${yaw}rad)`;
    // Faces turned away are neither visible nor in the tab order.
    const facing = [0, 90, 180, -90].map((a) => Math.cos((a * Math.PI) / 180 + yaw) * Math.cos(pitch));
    facing.push(-Math.sin(pitch), Math.sin(pitch));
    Array.from(cube.current.children).forEach((face, i) => {
      if (face instanceof HTMLElement) face.style.visibility = facing[i] > 0.12 ? '' : 'hidden';
    });
  }

  // One line under the body: first-visit hints, the hint for moving parts, or
  // the short hint on a shared link.
  const linkedHint = !arrivedPlain && !hintsSeen && !hints;
  const hintOn = showHint && (!!hints || linkedHint || !!scene.dissection);
  const hintSpace = !run && !deferExplorer && ready && !putBack && !issue && !overlay && !scene.clip && !scene.pan && !grid;
  // The hints never change the scene, so say what is in their way.
  function startHints() {
    setShowHint(true);
    writeLocal('controlsHint', true);
    setHints({ ...freshHints });
    closeOverlay();
    if (scene.clip) setNotice('Close the cross section to see the hints.');
    else if (scene.dissection || grid) setNotice('Choose Whole body to see the hints.');
    else if (room && detail) setNotice('Close the details to see the hints.');
    else if (scene.pan) setNotice('Choose Done to see the hints.');
  }

  const toggleIsolate = () => {
    if (!chosen) return;
    setScene((s) => ({
      ...s,
      isolate: !s.isolate,
      ghost: false,
      focus: s.isolate && !s.explode ? chosen.elements : undefined,
      pan: s.isolate && s.explode === 1,
      rotate: false,
      reset: s.reset + 1,
    }));
  };
  const structureShareUrl = (() => {
    if (!linkKey || !chosen) return undefined;
    const u = new URL(structureURL(location.href, linkKey, sex, bones, scene.isolate));
    if (regionId === 'thorax' && thoraxTopicFor(chosen)) u.searchParams.set('region', 'thorax');
    return u.href;
  })();

  const detailActions = chosen && !run && (
    <DetailActions
      scene={sceneState}
      concept={chosen}
      hide={hideChosen}
      focus={frameSelected}
      anchor={() => setScene(holdSelection)}
      restorePart={() => restoreSelection(chosen.elements)}
      isolate={toggleIsolate}
      ghost={() =>
        setScene((s) => ({
          ...s,
          ghost: !s.ghost,
        }))
      }
    />
  );
  const panNote = scene.pan && !grid ? (
    <div className="pan-note float" role="status">
      <Hand aria-hidden="true" />
      <span>{t('Drag to move the view')}</span>
      <button type="button" onClick={() => setScene((s) => ({ ...s, pan: false }))}>{t('Done')}</button>
    </div>
  ) : null;

  return (
    <main
      className={`studio ${compareMode ? 'is-comparing' : ''} ${!compareMode && showLayers ? 'has-layers' : ''} ${!compareMode && detail ? 'has-detail' : ''} ${!compareMode && run ? 'is-studying' : ''} ${!compareMode && inBar ? 'is-captioned' : ''} ${!compareMode && grid ? 'has-inventory' : ''} ${!compareMode && dissect ? 'dissecting' : ''} ${draggingPart ? 'dragging-part' : ''}`}
    >
      <div className="stage-grain" aria-hidden="true" />
      <div ref={aperture} className="aperture" aria-hidden="true" />
      {!compareMode && atlas && valid && (
        <AnatomyScene
          key={assetKey + reload}
          atlas={atlas}
          state={sceneState}
          contextIds={contextIds}
          previewBridge={previewBridge}
          progressivePicking={exploring}
          labelIds={labels.labelIds}
          onLabelPositions={labels.onLabelPositions}
          labelInView={taught.length > 0}
          dark={dark}
          guidedStep={run?.phase === 'learn' ? `${run.lesson.id}/${run.index}` : undefined}
          practicing={!!drill}
          placing={placing}
          framing={frame}
          onDirection={syncCube}
          onInventoryRange={updateRange}
          onSelect={selectPart}
          onMoveGroup={onMoveGroup}
          onDraggingPart={setDraggingPart}
          onProgress={progress.update}
          onError={setError}
        />
      )}
      {labels.overlay(frame)}
      {notice && <div className="explorer-notice float" role="status">{ui(notice)}</div>}
      <header className="app-header">
        <button
          className="brand"
          aria-label="Anatomy Studio"
          onClick={() => {
            if (compareMode) exitCompare();
            else if (run) leaveStudy();
            else if (!room) reset();
          }}
          title={compareMode || run ? t('Return to Explore') : room ? undefined : t('Reset view and layers (R)')}
        >
          <BrandMark size={22} />
          <h1>Anatomy Studio</h1>
        </button>
        <nav className="mode-tabs" aria-label={t('Explorer panels')}>
          <button
            ref={exploreTab}
            aria-pressed={!run && !compareMode && overlay !== 'library'}
            onClick={() => {
              if (compareMode) exitCompare();
              else if (run) leaveStudy();
              else setOverlay(null);
            }}
          >
            <Compass />
            {t('Explore')}
          </button>
          <button
            aria-pressed={(!!run || overlay === 'library') && !compareMode}
            onClick={() => {
              if (compareMode) exitCompare();
              openCourse(run?.lesson.id);
            }}
          >
            <GraduationCap />
            {t('Course')}
          </button>
          <button aria-pressed={compareMode} onClick={enterCompare}>
            <Columns2 />
            {t('Compare')}
          </button>
        </nav>
        <div className="top-actions">
          {!compareMode && run?.lesson.id !== 'missed-review' &&
            !(run?.lesson.id === 'spotter' && !run.lesson.spotterKeys?.length) &&
            (!run || location.protocol !== 'file:') &&
            (run ? (
              <button
                className="open-search link-copy"
                onClick={() => {
                  const link = shareLessonURL(location.href, run, drill, recallMode, bones);
                  if (link) return copyLink(link, true);
                }}
                title={t('Copy lesson link')}
                aria-label={t('Copy lesson link')}
              >
                {copied ? <Check /> : <Copy />}
                <span>{copied ? t('Copied') : t('Copy link')}</span>
              </button>
            ) : (
              <button
                className="open-search"
                onClick={() => setOverlay('search')}
                title={t('Search anatomy (/)')}
                aria-label={t('Search anatomy')}
                disabled={!atlas}
              >
                <Search />
                <span>{t('Search anatomy')}</span>
                <kbd>/</kbd>
              </button>
            ))}
          <LanguageMenu />
          <ToolMenu className="viewer-menu" label={t('More options')} trigger={<Ellipsis aria-hidden="true" />}>
            {!compareMode && (
              <>
                <button onClick={() => command('fit')}>
                  <ScanLine /> {t('Fit to view')} <kbd>0</kbd>
                </button>
                <button aria-pressed={!!scene.pan} onClick={panning}>
                  <Hand /> {t('Move the view')} {scene.pan ? <Check /> : <kbd>P</kbd>}
                </button>
                <hr />
              </>
            )}
            <button onClick={() => setDark(!dark)}>
              {dark ? <Sun /> : <Moon />} {dark ? t('Light mode') : t('Dark mode')}
            </button>
            {!compareMode && !grid && (
              <button onClick={spinning}>
                {scene.rotate ? <Pause /> : <RotateCw />} {scene.rotate ? t('Pause rotation') : t('Auto rotate')}
              </button>
            )}
            {!compareMode && !run && (
              <button aria-pressed={hintOn} onClick={() => hintOn ? toggleHint(false) : startHints()}>
                <Info /> {t('On-screen hints')} {hintOn ? <Check /> : null}
              </button>
            )}
            {document.fullscreenEnabled && (
              <button onClick={full}>
                {fullscreen ? <Minimize /> : <Maximize />} {fullscreen ? t('Exit full screen') : t('Full screen')}
              </button>
            )}
            {compareMode && (
              <button onClick={() => openInfo('sources')}><BookOpen /> {t('About')}</button>
            )}
            <hr />
            <a href={contribute} target="_blank" rel="noopener noreferrer">
              <UsersRound /> {t('Contribute')} <ExternalLink className="menu-ext" aria-hidden="true" />
            </a>
            <a href="https://github.com/anaba5is/anatomy-studio" target="_blank" rel="noopener noreferrer">
              <Code2 /> GitHub <ExternalLink className="menu-ext" aria-hidden="true" />
            </a>
          </ToolMenu>
        </div>
      </header>
      {compareMode ? (
        <Suspense fallback={<div className="loading" role="status">{t('Preparing comparison…')}</div>}>
          <Compare initialPreset={comparePreset} onPresetChange={handleComparePreset} cache={cache} />
        </Suspense>
      ) : (
        <>
      {room && showLayers && hasModelControls && (
        <button className="mobile-shade" aria-hidden="true" tabIndex={-1} onClick={closeLayers} />
      )}
      <div ref={layersShell} style={{ display: 'contents' }}>
      {inventory && atlas && showLayers && (
        <Inventory
          browsePage={gridStart}
          parts={inventoryParts}
          filtered={filtered}
          filter={filter}
          update={applyFilter}
          active={chosen?.elements[0]}
          locate={locate}
          exit={() => changeLayout(0)}
          close={closeLayers}
          reset={() => applyFilter(emptyFilter)}
          hidden={hidden.length}
          restore={() => setHidden([])}
          modal={room && showLayers}
        />
      )}
      {!run && !inventory && hasModelControls && (
        <Layers
          atlas={catalog}
          sex={sex}
          modal={room && showLayers}
          soloSystem={soloSystem}
          altered={altered}
          showAll={showAll}
          systems={active}
          regions={regions}
          activeRegion={regionId}
          thoraxTarget={chosen ? thoraxTopicFor(chosen)?.id : undefined}
          openEar={() => openEar()}
          onThoraxTarget={inspectThorax}
          lungLayer={scene.lungLayer ?? 'Both'}
          setLungLayer={(lungLayer) => {
            setChosen(null);
            setScene((s) => ({
              ...s,
              lungLayer,
              isolate: false,
              selected: [],
              focus: undefined,
              reset: s.reset + 1,
            }));
          }}
          regionDepth={regionDepth}
          setRegionDepth={setRegionLayer}
          collapsed={!showLayers}
          skinOpacity={scene.skinOpacity ?? 0.12}
          setSkinOpacity={(value) => setScene((s) => ({ ...s, skinOpacity: value }))}
          setSex={changeSex}
          bones={bones}
          switchBones={switchBones}
          toggle={toggle}
          setRegion={goRegion}
          preset={preset}
          selectedPreset={presetId}
          onClose={closeLayers}
          onInfo={() => openInfo('sources')}
          hidden={hidden.length}
          restore={() => setHidden([])}
          visibleCount={visible.length}
          regionTab={regionTab}
          setTab={setRegionTab}
        />
      )}
      </div>
      {!run && !showLayers && hasModelControls && (
        <div className="layer-launcher float">
          {!inventory && !guide && (
            <ModelPicker sex={sex} setSex={changeSex} />
          )}
          <button
            ref={openLayersButton}
            className="open-layers"
            disabled={!atlas}
            onClick={openLayers}
            title={inventory ? t('Open parts (L)') : t('Open layers (L)')}
            aria-label={inventory ? t('Open Parts') : t('Layers and model selection')}
          >
            {inventory ? <Grid2x2 /> : <Layers3 />}
            <span>{inventory ? t('Parts') : t('Layers')}</span>
          </button>
        </div>
      )}
      {guide && !grid && (
        <button className="region-label float guide-label" title={t('Close guide')} onClick={reset}>
          {guide.description === 'Registered source comparison' ? t('Source') : t('Diagram')} · {ui(guide.title)} <X />
        </button>
      )}
      {!guide && !run && !grid && region && !detail && (
        <button className="region-label float" onClick={() => goRegion()} title={t('Return to whole body')}>
          {ui(region.title)}
          <X />
        </button>
      )}
      {soloSystem && !run && !grid && !showLayers && !detail && (
        <button className="region-label float solo-label" title={t('Return to the whole body')} onClick={showAll}>
          {t('{name} only', { name: ui(systemName(soloSystem)) })} <strong>{t('Show all')}</strong>
        </button>
      )}
      {(run || detail || scene.clip) && panNote}
      {grid && (
        <div className="inventory-status">
          <span ref={rangeRef} />
          <span>{t('Individual sizes vary · Not to scale')}</span>
        </div>
      )}
      <div className="view-float" hidden={grid}>
        <ViewCube inner={cube} onView={setView} disabled={grid} />
        <label className="view-select">
          <Picker
            label={t('View orientation')}
            value=""
            disabled={grid}
            onChange={(v) => {
              if (v === 'right') setView('side', -90);
              else setView(v as View);
            }}
            options={[
              { value: '', label: t('Views'), disabled: true },
              { value: 'front', label: t('Anterior') },
              { value: 'back', label: t('Posterior') },
              { value: 'side', label: t('Left lateral') },
              { value: 'right', label: t('Right lateral') },
              { value: 'superior', label: t('Superior') },
              { value: 'inferior', label: t('Inferior') },
              { value: 'three-quarter', label: t('Three-quarter') },
            ]}
          />
          <ChevronDown aria-hidden="true" />
        </label>
      </div>
      <nav className="tools float" aria-label={t('Viewer controls')}>
        <IconButton className="zoom-step" tooltip title={t('Zoom in (+)')} onClick={() => command('in')}>
          <Plus />
        </IconButton>
        <IconButton className="zoom-step" tooltip title={t('Zoom out (-)')} onClick={() => command('out')}>
          <Minus />
        </IconButton>
        <span className="zoom-step zoom-label" aria-hidden="true">{t('Zoom')}</span>
        <i className="zoom-step" />
        {!run && !grid && (
          <IconButton
            tooltip
            title={scene.clip ? t('Close the cross section (S)') : t('Cut through the body (S)')}
            className="open-section"
            label={t('Cross section')}
            onClick={toggleSlice}
            active={!!scene.clip}
          >
            <Scissors />
            <span>{t('Section')}</span>
          </IconButton>
        )}
        {run?.phase === 'learn' && !drill && !placing && !labMove && scene.selected.length > 0 && (
          <IconButton tooltip title={scene.ghost ? t('Show all') : t('Fade the rest')} active={!!scene.ghost}
            onClick={() => setScene((s) => ({ ...s, ghost: !s.ghost }))}>
            <Blend />
            <span>{t('Fade')}</span>
          </IconButton>
        )}
        <IconButton
          tooltip
          title={run ? t('Reset the camera (R)') : t('Reset view and layers (R)')}
          label={run ? t('Reset camera') : t('Reset view and layers')}
          onClick={reset}
        >
          <RotateCcw />
          <span>{t('Reset')}</span>
        </IconButton>
        <IconButton
          tooltip
          title={t('Controls & guide (?)')}
          className="open-guide"
          label={t('Controls and guide')}
          onClick={() => openInfo('controls')}
          active={overlay === 'info'}
        >
          <CircleHelp />
          <span>{t('Guide')}</span>
        </IconButton>
      </nav>
      {!run && chosen && catalog && (
          <DetailShell
            partLookup={parts}
            atlas={catalog}
            openQuiz={(lesson) => transition(beginRecall(lesson, records[lesson.id] ?? {}), false)}
            openLab={(lesson, index) => transition(begin(lesson, 'learn', index), false)}
            copyLink={structureShareUrl && location.protocol !== 'file:' ? () => copyLink(structureShareUrl) : undefined}
            copyAnki={async (tsv) => {
              try {
                await navigator.clipboard.writeText(tsv);
                setNotice('Anki card copied (TSV)');
              } catch {
                setNotice('Copy failed. The browser blocked the clipboard.');
              }
            }}
            shareUrl={structureShareUrl}
            labelControl={labels.control}
            concept={chosen}
            guide={guide}
            returnToThorax={linkedThorax ? () => inspectThorax(linkedThorax.id) : undefined}
            thoraxTopic={regionId === 'thorax' ? thoraxTopicFor(chosen)?.guide : undefined}
            compareSource={goRegion}
            changeContext={guide ? () => setScene(s => toggleGuideContext(s, guide)) : undefined}
            scene={sceneState}
            onClose={clear}
            geometryReady={settled}
            onShowPath={grid || guide ? undefined : (ids, highlight) => {
              const unique = [...new Set(ids)];
              if (!unique.length || !unique.every(id => parts.has(id)) ||
                  !highlight.every(id => unique.includes(id))) return;
              setPreview({owner: chosen, ids: unique, highlight, reset: counter.current++});
            }}
            onRestorePath={() => setPreview(null)}
            practicing={!!activePreview?.landmark}
            onPractice={(ids, id) => {
              if (!ids.every(key => parts.has(key))) return;
              setPreview({owner: chosen, ids, highlight: id ? [id] : [], landmark:true,
                reset: activePreview?.reset ?? counter.current++});
            }}
            onSelect={selectExactPart}
            onHoverPreview={setHoverPreview}
            canGoBack={canGoBack}
            canGoForward={canGoForward}
            onBack={() => stepSelectionHistory(-1)}
            onForward={() => stepSelectionHistory(1)}
            onReturnGroup={ready && !guide && !grid && !activePreview && !bones && !scene.isolate
              ? (group) => {
                  if (!chosen || chosen.elements.length !== 1 || !group.elements.includes(chosen.elements[0]) ||
                      !group.elements.every((id) => visible.includes(id))) return;
                  setChosen(group);
                  setScene((s) => ({ ...s, selected: group.elements, focus: group.elements, reset: s.reset + 1 }));
                }
              : undefined}
            pinned={pinned}
            pin={bookmark}
            actions={detailActions}
          />
      )}
      {run && placing && (
        <Suspense fallback={null}>
          <LabelPractice
            practice={naming}
            lab={run.lesson.id}
            title={run.lesson.title}
            ready={ready && valid}
            quiz={() => transition(begin(run.lesson, 'quiz'))}
            back={() => { naming.stop(); showBeat(beat, run.index, true); }}
            onLibrary={() => openCourse(run.lesson.id)}
            onClose={leaveStudy}
          />
        </Suspense>
      )}
      {run && !placing && (
        <Suspense fallback={opening('lab')}>
          <Study
            key={run.lesson.id}
            run={run}
            drill={drill}
            changeDrill={changeDrill}
            pickDrill={selectPart}
            transition={(next, typed) => transition(next, true, null, typed)}
            answer={grade}
            skip={skipQuestion}
            ready={ready && valid}
            onClose={leaveStudy}
            maleOnly={maleOnly}
            beat={beat}
            onBeat={showBeat}
            note={note}
            onPeek={setHoverPreview}
            onCaptionNext={advanceCaption}
            onNames={naming.tasks?.length ? () => naming.open(0) : undefined}
            onLibrary={(id) => openCourse(id ?? run.lesson.id)}
            onReview={(idx) => {
              if (idx == null)
                setScene({
                  ...lessonScene(run, scene.reset + 1, { randomizeAngle: true }),
                  selected: answerParts(sourceLesson(run), run.lesson.questions[run.order[run.index]]),
                  monochrome: false,
                });
              else setScene(reviewScene(run, idx, scene.reset + 1));
            }}
            onShowResult={(question, step) => {
              if (question === null) return setScene((s) => ({ ...s, selected: [] }));
              // The course quiz can move between models, so the result must name its own question.
              setRun({ ...run, index: question });
              setScene(resultScene(run, question, step, scene.reset + 1));
            }}
            atlas={atlas}
            onResetView={reset}
            labMove={labMove}
            onToggleLabMove={run.phase === 'learn' && !drill ? toggleStudyMove : undefined}
            onWidenView={run.phase === 'learn' && !labMove && run.lesson.steps[run.index].focusBounds
              ? () => {
                  const step = run.lesson.steps[run.index];
                  setInspect('');
                  setInspectIds([]);
                  setScene(s => frameWider(lessonScene(run, s.reset + 1), step));
                }
              : undefined}
            bodyContext={bodyContext && hasSkin}
            onToggleBodyContext={hasSkin ? toggleBodyContext : undefined}
            recallMode={recallMode}
            onRecallMode={toggleRecallMode}
            answerRecall={gradeRecall}
          />
        </Suspense>
      )}
      {putBack && lastPart && (
        <div className="dissection-notice float">
          <button title={t('Inspect moved structure')} onClick={() => selectPart(lastPart, latestEntry?.scope)}>
            {partName(
              atlas && lastMovedIds.length > 1
                ? resolveGroup(atlas, lastPart, latestEntry?.scope ?? 'organ', new Set(lastMovedIds)).concept.name
                : parts.get(lastPart)!.name,
            )}
          </button>
          <button onClick={() => restoreSelection(lastMovedIds)}>
            <Undo2 />
            {t('Put back')}
          </button>
        </div>
      )}
      {slicing && scene.clip && !activePreview && atlas && (
        <Suspense fallback={null}>
          <CrossSection
            key={assetKey}
            atlas={atlas}
            images={bones ? undefined : body}
            visible={visible}
            clip={scene.clip}
            selected={scene.selected}
            chosen={chosen}
            paused={!canPairCT(scene, draggingPart)}
            onChange={(clip) => setScene((s) => (s.clip ? { ...s, clip } : s))}
            onClose={toggleSlice}
            onReassemble={() => changeLayout(0)}
            onSelect={(ids, name) => choose({ id: parts.get(ids[0])!.conceptId, name, elements: ids }, false)}
            onOpen={makeSectionRoom}
          />
        </Suspense>
      )}
      <div className="stage-bottom" ref={dock}>
        {/* A first visit starts with one line, how to move the body. This notice follows it. */}
        {wipOpen && !run && !overlay && !hints && (
          <div className="explore-hint wip-notice float" role="note">
            <span className="wip-dot" aria-hidden="true" />
            <span>
              <strong>{t('Work in progress.')}</strong> {t('Models and alignments are still being updated.')}
            </span>
            <button
              type="button"
              className="wip-about"
              onClick={() => openInfo('sources')}
            >
              {t('About')}
            </button>
            <button
              type="button"
              className="hint-close"
              aria-label={t('Dismiss preview notice')}
              title={t('Dismiss')}
              onClick={dismissWip}
            >
              <X />
            </button>
          </div>
        )}
        {!run && !detail && !scene.clip && panNote}
        {hints && !run && ready && (
          <Suspense fallback={null}>
            <FirstHints
              progress={hints}
              state={{
                chosen: chosen ? `${chosen.id}:${chosen.elements.join(',')}` : undefined,
                solo: !!soloSystem,
                whole: !bones && !region && !guide && !scene.only,
                listOpen: showLayers,
                canShowAll: showLayers ? !regionTab : !detail,
              }}
              hidden={!hintSpace || !!scene.dissection}
              touch={isTouch}
              turn={turnListener}
              facing={cameraFacing}
              onProgress={setHints}
              onStart={() => writeLocal('hintsSeen', true)}
              onFinish={endHints}
              onDismiss={() => toggleHint(false)}
            />
          </Suspense>
        )}
        {hintSpace && !chosen && showHint && (linkedHint || scene.dissection) && (
          <div className="explore-hint float">
            <span role="status">
              {scene.dissection
                ? scene.moveParts
                  ? t('Drag a part to move it · Drag the background to turn')
                  : t('Drag to turn · Use the slider to spread')
                : t('Drag to turn · Select a part')}
            </span>
            <button type="button" className="hint-close" aria-label={t('Hide on-screen hint')} title={t('Hide on-screen hint')} onClick={() => toggleHint(false)}>
              <X />
            </button>
          </div>
        )}
        {soloSystem === 'skeletal' && sex === 'female' && !detail && !scene.clip && (
          <p className="scan-note">{t('Part of the right elbow is missing from this scan.')}</p>
        )}
        {!run && !scene.isolate && (
          <SeparationDock
            scene={scene}
            incomplete={incomplete}
            showWhole={showWholeBody}
            change={(value, spreadBy) => changeLayout(value, false, spreadBy)}
            available={visible.length > 0}
            systems={active.length}
            update={(value) => setScene((s) => ({ ...s, ...value }))}
            slide={(p) => changeLayout((p / 100) * EXPLORE_END, true)}
            undo={() => setScene(undoMove)}
            redo={() => setScene(redoMove)}
            restore={restoreAll}
          />
        )}
        {!run && !showLayers && hidden.length > 0 && (
          <button className="float restore-dock" onClick={() => setHidden([])}>
            <Undo2 />
            {t('Show all ({n} hidden)', { n: hidden.length })}
          </button>
        )}
        {run?.phase === 'learn' && !drill && (
          <div className="lab-tools float">
            <button aria-pressed={labMove} title={t('Move parts in this step (M)')} onClick={toggleStudyMove}>
              <Move />
              {labMove ? t('Finish moving') : t('Move parts')}
            </button>
            {labMove && (
              <>
                <span>{t('Drag a structure or orbit on empty space')}</span>
                <IconButton
                  title={t('Undo move')}
                  disabled={!scene.moveHistory?.length}
                  onClick={() => {
                    setInspect('');
                    setInspectIds([]);
                    setScene(undoMove);
                  }}
                >
                  <Undo2 />
                </IconButton>
                <IconButton title={t('Redo move')} disabled={!scene.redoHistory?.length} onClick={() => setScene(redoMove)}>
                  <Redo2 />
                </IconButton>
              </>
            )}
            {(labMove || labMoved) && (
              <button title={t('Reset this step')} onClick={reset}>
                <RotateCcw />
                {t('Restore')}
              </button>
            )}
          </div>
        )}
      </div>
      {!run && !detail && (
        <button className="model-caption" onClick={() => openInfo('sources')}>
          <Info />
          {source.dataset}
        </button>
      )}
      {run && (
        <div className="model-caption" dir="ltr">
          {body === 'female' ? t('HRA v1.10 · Female') : t('BodyParts3D · Male')}
        </div>
      )}
      {!run && atlas && !visible.length && ready && (
        <button className="empty-stage float" onClick={() => (grid ? applyFilter(emptyFilter) : reset())}>
          <EyeOff /> {grid ? t('No matches · Clear filters') : t('Show the whole body')}
        </button>
      )}
      {!deferExplorer && !ready && !issue && (
        <ModelProgress progress={progress} streaming={exploring}
          retry={exploring && !atlas ? () => setReload(n => n + 1) : undefined} />
      )}
      {!deferExplorer && issue && (
        <div className="loading issue" role="alert">
          <strong>{ui(issue)}</strong>
          <button className="primary" onClick={() => {
            if (run && !valid) leaveStudy();
            else {
              if (!atlas) cache.delete(assetKey);
              setReload(n => n + 1);
            }
          }}>
            {run && !valid ? t('Explore') : t('Reload viewer')}
          </button>
          {!run && (
            <button className="outline" onClick={() => changeSex(body === 'male' ? 'female' : 'male')}>
              {t('Switch reference')}
            </button>
          )}
        </div>
      )}
        </>
      )}
      {overlay === 'library' && (
        <Suspense fallback={opening('course')}>
          <Library
            current={courseSelection}
            records={records}
            start={(next, typed) => transition(next, true, null, typed)}
            practice={(session, state) => transition(session, false, state)}
            onClose={closeOverlay}
            maleOnly={maleOnly}
            level={locale === 'en' ? level : 'preclinical'}
            onTrack={setTrack}
            onLevel={chooseLevel}
            onRestore={async (parsed, approved, signal) => {
              let pending: RecordsByLesson | null = null;
              await saveProgress(latest => {
                if (signal.aborted) return latest;
                const plan = planRestore(latest, parsed, approved);
                pending = plan.pending;
                return plan.next;
              });
              return pending;
            }}
            onReset={async (lab) => {
              await saveProgress((latest) => {
                if (!lab) return {};
                const next = { ...latest };
                delete next[lab.id];
                return next;
              });
              withQuizLock(() => (lab ? dropQuiz(lab) : dropAllQuizzes()), () => setNotice('This quiz changed or is unavailable. Open Course to check your progress.'));
            }}
            onQuizConflict={quizConflict}
            readProgress={progressStore.forExport}
            isTemporary={progressStore.isTemporary}
          />
        </Suspense>
      )}
      {overlay === 'copy' && (
        <Modal kind="copy-dialog" label={t('Copy link')} onClose={closeOverlay}>
          <div className="dialog-heading">
            <strong>{t('Copy link')}</strong>
            <Close onClick={closeOverlay} />
          </div>
          <p>{t('Copy the selected address to share this view.')}</p>
          <input data-autofocus aria-label={t('Share link')} readOnly value={manualLink}
            onFocus={event => event.currentTarget.select()} onClick={event => event.currentTarget.select()} />
        </Modal>
      )}
      {overlay === 'search' && catalog && (
        <SearchDialog
          atlas={catalog}
          history={selectionHistory.items}
          pins={compatiblePins}
          unavailable={pinEntries.flatMap(({ saved, current }, index) =>
            !current && atlas && missingVesselSource(atlas, saved) ? [{ saved, index }] : [])}
          removeUnavailable={async saved => {
            const result = await editBookmark(catalog, sex, pins[sex], saved, saved);
            if (result) setPins(result.pins);
            if (!result?.ok) setNotice('Try again.');
          }}
          includeEar={sex === 'male' && !native && !bones}
          filtered={native}
          onOpenElsewhere={(next, key) => {
            setOverlay(null);
            if (next !== sex) changeSex(next);
            else if (bones) switchBones(false);
            else {
              setPresetId('default');
              setFilter(emptyFilter);
              setHidden([]);
            }
            pendingRegion.current = undefined;
            pendingStructure.current = key;
          }}
          onSelect={showSearchResult}
          onQuizPins={compatiblePins.length ? () => {
            const lesson = spotterSet(catalog, compatiblePins);
            if (!lesson.questions.length) return;
            transition(begin(lesson, 'quiz'), false);
          } : undefined}
          onCopySpotter={pinKeys && location.protocol !== 'file:'
            ? () => copyLink(spotterURL(location.href, pinKeys, sex, recallMode, bones))
            : undefined}
          onClose={closeOverlay}
        />
      )}
      {overlay === 'ear' && <Suspense fallback={opening('ear study')}>
        <EarStudy start={earStart} onClose={closeOverlay} />
      </Suspense>}
      {overlay === 'info' && (
        <Modal label={infoTab === 'controls' ? t('Controls') : t('About')} kind="info-modal" onClose={closeOverlay}>
          <div className="info-head">
            <div className="info-tabs" role="tablist" aria-label={t('Guide sections')}>
              <button
                type="button"
                role="tab"
                aria-selected={infoTab === 'controls'}
                onClick={() => setInfoTab('controls')}
              >
                {t('Controls')}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={infoTab === 'sources'}
                onClick={() => setInfoTab('sources')}
              >
                {t('About')}
              </button>
            </div>
            <Close label={t('Close')} onClick={closeOverlay} />
          </div>
          {infoTab === 'controls' ? (
            <div className="info-pane" role="tabpanel">
              {!run && !compareMode && (
                <div className="info-hints">
                  <span>{t('Four short hints show the basics.')}</span>
                  <button type="button" className="outline" onClick={startHints}>{t('Show hints')}</button>
                </div>
              )}
              <GuideRows rows={basics} touch={isTouch} exploring={!run && !compareMode} />
              <details className="info-keys-disclosure">
                <summary>{t('More controls and shortcuts')} <ChevronDown aria-hidden="true" /></summary>
                <GuideRows rows={more} touch={isTouch} exploring={!run && !compareMode} />
                <div className="key-grid" role="group" aria-label={t('Keyboard shortcuts')}>
                  {shortcuts.map(([name, keys]) => (
                    <div key={name} className="key-item">
                      <span>{ui(name)}</span>
                      <span className="key-caps">{keys.map((k) => <kbd key={k}>{k}</kbd>)}</span>
                    </div>
                  ))}
                </div>
                <p className="info-note">{t('Striped teal marks a selected structure behind other layers.')}</p>
              </details>
            </div>
          ) : (
            <div className="info-pane" role="tabpanel">
              {!bones && (
                <>
                  <h3>{t('Coverage')}</h3>
                  <p>
                    {t('Regions show selected structures. Return to Whole body and check the system eyes and hidden parts. Reproductive anatomy starts hidden on both models.')}
                  </p>
                  <p>
                    {t('Both bodies include lungs and a stomach. Fitted organs come from additional donors. The male model adds HuBMAP lung surfaces. Both thyroid glands and the female stomach, esophagus and adrenal glands come from CT segmentations. The female diaphragm is inferred from female organ boundaries, and costal cartilages are reconstructed from rib and sternum landmarks. Placements are approximate. Neither model has a complete peripheral nerve network.')}
                  </p>
                  <p>
                    {t('Open separated')} <a href={`?${locale === 'en' ? '' : 'lang=' + locale + '&'}body=${body}&region=lungs&layout=explode`}>{t('lungs')}</a> {t('or')}{' '}
                    <a href={`?${locale === 'en' ? '' : 'lang=' + locale + '&'}body=${body}&region=abdomen&layout=explode`}>{t('abdomen')}</a>.
                  </p>
                </>
              )}
              <h3>{source.dataset}</h3>
              <p>{ui(source.summary)}</p>
              <p>{ui(source.limits)}</p>
              <p>{t('Simplified for study. Not for diagnosis or surgical planning.')}</p>
              <p className="dataset-credit">{ui(source.credit)}</p>
              <p>
                {t('Questions or concerns about the project or its sources?')}{' '}
                <a href="https://github.com/anaba5is/anatomy-studio/issues/new?template=concern.md" rel="noopener noreferrer" target="_blank">{t('Let us know')}</a>.
              </p>
              <footer className="info-links">
                <a href={source.download} rel="noopener noreferrer" target="_blank">{t('Dataset')}</a>
                <a href="./ATTRIBUTION.md" rel="noopener noreferrer" target="_blank" title={t('Credits and licenses')}>{t('Credits')}</a>
                <a href={contribute} rel="noopener noreferrer" target="_blank">{t('Contribute')}</a>
                <a href="https://github.com/anaba5is/anatomy-studio" rel="noopener noreferrer" target="_blank">GitHub</a>
                <a href="https://github.com/slorksmo/Human-Atlas" rel="noopener noreferrer" target="_blank">Human Atlas</a>
              </footer>
            </div>
          )}
        </Modal>
      )}
      {isEmbed && (() => {
        const fullUrl = new URL(location.href);
        fullUrl.pathname = fullUrl.pathname.replace(/\/embed(?:\.html)?\/?$/, '/');
        fullUrl.searchParams.delete('embed');
        return (
          <a className="embed-credit float" href={fullUrl.href} target="_blank" rel="noopener noreferrer">
            Anatomy Studio ↗
          </a>
        );
      })()}
    </main>
  );
}
