import { useLanguage } from './translations/LanguageProvider';
import {
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
} from 'react';
import { loadMap, structureAt } from './section-map';
import type { SectionManifest, SliceEntry } from './section-reference';
import './section-image.css';

export type SectionMode = 'photo' | 'soft' | 'bone' | 'lung';

type PointerPosition = Pick<MouseEvent, 'clientX' | 'clientY'>;
type Box = { id: string; x: number; y: number; width: number; height: number; cx: number; cy: number };
type Label = { name: string; x: number; y: number; ids?: string[]; photoOnly?: true };

interface Props {
  frame: { width: number; height: number };
  slice: { slice?: number; level: string; photo?: string; soft?: string; bone?: string; lung?: string };
  /** Images to load ahead of the next steps. */
  neighbors: string[];
  mode: SectionMode;
  onMode: (mode: SectionMode) => void;
  /** 1 moves toward the head, -1 toward the feet. */
  onStep: (delta: number) => void;
  boxes?: Box[];
  labels?: Label[];
  onPick?: (ids: string[], name?: string) => void;
  /** Names any point of the image, where the source outlined every structure. */
  mapped?: { manifest: SectionManifest; slice: SliceEntry };
  dimmed?: boolean;
  expanded?: boolean;
  donor?: 'female' | 'male';
  /** Where a front-to-back or side-to-side cut crosses this image, from 0 to 1. */
  line?: { across: 'x' | 'y'; at: number };
}

const MODES: { id: SectionMode; name: string; alt: string }[] = [
  { id: 'photo', name: 'Photo', alt: 'Color photograph' },
  { id: 'soft', name: 'CT', alt: 'CT in the soft tissue window' },
  { id: 'bone', name: 'Bone', alt: 'CT in the bone window' },
  { id: 'lung', name: 'Lung', alt: 'CT in the lung window' },
];
const WHEEL_STEP = 24;
const SWIPE_STEP = 16;
const FADE_MS = 140;
/** Half of the image width that stays clear between the two name columns. */
const CLEAR_HALF = 0.31;
const MIN_NAMES_WIDTH = 340;
const NAMES_TOP = 28;
const NAMES_BOTTOM = 32;

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

// Hold recent images so the browser keeps them in memory while scrubbing.
const recent = new Map<string, HTMLImageElement>();
function preload(url: string) {
  const known = recent.get(url);
  if (known) {
    recent.delete(url);
    recent.set(url, known);
    return;
  }
  const img = new Image();
  img.decoding = 'async';
  img.addEventListener('error', () => recent.delete(url), { once: true });
  img.src = url;
  recent.set(url, img);
  if (recent.size > 48) recent.delete(recent.keys().next().value!);
}

let ruler: CanvasRenderingContext2D | null | undefined;
function textWidth(text: string, size: number) {
  ruler ??= document.createElement('canvas').getContext('2d');
  if (!ruler) return text.length * size * 0.56;
  ruler.font = `500 ${size}px 'Geist Variable', system-ui, sans-serif`;
  return ruler.measureText(text).width;
}

function wrap(text: string, size: number, room: number) {
  const lines: string[] = [];
  for (const word of text.split(' ')) {
    const last = lines.at(-1);
    if (last !== undefined && textWidth(`${last} ${word}`, size) <= room) {
      lines[lines.length - 1] = `${last} ${word}`;
    } else lines.push(word);
  }
  return lines;
}

interface Plane { left: number; top: number; width: number; height: number }
interface Name { label: Label; side: 0 | 1; lines: string[]; y: number; height: number; before: number; after: number }

/** Two columns of names beside the image, in height order, never overlapping.
 * Returns null when they cannot all fit, and the viewer then shows dots only. */
