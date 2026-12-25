import { ToolMenu } from './ToolMenu';
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import {
  Move,
  Hand,
  Orbit,
  Check,
  Undo2,
  Redo2,
  RotateCcw,
  Box,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Layers3,
  Search,
  X,
} from 'lucide-react';
import { type Atlas, type SceneState, type Part, type SystemId, systemName, SYSTEMS } from './anatomy';
import { displayName, searchAtlas } from './discovery';
import { SystemGlyph, IconButton } from './controls';
import { Picker } from './Picker';
import { SYSTEM_SPREAD, EXPLORE_END, inventoryOrder } from './explosion-layout';

export type PartFilter = { query: string; system: SystemId | '' };
export const emptyFilter: PartFilter = { query: '', system: '' };

export function filterParts(atlas: Atlas, parts: Part[], filter: PartFilter) {
  const q = filter.query.trim().toLowerCase();
  const matches = parts.filter((p) => !filter.system || p.system === filter.system);
  if (!q) return matches;
  const terms = q.split(/\s+/);
  const found = matches.filter((p) => {
    const content = `${p.name} ${displayName(p.name)} ${p.id} ${p.conceptId}`.toLowerCase();
    return terms.every((token) => content.includes(token));
  });
  const concepts = searchAtlas(atlas, q, 'en', 32);
  if (!concepts.length) return found;
  const first = concepts[0];
  const exact = q.length < 5 || q === first.name.toLowerCase() || q === first.id.toLowerCase();
  const linked = new Set((exact ? [first] : concepts).flatMap((c) => c.elements));
  const direct = new Set(found.map((p) => p.id));
  const useGroup = exact && q.length > 1 && q.length < 5 && linked.size > 0 && concepts.length === 1;
  return matches.filter((p) => linked.has(p.id) || (!useGroup && direct.has(p.id)));
}

export function Inventory({
  browsePage,
  parts,
  filtered,
  filter,
  update,
  active,
  locate,
  exit,
  close,
  reset,
  hidden,
  restore,
  modal,
}: {
  browsePage: number;
  parts: Part[];
  filtered: Part[];
  filter: PartFilter;
  update: (next: PartFilter) => void;
  active?: string;
  locate: (part: Part) => void;
  exit: () => void;
  close: () => void;
  reset: () => void;
  hidden: number;
  restore: () => void;
  modal?: boolean;
}) {
  const list = useRef<HTMLDivElement>(null);
  const [page, setPage] = useState(0);
  const ordered = useMemo(() => inventoryOrder(filtered), [filtered]);
  const systems = useMemo(() => {
    const counts = new Map<SystemId, number>();
    for (const p of parts) counts.set(p.system, (counts.get(p.system) ?? 0) + 1);
    return SYSTEMS.filter((s) => counts.has(s.id)).map((s) => ({ ...s, count: counts.get(s.id) }));
  }, [parts]);
  const size = 60;
  const last = Math.max(0, Math.ceil(ordered.length / size) - 1);
  const current = Math.min(page, last);
  const start = current * size;
  const shown = ordered.slice(start, start + size);
  useEffect(() => {
    const index = ordered.findIndex((p) => p.id === active);
    if (index >= 0) setPage(Math.floor(index / size));
    else setPage(browsePage);
  }, [active, filter.query, filter.system, browsePage]);
  useEffect(() => {
    if (!list.current) return;
    const selected = list.current.querySelector('[aria-pressed=true]');
    if (selected) selected.scrollIntoView({ block: 'nearest' });
    else list.current.scrollTop = 0;
  }, [active, current]);
  const navigate = (delta: number) => {
    const target = ordered[(current + delta) * size];
    if (target) locate(target);
  };
  return (
    <aside
      className="panel layers inventory-index"
      role={modal ? 'dialog' : undefined}
      aria-modal={modal || undefined}
      aria-label="Parts index"
    >
      <div className="index-heading">
        <button className="back-link" onClick={exit}>
          <ChevronLeft /> Back to layers
        </button>
        <IconButton title="Collapse index" onClick={close}>
          <X />
        </IconButton>
      </div>
      <label className="piece-filter">
        <Search />
        <input
          type="search"
          value={filter.query}
          placeholder="Find a visible part"
          aria-label="Filter visible parts"
          onChange={(e) => update({ ...filter, query: e.currentTarget.value })}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && ordered[0]) locate(ordered[0]);
            if (e.key === 'Escape') {
              e.preventDefault();
              update({ ...filter, query: '' });
              e.currentTarget.blur();
            }
          }}
        />
      </label>
      <div className="presets">
        <label>
          <Layers3 />
          <Picker
            label="Filter inventory by system"
            value={filter.system}
            onChange={(system) => update({ ...filter, system: system as SystemId | '' })}
            options={[
              { value: '', label: `Visible systems (${parts.length.toLocaleString('en-US')})` },
              ...systems.map((s) => ({ value: s.id, label: `${s.name} (${s.count})` })),
            ]}
          />
          <ChevronDown />
        </label>
      </div>
      <div className="index-nav">
        <span>
          {ordered.length
            ? `List ${start + 1}–${start + shown.length} of ${ordered.length.toLocaleString('en-US')}`
            : 'No matches'}
        </span>
        {hidden > 0 && (
          <button className="restore-index" onClick={restore}>
            Restore {hidden}
          </button>
        )}
        <IconButton title="Previous parts" disabled={current === 0} onClick={() => navigate(-1)}>
          <ChevronLeft />
        </IconButton>
        <IconButton title="Next parts" disabled={current === last} onClick={() => navigate(1)}>
          <ChevronRight />
        </IconButton>
      </div>
      <div className="system-list part-list" ref={list}>
        {shown.map((p) => (
          <button key={p.id} aria-pressed={active === p.id} onClick={() => locate(p)}>
            <SystemGlyph id={p.system} />
            <span>
              {displayName(p.name)}
              <small>
                {systemName(p.system)} · {p.id}
              </small>
            </span>
          </button>
        ))}
        {!ordered.length && (
          <button className="outline" onClick={reset}>
            Clear filters
          </button>
        )}
      </div>
    </aside>
  );
}

