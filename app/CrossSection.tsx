import { useLanguage } from './translations/LanguageProvider';
import { loadAgain } from './load-again';
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import {
  ChevronDown,
  Ellipsis,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Maximize2,
  Minimize2,
  X,
} from 'lucide-react';
import type { Atlas, ClipAxis, ClipPlane, Concept, Sex } from './anatomy';
import { ctFootprint, sectionBounds } from './ct-reference';
import { displayName } from './discovery';
import { isEstimatedThoraxNerve } from './male-thorax-nerves';
import { liveClip, moveClip, onClipRelease, setClipLabel, subscribeClip } from './section-bridge';
import {
  DIRECTIONS,
  LEVEL_LANDMARKS,
  MANIFESTS,
  atlasLevels,
  bodyZones,
  buildStack,
  levelAt,
  levelName,
  loadManifest,
  loadPlaces,
  matchLevel,
  mergeBoxes,
  mergeLevels,
  nearestSlice,
  planeName,
  spaceLabels,
  spineDepth,
  startCoordinate,
  trackScale,
  type SectionManifest,
  type SlicePlace,
} from './section-reference';
import { SectionImage, type SectionMode } from './SectionImage';
import { bodyFrame, drawBodyPlane, drawPlane, loadVolume, releaseVolume, type Volume } from './section-reformat';
import { structureInBody, type Mapped } from './section-map';
import { isThoraxFit } from './thorax-fit';
import './cross-section.css';

interface Props {
  atlas: Atlas;
  /** Undefined for a reference that has no matching images. */
  images?: Sex;
  visible: string[];
  clip: ClipPlane;
  selected: string[];
  chosen: Concept | null;
  /** Parts are moved, so the model no longer lines up with any image. */
  paused: boolean;
  onChange: (clip: ClipPlane) => void;
  onClose: () => void;
  onReassemble: () => void;
  onSelect: (ids: string[], name: string) => void;
  /** Makes room for the panel. Returns what undoes it. */
  onOpen: () => () => void;
}

const PLANE_MODES: { mode: SectionMode; name: string }[] = [
  { mode: 'photo', name: 'Photo' },
  { mode: 'soft', name: 'CT' },
  { mode: 'bone', name: 'Bone' },
];
const LEVEL_RANK = ['T8', 'T4', 'T12', 'L3', 'T1', 'L1', 'L5', 'T6', 'T10', 'T2'];
const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
// The female images have no measured registration from side to side or front
// to back. Place those cuts by the midline and the front of the spine.
const FEMALE_FRONT = -0.097, FEMALE_ROW = 0.55;
function acrossImage(manifest: SectionManifest, axis: ClipAxis, value: number) {
  const { width, height, xMin, xMax, zMin, zMax, mmPerPixel } = manifest;
  if (axis === 'x')
    return xMin !== undefined && xMax !== undefined
      ? (value - xMin) / (xMax - xMin)
      : 0.5 + value / ((width * (mmPerPixel ?? 0.5)) / 1000);
  return zMin !== undefined && zMax !== undefined
    ? (zMax - value) / (zMax - zMin)
    : FEMALE_ROW - (value - FEMALE_FRONT) / ((height * (mmPerPixel ?? 0.5)) / 1000);
}

