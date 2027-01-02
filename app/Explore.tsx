import { useLanguage } from './translations/LanguageProvider';
import { guides, isComparison, isGuide } from './guides';
import { isThoraxFit } from './thorax-fit';
import { isEstimatedThoraxNerve } from './male-thorax-nerves';
import { earMatches } from './ear-views';
import { thoraxTopics } from './thorax-topics';
import { familiar } from './common-names';
import { useDeferredValue, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  Check,
  ChevronDown,
  ChevronRight,
  Eye,
  EyeOff,
  Info,
  Mars,
  PanelLeftClose,
  Scan,
  Search,
  Undo2,
  Venus,
} from 'lucide-react';
import {
  type Atlas,
  type Concept,
  type SceneState,
  type Sex,
  SYSTEMS,
  type SystemId,
  systemName,
  edition,
} from './anatomy';
import { displayName, nearMatches, searchBySource, type SearchSource } from './discovery';
import { useElsewhere } from './search-elsewhere';
import './body-picker.css';
import './search.css';
import { Close, IconButton, Modal, SystemGlyph } from './controls';
import { Picker } from './Picker';
import { resolvePin } from './explorer-state';
import { boneSource } from './osteology';
import type { Region } from './studio';
import { abdomenLayers } from './abdomen-layers';
import { lowerLimbLayers, upperLimbLayers } from './limb-layers';
import { backLayers, neckLayers, pelvisLayers } from './region-layers';
import { thoraxLayers } from './thorax-layers';

export type PeelRegion = 'thorax' | 'abdomen' | 'upper-limb' | 'lower-limb' | 'neck' | 'back' | 'pelvis';

export type RegionDepthState = {
  region: PeelRegion;
  depth: number;
} | null;

type PeelLayer = { title: string; summary: string };

const PEEL_CONFIG: Record<
  PeelRegion,
  { heading: string; nextTitle: string; sliderLabel: string; defaultText: string }
> = {
  thorax: {
    heading: 'Thoracic layers',
    nextTitle: 'Advance to next thoracic layer',
    sliderLabel: 'Thoracic dissection depth',
    defaultText: 'Default thorax view',
  },
  abdomen: {
    heading: 'Abdominal layers',
    nextTitle: 'Advance to next abdominal layer',
    sliderLabel: 'Abdominal dissection depth',
    defaultText: 'Default abdomen view',
  },
  'upper-limb': {
    heading: 'Upper limb layers',
    nextTitle: 'Advance to next upper limb layer',
    sliderLabel: 'Upper limb dissection depth',
    defaultText: 'Default upper limb view',
  },
  'lower-limb': {
    heading: 'Lower limb layers',
    nextTitle: 'Advance to next lower limb layer',
    sliderLabel: 'Lower limb dissection depth',
    defaultText: 'Default lower limb view',
  },
  neck: {
    heading: 'Neck layers',
    nextTitle: 'Advance to next neck layer',
    sliderLabel: 'Neck dissection depth',
    defaultText: 'Default neck view',
  },
  back: {
    heading: 'Back layers',
    nextTitle: 'Advance to next back layer',
    sliderLabel: 'Back dissection depth',
    defaultText: 'Default back view',
  },
  pelvis: {
    heading: 'Pelvic layers',
    nextTitle: 'Advance to next pelvic layer',
    sliderLabel: 'Pelvic dissection depth',
    defaultText: 'Default pelvis view',
  },
};

