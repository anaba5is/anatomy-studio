import type { Atlas, ModelChunk, SceneState } from './anatomy';
import type { Start } from './model-start.ts';
import { GRID, unpackGeometry } from './model-unpack.ts';

/** Whether this view is the body seen from outside, so that the outside files
 * are enough. Hiding a part, taking off a layer or cutting shows what is under. */
function seenFromOutside(atlas: Atlas, state: SceneState): boolean {
  if (!atlas.outsideSystems || state.only || state.isolate || state.ghost || state.hideHints || state.clip ||
    state.explode || state.dissection || (state.offsets && Object.keys(state.offsets).length)) return false;
  const layers = (systems: readonly string[]) => new Set(systems.filter((id) => id !== 'integumentary'));
  const shown = layers(state.visible), expected = layers(atlas.outsideSystems);
  if (shown.size !== expected.size || [...expected].some((id) => !shown.has(id))) return false;
  const hidden = new Set(state.hidden);
  return !hidden.size || !atlas.parts.some(({ id, chunk }) => hidden.has(id) && atlas.chunks[chunk].outside);
}

/** The files this view needs. With `outsideOnly`, the whole body needs only what
 * shows from the outside, and the selection. */
export function neededChunks(atlas: Atlas, state: SceneState, outsideOnly = false): Set<number> {
  const selected = new Set(state.selected);
  const scope = state.only ? new Set(state.only) : null;
  const visible = new Set(state.visible);
  const hidden = new Set(state.hidden);
  const outside = outsideOnly && seenFromOutside(atlas, state);
  const needed = new Set<number>();
  for (const { id, chunk, system } of atlas.parts) {
    const picked = selected.has(id);
    if (state.isolate ? !picked : hidden.has(id) || !(scope ? scope.has(id) : picked || visible.has(system))) continue;
    if (outside && !picked && !atlas.chunks[chunk].outside) continue;
    needed.add(chunk);
  }
  return needed;
}

/** What to fetch quietly once the view is ready. A slow visit goes on to the
 * whole view. One that saves data stops, except that the list of structures near
 * a selection measures hidden parts too. It gets their sampled points. */
export function quietChunks(atlas: Atlas, state: SceneState, start: Start): Set<number> {
  if (start !== 'saving') return neededChunks(atlas, state);
  const quiet = neededChunks(atlas, state, true);
  const samples = atlas.chunks.findIndex((chunk) => chunk.samples);
  if (samples !== -1 && state.selected.length && seenFromOutside(atlas, state)) quiet.add(samples);
  return quiet;
}

/** The points in a samples file, by part ID. */
export function readSamples(buffer: ArrayBuffer): Map<string, Float32Array> {
  const parts = JSON.parse(new TextDecoder().decode(buffer)) as Record<string, number[]>;
  return new Map(Object.entries(parts).map(([id, points]) => [id, Float32Array.from(points, (n) => n / GRID)]));
}

/** Each worker takes the next unrequested chunk. A shared link or search
 * can change the view mid-download, without restarting in-flight requests.
 * Without a view, files follow manifest order. `needed` replaces the files that
 * the view would ask for. `putBack` returns a file that did not arrive. */
export function createChunkQueue(atlas: Atlas) {
  const pending = atlas.chunks.map((_, i) => i);
  const drawn = (chunk: number) => !atlas.chunks[chunk].samples;
  const firstView = atlas.chunks.findIndex(chunk => chunk.firstView);
  let waitingForFirstView = false;
  let previous: SceneState | undefined;
  function take(state?: SceneState, deferHidden = false, loaded?: ReadonlySet<number>, needed?: ReadonlySet<number>) {
    if (!pending.length) return;
    if (loaded && deferHidden && firstView !== -1 && state &&
      state.visible.includes('skeletal') && !state.only && !state.focus && !state.isolate && !state.selected.length) {
      const index = pending.indexOf(firstView);
      if (loaded.size === 0 && index !== -1 && !waitingForFirstView) {
        waitingForFirstView = true;
        return pending.splice(index, 1)[0];
      }
      // Let the initial skeleton use the connection until it can be drawn.
      // A targeted view can still start fetching its geometry immediately.
      if (waitingForFirstView && !loaded.has(firstView)) return;
    }
    if (state !== previous) {
      if (state) prioritizeExplore(pending, atlas, state);
      else pending.sort((a, b) => a - b);
      previous = state;
    }
    if (state && deferHidden) {
      const wanted = needed ?? neededChunks(atlas, state);
      const index = pending.findIndex((chunk) => wanted.has(chunk));
      if (index === -1) return;
      return pending.splice(index, 1)[0];
    }
    const index = pending.findIndex(drawn);
    return index === -1 ? undefined : pending.splice(index, 1)[0];
  }
  return Object.assign(take, {
    putBack(chunk: number) {
      pending.push(chunk);
      previous = undefined;
    },
  });
}

