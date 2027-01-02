import { useReferenceText } from './translations/useReferenceText';
import { modelBoneNote } from './bone-notes';
import { useLanguage } from './translations/LanguageProvider';
import { familiar } from './common-names';
import { Picker } from './Picker';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { ChevronDown, Link2, Mars, RotateCcw, Unlink2, Venus, X } from 'lucide-react';
import { DEFAULT_VISIBLE, type Atlas, type Part, type SceneState, type View, systemName } from './anatomy';
import { ModelProgress, useModel } from './model-resource';
import { displayName, getRegions } from './discovery';
import { medicalCard } from './medical-notes';
import AnatomyScene from './scene';

import type { ComparePresetId } from './explorer-state';
import type { ComparisonPose } from './scene-math';
import { comparisonFraming } from './explorer-state';

interface ComparePreset {
  id: ComparePresetId;
  label: string;
  femaleSource: 'hra' | 'bonehub';
  note: string;
}

const PRESETS: ComparePreset[] = [
  {
    id: 'pelvis-bones',
    label: 'Pelvis',
    femaleSource: 'hra',
    note: 'Compare the pelvic inlet, subpubic angle and greater sciatic notch. These are two individual references, and pelvic shape varies.',
  },
  {
    id: 'skeleton',
    label: 'Skeleton',
    femaleSource: 'bonehub',
    note: 'Male BodyParts3D skeleton vs. Visible Human Female CT skeleton (BoneHub, separate scan pose, 6 lumbar vertebrae).',
  },
  {
    id: 'pelvic-organs',
    label: 'Viscera',
    femaleSource: 'hra',
    note: 'Male bladder, rectum, and prostate compared with female bladder, rectum, uterus, ovaries, and uterine tubes.',
  },
  {
    id: 'thorax',
    label: 'Thorax',
    femaleSource: 'hra',
    note: 'Heart, lungs, airways, and diaphragm across male BodyParts3D and female HRA references.',
  },
  {
    id: 'abdomen',
    label: 'Abdomen',
    femaleSource: 'hra',
    note: 'Liver, stomach, pancreas, spleen, kidneys, and bowel across male and female references.',
  },
];

const VIEWS: { id: View | 'right'; label: string }[] = [
  { id: 'front', label: 'Anterior' },
  { id: 'back', label: 'Posterior' },
  { id: 'side', label: 'Left lateral' },
  { id: 'right', label: 'Right lateral' },
  { id: 'superior', label: 'Superior' },
  { id: 'inferior', label: 'Inferior' },
];

function usePaneFraming() {
  const pane = useRef<HTMLDivElement>(null);
  const [frame, setFrame] = useState(() => comparisonFraming(600, 600));
  useEffect(() => {
    const node = pane.current;
    if (!node) return;
    const update = () => setFrame(comparisonFraming(node.clientWidth, node.clientHeight));
    const observer = new ResizeObserver(update);
    observer.observe(node);
    update();
    return () => observer.disconnect();
  }, []);
  return { pane, frame };
}

function resolveElements(atlas: Atlas | null, preset: ComparePresetId, sex: 'male' | 'female'): string[] | undefined {
  if (!atlas || preset === 'skeleton') return undefined;
  if (preset === 'pelvis-bones') {
    const targetId = sex === 'male' ? 'FMA16580' : 'HRA:pelvis';
    return atlas.concepts.find((c) => c.id === targetId)?.elements;
  }
  const regionId = preset === 'pelvic-organs' ? 'pelvis' : preset;
  const ids = getRegions(atlas).find((r) => r.id === regionId)?.elements;
  if (preset !== 'pelvic-organs' || !ids) return ids;
  const bones = new Set(atlas.parts.filter(p => p.system === 'skeletal').map(p => p.id));
  return ids.filter(id => !bones.has(id));
}

const landscapeQuery = matchMedia('(orientation: landscape) and (max-height: 550px)');
function watchLandscape(listener: () => void) {
  landscapeQuery.addEventListener('change', listener);
  return () => landscapeQuery.removeEventListener('change', listener);
}

interface CompareProps {
  initialPreset?: ComparePresetId;
  onPresetChange?: (preset: ComparePresetId) => void;
  cache: Map<string, Atlas>;
}