function RegionLayerPeel({
  region,
  layers,
  depth,
  onChange,
}: {
  region: PeelRegion;
  layers: readonly PeelLayer[];
  depth?: number;
  onChange: (depth?: number) => void;
}) {
  const { t, label: ui } = useLanguage();
  if (!layers.length) return null;
  const cfg = PEEL_CONFIG[region];
  return (
    <div className="thorax-peel" role="group" aria-label={ui(cfg.heading)}>
      <div className="thorax-peel-head">
        <span>{ui(cfg.heading)}</span>
        <span>{depth === undefined ? 0 : depth + 1} / {layers.length}</span>
      </div>
      <span className="thorax-peel-name" aria-live="polite">
        {ui(depth === undefined ? cfg.defaultText : layers[depth].title)}
      </span>
      <input
        type="range"
        min={0}
        max={layers.length}
        step={1}
        value={depth === undefined ? 0 : depth + 1}
        aria-label={ui(cfg.sliderLabel)}
        aria-valuetext={
          depth !== undefined
            ? t('{n} of {total}, {name}', { n: depth + 1, total: layers.length, name: ui(layers[depth].title) })
            : ui(cfg.defaultText)
        }
        onChange={(e) =>
          onChange(e.currentTarget.value === '0' ? undefined : Number(e.currentTarget.value) - 1)
        }
      />
      {depth !== undefined && <small>{ui(layers[depth].summary)}</small>}
      <div className="thorax-peel-actions">
        <button
          type="button"
          disabled={depth === undefined}
          onClick={() => onChange(depth ? depth - 1 : undefined)}
        >
          {t('Back')}
        </button>
        <button
          type="button"
          disabled={depth === layers.length - 1}
          onClick={() => onChange(depth === undefined ? 0 : Math.min(layers.length - 1, depth + 1))}
        >
          {depth === undefined ? t('Start') : t('Deeper')}
        </button>
        <button type="button" disabled={depth === undefined} onClick={() => onChange(undefined)}>
          {t('Restore')}
        </button>
      </div>
    </div>
  );
}

type LayerProps = {
  atlas: Atlas;
  sex: Sex;
  bones: boolean;
  switchBones: (value: boolean) => void;
  systems: SystemId[];
  regions: Region[];
  activeRegion?: string;
  thoraxTarget?: string;
  onThoraxTarget: (id: string) => void;
  openEar: () => void;
  lungLayer: NonNullable<SceneState['lungLayer']>;
  setLungLayer: (layer: NonNullable<SceneState['lungLayer']>) => void;
  regionDepth: RegionDepthState;
  setRegionDepth: (region: PeelRegion, depth?: number) => void;
  collapsed: boolean;
  setSex: (s: Sex) => void;
  toggle: (id: SystemId, solo: boolean) => void;
  setRegion: (r?: Region) => void;
  preset: (id: string) => void;
  selectedPreset: string;
  onClose: () => void;
  onInfo: () => void;
  soloSystem?: SystemId;
  altered: boolean;
  showAll: () => void;
  hidden: number;
  restore: () => void;
  visibleCount: number;
  skinOpacity: number;
  setSkinOpacity: (value: number) => void;
  regionTab: boolean;
  setTab: (tab: boolean) => void;
  modal?: boolean;
};

export function ModelPicker({ sex, setSex }: { sex: Sex; setSex: (model: Sex) => void }) {
  const { t, label: ui } = useLanguage();
  const previous = useRef(sex);
  const pill = useRef<HTMLSpanElement>(null);
  const other = useRef<HTMLButtonElement>(null);
  useLayoutEffect(() => {
    const next = pill.current;
    const changed = previous.current !== sex;
    previous.current = sex;
    if (!changed || !next?.getClientRects().length || !other.current) return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const from = other.current.getBoundingClientRect();
    const to = next.getBoundingClientRect();
    next.animate([
      { transform: `translateX(${from.left - to.left}px) scaleX(${from.width / to.width})` },
      { transform: 'none' },
    ], { duration: 200, easing: 'cubic-bezier(.2,.7,.2,1)' });
  }, [sex]);
  return (
    <div className="body-picker" role="group" aria-label={t('Anatomy model')}>
      {(['male', 'female'] as const).map((s) => (
        <button
          key={s}
          ref={s === sex ? undefined : other}
          aria-pressed={s === sex}
          aria-label={ui(edition(s).label)}
          title={ui(edition(s).label)}
          onClick={() => setSex(s)}
        >
          {s === 'male' ? <Mars aria-hidden="true" /> : <Venus aria-hidden="true" />}
          <span className="body-label">{ui(edition(s).label)}</span>
          {s === sex && <span ref={pill} className="body-pill" aria-hidden="true" />}
        </button>
      ))}
    </div>
  );
}

// Keep the picker mounted and focused while the next catalog is in flight.
// The old model's layers are never offered for the new selection.
export function Layers(props: Omit<LayerProps, 'atlas'> & { atlas: Atlas | null }) {
  const { sex, setSex, onClose, collapsed, modal, atlas } = props;
  const { t } = useLanguage();
  return (
    <aside
      className={`layers panel ${collapsed ? 'collapsed' : ''}`}
      role={modal ? 'dialog' : undefined}
      aria-modal={modal || undefined}
      aria-label={t('Anatomical layers')}
    >
      <div className="model-row">
        <ModelPicker sex={sex} setSex={setSex} />
        <IconButton title={t('Close layers')} className="collapse" onClick={onClose}>
          <PanelLeftClose />
        </IconButton>
      </div>
      {atlas && <LayerContents {...props} atlas={atlas} />}
    </aside>
  );
}

