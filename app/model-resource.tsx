import { useLanguage } from './i18n/LanguageProvider';
import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import type { Atlas, SceneState } from './anatomy';
import { prepareAtlas } from './discovery';
import { neededChunks } from './model-download';
import { studyPackFor } from './study-pack';
import { createProgress, type Progress } from './view-progress';

export function ModelProgress({ progress, streaming, comparison }: {
  progress: Progress;
  streaming?: boolean;
  comparison?: boolean;
}) {
  const { t } = useLanguage();
  const percent = useSyncExternalStore(progress.subscribe, progress.value);
  if (streaming && percent > 0)
    return <progress className="stream-progress" aria-label={t('Loading anatomy')} max="100" value={percent} />;
  const meter = <>
    <b>{percent}%</b>
    <progress aria-label={t('Loading anatomy')} max="100" value={percent} />
  </>;
  if (comparison) return meter;
  return <div className="loading" role="status"><span>{t('Preparing the anatomy')}</span>{meter}</div>;
}

export function useModel(cache: Map<string, Atlas>, key: string, url: string | null, reload: number, block?: string) {
  const progress = useMemo(createProgress, [key, url, reload]);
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
    fetch(url, { signal })
      .then(response => {
        if (!response.ok) throw new Error('Catalogue unavailable');
        return response.json();
      })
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
  return { atlas, error, setError, progress, ready: !!atlas && complete && !error };
}

/** Whether everything in this exact view has arrived. Derived while rendering,
 * so a new question cannot inherit the previous view's completed download. */
export function useViewReady(progress: Progress, atlas: Atlas | null, state: SceneState): boolean {
  const needed = useMemo(() => atlas && neededChunks(atlas, state), [atlas, state]);
  return useSyncExternalStore(progress.subscribe, () => !!needed && progress.covers(needed));
}