function layoutNames(labels: Label[], plane: Plane, margin: number, size: number, bottom: number) {
  const line = Math.round(size * 1.18);
  const gap = 4;
  const room = bottom - NAMES_TOP;
  const rows = labels.map((label) => {
    const lines = wrap(label.name, size, margin - 16);
    return { label, lines, height: lines.length * line, at: plane.top + label.y * plane.height };
  });
  type Row = (typeof rows)[number];
  const load = (list: Row[]) => list.reduce((sum, r) => sum + r.height + gap, -gap);
  const offset = (r: Row) => Math.abs(r.label.x - 0.5);
  const sides: [Row[], Row[]] = [[], []];
  // Structures near the midline go to whichever column is shorter.
  for (const row of [...rows].sort((a, b) => offset(b) - offset(a))) {
    const midline = offset(row) < 0.03;
    const side = midline ? load(sides[1]) < load(sides[0]) : row.label.x >= 0.5;
    sides[side ? 1 : 0].push(row);
  }
  // Move the labels nearest the midline across when one column is overfull.
  for (const from of [0, 1] as const) {
    const to = from ? 0 : 1;
    while (load(sides[from]) > room) {
      const near = sides[from].reduce((a, b) => (offset(b) < offset(a) ? b : a));
      if (load(sides[to]) + near.height + gap > room) return null;
      sides[from].splice(sides[from].indexOf(near), 1);
      sides[to].push(near);
    }
  }
  return sides.flatMap((list, side): Name[] => {
    list.sort((a, b) => a.at - b.at || a.label.x - b.label.x);
    const ys: number[] = [];
    let floor = NAMES_TOP;
    for (const row of list) {
      const y = Math.max(floor, row.at - row.height / 2);
      ys.push(y);
      floor = y + row.height + gap;
    }
    let ceiling = bottom;
    for (let i = list.length - 1; i >= 0; i--) {
      ys[i] = Math.min(ys[i], ceiling - list[i].height);
      ceiling = ys[i] - gap;
    }
    return list.map((row, i) => {
      // Grow each touch target toward 44px without reaching its neighbors.
      const grow = Math.max(0, (44 - row.height) / 2);
      const above = i ? (ys[i] - ys[i - 1] - list[i - 1].height) / 2 : grow;
      const below = i < list.length - 1 ? (ys[i + 1] - ys[i] - row.height) / 2 : grow;
      return {
        label: row.label,
        side: side as 0 | 1,
        lines: row.lines,
        y: ys[i],
        height: row.height,
        before: Math.min(grow, above),
        after: Math.min(grow, below),
      };
    });
  });
}

/** Loads images off screen, then places the decoded elements in the two hosts.
 * A change never shows an empty frame, and both halves of a comparison change
 * together. Returns what is on screen now. */
function useDecodedImages(baseUrl: string | undefined, overUrl: string | undefined) {
  const baseRef = useRef<HTMLDivElement>(null);
  const overRef = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState<string | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const key = `${baseUrl ?? ''}|${overUrl ?? ''}`;
  const load = useRef({
    seq: 0,
    shownSeq: 0,
    shownAt: 0,
    pair: false,
    pending: [] as { seq: number; images: HTMLImageElement[] }[],
  });
  useEffect(() => {
    if (!baseUrl) return;
    const state = load.current;
    const seq = ++state.seq;
    const images = [baseUrl, overUrl].flatMap((url) => {
      if (!url) return [];
      const img = new Image();
      img.alt = '';
      img.draggable = false;
      img.decoding = 'sync';
      img.src = url;
      return [img];
    });
    // Keep the oldest request so a long scrub still progresses, and drop the rest.
    for (const stale of state.pending.splice(1)) for (const img of stale.images) img.src = '';
    state.pending.push({ seq, images });
    const settle = () => {
      state.pending = state.pending.filter((p) => p.seq !== seq);
    };
    Promise.all(images.map((img) => img.decode())).then(
      () => {
        settle();
        const hosts = [baseRef.current, overRef.current];
        // A dropped image can finish decoding before its source is cleared.
        if (seq <= state.shownSeq || !hosts[0] || images.some((img) => !img.naturalWidth)) return;
        const now = performance.now();
        const fade =
          state.shownSeq > 0 &&
          state.pair === !!overUrl &&
          now - state.shownAt > FADE_MS + 40 &&
          !matchMedia('(prefers-reduced-motion: reduce)').matches;
        state.shownSeq = seq;
        state.shownAt = now;
        state.pair = !!overUrl;
        hosts.forEach((host, i) => {
          if (!host) return;
          const old = [...host.children];
          const clear = () => old.forEach((el) => el.remove());
          const next = images[i];
          if (next) host.append(next);
          if (next && fade && old.length) {
            next
              .animate([{ opacity: 0 }, { opacity: 1 }], { duration: FADE_MS, easing: 'ease-out' })
              .finished.then(clear, clear);
          } else clear();
        });
        setShown(key);
        setFailed(null);
      },
      () => {
        settle();
        if (seq === state.seq) setFailed(key);
      },
    );
  }, [key, baseUrl, overUrl, attempt]);
  const retry = () => {
    setFailed(null);
    setAttempt((n) => n + 1);
  };
  return { baseRef, overRef, key, shown, failed: failed === key, retry };
}