function LayerContents({
  atlas,
  sex,
  bones,
  switchBones,
  systems,
  regions,
  activeRegion,
  thoraxTarget,
  onThoraxTarget,
  openEar,
  lungLayer,
  setLungLayer,
  regionDepth,
  setRegionDepth,
  collapsed,
  toggle,
  setRegion,
  preset,
  selectedPreset,
  onInfo,
  soloSystem,
  altered,
  showAll,
  hidden,
  restore,
  visibleCount,
  skinOpacity,
  setSkinOpacity,
  regionTab,
  setTab,
}: LayerProps) {
  const { t, label: ui } = useLanguage();
  const counts = useMemo(() => {
    const c = new Map<SystemId, number>();
    for (const p of atlas.parts) if (!isGuide(p.id)) c.set(p.system, (c.get(p.system) ?? 0) + 1);
    return c;
  }, [atlas]);
  const list = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = list.current;
    if (!el || collapsed) return;
    const current = el.querySelector('.region-row[aria-pressed="true"]');
    if (current) current.parentElement?.scrollIntoView({ block: 'nearest' });
    else el.scrollTop = 0;
  }, [sex, regionTab, collapsed, activeRegion, regionDepth?.depth]);
  const fitted = selectedPreset !== 'native';
  const guideActive = !!activeRegion?.startsWith('guide-');
  // Specialist choices stay folded away until one of them shapes the view.
  const special = bones || guideActive;
  const [more, setMore] = useState(special);
  useEffect(() => {
    if (special) setMore(true);
  }, [special]);
  const regionTitle = guides.find((g) => g.id === activeRegion)?.title ?? regions.find((r) => r.id === activeRegion)?.title;
  const showing = soloSystem ? t('{name} only', { name: ui(systemName(soloSystem)) })
    : regionTitle ? t('{name} only', { name: ui(regionTitle) })
    : visibleCount === 0 ? t('Every system is hidden.')
      : sex === 'female' && selectedPreset === 'organs' ? t('Skull and teeth hidden.')
      : sex === 'female' && selectedPreset === 'native' ? t('No fitted jaws or gums.')
      : altered ? t('Some systems are hidden.') : t('Choose a system to see it alone.');
  const peelLayers: Record<PeelRegion, readonly PeelLayer[]> = {
    thorax: thoraxLayers(sex),
    abdomen: abdomenLayers(sex),
    'upper-limb': upperLimbLayers(sex),
    'lower-limb': lowerLimbLayers(sex),
    neck: neckLayers(sex),
    back: backLayers(sex),
    pelvis: pelvisLayers(sex),
  };
  return (
    <>
      {bones ? (
        <>
          <button className="bone-note" onClick={onInfo}>
            <Info />
            <span>
              Visible Human Female <small>{t('143 structures · Incomplete elbows')}</small>
            </span>
          </button>
          <div className="system-list bone-list" tabIndex={0} aria-label={t('Skeletal regions')}>
            <button onClick={() => setRegion()} aria-pressed={!activeRegion}>
              <Scan />
              {t('Entire skeleton')} <small>{atlas.parts.length}</small>
            </button>
            {regions.map((r) => (
              <button key={r.id} aria-pressed={r.id === activeRegion} onClick={() => setRegion(r)}>
                <SystemGlyph id="skeletal" />
                {ui(r.title)}
                <small>{r.elements.length}</small>
              </button>
            ))}
          </div>
        </>
      ) : (
        <>
          <div className="tabs">
            <button aria-pressed={!regionTab} onClick={() => setTab(false)}>
              {t('Systems')}
            </button>
            <button aria-pressed={regionTab} onClick={() => setTab(true)}>
              {t('Regions')}
            </button>
          </div>
          {!regionTab && (
            <div className="presets">
              <span>{t('Preset')}</span>
              <label>
                <Picker
                  label={t('Layer preset')}
                  value={selectedPreset}
                  onChange={preset}
                  options={[
                    { value: 'default', label: t('Standard view') },
                    { value: 'all', label: t('Every system') },
                    { value: 'organs', label: t('Internal organs') },
                    { value: 'skeleton', label: t('Skeleton') },
                    { value: 'vascular', label: t('Blood vessels') },
                    { value: 'native', label: t('Native only') },
                    ...(selectedPreset === 'custom' ? [{ value: 'custom', label: t('Custom layers'), disabled: true }] : []),
                    ...(selectedPreset === 'region' ? [{
                      value: 'region', label: ui(regions.find((r) => r.id === activeRegion)?.title ?? t('3D diagram')), disabled: true,
                    }] : []),
                  ]}
                />
                <ChevronDown aria-hidden="true" />
              </label>
              <IconButton
                title={visibleCount > 0 ? t('Hide all') : t('Show all')}
                onClick={() => preset(visibleCount > 0 ? 'none' : 'all')}
              >
                {visibleCount > 0 ? <EyeOff /> : <Eye />}
              </IconButton>
            </div>
          )}
          {regionTab ? (
            <button className={`region-all ${!activeRegion ? 'selected' : ''}`} onClick={() => setRegion()}>
              <Scan />
              {t('Whole body')}
              {!activeRegion && <Check />}
            </button>
          ) : (
            <div className="systems-hint">
              <span role="status">{showing}</span>
              {altered && (
                <button onClick={showAll} title={t('Return to the whole body')}>{t('Show all')}</button>
              )}
            </div>
          )}
          <div className="system-list" ref={list} tabIndex={0} aria-label={regionTab ? t('Regions') : t('Systems')}>
            {regionTab
              ? regions.map((r) => (
                  <div key={r.id}>
                    <button
                      className="region-row"
                      aria-pressed={activeRegion === r.id}
                      onClick={() => setRegion(r)}
                    >
                      <img src={`./plates/${sex}-${r.id}.png`} alt="" loading="lazy" />
                      <span>
                        <strong>{ui(r.title)}</strong>
                        <small>{fitted ? ui(r.description) : t('Native only · {n} source structures', { n: r.elements.length })}</small>
                      </span>
                      <ChevronRight />
                    </button>
                    {activeRegion === 'thorax' && r.id === 'thorax' && sex === 'male' && fitted && (
                      <div className="thorax-topics">
                        <label>{t('Inspect in thorax')}
                          <Picker
                            label={t('Inspect in thorax')}
                            value={thoraxTarget ?? ''}
                            onChange={onThoraxTarget}
                            options={[
                              { value: '', label: t('Choose a structure') },
                              ...thoraxTopics.map(topic => ({
                                value: topic.id,
                                label: ui(topic.title),
                                group: topic.modeled ? t('Reconstructed surfaces') : t('Illustrative overlays'),
                              })),
                            ]}
                          />
                        </label>
                        <small>{t('{n} reconstructed topics and {m} diagram-only topics. Positions are approximate.', {
                          n: thoraxTopics.filter(topic => topic.modeled).length,
                          m: thoraxTopics.filter(topic => !topic.modeled).length,
                        })}</small>
                      </div>
                    )}
                    {!bones && activeRegion === r.id && r.id in peelLayers && (
                      <RegionLayerPeel
                        region={r.id as PeelRegion}
                        layers={peelLayers[r.id as PeelRegion]}
                        depth={regionDepth?.region === r.id ? regionDepth.depth : undefined}
                        onChange={(depth) => setRegionDepth(r.id as PeelRegion, depth)}
                      />
                    )}
                  </div>
                ))
              : SYSTEMS.map(({ id }) => {
                    const count = counts.get(id);
                    if (!count) return null;
                    const name = ui(systemName(id)),
                      on = systems.includes(id);
                    return (
                      <div className={`system-row ${on ? 'enabled' : ''}`} key={id}>
                        <button
                          className="system-name"
                          onClick={() => toggle(id, true)}
                          aria-pressed={soloSystem === id}
                          title={soloSystem === id ? t('Show all systems') : t(count === 1 ? 'Show only {name} (1 part)' : 'Show only {name} ({n} parts)', { name, n: count })}
                        >
                          <SystemGlyph id={id} />
                          <span>{name}</span>
                        </button>
                        <IconButton title={t(on ? 'Hide {name}' : 'Show {name}', { name })} active={on} onClick={() => toggle(id, false)}>
                          {on ? <Eye /> : <EyeOff />}
                        </IconButton>
                      </div>
                    );
                  })}
          </div>
        </>
      )}
      {!bones && fitted && activeRegion === 'lungs' && (
        <div className="organ-shortcuts" role="group" aria-label={t('Lung layers')}>
          {(['Surfaces', 'Branches', 'Both'] as const).map((layer) => (
            <button key={layer} aria-pressed={layer === lungLayer} onClick={() => setLungLayer(layer)}>
              {t(layer)}
            </button>
          ))}
        </div>
      )}
      {hidden > 0 && (
        <footer className="layer-foot">
          <button className="restore" onClick={restore}>
            <Undo2 />
            {t('Show all ({n} hidden)', { n: hidden })}
          </button>
        </footer>
      )}
      <div className="layer-more">
        <button
          type="button"
          className="layer-more-toggle"
          aria-expanded={more}
          aria-controls="layer-more"
          onClick={() => setMore(!more)}
        >
          {t('More layer options')} <ChevronDown aria-hidden="true" />
        </button>
        {more && (
          <div id="layer-more" className="layer-more-body">
            {sex === 'female' && (
              <div className="female-mode" role="group" aria-label={t('Female data source')}>
                <button onClick={() => switchBones(false)} aria-pressed={!bones}>
                  {t('Full atlas')}
                </button>
                <button onClick={() => switchBones(true)} aria-pressed={bones}>
                  {t('CT skeleton')}
                </button>
              </div>
            )}
            {sex === 'male' && selectedPreset !== 'native' && (
              <label className="guide-choice">
                <span>{t('3D diagrams')}</span>
                <Picker
                  label={t('Anatomy diagrams and source comparisons')}
                  value={activeRegion?.startsWith('guide-') ? activeRegion : ''}
                  onChange={value => value === 'ear' ? openEar() : setRegion(guides.find(g => g.id === value))}
                  options={[
                    { value: '', label: t('Choose a topic') },
                    { value: 'ear', label: t('Middle and inner ear'), group: t('Focused anatomy') },
                    ...guides.map(g => ({
                      value: g.id,
                      label: ui(g.title),
                      group: isComparison(g.target.id) ? t('BodyParts3D 4.3 comparisons') : t('Teaching diagrams'),
                    })),
                  ]}
                />
              </label>
            )}
            {!bones && systems.includes('integumentary') && systems.length > 1 && (
              <label className="opacity-control">
                {t('Skin')}
                <input
                  type="range"
                  min="0"
                  max="45"
                  value={Math.round(100 * skinOpacity)}
                  aria-label={t('Body surface opacity')}
                  onChange={(e) => setSkinOpacity(Number(e.currentTarget.value) / 100)}
                />
                <output>{Math.round(100 * skinOpacity)}%</output>
              </label>
            )}
            <p className="layer-count">
              {t(visibleCount === 1 ? '1 part visible' : '{n} parts visible', { n: visibleCount })}
            </p>
          </div>
        )}
      </div>
    </>
  );
}