function useSize<E extends HTMLElement>() {
  const ref = useRef<E>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  useLayoutEffect(() => {
    const node = ref.current;
    if (!node) return;
    const measure = () => {
      const { clientWidth: width, clientHeight: height } = node;
      setSize((old) => (old.width === width && old.height === height ? old : { width, height }));
    };
    const observer = new ResizeObserver(measure);
    measure();
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  return [ref, size] as const;
}

const phoneQuery = matchMedia('(max-width: 700px) and (orientation: portrait), (max-width: 540px)');
function watchPhone(listener: () => void) {
  phoneQuery.addEventListener('change', listener);
  return () => phoneQuery.removeEventListener('change', listener);
}

interface Tick { key: string; at: number; text: string; rank: number }

// Keep the viewer's orbit shortcuts out of the two segmented controls.
function stepChoice(event: KeyboardEvent<HTMLDivElement>) {
  const { target, key } = event;
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || !(target instanceof HTMLButtonElement)) return;
  if (key !== 'ArrowLeft' && key !== 'ArrowRight') return;
  const group = target.closest('.section-ways, .section-types');
  if (!group) return;
  event.preventDefault();
  const buttons = [...group.querySelectorAll('button')];
  const index = buttons.indexOf(target) + (key === 'ArrowRight' ? 1 : -1);
  const next = buttons[(index + buttons.length) % buttons.length];
  next.focus();
  next.click();
}

/** The position control. It runs the way the cut runs through the body. */
function Track({ vertical, at, text, ends, ticks, marks, step, page, toEnd, moveTo, release }: {
  vertical: boolean;
  /** 0 to 1 from the feet, or from the left of a horizontal track. */
  at: number;
  text: string;
  ends?: [string, string];
  ticks: Tick[];
  marks: number[];
  step: (direction: 1 | -1) => void;
  page: (direction: 1 | -1) => void;
  toEnd: (end: 0 | 1) => void;
  moveTo: (at: number) => void;
  release: () => void;
}) {
  const { t, label: ui } = useLanguage();
  const [ref, size] = useSize<HTMLDivElement>();
  const start = useRef<{ x: number; y: number } | null>(null);
  const length = vertical ? size.height : size.width;
  const shown = spaceLabels(ticks, length ? 13.5 / length : 1);
  const place = (value: number): CSSProperties => (vertical ? { bottom: `${value * 100}%` } : { left: `${value * 100}%` });
  const drag = (event: ReactPointerEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const value = vertical ? 1 - (event.clientY - rect.top) / rect.height : (event.clientX - rect.left) / rect.width;
    moveTo(Math.min(1, Math.max(0, value)));
  };
  const onKeyDown = (event: KeyboardEvent) => {
    const keys: Record<string, () => void> = {
      ArrowUp: () => step(1),
      ArrowRight: () => step(1),
      ArrowDown: () => step(-1),
      ArrowLeft: () => step(-1),
      PageUp: () => page(1),
      PageDown: () => page(-1),
      Home: () => toEnd(0),
      End: () => toEnd(1),
    };
    if (!keys[event.key] || event.metaKey || event.ctrlKey || event.altKey) return;
    event.preventDefault();
    event.stopPropagation();
    keys[event.key]();
  };
  const stepButton = (name: string, Icon: typeof ChevronUp, direction: 1 | -1) => (
    <button type="button" className="section-step" aria-label={ui(name)} title={ui(name)} onClick={() => step(direction)}>
      <Icon />
    </button>
  );
  return (
    <div className="section-track" data-vertical={vertical || undefined}>
      {vertical ? stepButton('Up one step', ChevronUp, 1) : stepButton('One step left', ChevronLeft, -1)}
      <div
        ref={ref}
        className="section-rail"
        role="slider"
        tabIndex={0}
        aria-label={t('Position of the cut')}
        aria-orientation={vertical ? 'vertical' : 'horizontal'}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(at * 100)}
        aria-valuetext={text}
        onKeyDown={onKeyDown}
        onPointerDown={(event) => {
          if (event.pointerType === 'mouse' && event.button) return;
          try { event.currentTarget.setPointerCapture(event.pointerId); } catch { /* Pointer may already be released. */ }
          const tick = event.target instanceof Element ? event.target.closest<HTMLElement>('[data-go]') : null;
          start.current = { x: event.clientX, y: event.clientY };
          // A level name goes to that level exactly. Dragging on from it is free.
          if (tick) moveTo(Number(tick.dataset.go));
          else drag(event);
        }}
        onPointerMove={(event) => {
          if (!start.current || !event.currentTarget.hasPointerCapture(event.pointerId)) return;
          if (Math.hypot(event.clientX - start.current.x, event.clientY - start.current.y) > 3) drag(event);
        }}
        onPointerUp={() => { start.current = null; release(); }}
        onPointerCancel={() => { start.current = null; release(); }}
      >
        <i className="section-line" />
        {marks.map((mark) => <i key={mark} className="section-mark" style={place(mark)} />)}
        {shown.map((tick) => (
          <span key={tick.key} className="section-tick" data-go={tick.at} style={place(tick.at)}>{tick.text}</span>
        ))}
        <b className="section-thumb" style={place(at)} />
      </div>
      {vertical ? stepButton('Down one step', ChevronDown, -1) : stepButton('One step right', ChevronRight, 1)}
      {ends && <span className="section-ends"><span>{ends[0]}</span><span>{ends[1]}</span></span>}
    </div>
  );
}