// Bring the current selection or region forward. For the whole body, fetch what
// shows from the outside before what it hides, so the body looks complete early.
// Otherwise start with the visible skeleton. The brain follows its skull.
function prioritizeExplore(pending: number[], atlas: Atlas, state: SceneState) {
  const selected = new Set(state.selected);
  const scope = state.only ? new Set(state.only) : null;
  const visible = new Set(state.visible);
  const hidden = new Set(state.hidden);
  // Taking the muscles off puts other parts on the surface.
  const outside = !scope && !state.isolate && visible.has('muscular');
  const worth = atlas.chunks.map(({ cover = 0, mesh, gzipBytes, bytes }) => (outside ? cover / (mesh?.gzipBytes ?? gzipBytes ?? bytes) : 0));
  const priority = atlas.chunks.map(() => ({ selected: 0, scoped: 0, bones: 0, visible: 0, enclosed: 0 }));
  for (const { id, chunk, system } of atlas.parts) {
    const picked = selected.has(id);
    if (state.isolate ? !picked : hidden.has(id) || !(scope ? scope.has(id) : picked || visible.has(system))) continue;
    const rank = priority[chunk];
    if (picked) rank.selected++;
    if (scope) rank.scoped++;
    if (system === 'skeletal') rank.bones++;
    rank.visible = 1;
    if (system === 'brain') rank.enclosed++;
  }
  pending.sort((a, b) =>
    priority[b].selected - priority[a].selected ||
    priority[b].scoped - priority[a].scoped ||
    priority[b].visible - priority[a].visible ||
    worth[b] - worth[a] ||
    priority[b].bones - priority[a].bones ||
    priority[a].enclosed - priority[b].enclosed ||
    a - b,
  );
}

type UnpackJob = { resolve: (buffer: ArrayBuffer) => void; reject: (error: Error) => void };
const unpackPool: Worker[] = [];
const unpackJobs = new Map<number, UnpackJob>();
let unpackJobId = 0;
let unpackNextWorker = 0;
let unpackWorkerDisabled = false;

function maxUnpackWorkers(): number {
  const cores = typeof navigator !== 'undefined' ? navigator.hardwareConcurrency || 4 : 4;
  return Math.min(4, Math.max(2, cores - 1));
}

function ensureUnpackWorker(): void {
  if (unpackWorkerDisabled || typeof Worker === 'undefined' || (typeof location !== 'undefined' && location.protocol === 'file:')) {
    return;
  }
  const limit = unpackNextWorker ? maxUnpackWorkers() : 1;
  if (unpackPool.length < limit) {
    try {
      const worker = new Worker(new URL('./geometry-worker.ts', import.meta.url), { type: 'module' });
      worker.onmessage = (event: MessageEvent<{ id: number; buffer?: ArrayBuffer; error?: string }>) => {
        const job = unpackJobs.get(event.data.id);
        if (!job) return;
        unpackJobs.delete(event.data.id);
        if (event.data.buffer) job.resolve(event.data.buffer);
        else job.reject(new Error(event.data.error ?? 'Invalid anatomy pack'));
      };
      worker.onerror = () => {
        unpackWorkerDisabled = true;
        for (const [id, job] of unpackJobs) {
          unpackJobs.delete(id);
          job.reject(new Error('Geometry worker unavailable'));
        }
        for (const w of unpackPool.splice(0)) w.terminate();
      };
      unpackPool.push(worker);
    } catch {
      unpackWorkerDisabled = true;
    }
  }
}

function getUnpackWorker(): Worker | null {
  ensureUnpackWorker();
  if (!unpackPool.length || unpackWorkerDisabled) return null;
  const worker = unpackPool[unpackNextWorker % unpackPool.length];
  unpackNextWorker++;
  return worker;
}

