import { useLanguage } from './translations/LanguageProvider';
import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import type { Atlas, SceneState } from './anatomy';
import { BrandMark } from './BrandMark';
import { prepareAtlas } from './discovery';
import { neededChunks, quietChunks, retryDownload } from './model-download';
import { currentStart } from './model-start';
import { studyPackFor } from './study-pack';
import { createProgress, type Progress } from './view-progress';
import './model-loading.css';

export function ModelProgress({ progress, streaming, comparison, retry }: {
  retry?: () => void;
  progress: Progress & { model: string };
  streaming?: boolean;
  comparison?: boolean;
}) {
  const { t, locale } = useLanguage();
  const percent = useSyncExternalStore(progress.subscribe, progress.value);
  const [stalled, setStalled] = useState<Progress | null>(null);
  const waiting = !!retry && percent === 0;
  useEffect(() => {
    if (!waiting) return;
    const timer = window.setTimeout(() => setStalled(progress), 8000);
    return () => window.clearTimeout(timer);
  }, [progress, waiting]);
  const compact = streaming && percent > 0;
  const model = streaming && progress.model;
  const label = model === 'female' ? t('Loading female reference')
    : model === 'male' ? t('Loading male reference')
    : model === 'bonehub' ? t('Loading female CT skeleton')
    : t('Preparing the anatomy');
  const meter = (
    <>
      <b aria-hidden="true">{(percent / 100).toLocaleString(locale, { style: 'percent' })}</b>
      <progress
        className={compact ? 'stream-progress' : undefined}
        aria-label={streaming ? label : t('Loading anatomy')}
        max="100"
        value={percent}
      />
    </>
  );
  if (comparison) return meter;
  return (
    <div key={progress.model} className={compact ? 'model-stream' : 'loading model-loading'}>
      {!compact && <BrandMark size={18} />}
      {!compact && <span role="status">{label}</span>}
      {meter}
      {waiting && stalled === progress && (
        <button type="button" className="outline" onClick={retry}>{t('Reload viewer')}</button>
      )}
    </div>
  );
}

export function useModel(cache: Map<string, Atlas>, key: string, url: string | null, reload: number, block?: string) {
  const progress = useMemo(() => ({ ...createProgress(), model: key }), [key, url, reload]);
  const complete = useSyncExternalStore(progress.subscribe, progress.complete);
  const [error, setError] = useState('');
  const [loaded, setLoaded] = useState<Atlas | null>(null);
  useEffect(() => {
    setError('');
    if (!url) return;
    const cached = cache.get(key);
    if (cached) {
      setLoaded(cached);
      return;
    }
    const controller = new AbortController();
    const { signal } = controller;
    retryDownload(async (request) => {
      const response = await request(url, { signal });
      if (!response.ok) throw new Error('Catalogue unavailable');
      return response.json();
    }, signal)
      .then(data => {
        if (signal.aborted) return;
        const atlas = prepareAtlas(studyPackFor(data as Atlas, block));
        cache.set(key, atlas);
        setLoaded(atlas);
      })
      .catch(() => {
        if (!signal.aborted) setError('The model could not load. Check your connection and try again.');
      });
    return () => controller.abort();
  }, [cache, key, url, reload, block]);
  const atlas = url && loaded === cache.get(key) ? loaded : null;
  return { atlas, switching: !!url && !!loaded && !atlas, error, setError, progress, ready: !!atlas && complete && !error };
}

/** Whether everything in this exact view has arrived. Derived while rendering,
 * so a new question cannot inherit the previous view's completed download.
 * In Explore, a slow visit is `usable` once the outside of the body shows, and
 * `settled` when the files it then fetches quietly are here too. */
export function useViewReady(progress: Progress, atlas: Atlas | null, state: SceneState,
  stage: 'usable' | 'settled' | 'complete' = 'complete'): boolean {
  const start = useSyncExternalStore(progress.subscribe, currentStart);
  const needed = useMemo(() => atlas && (stage === 'settled' ? quietChunks(atlas, state, start)
    : neededChunks(atlas, state, stage === 'usable' && start !== 'full')), [atlas, state, stage, start]);
  return useSyncExternalStore(progress.subscribe, () => !!needed && progress.covers(needed));
}