/** The transverse image with its modes, labels and reading help. */
export function SectionImage({
  frame,
  slice,
  neighbors,
  mode,
  onMode,
  onStep,
  boxes,
  labels,
  onPick,
  mapped,
  dimmed = false,
  expanded = false,
  donor,
  line,
}: Props) {
  const { t, label: ui, anatomy } = useLanguage();
  const named = (name: string) => anatomy(name) ?? ui(name);
  const howId = useId();
  const stageRef = useRef<HTMLDivElement>(null);
  const [room, setRoom] = useState({ width: 0, height: 0 });
  const [, setFontsReady] = useState(false);
  const [compare, setCompare] = useState(false);
  const [split, setSplit] = useState(0.5);
  const [namesOn, setNamesOn] = useState(false);
  const [active, setActive] = useState<string | null>(null);

  const effective: SectionMode = slice[mode]
    ? mode
    : (['soft', 'photo', 'bone', 'lung'] as const).find((m) => slice[m]) ?? 'soft';
  const canCompare = !!slice.photo && !!slice.soft;
  const comparing = compare && canCompare;
  const baseUrl = comparing ? slice.soft : slice[effective];
  const { baseRef, overRef, key, shown, failed, retry } = useDecodedImages(
    baseUrl,
    comparing ? slice.photo : undefined,
  );
  const quiet = dimmed || failed || !baseUrl;

  const neighborKey = neighbors.join('|');
  useEffect(() => {
    for (const url of neighborKey.split('|')) if (url) preload(url);
  }, [neighborKey]);

  // Marks belong to the image on screen. Hold the previous set until it is replaced.
  const marks = useRef<{ key: string; boxes: Box[]; labels: Label[]; photo: boolean; compare: boolean }>(null);
  if (shown === key)
    marks.current = {
      key,
      boxes: boxes ?? [],
      labels: labels ?? [],
      photo: effective === 'photo',
      compare: comparing,
    };
  const current = marks.current?.key === shown ? marks.current : null;
  const splitView = comparing && !!current?.compare && !quiet;

  useLayoutEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const measure = () => {
      const { clientWidth: width, clientHeight: height } = el;
      setRoom((old) => (old.width === width && old.height === height ? old : { width, height }));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    void document.fonts?.ready.then(() => setFontsReady(true));
    return () => observer.disconnect();
  }, []);

  // With names on, the image makes room for a column on each side.
  const { width, height } = room;
  const ratio = frame.width / frame.height;
  const hasLabelTool = donor === 'female' || !!labels?.length;
  const size = expanded && width >= 640 ? 13 : width >= 560 ? 12 : 11;
  const margin = namesOn && hasLabelTool && width >= MIN_NAMES_WIDTH
    ? Math.round(clamp(width * 0.24, 96, expanded ? 210 : 172))
    : 0;
  const fullWidth = margin ? Math.min(width, (width - margin * 2) / (CLEAR_HALF * 2)) : width;
  const plane = useMemo<Plane>(() => {
    const w = Math.min(fullWidth, height * ratio);
    return { left: (width - w) / 2, top: (height - w / ratio) / 2, width: w, height: w / ratio };
  }, [fullWidth, width, height, ratio]);
  const lo = margin && plane.width ? clamp((margin - plane.left) / plane.width, 0, 0.45) : 0;
  const at = clamp(split, lo, 1 - lo);

  const points = quiet || !plane.width ? [] : (current?.labels ?? []).filter(
    (l) => !l.photoOnly || (current!.compare ? l.x < at : current!.photo),
  );
  const names = margin && points.length
    ? layoutNames(points, plane, margin, size, height - NAMES_BOTTOM)
    : null;
  const px = (l: Label) => plane.left + l.x * plane.width;
  const py = (l: Label) => plane.top + l.y * plane.height;
  const labelKey = (l: Label) => `${shown}#${l.name}`;
  const activeLabel = points.find((l) => labelKey(l) === active);
  const [probe, setProbe] = useState<Label | null>(null);
  const pending = useRef<PointerPosition | null>(null);
  const mapUrl = mapped?.slice.map;
  const [readyMap, setReadyMap] = useState<string>();
  useLayoutEffect(() => {
    pending.current = null;
    setActive(null);
    setProbe(null);
  }, [key, mapUrl, quiet]);
  useEffect(() => {
    if (!mapUrl) return;
    let active = true;
    void loadMap(mapUrl).then(map => {
      if (active && map) setReadyMap(mapUrl);
    });
    return () => { active = false; };
  }, [mapUrl]);
  const tip = names ? undefined : activeLabel ?? probe ?? undefined;

  /* Stepping: wheel, vertical swipe and keys. */
  const stepRef = useRef(onStep);
  useLayoutEffect(() => {
    stepRef.current = onStep;
  });
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    let sum = 0;
    // Native, because the page must not scroll at the same time.
    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      const dy = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
      if (!dy) return;
      e.preventDefault();
      e.stopPropagation();
      if (sum * dy < 0) sum = 0;
      sum += dy;
      if (Math.abs(sum) < WHEEL_STEP) return;
      const step = sum < 0 ? 1 : -1;
      sum = 0;
      stepRef.current(step);
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, []);

  const swipe = useRef({ id: -1, y: 0 });
  const press = useRef({ x: 0, y: 0, moved: false });
  const dragging = useRef(false);

  const nearest = (e: PointerPosition, reach: number) => {
    const box = stageRef.current!.getBoundingClientRect();
    let best: Label | undefined;
    let distance = reach;
    for (const l of points) {
      const d = Math.hypot(px(l) - (e.clientX - box.left), py(l) - (e.clientY - box.top));
      if (d <= distance) {
        best = l;
        distance = d;
      }
    }
    return best;
  };
  const probeAt = (e: PointerPosition) => {
    if (!mapped || quiet) return null;
    const box = stageRef.current!.getBoundingClientRect();
    const x = (e.clientX - box.left - plane.left) / plane.width, y = (e.clientY - box.top - plane.top) / plane.height;
    const found = x >= 0 && x <= 1 && y >= 0 && y <= 1 ? structureAt(mapped.manifest, mapped.slice, x, y) : null;
    return found && { name: found.name, x, y, ids: found.ids };
  };
  const frameReady = shown === key && plane.width > 0 && !quiet;
  const hover = (point: PointerPosition) => {
    pending.current = null;
    const hit = frameReady ? nearest(point, 12) : null;
    setActive(hit ? labelKey(hit) : null);
    if (!hit && mapUrl && !quiet && (!frameReady || readyMap !== mapUrl)) {
      pending.current = { clientX: point.clientX, clientY: point.clientY };
    }
    setProbe(!hit && frameReady ? probeAt(point) : null);
  };
  // The decoded image can appear before its authored labels or pixel map.
  useLayoutEffect(() => {
    if (pending.current && frameReady && readyMap === mapUrl) hover(pending.current);
  }, [frameReady, readyMap, mapUrl]);
  const pick = (l: Label) => {
    if (l.ids?.length) onPick?.(l.ids, l.name);
  };
  const onPointerDown = (e: PointerEvent) => {
    if (!e.isPrimary) return;
    press.current = { x: e.clientX, y: e.clientY, moved: false };
    if (e.pointerType === 'touch' && !dragging.current) swipe.current = { id: e.pointerId, y: e.clientY };
  };
  const onPointerMove = (e: PointerEvent) => {
    const p = press.current;
    if (e.buttons && Math.hypot(e.clientX - p.x, e.clientY - p.y) > 8) p.moved = true;
    if (e.pointerId === swipe.current.id) {
      // One slice per event, carrying the rest, so the parent sees single steps.
      const dy = swipe.current.y - e.clientY;
      if (Math.abs(dy) < SWIPE_STEP) return;
      swipe.current.y -= Math.sign(dy) * SWIPE_STEP;
      onStep(Math.sign(dy));
    } else if (e.pointerType !== 'touch' && !dragging.current) {
      if ((e.target as Element).closest('.section-name')) return;
      hover(e);
    }
  };
  const endSwipe = () => {
    swipe.current.id = -1;
  };
  const onClick = (e: MouseEvent) => {
    if ((e.target as Element).closest('button')) return;
    const touch = (e.nativeEvent as globalThis.PointerEvent).pointerType === 'touch';
    const hit = nearest(e, touch ? 22 : 12);
    setActive(hit ? labelKey(hit) : null);
    const found = hit ?? probeAt(e);
    setProbe(hit ? null : found);
    if (found) pick(found);
  };
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === 'Escape' && active) {
      e.stopPropagation();
      setActive(null);
      return;
    }
    const step = { ArrowUp: 1, PageUp: 1, ArrowDown: -1, PageDown: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    e.stopPropagation();
    // A focused label may not exist on the next slice, so keep focus on the image.
    if (!(e.target as Element).matches('[role=slider]')) stageRef.current?.focus();
    onStep(step);
  };

  /* Compare divider. */
  const dragTo = (e: PointerEvent) => {
    const box = stageRef.current!.getBoundingClientRect();
    setSplit(clamp((e.clientX - box.left - plane.left) / plane.width, lo, 1 - lo));
  };
  const endDrag = () => {
    dragging.current = false;
  };
  const onSliderKey = (e: KeyboardEvent) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const by = e.shiftKey ? 0.1 : 0.02;
    const next = {
      ArrowLeft: at - by,
      ArrowDown: at - by,
      ArrowRight: at + by,
      ArrowUp: at + by,
      Home: 0,
      End: 1,
    }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    e.stopPropagation();
    setSplit(clamp(next, lo, 1 - lo));
  };

  const photoShowing = comparing || effective === 'photo';
  const usable = !!labels?.some((l) => !l.photoOnly || photoShowing);
  const percent = Math.round(at * 100);
  const alt = t('{mode}, transverse section at {level}', {
    mode: comparing ? t('Color photograph and CT') : ui(MODES.find((m) => m.id === effective)!.alt),
    level: slice.level,
  });
  const crowded = namesOn && points.length > 0 && !names;

  return (
    <div className="section-image" data-expanded={expanded || undefined}>
      <div
        ref={stageRef}
        className="section-stage"
        data-names={margin > 0 || undefined}
        data-split={splitView || undefined}
        data-pick={(!!activeLabel?.ids?.length && !!onPick) || undefined}
        style={margin
          ? { height: Math.max(fullWidth / ratio, 286) }
          : { aspectRatio: `${frame.width} / ${frame.height}` }}
        role="group"
        aria-label={t('Cross section image, {level}. Up and down arrow keys change slice.', { level: slice.level })}
        aria-describedby={howId}
        tabIndex={0}
        onPointerDown={onPointerDown}
        onPointerEnter={(e) => {
          if (mapUrl && e.pointerType === 'mouse' && !e.buttons) hover(e);
        }}
        onPointerMove={onPointerMove}
        onPointerUp={endSwipe}
        onPointerCancel={endSwipe}
        onPointerLeave={(e) => {
          if (e.pointerType === 'touch') return;
          pending.current = null;
          setActive(null);
          setProbe(null);
        }}
        onClickCapture={(e) => {
          if (!press.current.moved) return;
          press.current.moved = false;
          e.stopPropagation();
        }}
        onClick={onClick}
        onKeyDown={onKeyDown}
      >
        <div
          className="section-frame"
          data-held={quiet || undefined}
          style={{ width: plane.width, height: plane.height }}
        >
          <div ref={baseRef} className="section-layer" role="img" aria-label={alt} />
          <div
            ref={overRef}
            className="section-layer"
            aria-hidden="true"
            style={{ clipPath: `inset(0 ${(1 - at) * 100}% 0 0)` }}
          />
          {!quiet && (!!current?.boxes.length || line) && (
            <svg className="section-overlay" viewBox={`0 0 ${frame.width} ${frame.height}`} aria-hidden="true">
              {current?.boxes.map((b) => {
                const shape = {
                  x: b.x,
                  y: b.y,
                  width: b.width,
                  height: b.height,
                  rx: Math.min(frame.width / 40, Math.min(b.width, b.height) * 0.28),
                };
                return (
                  <g key={b.id}>
                    <rect {...shape} data-edge />
                    <rect {...shape} />
                    <circle cx={b.cx} cy={b.cy} r={frame.width / 133} />
                  </g>
                );
              })}
              {line && [true, false].map((edge) => (
                <line
                  key={String(edge)}
                  data-edge={edge || undefined}
                  {...(line.across === 'x'
                    ? { x1: 0, x2: frame.width, y1: line.at * frame.height, y2: line.at * frame.height }
                    : { y1: 0, y2: frame.height, x1: line.at * frame.width, x2: line.at * frame.width })}
                />
              ))}
            </svg>
          )}
        </div>

        {margin > 0 && [0, 1].map((side) => (
          <i key={side} className="section-margin" data-side={side ? 'right' : undefined} style={{ width: margin + 8 }} />
        ))}

        {names && (
          <svg className="section-leaders" aria-hidden="true">
            {names.map((n) => {
              const x = n.side ? width - margin : margin;
              const out = n.side ? 1 : -1;
              const d = `M${x + out * 4} ${n.y + n.height / 2}H${x - out * 5}L${px(n.label)} ${py(n.label)}`;
              return (
                <g key={n.label.name} data-active={n.label === activeLabel || undefined}>
                  <path d={d} />
                  <path d={d} />
                </g>
              );
            })}
          </svg>
        )}

        {splitView && (
          <>
            <span className="section-side" aria-hidden="true">{t('Photograph')}</span>
            <span className="section-side" data-side="right" aria-hidden="true">{t('CT')}</span>
            <div
              className="section-split"
              style={{ left: plane.left + at * plane.width }}
              role="slider"
              tabIndex={0}
              aria-label={t('Compare photograph and CT')}
              aria-orientation="horizontal"
              aria-valuemin={Math.round(lo * 100)}
              aria-valuemax={Math.round((1 - lo) * 100)}
              aria-valuenow={percent}
              aria-valuetext={t('Photograph {photo} percent, CT {ct} percent', { photo: percent, ct: 100 - percent })}
              onPointerDown={(e) => {
                if (e.button) return;
                dragging.current = true;
                e.currentTarget.setPointerCapture(e.pointerId);
              }}
              onPointerMove={(e) => {
                if (dragging.current) dragTo(e);
              }}
              onPointerUp={endDrag}
              onPointerCancel={endDrag}
              onLostPointerCapture={endDrag}
              onKeyDown={onSliderKey}
            >
              <i />
            </div>
          </>
        )}

        {points.map((l) => (
          <button
            key={l.name}
            type="button"
            className="section-dot"
            style={{ left: px(l), top: py(l) }}
            aria-label={l.ids?.length && onPick ? t('{name}, select in the model', { name: l.name }) : l.name}
            aria-hidden={names ? true : undefined}
            tabIndex={names ? -1 : 0}
            data-active={l === activeLabel || undefined}
            onFocus={() => setActive(labelKey(l))}
            onBlur={() => setActive(null)}
            onClick={() => pick(l)}
          />
        ))}

        {names?.map((n) => {
          const live = !!n.label.ids?.length && !!onPick;
          const Name = live ? 'button' : 'span';
          const on = () => setActive(labelKey(n.label));
          const off = () => setActive(null);
          return (
            <Name
              key={n.label.name}
              className="section-name"
              {...(live ? { type: 'button' as const, onClick: () => pick(n.label) } : {})}
              data-side={n.side ? 'right' : undefined}
              data-active={n.label === activeLabel || undefined}
              style={{
                top: n.y - n.before,
                width: margin - 8,
                height: n.height + n.before + n.after,
                paddingTop: n.before,
                fontSize: size,
                lineHeight: `${n.height / n.lines.length}px`,
              }}
              onPointerEnter={on}
              onPointerLeave={off}
              onFocus={on}
              onBlur={off}
            >
              {n.lines.map((text) => <span key={text}>{text} </span>)}
            </Name>
          );
        })}

        {tip && (() => {
          const half = textWidth(named(tip.name), size + 1) / 2 + 14;
          return (
            <span
              className="section-tip"
              data-below={py(tip) < 44 || undefined}
              aria-hidden="true"
              style={{
                fontSize: size + 1,
                top: py(tip),
                left: clamp(px(tip), half, Math.max(half, width - half)),
              }}
            >
              {named(tip.name)}
            </span>
          );
        })()}

        {[...'APRL'].map((letter, i) => (
          <span
            key={letter}
            className="section-letter"
            data-edge={'tblr'[i]}
            aria-hidden="true"
            style={margin && i > 1 ? { [i === 2 ? 'left' : 'right']: margin + 4 } : undefined}
          >
            {letter}
          </span>
        ))}

        {(failed || !baseUrl) && !dimmed && (
          <div className="section-hold" role="status">
            <span>{baseUrl ? t('This image did not load.') : t('No image at this level.')}</span>
            {baseUrl && <button type="button" onClick={retry}>{t('Try again')}</button>}
          </div>
        )}
      </div>

      {hasLabelTool && (usable || namesOn) && (
        <button type="button" className="section-draft" aria-pressed={namesOn} onClick={() => setNamesOn(!namesOn)}>
          {t('Draft labels')}
        </button>
      )}
      <div className="section-types" role="group" aria-label={t('Image type')}>
        {MODES.filter((m) => slice[m.id]).map((m) => (
          <button
            key={m.id}
            type="button"
            aria-pressed={!comparing && effective === m.id}
            onClick={() => {
              setCompare(false);
              onMode(m.id);
            }}
          >
            {ui(m.name)}
          </button>
        ))}
      </div>
      {donor === 'female' && <p className="section-credit">{t('Donated body. Courtesy of the U.S. National Library of Medicine. Images may differ from NLM’s latest data.')}</p>}
      {canCompare && (
        <button type="button" className="section-link section-compare section-extra" aria-pressed={comparing} onClick={() => setCompare(!compare)}>
          {comparing ? t('Stop comparing') : t('Compare photograph and CT')}
        </button>
      )}
      <p id={howId} className="section-how">
        {line
          ? t('The line on this {level} image is your cut, seen from the feet.', { level: slice.level })
          : t('Seen from the feet, so the patient\'s right is on your left.')}
        {hasLabelTool && (usable || namesOn) && !quiet && (usable
          ? <> {comparing || effective !== 'photo'
              ? t('Draft labels, placed on the photograph and not yet reviewed by an anatomist.')
              : t('Draft labels, not yet reviewed by an anatomist.')}
              {crowded && ' ' + t('Select a dot to read a name that does not fit.')}</>
          : ' ' + t('No labels on this slice.'))}
      </p>
    </div>
  );
}