function unpackGeometryAsync(payload: ArrayBuffer, bytes: number, signal: AbortSignal): Promise<ArrayBuffer> {
  const worker = getUnpackWorker();
  if (!worker) return Promise.resolve(unpackGeometry(payload, bytes));
  return new Promise<ArrayBuffer>((resolve, reject) => {
    if (signal.aborted) {
      reject(signal.reason ?? new DOMException('Aborted', 'AbortError'));
      return;
    }
    const id = ++unpackJobId;
    const onAbort = () => {
      unpackJobs.delete(id);
      reject(signal.reason ?? new DOMException('Aborted', 'AbortError'));
    };
    signal.addEventListener('abort', onAbort, { once: true });
    unpackJobs.set(id, {
      resolve: (buffer) => {
        signal.removeEventListener('abort', onAbort);
        resolve(buffer);
      },
      reject: (error) => {
        signal.removeEventListener('abort', onAbort);
        reject(error);
      },
    });
    worker.postMessage({ id, payload, bytes }, [payload]);
  });
}

/** Static hosts may serve .gz as a compressed response or as a gzip file.
 * Fetch already decodes Content-Encoding; inspect the payload to avoid decoding twice.
 */
export async function decodeModelResponse(response: Response, expectedBytes: number, compressed: boolean): Promise<ArrayBuffer> {
  if (!response.ok) throw new Error('An anatomy file could not be loaded.');
  const payload = await response.arrayBuffer();
  const signature = new Uint8Array(payload, 0, Math.min(2, payload.byteLength));
  const gzip = compressed && signature[0] === 0x1f && signature[1] === 0x8b;
  let buffer = payload;
  if (gzip && typeof DecompressionStream === 'undefined') {
    // The source and production bundles both omit raw .bin files.
    const { gunzipSync } = await import('fflate');
    buffer = gunzipSync(new Uint8Array(payload)).slice().buffer;
  } else if (gzip) {
    const stream = new ReadableStream<Uint8Array<ArrayBuffer>>({
      start(controller) {
        controller.enqueue(new Uint8Array(payload));
        controller.close();
      },
    });
    buffer = await new Response(stream.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  }
  if (buffer.byteLength !== expectedBytes) throw new Error('An anatomy file was incomplete. Please reload the viewer.');
  return buffer;
}

/** Repeat a download that failed, for example during a release. Later attempts
 * skip the browser cache, which may have kept the "not found" answer. */
export async function retryDownload<T>(
  load: (request: typeof fetch) => Promise<T>,
  signal: AbortSignal,
  waits = [800, 2000, 4000],
): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await load(attempt ? (url, init) => fetch(url, { ...init, cache: 'reload' }) : fetch);
    } catch (error) {
      if (signal.aborted || attempt === waits.length) throw error;
      await new Promise<void>((resolve, reject) => {
        const onAbort = () => {
          clearTimeout(timer);
          reject(signal.reason ?? new DOMException('Aborted', 'AbortError'));
        };
        const timer = setTimeout(() => {
          signal.removeEventListener('abort', onAbort);
          resolve();
        }, waits[attempt]);
        signal.addEventListener('abort', onAbort, { once: true });
      });
      signal.throwIfAborted();
    }
  }
}

/** Try the smaller payload first. A missing, stale or corrupt gzip file
 * should not strand the whole atlas when its raw counterpart is available. */
export async function loadModelChunk(
  chunk: ModelChunk,
  signal: AbortSignal,
  request: typeof fetch = fetch,
): Promise<ArrayBuffer> {
  async function read(path: string, compressed: boolean, cache: RequestCache, bytes = chunk.bytes) {
    signal.throwIfAborted();
    const response = await request(path.replace(/^\/+/, ''), { signal, cache });
    // Overlap decoder startup with the confirmed first-view transfer.
    if (response.ok && chunk.firstView && path === mesh?.url && !signal.aborted) ensureUnpackWorker();
    const buffer = await decodeModelResponse(response, bytes, compressed);
    // An abort can happen during decompression, after fetch has resolved.
    signal.throwIfAborted();
    return buffer;
  }
  // Older viewers and manifests know other packs. Both sides then use gzip.
  const { mesh } = chunk;
  if (mesh && typeof DecompressionStream !== 'undefined') {
    try {
      // The pack name includes its content digest, so a cached copy is safe.
      const payload = await read(mesh.url, true, 'force-cache', mesh.bytes);
      return await unpackGeometryAsync(payload, chunk.bytes, signal);
    } catch {
      signal.throwIfAborted();
      // A mixed-version deploy or unsupported pack can still use ordinary gzip.
    }
  }
  if (chunk.gzip) {
    try {
      return await read(chunk.gzip, true, 'no-cache');
    } catch {
      signal.throwIfAborted();
      return read(chunk.url, false, 'reload');
    }
  }
  return read(chunk.url, false, 'no-cache');
}