/** A front-to-back or side-to-side image, rebuilt from the transverse series. */
function PlaneImage({ manifest, mode, axis, across, alt, held, onStep, places, coordinate, onName }: {
  manifest: SectionManifest; mode: SectionMode; axis: ClipAxis; across: number; alt: string;
  held: boolean; onStep: (direction: 1 | -1) => void;
  /** Measured positions of the images, for the model they belong to. */
  places: SlicePlace[] | null; coordinate: number;
  /** Selects a structure, where the source names every point. */
  onName?: (found: Mapped) => void;
}) {
  const { t, label: ui, anatomy } = useLanguage();
  const canvas = useRef<HTMLCanvasElement>(null);
  const [volume, setVolume] = useState<Volume | null>(null);
  const [percent, setPercent] = useState(0);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const width = useMemo(() => (matchMedia('(pointer: coarse)').matches ? 288 : 360), []);
  useEffect(() => {
    const abort = new AbortController();
    setFailed(false);
    setPercent(0);
    loadVolume(manifest, mode, width, abort.signal, setPercent).then(setVolume).catch(() => {
      if (abort.signal.aborted) return;
      abort.abort();
      setFailed(true);
    });
    return () => abort.abort();
  }, [manifest, mode, width, attempt]);
  const frame = useMemo(() => volume && places && bodyFrame(volume, manifest, places, mode, axis), [volume, manifest, places, mode, axis]);
  useLayoutEffect(() => {
    if (!volume || !canvas.current) return;
    const step = (manifest.width * (manifest.mmPerPixel ?? 0.5)) / 1000 / width;
    if (frame) drawBodyPlane(canvas.current, volume, frame, axis, coordinate, step);
    else drawPlane(canvas.current, volume, axis, across, step);
  }, [volume, frame, axis, across, coordinate, manifest, width]);
  const [tip, setTip] = useState<{ name: string; left: number; top: number } | null>(null);
  useEffect(() => setTip(null), [axis, coordinate]);
  const asked = useRef(0);
  const nameAt = async (event: { clientX: number; clientY: number }) => {
    if (!onName || !frame || !places || !canvas.current || axis === 'y') return null;
    const box = canvas.current.getBoundingClientRect(), ask = ++asked.current;
    const fx = (event.clientX - box.left) / box.width, fy = (event.clientY - box.top) / box.height;
    const [left, right, top, bottom] = frame.edges, along = left + fx * (right - left), y = top - fy * (top - bottom);
    const inside = fx >= 0 && fx <= 1 && fy >= 0 && fy <= 1;
    const found = inside ? await structureInBody(manifest, places, axis === 'z' ? along : coordinate, y, axis === 'z' ? coordinate : along) : null;
    // Only the newest question may answer.
    if (ask !== asked.current) return null;
    setTip(found && { name: found.name, left: fx * box.width, top: fy * box.height });
    return found;
  };
  const [stage, size] = useSize<HTMLDivElement>();
  const stepRef = useRef(onStep);
  useLayoutEffect(() => {
    stepRef.current = onStep;
  });
  useEffect(() => {
    const node = stage.current;
    if (!node) return;
    let total = 0;
    const move = (distance: number, every: number) => {
      if (total * distance < 0) total = 0;
      total += distance;
      if (Math.abs(total) < every) return;
      stepRef.current(total > 0 ? 1 : -1);
      total = 0;
    };
    const wheel = (event: WheelEvent) => {
      if (event.ctrlKey) return;
      event.preventDefault();
      const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : -event.deltaY;
      move(delta * (event.deltaMode === 1 ? 16 : 1), 24);
    };
    let touch: { id: number; x: number; y: number } | null = null;
    const down = (event: PointerEvent) => {
      if (event.pointerType !== 'touch' || (event.target instanceof Element && event.target.closest('button,[role=slider]'))) return;
      touch = { id: event.pointerId, x: event.clientX, y: event.clientY };
      total = 0;
      try { node.setPointerCapture(event.pointerId); } catch { /* Pointer may already be released. */ }
    };
    const drag = (event: PointerEvent) => {
      if (touch?.id !== event.pointerId) return;
      move(event.clientX - touch.x, 14);
      touch = { id: touch.id, x: event.clientX, y: event.clientY };
    };
    const up = (event: PointerEvent) => {
      if (touch?.id === event.pointerId) touch = null;
    };
    node.addEventListener('wheel', wheel, { passive: false });
    node.addEventListener('pointerdown', down);
    node.addEventListener('pointermove', drag);
    node.addEventListener('pointerup', up);
    node.addEventListener('pointercancel', up);
    return () => {
      node.removeEventListener('wheel', wheel);
      node.removeEventListener('pointerdown', down);
      node.removeEventListener('pointermove', drag);
      node.removeEventListener('pointerup', up);
      node.removeEventListener('pointercancel', up);
    };
  }, [stage]);
  const side = axis === 'z' ? manifest.width : manifest.height;
  const span = frame ? Math.abs(frame.edges[1] - frame.edges[0]) : (side * (manifest.mmPerPixel ?? 0.5)) / 1000;
  const ratio = span / (manifest.yMax - manifest.yMin);
  const shown = Math.min(size.width, size.height * ratio);
  return (
    <div ref={stage} className="section-stage section-plane">
      <div className="section-frame" data-held={held || undefined} style={{ width: shown, height: shown / ratio, ...(onName && { overflow: 'visible', cursor: 'pointer' }) }}
        onPointerMove={(event) => { if (event.pointerType !== 'touch') void nameAt(event); }}
        onPointerLeave={() => { asked.current++; setTip(null); }}
        onClick={(event) => void nameAt(event).then((found) => found && onName?.(found))}>
        <canvas ref={canvas} role="img" aria-label={alt} data-on={!!volume || undefined} />
        {tip && <span className="section-tip" data-below={tip.top < 44 || undefined} aria-hidden="true" style={{ fontSize: 13, left: tip.left, top: tip.top }}>{anatomy(tip.name) ?? ui(tip.name)}</span>}
      </div>
      {[...(axis === 'z' ? 'SIRL' : 'SIAP')].map((letter, i) => (
        <span key={letter} className="section-letter" data-edge={'tblr'[i]} aria-hidden="true">{letter}</span>
      ))}
      {!volume && !failed && !held && <p className="section-wait" role="status">{t('Building this view {n}%', { n: percent })}</p>}
      {failed && !held && (
        <div className="section-hold" role="status">
          <span>{t('The images did not load.')}</span>
          <button type="button" onClick={() => setAttempt((n) => n + 1)}>{t('Try again')}</button>
        </div>
      )}
    </div>
  );
}

