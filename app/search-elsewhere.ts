import { useEffect, useState } from 'react';
import { edition, type Atlas, type Concept, type Sex, type SystemId } from './anatomy';
import { prepareAtlas, searchAtlas } from './discovery';
import type { Catalog } from './translations/language';
import { selectionKey } from './explorer-state';

export type Elsewhere = { sex: Sex; key: string; concept: Concept; system?: SystemId };
export type ElsewhereState = { status: 'checking' | 'absent' | 'unknown' } | ({ status: 'found' } & Elsewhere);

// Fetched on the first search that finds nothing here, then kept. Opening that
// model later reuses the browser's copy of the same file.
const catalogues = new Map<Sex, Promise<Atlas>>();
function catalogue(sex: Sex): Promise<Atlas> {
  let loading = catalogues.get(sex);
  if (!loading) {
    loading = fetch(edition(sex).manifest).then((response) => {
      if (!response.ok) throw new Error('Catalogue unavailable');
      return response.json();
    }).then((data) => prepareAtlas(data as Atlas));
    loading.catch(() => catalogues.delete(sex));
    catalogues.set(sex, loading);
  }
  return loading;
}

/** Look for a missed query in the given full models, in order. Null skips the search. */
export function useElsewhere(query: string | null, models: string, terms?: Catalog['terms']): ElsewhereState | null {
  const [found, setFound] = useState<{ request: string; state: ElsewhereState } | null>(null);
  const request = query === null ? null : models + ':' + query;
  useEffect(() => {
    if (query === null || request === null) return;
    let active = true;
    // Wait for a pause, so that typing never starts the download by itself.
    const timer = setTimeout(async () => {
      let state: ElsewhereState = { status: 'absent' };
      try {
        for (const sex of models.split(',') as Sex[]) {
          const atlas = await catalogue(sex);
          if (!active) return;
          const concept = searchAtlas(atlas, query, 'en', 1, terms)[0];
          const key = concept && selectionKey(atlas, concept);
          if (concept && key) {
            state = { status: 'found', sex, key, concept, system: atlas.parts.find((p) => p.id === concept.elements[0])?.system };
            break;
          }
        }
      } catch {
        state = { status: 'unknown' };
      }
      if (active) setFound({ request, state });
    }, 250);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [query, models, request, terms]);
  if (request === null) return null;
  return found?.request === request ? found.state : { status: 'checking' };
}
