import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import type { Atlas } from './anatomy';
import { prepareAtlas } from './discovery';
import { studyPackFor } from './study-pack';

// Only the small progress display subscribes to every chunk. The rest of the
// viewer needs one update when the model becomes interactive for assessments.
function createProgress() {
  let percent = 0;
  const listeners = new Set<() => void>();
  return {
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
    value: () => percent,
    complete: () => percent === 100,
    update(next: number) {
      if (next === percent) return;
      percent = next;
      listeners.forEach(listener => listener());
    },
  };
}

export function ModelProgress({ progress, streaming, comparison }: {
  progress: ReturnType<typeof createProgress>;
  streaming?: boolean;
  comparison?: boolean;
}) {
  const percent = useSyncExternalStore(progress.subscribe, progress.value);
  if (streaming && percent > 0)
    return <progress className="stream-progress" aria-label="Loading anatomy" max="100" value={percent} />;
  const meter = <>
    <b>{percent}%</b>
    <progress aria-label="Loading anatomy" max="100" value={percent} />
  </>;
  if (comparison) return meter;
  return <div className="loading" role="status"><span>Preparing the anatomy</span>{meter}</div>;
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
    fetch(url, { signal, cache: 'no-cache' })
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