export function CrossSection({
  atlas, images, visible, clip: saved, selected, chosen, paused,
  onChange, onClose, onReassemble, onSelect, onOpen,
}: Props) {
  const { t, label: ui, anatomy, locale } = useLanguage();
  const clip = useSyncExternalStore(subscribeClip, () => liveClip(saved)!);
  const { axis } = clip;
  const root = useRef<HTMLElement>(null);
  const phone = useSyncExternalStore(watchPhone, () => phoneQuery.matches);
  const [manifests, setManifests] = useState<SectionManifest[] | null>(null);
  const [donorManifest, setDonorManifest] = useState<SectionManifest | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [donor, setDonor] = useState(false);
  const [wanted, setWanted] = useState<SectionMode>(images === 'female' ? 'photo' : 'soft');
  const [places, setPlaces] = useState<SlicePlace[] | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [more, setMore] = useState(false);
  const [reading, setReading] = useState(false);
  const [labelled, setLabelled] = useState<typeof import('./section-labels') | null>(null);

  // Latest values for timers and native listeners.
  const latest = useRef({ clip, saved, onChange });
  useLayoutEffect(() => {
    latest.current = { clip, saved, onChange };
  });
  const commit = useCallback(() => {
    const { saved: before, onChange: save } = latest.current;
    const settled = liveClip(before)!;
    if (settled !== before) save(settled);
  }, []);
  useEffect(() => {
    if (clip === saved) return;
    const timer = window.setTimeout(commit, 260);
    return () => window.clearTimeout(timer);
  }, [clip, saved, commit]);
  useEffect(() => onClipRelease(commit), [commit]);

  useEffect(() => releaseVolume, []);
  const enter = useRef(onOpen);
  useEffect(() => {
    const leave = enter.current();
    const calm = matchMedia('(pointer: coarse)').matches;
    if (!calm) root.current?.querySelector<HTMLElement>('.section-rail')?.focus({ preventScroll: true });
    return () => {
      // Removing the panel drops its focus to the page.
      if (document.activeElement === document.body)
        document.querySelector<HTMLElement>('button.open-section')?.focus({ preventScroll: true });
      setClipLabel('');
      leave();
    };
  }, []);

  useEffect(() => {
    if (!images) return;
    let stale = false;
    setFailed(false);
    void Promise.all(MANIFESTS[images].map(loadManifest)).then((all) => {
      if (stale) return;
      const found = all.filter((m) => !!m);
      setManifests(found);
      setFailed(!found.length);
    });
    if (images === 'female') void loadPlaces().then((value) => {
      if (!stale) setPlaces(value);
    });
    if (images === 'male') void loadManifest(MANIFESTS.female[0]).then((m) => {
      if (!stale) setDonorManifest(m);
    });
    void loadAgain(() => import('./section-labels')).then((module) => {
      if (!stale) setLabelled(module);
    }, () => undefined);
    return () => { stale = true; };
  }, [images, attempt]);

  const parts = useMemo(() => new Map(atlas.parts.map((p) => [p.id, p])), [atlas]);
  const bounds = useMemo(() => sectionBounds(parts, visible, axis), [parts, visible, axis]);
  const modelStack = useMemo(() => buildStack(manifests ?? []), [manifests]);
  const levels = useMemo(() => mergeLevels(atlasLevels(atlas), manifests ?? []), [atlas, manifests]);
  const zones = useMemo(() => bodyZones(atlas.parts), [atlas]);
  const spine = useMemo(() => spineDepth(atlas.parts), [atlas]);

  // Showing or hiding a layer changes the extent that a position refers to.
  // Hold the cut where it is in the body.
  const placed = useRef<{ axis: ClipAxis; bounds: typeof bounds } | null>(null);
  useLayoutEffect(() => {
    const before = placed.current;
    placed.current = { axis, bounds };
    if (!before?.bounds || !bounds || paused || before.axis !== axis) return;
    if (before.bounds.lo === bounds.lo && before.bounds.hi === bounds.hi) return;
    const { clip: now, onChange: save } = latest.current;
    const coordinate = before.bounds.lo + now.position * (before.bounds.hi - before.bounds.lo);
    const position = (coordinate - bounds.lo) / (bounds.hi - bounds.lo);
    save({ ...now, position: position > 0 && position < 1 ? position : 0.5 });
  }, [axis, bounds, paused]);

  const coordinate = bounds ? bounds.lo + clip.position * (bounds.hi - bounds.lo) : 0;
  const transverse = axis === 'y';
  // The level to return to after a front-to-back or side-to-side cut.
  const [height, setHeight] = useState<number | null>(null);
  useEffect(() => {
    if (transverse) setHeight(coordinate);
  }, [transverse, coordinate]);
  const modelY = transverse ? coordinate : (height ?? levels.find((l) => l.level === 'T8')?.yCenter ?? coordinate);

  const other = donor && donorManifest ? donorManifest : null;
  const stack = useMemo(() => (other ? buildStack([other]) : modelStack), [other, modelStack]);
  const source: Sex | undefined = other ? 'female' : images;
  const imageY = other ? matchLevel(modelY, levels, other.levels) ?? modelY : modelY;
  const toModel = (y: number) => (other ? matchLevel(y, other.levels, levels) ?? y : y);

  const labelledSlices = useMemo(() => {
    if (source !== 'female' || !labelled) return [];
    return stack.flatMap((entry, index) =>
      entry.slice.slice !== undefined && labelled.SECTION_LABELS[entry.slice.slice]?.length ? [{ entry, index }] : [],
    );
  }, [source, labelled, stack]);
  const hit = useMemo(() => nearestSlice(stack, imageY), [stack, imageY]);
  const index = hit?.index ?? -1;
  const entry = index >= 0 ? stack[index] : undefined;
  const outside = transverse && hit ? hit.outside : null;
  const near = labelledSlices.reduce<(typeof labelledSlices)[number] | undefined>(
    (best, item) => (!best || Math.abs(item.entry.at - imageY) < Math.abs(best.entry.at - imageY) ? item : best), undefined);
  // A label belongs only to its own image. Never replace a neighboring slice.
  const shown = entry;

  const level = shown && !outside ? shown.slice.level : levelAt(imageY, other ? other.levels : levels)?.level;
  const zone = zones.find((z) => modelY >= z.lo && modelY < z.hi);
  const place = level ? levelName(level, source ?? atlas.sex ?? 'male') : '';
  const title = paused
    ? t('Cross section')
    : !transverse
      ? ui(capital(planeName(axis, coordinate, spine, ui))) || (axis === 'z' ? t('Coronal cut') : t('Sagittal cut'))
      : level
        ? place ? `${level}, ${ui(place)}` : level
        : zone ? ui(capital(zone.name)) : t('Cross section');
  const tag = paused || !transverse ? '' : level ?? ui(zone?.short ?? '');
  useEffect(() => setClipLabel(tag), [tag]);

  const goTo = (value: number) => {
    if (bounds) moveClip(latest.current.saved, (value - bounds.lo) / (bounds.hi - bounds.lo));
  };
  const reachable = (value: number) => !!bounds && value > bounds.lo && value < bounds.hi;
  // Steps to the left of a front-to-back track go toward the front.
  const nudge = (direction: number, distance: number) => {
    if (bounds) goTo(Math.min(bounds.hi, Math.max(bounds.lo, coordinate + (axis === 'z' ? -direction : direction) * distance)));
  };
  const step = (direction: 1 | -1) => {
    const next = transverse && !paused && !outside ? stack[index + direction] : undefined;
    if (next && reachable(toModel(next.at))) goTo(toModel(next.at));
    else nudge(direction, transverse ? 0.01 : 0.005);
  };
  const page = (direction: 1 | -1) => {
    const next = !transverse ? undefined : direction > 0
      ? levels.find((l) => l.yCenter > coordinate + 0.004)
      : levels.findLast((l) => l.yCenter < coordinate - 0.004);
    if (next && reachable(next.yCenter)) goTo(next.yCenter);
    else nudge(direction, transverse ? 0.08 : 0.025);
  };

  const rebuilt = !transverse && source === 'female' && !!entry;
  // Keep the chosen window while crossing levels that do not have it.
  const mode: SectionMode = !(rebuilt && wanted === 'lung') && shown?.slice[wanted] ? wanted : 'soft';
  const neighbors = useMemo(() => {
    if (index < 0 || !transverse) return [];
    return [1, -1, 2, -2, 3, -3].flatMap((d) => {
      const slice = stack[index + d]?.slice;
      // Compare needs the photograph and the CT of the next slice.
      return slice ? [...new Set([slice[mode] ?? slice.soft, slice.soft, ...(slice.photo ? [slice.photo] : [])])] : [];
    });
  }, [stack, index, mode, transverse]);
  const nameable = images === 'female' && !outside && !paused;
  const choose = ({ name, ids }: Mapped) => {
    const known = ids.filter((id) => parts.has(id));
    if (known.length) onSelect(known, name);
  };
  const labelSlice = transverse && !outside && !paused && source === 'female' ? entry?.slice.slice : undefined;
  const labels = labelSlice === undefined ? undefined : labelled?.SECTION_LABELS[labelSlice];

  // Boxes for the selected structure, on the male scans only. The female
  // images were taken in a different pose from the model.
  const estimated = selected.some((id) => id.startsWith('GUIDE:') || isThoraxFit(id) || isEstimatedThoraxNerve(id));
  const boxes = useMemo(() => {
    if (!entry || entry.manifest.xMin === undefined || estimated || outside || paused || !transverse) return [];
    const { width, height, xMin, xMax = 0, zMin = 0, zMax = 0 } = entry.manifest;
    const each = selected.flatMap((id) => {
      const part = parts.get(id);
      if (!part || entry.slice.y < part.bounds[0][1] || entry.slice.y > part.bounds[1][1]) return [];
      const box = ctFootprint({ width, height, xMin, xMax, zMin, zMax }, part.bounds);
      return box ? [{ id, ...box }] : [];
    });
    // An organ made of many parts reads as one box, and a pair as two.
    return each.length > 3 ? mergeBoxes(each) : each;
  }, [entry, estimated, outside, paused, transverse, selected, parts]);
  const target = useMemo(() => (selected.length ? sectionBounds(parts, selected, axis) : null), [parts, selected, axis]);
  const selectedName = chosen
    ? displayName(chosen.name, 'en')
    : selected.length === 1
      ? displayName(parts.get(selected[0])?.name ?? t('Structure'), 'en')
      : t('{n} structures', { n: selected.length });
  const cuts = !!target && coordinate >= target.lo && coordinate <= target.hi;
  const away = !target || cuts ? '' : transverse
    ? coordinate > target.hi ? t('below this cut') : t('above this cut')
    : t('not in this cut');

  const core = useMemo(() => {
    const known = modelStack.length
      ? levels.filter((l) => l.yCenter >= modelStack[0].at - 0.02 && l.yCenter <= modelStack[modelStack.length - 1].at + 0.02)
      : levels.filter((l) => !l.level.startsWith('C'));
    return known.length ? { lo: known[0].yMin, hi: known[known.length - 1].yMax } : undefined;
  }, [levels, modelStack]);
  const scale = useMemo(
    () => (bounds ? trackScale(bounds.lo, bounds.hi, transverse && !paused ? core : undefined) : null),
    [bounds, transverse, paused, core],
  );
  const frontFirst = axis === 'z';
  const at = scale ? (frontFirst ? 1 - scale.toTrack(coordinate) : scale.toTrack(coordinate)) : 0.5;
  const ticks = useMemo<Tick[]>(() => {
    if (!scale || !bounds || !transverse || paused) return [];
    return [
      ...levels.filter((l) => l.yCenter > bounds.lo && l.yCenter < bounds.hi).map((l) => {
        const rank = LEVEL_RANK.indexOf(l.level);
        return { key: l.level, at: scale.toTrack(l.yCenter), text: l.level, rank: rank < 0 ? 20 : rank };
      }),
      ...zones.filter((z) => z.hi > bounds.lo && z.lo < bounds.hi).map((z) => ({
        key: z.short,
        at: scale.toTrack((Math.max(z.lo, bounds.lo) + Math.min(z.hi, bounds.hi)) / 2),
        text: ui(z.short),
        rank: ['Head', 'Knee', 'Pelvis', 'Foot'].includes(z.short) ? 8 : 30,
      })),
    ];
  }, [scale, bounds, transverse, paused, levels, zones, ui]);
  const marks = transverse && scale && !paused
    ? labelledSlices.map((item) => toModel(item.entry.at)).filter(reachable).map(scale.toTrack) : [];

  const changeAxis = (next: ClipAxis) => {
    if (next === axis) return;
    const extent = sectionBounds(parts, visible, next);
    const from = next === 'y' ? height : startCoordinate(parts, next, selected);
    const position = extent && from !== null && !paused ? (from - extent.lo) / (extent.hi - extent.lo) : 0.5;
    onChange({ axis: next, flip: clip.flip, position: position > 0.01 && position < 0.99 ? position : 0.5 });
  };

  const across = shown ? acrossImage(shown.manifest, axis, coordinate) : 0.5;
  const count = stack.length && transverse && !outside ? ', ' + t('image {n} of {total}', { n: index + 1, total: stack.length }) : '';
  const credits = [...new Set(stack.map((s) => s.manifest))];
  const extraLumbar = source === 'female' && (level === 'L5' || level === 'L6');
  const ownNote = level && !outside && transverse && source === 'female'
    ? extraLumbar
      ? t('This donor has six lumbar-type vertebrae. L6 lies immediately above the sacrum.')
      : labelled?.SECTION_NOTES[level]
    : undefined;
  const typical = level && !outside && transverse && !ownNote ? LEVEL_LANDMARKS[level] : undefined;

  const [lead, ...where] = title.split(', ');

  let hold: { text: string; action?: string; run?: () => void } | null = null;
  if (paused) hold = { text: 'Images pause while parts are apart.', action: 'Put back', run: onReassemble };
  else if (failed) hold = { text: 'The images did not load.', action: 'Try again', run: () => setAttempt((n) => n + 1) };
  else if (outside && bounds) {
    const edge = outside === 'above' ? stack[stack.length - 1] : stack[0];
    const y = toModel(edge.at);
    hold = reachable(y)
      ? { text: t(outside === 'above' ? 'The cut is above the scans.' : 'The cut is below the scans.'), action: t('Go to {level}', { level: edge.slice.level }), run: () => goTo(y) }
      : { text: t('The scans cover {top} to {bottom} only.', { top: stack[stack.length - 1].slice.level, bottom: stack[0].slice.level }) };
  } else if (!transverse && shown && (across < 0 || across > 1)) {
    hold = { text: 'The cut is outside the scans.', action: 'Go to the middle', run: () => goTo(startCoordinate(parts, axis, []) ?? coordinate) };
  }

  const bare = !images;
  // On a phone the track stands next to the body, so the image keeps its width.
  const beside = phone && transverse;
  // A transverse image already fills a phone, so only a rebuilt view can grow there.
  const canEnlarge = !bare && (!phone || rebuilt);
  const large = expanded && canEnlarge;
  const track = (
    <Track
      vertical={transverse}
      at={at}
      text={title + count}
      ends={axis === 'z' ? [t('Front'), locale !== 'en' ? t('Posterior side') : 'Back'] : axis === 'x' ? [t('Patient’s right'), t('Patient’s left')] : undefined}
      ticks={ticks}
      marks={marks}
      step={step}
      page={page}
      toEnd={(end) => bounds && goTo((end === 1) !== frontFirst ? bounds.hi : bounds.lo)}
      moveTo={(value) => scale && goTo(scale.fromTrack(frontFirst ? 1 - value : value))}
      release={commit}
    />
  );

  return (
    <>
    {beside && <div className="section-beside float">{track}</div>}
    <section
      ref={root}
      className="section-panel panel"
      aria-label={t('Cross section')}
      data-expanded={large || undefined}
      data-more={more || undefined}
      data-reading={(reading && selected.length > 0) || undefined}
      data-bare={bare || undefined}
      onKeyDown={(event) => {
        if (event.key !== 'Escape' || !expanded) return;
        event.stopPropagation();
        setExpanded(false);
      }}
    >
      {reading && selected.length > 0 && (
        <button type="button" className="section-return" onClick={() => setReading(false)}>{t('Back to the cross section')}</button>
      )}
      <header className="section-head">
        <h2>{lead}{where.length > 0 && <span> {where.join(', ')}</span>}</h2>
        <button type="button" className="icon-button" aria-expanded={more} aria-label={t('More about this cut')} title={t('More')} onClick={() => setMore(!more)}><Ellipsis /></button>
        {canEnlarge && (
          <button type="button" className="icon-button" aria-pressed={expanded} aria-label={t('Large image')}
            title={expanded ? t('Smaller image') : t('Larger image')}
            onClick={() => { setExpanded(!expanded); setReading(false); }}>
            {expanded ? <Minimize2 /> : <Maximize2 />}
          </button>
        )}
        <button type="button" className="icon-button close" aria-label={t('Close cross section')} title={t('Close (S)')} onClick={onClose}><X /></button>
      </header>

      <div className="section-view" data-vertical={transverse || undefined} onKeyDown={stepChoice}>
        {!bare && (
          <div className="section-picture">
            {shown && rebuilt ? (
              <>
                <PlaneImage key={`${shown.manifest.source}:${mode}`} manifest={shown.manifest} mode={mode} axis={axis} across={across} held={!!hold} onStep={step}
                  places={images === 'female' ? places : null} coordinate={coordinate}
                  onName={shown.manifest.structures && nameable ? choose : undefined}
                  alt={`${t(mode === 'photo' ? 'Photograph' : 'CT')}, ${title}`} />
                <p className="section-credit">{t('Donated body. Courtesy of the U.S. National Library of Medicine. Images may differ from NLM’s latest data.')}</p>
                <div className="section-types" role="group" aria-label={t('Image type')}>
                  {PLANE_MODES.map(({ mode: m, name }) => (
                    <button key={m} type="button" aria-pressed={mode === m} onClick={() => setWanted(m)}>{ui(name)}</button>
                  ))}
                </div>
                <p className="section-how">
                  {axis === 'z' ? t('You are facing the patient: their right is on your left.') : t('You are looking from the patient’s left: the front is on your left.')}
                </p>
              </>
            ) : shown ? (
              <SectionImage
                frame={shown.manifest}
                slice={shown.slice}
                neighbors={neighbors}
                mode={mode}
                onMode={setWanted}
                onStep={(delta) => step(delta > 0 ? 1 : -1)}
                boxes={boxes}
                labels={labels?.map(l => ({ ...l, name: anatomy(l.name) ?? ui(l.name) }))}
                mapped={shown.slice.map && images === 'female' ? { manifest: shown.manifest, slice: shown.slice } : undefined}
                onPick={other ? undefined : (ids, picked) => {
                  const known = ids.filter((id) => parts.has(id));
                  const name = labels?.find((label) => label.ids === ids)?.name;
                  if (known.length) onSelect(known, name ?? picked ?? parts.get(known[0])!.name);
                }}
                dimmed={!!hold}
                expanded={large}
                donor={source}
                line={transverse ? undefined : { across: axis === 'z' ? 'x' : 'y', at: across }}
              />
            ) : <div className="section-stage section-empty">{!hold && <p className="section-wait" role="status">{t('Loading images')}</p>}</div>}
            {other && <span className="section-badge">{t('Female donor, a different person')}</span>}
            {hold && (
              <div className="section-hold" role="status">
                <span>{ui(hold.text)}</span>
                {hold.action && <button type="button" onClick={hold.run}>{ui(hold.action)}</button>}
              </div>
            )}
          </div>
        )}
        {!beside && track}
        <button type="button" className="section-link section-flip section-extra" title={t('Keep the other half of the body')} aria-pressed={!!clip.flip}
          onClick={() => onChange({ ...clip, flip: !clip.flip })}>{t('Flip side')}</button>
        <div className="section-ways" role="group" aria-label={t('Direction of the cut')}>
          {DIRECTIONS.map(({ axis: way, name, term }) => (
            <button key={way} type="button" title={ui(name)} aria-label={`${ui(term)}, ${ui(name).toLowerCase()}`} aria-pressed={axis === way} onClick={() => changeAxis(way)}>{ui(term)}</button>
          ))}
        </div>
      </div>

      <div className="section-text">
        {images === 'male' && donorManifest && transverse && !hold && (
          <button type="button" className="section-link section-extra" onClick={() => {
            setDonor(!donor);
            setWanted(donor ? 'soft' : 'photo');
          }}>{donor ? t('Back to the male CT') : t('See a photograph of this level (female donor)')}</button>
        )}
        {near && transverse && !hold && !labels && (
          <button type="button" className="section-link section-extra" onClick={() => goTo(toModel(near.entry.at))}>{t('Go to the nearest labeled slice ({level})', { level: near.entry.slice.level })}</button>
        )}
        {selected.length > 0 && !paused && (
          <div className="section-selected" data-cut={cuts || undefined}>
            <span>{anatomy(selectedName) ?? ui(selectedName)}{away ? `, ${away}` : ''}</span>
            {!cuts && target && (
              <button type="button" className="section-link" onClick={() => goTo((target.lo + target.hi) / 2)}>{t('Cut through it')}</button>
            )}
            <button type="button" className="section-link section-read" onClick={() => { setExpanded(false); setReading(true); }}>{t('Read about it')}</button>
            {estimated && source === 'male' && <small>{t('Diagrams and estimated structures have no box on the CT.')}</small>}
          </div>
        )}
        {ownNote ? <p className={extraLumbar ? undefined : 'section-extra'}>{ui(ownNote)}</p> : typical && <p className="section-extra"><strong>{t('Typical landmarks at this level')}</strong> {ui(typical)}</p>}
        {bare && <p>{t('This skeleton has no matching images. The cut still works on the model.')}</p>}
        {credits.length > 0 && (
          <div className="section-source section-extra">
            {source === 'female' ? (
              <>
                <p>{t('Photographs show a real body donated for science. Images are matched to the model by vertebral level. The pose differs from the model.')}</p>
                {!rebuilt && (
                  <ul>
                    <li>{t('The photograph and CT do not line up exactly, because the body shifted between the scan and freezing.')}</li>
                    <li>{t('Blue areas in the bowel and stomach are frozen medium filling gas spaces.')}</li>
                    <li>{t('The CT was made without contrast.')}</li>
                    <li>{t('The donor has six lumbar vertebrae instead of the usual five.')}</li>
                    <li>{t('Muscle names come from software that labeled the donor’s CT, adjusted to the photograph. Bone names come from the same donor’s CT skeleton. They are drafts, and most other tissue has no name yet.')}</li>
                  </ul>
                )}
                {rebuilt && <p>{t('This view is rebuilt from {n} transverse images about 5 mm apart, and its place in the model is approximate. Blue areas are frozen medium filling gas spaces.', { n: stack.length })}</p>}
              </>
            ) : <p>{t('Two people were scanned, and neither is the person in the model. The scans are matched to the model by level. Boxes show the bounds of the selected model part, not an outline in the scan.')}</p>}
            {credits.map((m) => (
              <p key={m.source}>
                {rebuilt && m.numbering && <>{ui(m.numbering)} </>}{ui(m.source)}. {source !== 'female' && m.credit ? `${ui(m.credit)}. ` : ''}
                {m.license.startsWith('https:') ? <a href={m.license} target="_blank" rel="noopener noreferrer">{t('Terms')}</a> : ui(m.license)}
              </p>
            ))}
          </div>
        )}
      </div>
    </section>
    </>
  );
}