const movementNames = {
  rotate: 'Rotate view',
  pan: 'Move view',
  system: 'Move a whole system',
  organ: 'Move an organ',
  part: 'Move a single part',
} as const;

export function SeparationDock({
  scene,
  incomplete,
  change,
  showWhole,
  slide,
  available,
  systems,
  update,
  undo,
  redo,
  restore,
}: {
  scene: SceneState;
  /** A system, region or part is off screen. */
  incomplete: boolean;
  showWhole: () => void;
  change: (value: number, spreadBy?: 'system' | 'part') => void;
  slide: (value: number) => void;
  available: boolean;
  systems: number;
  update: (s: Partial<SceneState>) => void;
  undo: () => void;
  redo: () => void;
  restore: () => void;
}) {
  const open = !!scene.dissection && scene.explode !== 1;
  const grouped = scene.regionLayout === 'back' ? 'Sides' : scene.regionLayout === 'lungs' ? 'Lungs' : scene.regionLayout ? 'Organs' : 'Systems';
  const canGroup = !!scene.regionLayout || systems > 1;
  const groupHint = !canGroup
    ? 'Separate the visible structures'
    : grouped === 'Sides' ? 'Move each side away from the spine' : grouped === 'Lungs'
      ? 'Separate intact lungs from the central airways'
      : grouped === 'Organs'
        ? 'Separate the intact organs'
        : 'Separate the systems';
  const grabScope = scene.grabScope ?? 'organ';
  const percent = Math.min(100, Math.round((scene.explode / EXPLORE_END) * 100));
  const moved = Object.keys(scene.offsets ?? {}).length;
  const movement = scene.pan ? 'pan' : open && scene.moveParts ? grabScope : 'rotate';
  const MovementIcon = movement === 'pan' ? Hand : movement === 'rotate' ? Orbit : Move;
  const expanded = open || percent > 0;
  const canUndo = !!scene.moveHistory?.length;
  return (
    <div className="dissection-tools">
      <div className={`separation float${expanded ? ' is-spread' : ' is-compact'}`} role="group" aria-label="Anatomy layout">
        <div className="layout-modes">
          <button
            className="layout-choice"
            title={incomplete ? 'Bring the whole body back (1)' : open ? 'Put the body back together (1)' : 'Whole body (1)'}
            aria-pressed={!incomplete && !open && scene.explode === 0}
            onClick={showWhole}
          >
            <Box />
            <span>Whole body</span>
          </button>
          <button
            className="layout-choice"
            title={groupHint + ' (2)'}
            aria-pressed={open}
            disabled={!available}
            onClick={() => change(SYSTEM_SPREAD, canGroup ? 'system' : 'part')}
          >
            <Layers3 />
            <span>Pull apart</span>
          </button>
        </div>
        {expanded && (
          <div className="spacing">
            <label className="spread-label" htmlFor="spread-anatomy">Spread</label>
            <input
              id="spread-anatomy"
              type="range"
              aria-label="Spread anatomy"
              aria-valuetext={percent + '% spread'}
              min="0"
              max="100"
              value={percent}
              onChange={(e) => slide(Number(e.target.value))}
              disabled={!available}
              style={{ '--spread': percent + '%' } as CSSProperties}
            />
            <output>{percent}%</output>
            {canUndo && (
              <IconButton className="dock-undo" title="Undo last move" onClick={undo}>
                <Undo2 />
              </IconButton>
            )}
          </div>
        )}
        {expanded && <div className="dock-actions">
          <ToolMenu className="movement-menu" label={'Dragging: ' + movementNames[movement]} trigger={
            <><MovementIcon /><span>{movement === 'rotate' || movement === 'pan' ? movementNames[movement] : 'Move ' + movement}</span><ChevronDown /></>
          }>
            <button aria-pressed={movement === 'rotate'} onClick={() => update({ moveParts: false, pan: false })}>
              <Orbit /> {movementNames.rotate} {movement === 'rotate' ? <Check /> : <kbd>O</kbd>}
            </button>
            {(
              [
                ['system', 'Q'],
                ['organ', 'W'],
                ['part', 'E'],
              ] as const
            ).map(([scope, key]) => (
              <button key={scope} aria-pressed={movement === scope}
                onClick={() => update({ grabScope: scope, dissection: true, moveParts: true, pan: false, rotate: false })}>
                <Move /> {movementNames[scope]} {movement === scope ? <Check /> : <kbd>{key}</kbd>}
              </button>
            ))}
            {!!(scene.moveHistory?.length || scene.redoHistory?.length || moved || scene.anchor?.length) && (
              <>
                <hr />
                <button disabled={!scene.moveHistory?.length} onClick={undo}><Undo2 /> Undo move <kbd>Z</kbd></button>
                <button disabled={!scene.redoHistory?.length} onClick={redo}><Redo2 /> Redo move <kbd>Y</kbd></button>
                <button disabled={!moved && !scene.anchor?.length} onClick={restore}>
                  <RotateCcw /> Put back <kbd>X</kbd>
                </button>
              </>
            )}
          </ToolMenu>
        </div>}
      </div>
    </div>
  );
}
