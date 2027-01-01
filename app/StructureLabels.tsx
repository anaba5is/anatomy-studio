import { useLanguage } from "./translations/LanguageProvider";
import { useId, useCallback, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { Concept } from "./anatomy";
import { displayName } from "./discovery";
import { layoutLabels, type LabelPoint as Point } from "./label-layout";
import type { Insets as Frame } from "./scene-math";
import "./structure-labels.css";
import { layoutBesideBody, layoutLessonLabels, type Side, type Slice } from "./lesson-label-layout";
import { canKeepSlot, placeSlot } from "./practice-slot";

export type Label = { id: string; name: string; target?: boolean; note?: 'open' | 'closed'; slot?: ReactNode };
const NONE: Label[] = [];

// A rough outline of the standing body in atlas metres: height and half width. Projecting
// it shows where the screen is open beside the model at any angle or zoom.
const OUTLINE = [[1.72, 0.08], [1.55, 0.1], [1.43, 0.22], [1.25, 0.27], [1.05, 0.31], [0.85, 0.36], [0.6, 0.19], [0.35, 0.16], [0.02, 0.15]];
const DEPTH = 0.13;
const OUTLINE_POINTS = OUTLINE.flatMap(([y, x]) => [`@${-x},${y},0`, `@${x},${y},0`, `@0,${y},${-DEPTH}`, `@0,${y},${DEPTH}`]);

function slices(points: Point[]): Slice[] {
  const at = new Map(points.map((p) => [p.id, p]));
  return OUTLINE.flatMap((_, i) => {
    const four = OUTLINE_POINTS.slice(i * 4, i * 4 + 4).flatMap((id) => at.get(id) ?? []);
    if (four.length < 4) return [];
    const xs = four.map((p) => p.x);
    return [{ y: four.reduce((sum, p) => sum + p.y, 0) / 4, left: Math.min(...xs), right: Math.max(...xs) }];
  });
}

// A captioned lab supplies its own labels. They cannot be removed.
export function useStructureLabels(selection: Concept | null, visible: string[], exploring: boolean, taught: Label[] = NONE, onNote?: (id: string) => void) {
  const [own, setPins] = useState<Label[]>([]);
  const enabled = exploring || taught.length > 0;
  const pins = taught.length ? taught : own;
  const render = useRef<(points: Point[]) => void>(() => {});
  const onLabelPositions = useCallback((points: Point[]) => render.current(points), []);
  const labelIds = useMemo(() => (enabled ? pins.map((pin) => pin.id) : []), [pins, enabled]);
  // Captioned labels also ask where the body's outline falls.
  const tracked = useMemo(() => (pins.some((pin) => 'note' in pin) && taught.length ? [...labelIds, ...OUTLINE_POINTS] : labelIds), [labelIds, pins, taught]);
  const remove = (id: string) => setPins((old) => old.filter((pin) => pin.id !== id));
  const anchor = selection?.elements.find((id) => visible.includes(id));
  const active = pins.find((pin) => pin.id === anchor);
  return {
    labelIds: tracked,
    onLabelPositions,
    clear: () => setPins([]),
    control:
      exploring && selection && anchor
        ? {
            active: !!active,
            toggle: () =>
              active
                ? remove(anchor)
                : setPins((old) => [...old, { id: anchor, name: displayName(selection.name) }]),
          }
        : undefined,
    overlay: (frame: Frame) =>
      enabled &&
      pins.length > 0 && (
        <StructureLabels frame={frame} pins={pins} render={render} remove={taught.length ? undefined : remove} onNote={onNote} />
      ),
  };
}

// Keep camera movement local to this overlay. Updating the viewer on every frame
// would also recompute the inspector, layer lists and scene props.
function StructureLabels({
  frame,
  pins,
  render,
  remove,
  onNote,
}: {
  frame: Frame;
  pins: Label[];
  render: React.RefObject<(points: Point[]) => void>;
  remove?: (id: string) => void;
  onNote?: (id: string) => void;
}) {
  const { t, anatomy, label } = useLanguage();
  const [points, setPoints] = useState<Point[]>([]);
  useLayoutEffect(() => {
    render.current = setPoints;
    return () => {
      render.current = () => {};
    };
  }, [render]);
  if (!remove && pins.some(pin => 'note' in pin)) {
    return <LessonLabels pins={pins} points={points} onNote={onNote} />;
  }
  // Keep a lab's labels beside the model instead of at the edges of a wide screen.
  const xs = points.map((p) => p.x);
  const near = remove || !xs.length ? frame : {
    ...frame,
    left: Math.max(frame.left, Math.min(...xs) - 370),
    // The open note sits in the right margin on wide screens. See .lab-note.
    right: Math.max(frame.right, window.innerWidth - Math.max(...xs) - 370,
      window.innerWidth >= 1100 && pins.some((pin) => pin.note === 'open') ? 312 : 0),
  };
  const labels = layoutLabels(points, near, window.innerWidth, window.innerHeight).flatMap(
    (position) => {
      const pin = pins.find((item) => item.id === position.point.id);
      return pin ? [{ ...pin, ...position, name: anatomy(pin.name) ?? label(pin.name) }] : [];
    },
  );
  if (!remove && pins.length === 1 && pins[0].slot) {
    const pin = pins[0];
    return <PracticeSlot key={pin.id} {...pin} placement={labels[0]} />;
  }
  return (
    <div className="anatomy-labels">
      <svg width="100%" height="100%" aria-hidden="true">
        {labels.map(({ id, point, x, y }) => (
          <g key={id}>
            <line x1={point.x} y1={point.y} x2={x} y2={y} />
            <circle cx={point.x} cy={point.y} r="3" />
          </g>
        ))}
      </svg>
      {!remove && labels.map(({ id, name, x, y, side, maxWidth, target, note }) => {
        const look = {
          className: `lab-label${target ? ' is-target' : ''}`,
          style: { left: x, top: y, maxWidth, width: 'max-content', transform: side ? 'translateY(-50%)' : 'translate(-100%, -50%)' },
        };
        return note
          ? <button key={id} {...look} aria-expanded={note === 'open'} onClick={() => onNote?.(id)}>{name}<i aria-hidden="true">{note === 'open' ? '–' : '+'}</i></button>
          : <span key={id} {...look}>{name}</span>;
      })}
      {remove && labels.map(({ id, name, x, y, side, maxWidth }) => (
        <button
          key={id}
          title={name + " · " + t("Remove label")}
          aria-label={t("Remove label for {name}", { name })}
          style={{
            left: x,
            top: y,
            maxWidth,
            transform: side ? "translateY(-50%)" : "translate(-100%, -50%)",
          }}
          onClick={() => remove(id)}
        >
          {name}
        </button>
      ))}
    </div>
  );
}

// Measure only when the glass or adjacent controls change size, never on an orbit.
function LessonLabels({ pins, points, onNote }: {
  pins: Label[];
  points: Point[];
  onNote?: (id: string) => void;
}) {
  const { anatomy, label } = useLanguage();
  const root = useRef<HTMLDivElement>(null);
  const pinFill = useId();
  const [metrics, setMetrics] = useState<{
    sizes: { width: number; height: number; radius: number }[];
    bounds: { left: number; top: number; right: number; bottom: number };
    obstacles: DOMRect[];
  }>();
  useLayoutEffect(() => {
    const overlay = root.current!;
    const studio = overlay.closest('.studio')!;
    const tags = Array.from(overlay.querySelectorAll<HTMLElement>('.lab-label'));
    const controls = () => Array.from(studio.querySelectorAll<HTMLElement>(
      '.app-header, .caption-head, .lab-caption, .model-caption, .view-float, .tools, .lab-note',
    ));
    const measure = () => {
      const obstacles = controls().map(el => el.getBoundingClientRect()).filter(r => r.width && r.height);
      const sizes = tags.map(el => {
        const { width, height } = el.getBoundingClientRect();
        return { width, height, radius: parseFloat(getComputedStyle(el).borderTopLeftRadius) };
      });
      // Beside a compact landscape header, the rest of its row is still usable.
      const short = matchMedia('(min-width: 541px) and (max-width: 730px) and (max-height: 400px)').matches;
      const top = studio.querySelector(short ? '.app-header' : '.caption-head')?.getBoundingClientRect().bottom ?? 0;
      const bottom = studio.querySelector('.lab-caption')?.getBoundingClientRect().top ?? innerHeight;
      const bounds = { left: 8, top: top + 7, right: innerWidth - 8, bottom: bottom - 7 };
      setMetrics({ sizes, bounds, obstacles });
    };
    const observer = new ResizeObserver(measure);
    // The measured reading bar also moves fixed-size tools when the aperture changes.
    const aperture = studio.querySelector('.aperture');
    if (aperture) observer.observe(aperture);
    for (const el of [overlay, ...tags, ...controls()]) observer.observe(el);
    measure();
    return () => observer.disconnect();
  }, [pins]);

  const items = pins.flatMap(({ id, target }, i) => {
    const point = points.find(p => p.id === id);
    const size = metrics?.sizes[i];
    return point && size ? [{ ...point, ...size, target }] : [];
  });
  // Keep offsets only for this caption and measured layout. An occluded pin can
  // return to its old side, but only the scene can supply its current point.
  const previous = useRef<{ metrics: typeof metrics; offsets: Map<string, { x: number; y: number }> } | null>(null);
  const offsets = previous.current?.metrics === metrics ? previous.current?.offsets : undefined;
  const body = slices(points);
  const sides = useRef(new Map<string, Side>());
  const roomy = !!metrics && metrics.bounds.right - metrics.bounds.left >= 960 && body.length > 1;
  const placed = !metrics || !items.length ? []
    : roomy ? layoutBesideBody(items, metrics.bounds, body, metrics.obstacles, sides.current)
    : layoutLessonLabels(items, metrics.bounds, metrics.obstacles, offsets);
  useLayoutEffect(() => {
    const next = new Map(offsets);
    placed.forEach(({ id, left, top }, i) => next.set(id, { x: left - items[i].x, y: top - items[i].y }));
    previous.current = { metrics, offsets: next };
  });
  return (
    <div className="anatomy-labels lesson-labels" ref={root}>
      <svg width="100%" height="100%" aria-hidden="true">
        <defs>
          <linearGradient id={pinFill} x2="30%" y2="100%">
            <stop stopColor="var(--surface)" />
            <stop offset="1" stopColor="var(--muted)" stopOpacity=".42" />
          </linearGradient>
        </defs>
        {placed.map(({ id, x, y }, i) => {
          const point = items[i];
          const radius = point.target ? 4 : 3.5;
          const stroke = point.target ? 1.4 : 1.1;
          const dx = x - point.x, dy = y - point.y;
          // Start the hairline at the rim, not under the translucent center.
          const offset = (radius + stroke / 2) / Math.hypot(dx, dy);
          return <g key={id} className={point.target ? 'is-target' : undefined}>
            {offset < 1 && <line x1={point.x + dx * offset} y1={point.y + dy * offset} x2={x} y2={y} />}
            <circle cx={point.x} cy={point.y} r={radius} strokeWidth={stroke}
              style={point.target ? undefined : { fill: `url(#${pinFill})` }} />
          </g>;
        })}
      </svg>
      {pins.map(({ id, name, target, note }) => {
        const pos = placed.find(p => p.id === id);
        const text = anatomy(name) ?? label(name);
        const props = {
          className: `lab-label${target ? ' is-target' : ''}`,
          style: pos ? { left: pos.left, top: pos.top } : { visibility: 'hidden' as const },
        };
        return note
          ? <button key={id} {...props} type="button" aria-expanded={note === 'open'} onClick={() => onNote?.(id)}>
              <span>{text}</span><i aria-hidden="true" />
            </button>
          : <span key={id} {...props}>{text}</span>;
      })}
    </div>
  );
}

function PracticeSlot({ placement, target, slot }: Label & {
  placement?: { point: Point; x: number; y: number; side: number };
}) {
  const point = placement?.point;
  const side = useRef<NonNullable<ReturnType<typeof placeSlot>>['side']>(undefined);
  const box = useRef<HTMLDivElement>(null);
  const line = useRef<SVGLineElement>(null);
  const refresh = useRef(() => {});
  useLayoutEffect(() => {
    const tag = box.current!, leader = line.current!;
    const studio = tag.closest('.studio')!;
    const controls = Array.from(studio.querySelectorAll<HTMLElement>('.tools, .view-float, .cube-space, .model-caption'));
    const head = studio.querySelector('.caption-head');
    const panel = studio.querySelector('.lab-caption');
    const update = () => {
      const r = tag.getBoundingClientRect();
      const obstacles = controls.map(c => c.getBoundingClientRect()).filter(c => c.width && c.height);
      const limits = { left: 8, right: innerWidth - 8, top: (head?.getBoundingClientRect().bottom ?? 74) + 7,
        bottom: (panel?.getBoundingClientRect().top ?? innerHeight) - 7 };
      const fits = limits.bottom - limits.top >= r.height;
      const pos = fits && placement && placeSlot(placement.point, r.width, r.height,
        parseFloat(getComputedStyle(tag).borderTopLeftRadius), limits, obstacles, side.current);
      // Keep the same input mounted during a tight resize or an unverified view.
      leader.ownerSVGElement!.style.visibility = pos ? 'visible' : 'hidden';
      tag.parentElement!.style.zIndex = fits ? '' : '20';
      if (!pos) {
        if (!placement && side.current && canKeepSlot(r, limits, obstacles)) return;
        const rail = studio.querySelector('.tools')?.getBoundingClientRect();
        const right = rail?.width && rail.left > innerWidth / 2 ? rail.left - 7 : innerWidth - 8;
        const left = Math.max(8, Math.min((innerWidth - r.width) / 2, right - r.width));
        const prompt = panel?.querySelector('.caption-text')?.getBoundingClientRect();
        const bottom = Math.min(limits.bottom, (prompt?.top ?? innerHeight) - 4) - r.height;
        const rows = [limits.top, ...obstacles.map(c => c.bottom + 6), bottom];
        const top = rows.find(y => y >= limits.top && y <= bottom && !obstacles.some(c =>
          left < c.right + 4 && left + r.width > c.left - 4 && y < c.bottom + 4 && y + r.height > c.top - 4));
        tag.style.left = left + 'px';
        tag.style.top = Math.max(8, Math.min(innerHeight - r.height - 8, top ?? limits.top)) + 'px';
        return;
      }
      side.current = pos.side;
      tag.style.left = pos.left + 'px';
      tag.style.top = pos.top + 'px';
      leader.setAttribute('x2', String(pos.x));
      leader.setAttribute('y2', String(pos.y));
    };
    refresh.current = update;
    update();
  }, [placement, slot]);
  useLayoutEffect(() => {
    const tag = box.current!;
    const observer = new ResizeObserver(() => refresh.current());
    observer.observe(tag);
    tag.closest('.studio')?.querySelectorAll('.caption-head, .lab-caption, .tools, .view-float, .model-caption')
      .forEach(el => observer.observe(el));
    const resize = () => refresh.current();
    window.addEventListener("resize", resize);
    return () => { observer.disconnect(); window.removeEventListener("resize", resize); };
  }, []);
  return <div className="anatomy-labels">
    <svg width="100%" height="100%" aria-hidden="true">
      <line ref={line} x1={point?.x} y1={point?.y} />
      <circle cx={point?.x} cy={point?.y} r="3" />
    </svg>
    <div ref={box} className={`lab-label is-slot${target ? ' is-target' : ''}`} style={{ width: 'max-content' }}>{slot}</div>
  </div>;
}