export function SearchDialog({
  atlas,
  pins,
  unavailable,
  removeUnavailable,
  history,
  includeEar,
  filtered,
  onSelect,
  onOpenElsewhere,
  onQuizPins,
  onCopySpotter,
  onClose,
}: {
  atlas: Atlas;
  pins: Concept[];
  unavailable: { saved: Concept; index: number }[];
  removeUnavailable: (saved: Concept) => void;
  history: Concept[];
  includeEar: boolean;
  /** The catalogue is limited to native structures. */
  filtered?: boolean;
  onSelect: (c: Concept) => void;
  /** Open a structure in a full model, given by its shared-link key. */
  onOpenElsewhere: (sex: Sex, key: string) => void;
  onQuizPins?: () => void;
  onCopySpotter?: () => void;
  onClose: () => void;
}) {
  const { t, label: ui, anatomy, searchTerm, terms, locale } = useLanguage();
  const [query, setQuery] = useState('');
  const deferredQuery = useDeferredValue(query);
  const term = searchTerm(deferredQuery);
  const [row, setRow] = useState(0);
  const [bookmarked, setBookmarked] = useState(false);
  const [sourceFilter, setSourceFilter] = useState<SearchSource>('all');
  const [filtering, setFiltering] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const recent = useMemo(() => {
    const items: Concept[] = [];
    for (let i = history.length - 1; i >= 0 && items.length < 3; i--) {
      const item = history[i];
      if (item.id.startsWith('SYS:') || items.some(c => c.id === item.id)) continue;
      const current = resolvePin(atlas, item);
      if (current && !items.some(c => c.id === current.id)) items.push(current);
    }
    return items;
  }, [atlas, history]);
  const matches = useMemo(() => {
    const found = searchBySource(atlas, term, sourceFilter, bookmarked ? pins : undefined, terms);
    if (!term.trim() && !bookmarked && sourceFilter === 'all' && recent.length) {
      return [...recent, ...found.filter(c => !recent.some(item => item.id === c.id))];
    }
    return includeEar && !bookmarked && (sourceFilter === 'all' || sourceFilter === 'registered')
      ? [...earMatches(term), ...found]
      : found;
  }, [atlas, term, bookmarked, pins, includeEar, sourceFilter, recent, terms]);
  useEffect(() => {
    list.current?.children[row]?.scrollIntoView({ block: 'nearest' });
  }, [row, query, bookmarked, sourceFilter]);
  const skeleton = atlas.version === boneSource.dataset;
  const here: Sex = atlas.sex ?? (skeleton ? 'female' : 'male');
  const other: Sex = here === 'male' ? 'female' : 'male';
  const missed = !matches.length && !bookmarked && sourceFilter === 'all' && term.trim().length > 2 ? term.trim() : null;
  const ear = useMemo(() => missed && !includeEar ? earMatches(missed)[0] : undefined, [missed, includeEar]);
  const elsewhere = useElsewhere(ear ? null : missed, skeleton || filtered ? here + ',' + other : other, terms);
  const near = useMemo(
    () => missed && elsewhere?.status === 'absent' ? nearMatches(atlas, missed) : [],
    [atlas, missed, elsewhere?.status],
  );
  const partOf = useMemo(() => new Map(atlas.parts.map(p => [p.id, p])), [atlas]);
  // The system of the largest piece. An organ can contain a long vessel tree, so
  // a vessel only counts when the structure also starts with one.
  const mainSystem = (c: Concept): SystemId | undefined => {
    const size = (id: string) => {
      const [low, high] = partOf.get(id)?.bounds ?? [[0, 0, 0], [0, 0, 0]];
      return Math.hypot(...low.map((v, i) => high[i] - v));
    };
    const largest = partOf.get(c.elements.reduce((best, id) => (size(id) > size(best) ? id : best), c.elements[0]));
    const part = largest?.system === 'arterial' || largest?.system === 'venous' ? partOf.get(c.elements[0]) : largest;
    return part?.system;
  };
  const label = (c: Concept) => displayName(c.name) + '|' + (familiar(c.name, c.id).label ?? '');
  const repeated = useMemo(() => {
    const seen = new Set<string>(), twice = new Set<string>();
    for (const c of matches) (seen.has(label(c)) ? twice : seen).add(label(c));
    return twice;
  }, [matches]);
  // Codes help only a reader who typed one, or two results with the same name.
  const byCode = /^(?:fma|fj|hra|bh|vhf|bp43|za|fit)[\s:_]*\w*\d|:/i.test(query.trim());
  const kind = (c: Concept) => {
    if (c.id.startsWith('ZA:ear-')) return t('Ear study');
    if (isThoraxFit(c.id) || isEstimatedThoraxNerve(c.id)) return t('Reconstructed · Approximate');
    if (isComparison(c.id)) return t('Source comparison');
    if (isGuide(c.id)) return t('Illustrative 3D guide');
    const system = mainSystem(c);
    return system ? ui(systemName(system)) : '';
  };
  // One everyday name is enough. The sides and parts below it would only repeat it.
  const named = useMemo(() => {
    const seen = new Set<string>();
    return new Set(matches.filter((c) => {
      const common = familiar(c.name, c.id).label;
      if (!common || (seen.has(common) && !common.startsWith('Part of'))) return false;
      seen.add(common);
      return true;
    }));
  }, [matches]);
  const detail = (c: Concept) => [
    locale === 'en' && named.has(c) && familiar(c.name, c.id).label,
    c.id.startsWith('MUSCLE:') && t('Both heads'),
    (byCode || repeated.has(label(c))) && (c.id.startsWith('GROUP:') ? t('{n} parts', { n: c.elements.length }) : c.id),
  ].filter(Boolean).join(' · ');
  const resultName = (c: Concept) => {
    const english = displayName(c.name);
    const translated = anatomy(english) ?? (locale === 'en' ? undefined : ui(english));
    return translated && translated !== english
      ? <>{translated} <small lang="en">{english}</small></>
      : <span lang={translated ? undefined : 'en'}>{english}</span>;
  };
  const found = elsewhere?.status === 'found' ? elsewhere : undefined;
  const savedCount = pins.length + unavailable.length;
  const showUnavailable = bookmarked && !query.trim() && sourceFilter === 'all' && unavailable.length > 0;
  const filterable = matches.length > 0 || filtering || sourceFilter !== 'all';
  const openMiss = () => {
    if (ear) onSelect(ear);
    else if (elsewhere?.status === 'found') onOpenElsewhere(elsewhere.sex, elsewhere.key);
  };
  return (
    <Modal kind="search-modal" label={t('Find anatomy')} onClose={onClose}>
      <div className="search-input">
        <Search />
        <input
          type="search"
          ref={input}
          data-autofocus
          placeholder={bookmarked ? t('Search saved structures') : t('Try kneecap or ACL')}
          value={query}
          aria-label={t('Search named anatomical structures')}
          autoComplete="off"
          role="combobox"
          aria-expanded="true"
          aria-controls="suggestions"
          aria-activedescendant={matches.length ? `suggestion-${row}` : undefined}
          onChange={(e) => {
            setQuery(e.target.value);
            setRow(0);
          }}
          onKeyDown={(e) => {
            if (e.nativeEvent.isComposing) return;
            if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
              e.preventDefault();
              if (matches.length)
                setRow((row + (e.key === 'ArrowDown' ? 1 : -1) + matches.length) % matches.length);
            }
            if (e.key === 'Enter' && matches[row]) {
              e.preventDefault();
              onSelect(matches[row]);
            } else if (e.key === 'Enter' && !e.nativeEvent.isComposing && !matches.length) {
              e.preventDefault();
              openMiss();
            }
          }}
        />
        {query && (
          <button type="button" className="quiet search-clear" onClick={() => {
            setQuery('');
            setRow(0);
            input.current?.focus();
          }}>{t('Clear')}</button>
        )}
        <Close onClick={onClose} label={t('Close search')} />
      </div>
      {(filterable || savedCount > 0) && (
        <div className="search-subhead">
          {filterable && (!filtering && sourceFilter === 'all' ? (
            <button type="button" className="search-source" onClick={() => setFiltering(true)}>{t('Filter by source')}</button>
          ) : <Picker
            label={t('Filter by source')}
            value={sourceFilter}
            onChange={(value) => {
              setSourceFilter(value as SearchSource);
              setRow(0);
            }}
            options={[
              { value: 'all', label: t('All sources') },
              { value: 'native', label: t('Native and mirrored') },
              { value: 'registered', label: t('Registered') },
              { value: 'approximate', label: t('Approximate') },
              ...(includeEar ? [{ value: 'diagrams', label: t('Diagrams') }] : []),
            ]}
          />)}
          {savedCount > 0 && (
            <button
              type="button"
              className="search-saved"
              aria-pressed={bookmarked}
              onClick={() => {
                setRow(0);
                setBookmarked(!bookmarked);
              }}
            >
              <Bookmark aria-hidden="true" /> {t('Saved')} · {savedCount}
            </button>
          )}
        </div>
      )}
      {bookmarked && pins.length > 0 && (onQuizPins || onCopySpotter) && (
        <div className="saved-spotter-bar">
          {onQuizPins && (
            <button type="button" className="primary" onClick={onQuizPins}>
              {t('Quiz saved ({n})', { n: pins.length })}
            </button>
          )}
          {onCopySpotter && (
            <button type="button" className="outline" onClick={onCopySpotter}>
              {t('Copy spotter link')}
            </button>
          )}
        </div>
      )}
      {!matches.length && missed && (
        <div className="search-miss">
          {ear ? <>
            <p role="status">{t('Not in this view. The ear study has it, on a separate male reference.')}</p>
            <div className="results">
              <button type="button" data-active onClick={openMiss}>
                <SystemGlyph id="sensory" />
                <span className="result-name">{resultName(ear)}</span>
                <span className="result-kind">{t('Open ear study')}</span>
              </button>
            </div>
          </> : found ? <>
            <p role="status">{found.sex !== here
              ? t('Not on the {here} model. The {other} model has it.', { here: t(here), other: t(found.sex) })
              : skeleton ? t('The CT skeleton has bones only. The full atlas has it.')
                : t('Hidden in this view. Native only shows a single source.')}</p>
            <div className="results">
              <button type="button" data-active onClick={openMiss}>
                {found.system ? <SystemGlyph id={found.system} /> : <Search aria-hidden="true" />}
                <span className="result-name">{resultName(found.concept)}</span>
                <span className="result-kind">
                  {found.sex !== here ? t('Switch to {model}', { model: locale !== 'en' ? t(found.sex) : ui(edition(found.sex).label) }) : skeleton ? t('Switch to full atlas') : t('Show all')}
                </span>
              </button>
            </div>
          </> : elsewhere?.status === 'absent' ? <>
            <p role="status">{t('Not in this atlas yet.')} {near.length ? t('These are close:') : t('Check the spelling, or try another name.')}</p>
            {near.length > 0 && <div className="results">
              {near.map(c => {
                const system = mainSystem(c);
                return (
                  <button type="button" key={c.id} onClick={() => onSelect(c)}>
                    {system && <SystemGlyph id={system} />}
                    <span className="result-name">{resultName(c)}</span>
                    <span className="result-kind">{kind(c)}</span>
                  </button>
                );
              })}
            </div>}
          </> : <p role="status">{elsewhere?.status === 'unknown'
            ? t('Not on the {here} model. The {other} model could not be checked.', { here: t(here), other: t(other) })
            : t('Checking the {other} model.', { other: t(other) })}</p>}
        </div>
      )}
      {showUnavailable && (
        <div className="results">
          {unavailable.map(({ saved, index }) => (
            <div key={index}>
              <p className="result-name" id={`saved-${index}`}>
                {index + 1}. {resultName(saved)} <small>{saved.id}</small>
                <br />{t('This structure is unavailable in the selected reference.')}
              </p>
              <button type="button" aria-describedby={`saved-${index}`} onClick={() => {
                input.current?.focus();
                removeUnavailable(saved);
              }}>{t('Remove bookmark')}</button>
            </div>
          ))}
        </div>
      )}
      {!matches.length && !missed && !showUnavailable && (
        <div className="empty">
          <p role="status">{bookmarked ? t('No saved structures match.')
              : sourceFilter !== 'all' ? t('No matches in this source.')
                : t('No structures match your search.')}</p>
          {(bookmarked || sourceFilter !== 'all') && (
            <button className="search-all" onClick={() => {
              setBookmarked(false);
              setSourceFilter('all');
              setRow(0);
              input.current?.focus();
            }}>{t('Search all structures')}</button>
          )}
        </div>
      )}
      <div className="results" id="suggestions" role="listbox" ref={list}>
        {matches.map((c, i) => (
          <button
            role="option"
            tabIndex={-1}
            aria-selected={row === i}
            id={`suggestion-${i}`}
            key={c.id + '-' + i}
            onClick={() => onSelect(c)}
          >
            <SystemGlyph id={c.id.startsWith('ZA:ear-') ? 'sensory' : mainSystem(c) ?? 'connective'} />
            <span className="result-name">
              {resultName(c)}
              {detail(c) && ' '}
              {detail(c) && <small>{detail(c)}</small>}
            </span>
            <span className="result-kind">
              {recent.includes(c) && !bookmarked && !query.trim() && sourceFilter === 'all'
                ? t('Recent') : kind(c)}
            </span>
          </button>
        ))}
      </div>
      <div className="dialog-foot">
        <span>
          {atlas.version === boneSource.dataset ? boneSource.dataset : edition(atlas.sex ?? 'male').dataset}
        </span>
        {(matches.length > 0 || ear || found) && (
          <span className="search-keys">
            {matches.length > 1 && <><kbd>↑</kbd><kbd>↓</kbd> {t('Navigate')}</>}
            <kbd>↵</kbd> {t('Open')}
          </span>
        )}
      </div>
    </Modal>
  );
}