export function Compare({ initialPreset = 'pelvis-bones', onPresetChange, cache }: CompareProps) {
  const { t, label: ui, anatomy } = useLanguage();
  const { pane, frame } = usePaneFraming();
  const compactLandscape = useSyncExternalStore(watchLandscape, () => landscapeQuery.matches);
  const [presetId, setPresetId] = useState<ComparePresetId>(initialPreset);
  const presets = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const bar = presets.current!;
    const buttons = bar.querySelectorAll('button');
    const selected = bar.querySelector<HTMLButtonElement>('[aria-pressed=true]')!;
    // Labels can change width after translation, font loading or a line wrap.
    const place = () => {
      bar.style.setProperty('--preset-x', selected.offsetLeft + 'px');
      bar.style.setProperty('--preset-y', selected.offsetTop + 'px');
      bar.style.setProperty('--preset-width', selected.offsetWidth + 'px');
      bar.style.setProperty('--preset-height', selected.offsetHeight + 'px');
    };
    place();
    const observer = new ResizeObserver(place);
    observer.observe(bar);
    buttons.forEach(button => observer.observe(button));
    return () => observer.disconnect();
  }, [presetId]);

  const [view, setView] = useState<View | 'right'>('front');
  const [resetTick, setResetTick] = useState(0);
  const [syncOrbit, setSyncOrbit] = useState(true);

  const [maleReload, setMaleReload] = useState(0);
  const [femaleReload, setFemaleReload] = useState(0);

  const [maleSelectedId, setMaleSelectedId] = useState<string | null>(null);
  const [femaleSelectedId, setFemaleSelectedId] = useState<string | null>(null);

  const leftOrbitBridge = useRef<((view: ComparisonPose) => void) | null>(null);
  const rightOrbitBridge = useRef<((view: ComparisonPose) => void) | null>(null);

  const preset = PRESETS.find((p) => p.id === presetId) ?? PRESETS[0];
  const femaleAssetKey = preset.femaleSource === 'bonehub' ? 'bonehub' : 'female';
  const femaleManifestUrl =
    preset.femaleSource === 'bonehub' ? './models/bonehub.json' : './models/atlas-female.json';

  const male = useModel(
    cache,
    'male',
    './models/atlas.json',
    maleReload,
  );
  const female = useModel(
    cache,
    femaleAssetKey,
    femaleManifestUrl,
    femaleReload,
  );

  const { atlas: maleAtlas, error: maleError, ready: maleReady } = male;
  const { atlas: femaleAtlas, error: femaleError, ready: femaleReady } = female;

  useEffect(() => {
    setFemaleSelectedId(null);
  }, [femaleAssetKey, femaleReload]);

  useEffect(() => {
    setMaleSelectedId(null);
  }, [maleReload]);

  const maleParts = useMemo(
    () => new Map<string, Part>(maleAtlas?.parts.map((p) => [p.id, p]) ?? []),
    [maleAtlas],
  );
  const femaleParts = useMemo(
    () => new Map<string, Part>(femaleAtlas?.parts.map((p) => [p.id, p]) ?? []),
    [femaleAtlas],
  );

  const maleOnly = useMemo(() => resolveElements(maleAtlas, presetId, 'male'), [maleAtlas, presetId]);
  const femaleOnly = useMemo(() => resolveElements(femaleAtlas, presetId, 'female'), [femaleAtlas, presetId]);

  const maleScene: SceneState = useMemo(
    () => ({
      explode: 0,
      visible: presetId === 'skeleton' ? ['skeletal'] : DEFAULT_VISIBLE,
      only: maleOnly,
      selected: maleSelectedId ? [maleSelectedId] : [],
      isolate: false,
      view: view === 'right' ? 'side' : view,
      angle: view === 'right' ? -90 : undefined,
      rotate: false,
      reset: resetTick,
    }),
    [presetId, maleOnly, maleSelectedId, view, resetTick],
  );

  const femaleScene: SceneState = useMemo(
    () => ({
      explode: 0,
      visible: presetId === 'skeleton' ? ['skeletal'] : DEFAULT_VISIBLE,
      only: femaleOnly,
      selected: femaleSelectedId ? [femaleSelectedId] : [],
      isolate: false,
      view: view === 'right' ? 'side' : view,
      angle: view === 'right' ? -90 : undefined,
      rotate: false,
      reset: resetTick,
    }),
    [presetId, femaleOnly, femaleSelectedId, view, resetTick],
  );

  const selectPreset = (next: ComparePresetId) => {
    setPresetId(next);
    setMaleSelectedId(null);
    setFemaleSelectedId(null);
    setView('front');
    setResetTick((n) => n + 1);
    onPresetChange?.(next);
  };

  const applyView = (nextView: View | 'right') => {
    setView(nextView);
    setResetTick((n) => n + 1);
  };

  const resetAll = () => {
    setMaleSelectedId(null);
    setFemaleSelectedId(null);
    setView('front');
    setResetTick((n) => n + 1);
  };

  const handleLeftOrbit = useCallback((pose: ComparisonPose) => {
    rightOrbitBridge.current?.(pose);
  }, []);

  const handleRightOrbit = useCallback((pose: ComparisonPose) => {
    leftOrbitBridge.current?.(pose);
  }, []);


  const maleSelectedPart = maleSelectedId ? maleParts.get(maleSelectedId) : undefined;
  const femaleSelectedPart = femaleSelectedId ? femaleParts.get(femaleSelectedId) : undefined;
  const refText = useReferenceText(!!maleSelectedPart || !!femaleSelectedPart);
  const maleCard = maleSelectedPart ? medicalCard(maleSelectedPart.name) : undefined;
  const femaleSummary = femaleSelectedPart && femaleAtlas
    ? modelBoneNote(femaleAtlas, femaleSelectedPart.name).text ?? medicalCard(femaleSelectedPart.name)?.summary
    : undefined;

  return (
    <section className="compare-view" aria-label={t('Male vs. Female Anatomical Comparison')}>
      <div className="compare-bar">
        <div className="compare-bar-row">
          <div ref={presets} className="compare-presets" role="group" aria-label={t('Comparison presets')}>
            {PRESETS.map((p, index) => (
              <button
                key={p.id}
                aria-pressed={p.id === presetId}
                onClick={() => selectPreset(p.id)}
                onKeyDown={(event) => {
                  if (event.altKey || event.metaKey || event.ctrlKey || event.shiftKey) return;
                  const count = PRESETS.length;
                  const next = event.key === 'Home' ? 0 : event.key === 'End' ? count - 1
                    : event.key === 'ArrowRight' ? (index + 1) % count
                    : event.key === 'ArrowLeft' ? (index + count - 1) % count : -1;
                  if (next < 0) return;
                  event.preventDefault();
                  presets.current?.querySelectorAll('button')[next].focus();
                  selectPreset(PRESETS[next].id);
                }}
              >
                {ui(p.label)}
              </button>
            ))}
          </div>
          <div className="compare-controls" role="group" aria-label={t('Synchronized views')}>
            <label className="compare-view-select">
              <Picker
                label={t('Synchronized camera projection')}
                value={view}
                onChange={(next) => applyView(next as View | 'right')}
                options={VIEWS.map(({ id, label }) => ({ value: id, label: ui(label) }))}
              />
              <ChevronDown aria-hidden="true" />
            </label>
            <button aria-label={t('Reset')} onClick={resetAll} title={t('Reset both views')}>
              <RotateCcw />
              <span>{t('Reset')}</span>
            </button>
            <i className="compare-sep" aria-hidden="true" />
            <button
              className="compare-sync"
              aria-label={t('Sync')}
              aria-pressed={syncOrbit}
              onClick={() => {
                if (!syncOrbit) setResetTick(n => n + 1);
                setSyncOrbit(s => !s);
              }}
              title={syncOrbit ? t('Orbit, pan and zoom together') : t('Align both views and synchronize movement')}
            >
              {syncOrbit ? <Link2 /> : <Unlink2 />}
              <span>{t('Sync')}</span>
            </button>
          </div>
        </div>
        {compactLandscape ? (
          <details className="compare-note-disclosure">
            <summary><ChevronDown aria-hidden="true" /> {t('About these references')}</summary>
            <p>{ui(preset.note)}</p>
          </details>
        ) : (
          <p className="compare-note">{ui(preset.note)}</p>
        )}
      </div>

      <div className="compare-stage">
        <div className="compare-pane" ref={pane} aria-label={t('Male reference')}>
          <div className="compare-badge">
            <Mars />
            <span>{t('Male · BodyParts3D 4.0')}</span>
          </div>
          {maleAtlas && (
            <AnatomyScene
              key={'compare-male-' + maleReload}
              atlas={maleAtlas}
              state={maleScene}
              framing={frame}
              onSelect={(id) => setMaleSelectedId((prev) => (prev === id ? null : id))}
              onCompareMove={syncOrbit ? handleLeftOrbit : undefined}
              compareBridge={leftOrbitBridge}
              onProgress={male.progress.update}
              onError={male.setError}
            />
          )}
          {!maleReady && (
            <div className={`compare-loading ${maleError ? 'issue' : ''}`} role={maleError ? 'alert' : 'status'}>
              {maleError ? (
                <>
                  <strong>{ui(maleError)}</strong>
                  <button
                    className="primary"
                    onClick={() => {
                      cache.delete('male');
                      setMaleReload((n) => n + 1);
                    }}
                  >
                    {t('Reload male')}
                  </button>
                </>
              ) : (
                <>
                  <span>{t('Loading male reference')}</span>
                  <ModelProgress progress={male.progress} comparison />
                </>
              )}
            </div>
          )}
          {maleSelectedPart && (
            <div className="compare-chip" role="status">
              <div className="compare-chip-body">
                <div className="compare-chip-head">
                  <strong>{anatomy(displayName(maleSelectedPart.name)) ?? displayName(maleSelectedPart.name)}</strong>
                  <span>{anatomy(displayName(maleSelectedPart.name)) ? displayName(maleSelectedPart.name) : familiar(maleSelectedPart.name).label ?? ui(systemName(maleSelectedPart.system))}</span>
                </div>
                {maleCard?.summary && <p>{refText(maleCard.summary)}</p>}
              </div>
              <button
                className="compare-chip-close"
                onClick={() => setMaleSelectedId(null)}
                aria-label={t('Clear male selection')}
              >
                <X />
              </button>
            </div>
          )}
        </div>

        <div className="compare-pane" aria-label={t('Female reference')}>
          <div className="compare-badge">
            <Venus />
            <span>
              {preset.femaleSource === 'bonehub' ? t('Female · BoneHub CT') : t('Female · HRA v1.10')}
            </span>
          </div>
          {femaleAtlas && (
            <AnatomyScene
              key={'compare-' + femaleAssetKey + '-' + femaleReload}
              atlas={femaleAtlas}
              state={femaleScene}
              framing={frame}
              onSelect={(id) => setFemaleSelectedId((prev) => (prev === id ? null : id))}
              onCompareMove={syncOrbit ? handleRightOrbit : undefined}
              compareBridge={rightOrbitBridge}
              onProgress={female.progress.update}
              onError={female.setError}
            />
          )}
          {!femaleReady && (
            <div
              className={`compare-loading ${femaleError ? 'issue' : ''}`}
              role={femaleError ? 'alert' : 'status'}
            >
              {femaleError ? (
                <>
                  <strong>{ui(femaleError)}</strong>
                  <button
                    className="primary"
                    onClick={() => {
                      cache.delete(femaleAssetKey);
                      setFemaleReload((n) => n + 1);
                    }}
                  >
                    {t('Reload female')}
                  </button>
                </>
              ) : (
                <>
                  <span>
                    {preset.femaleSource === 'bonehub'
                      ? t('Loading female CT skeleton')
                      : t('Loading female reference')}
                  </span>
                  <ModelProgress progress={female.progress} comparison />
                </>
              )}
            </div>
          )}
          {femaleSelectedPart && (
            <div className="compare-chip" role="status">
              <div className="compare-chip-body">
                <div className="compare-chip-head">
                  <strong>{anatomy(displayName(femaleSelectedPart.name)) ?? displayName(femaleSelectedPart.name)}</strong>
                  <span>{anatomy(displayName(femaleSelectedPart.name)) ? displayName(femaleSelectedPart.name) : familiar(femaleSelectedPart.name).label ?? ui(systemName(femaleSelectedPart.system))}</span>
                </div>
                {femaleSummary && <p>{refText(femaleSummary)}</p>}
              </div>
              <button
                className="compare-chip-close"
                onClick={() => setFemaleSelectedId(null)}
                aria-label={t('Clear female selection')}
              >
                <X />
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
