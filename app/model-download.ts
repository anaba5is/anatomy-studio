import type { Atlas, ModelChunk, SceneState } from './anatomy';

export function neededChunks(atlas: Atlas, state: SceneState): Set<number> {
  const selected = new Set(state.selected);
  const scope = state.only ? new Set(state.only) : null;
  const visible = new Set(state.visible);
  const hidden = new Set(state.hidden);
  const needed = new Set<number>();
  for (const { id, chunk, system } of atlas.parts) {
    const picked = selected.has(id);
    if (state.isolate ? !picked : hidden.has(id) || !(scope ? scope.has(id) : picked || visible.has(system))) continue;
    needed.add(chunk);
  }
  return needed;
}

/** Each worker takes the next unrequested chunk. A shared link or search
 * can change the view mid-download, without restarting in-flight requests.
 * Without a view, files follow manifest order. */
export function createChunkQueue(atlas: Atlas) {
  const pending = atlas.chunks.map((_, i) => i);
  const firstView = atlas.chunks.findIndex(chunk => chunk.firstView);
  let waitingForFirstView = false;
  let previous: SceneState | undefined;
  return (state?: SceneState, deferHidden = false, loaded?: ReadonlySet<number>) => {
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
      const needed = neededChunks(atlas, state);
      const index = pending.findIndex((chunk) => needed.has(chunk));
      if (index === -1) return;
      return pending.splice(index, 1)[0];
    }
    return pending.shift();
  };
}

// Bring the current selection or region forward, then the visible skeleton
// so there is a recognizable body to explore. The skull hides the brain, so
// it follows the rest.
function prioritizeExplore(pending: number[], atlas: Atlas, state: SceneState) {
  const selected = new Set(state.selected);
  const scope = state.only ? new Set(state.only) : null;
  const visible = new Set(state.visible);
  const hidden = new Set(state.hidden);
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
    priority[b].bones - priority[a].bones ||
    priority[b].visible - priority[a].visible ||
    priority[a].enclosed - priority[b].enclosed ||
    a - b,
  );
}

/** Byte planes group similar high bytes for gzip. The trailer describes
 * [byte offset, word count, delta stride] ranges in the original buffer.
 * Read it from the file itself because Explore can omit duplicate parts. */
export const PACKED_TAG = 0x315341;
export function unpackGeometry(payload: ArrayBuffer, bytes: number) {
  const ranges = new Uint32Array(payload, bytes);
  if (ranges[0] !== PACKED_TAG || ranges.length % 3 !== 1) throw new Error('Invalid anatomy pack');
  const source = new Uint8Array(payload, 0, bytes);
  // Normals, gaps and padding are already at the original byte offsets.
  const result = payload.slice(0, bytes);
  for (let r = 1; r < ranges.length; r += 3) {
    const offset = ranges[r], count = ranges[r + 1], stride = ranges[r + 2];
    if (stride !== 0 && stride !== 1 && stride !== 3) throw new Error('Invalid anatomy stride');
    const words = new Uint32Array(result, offset, count);
    for (let i = 0; i < count; i++) {
      const j = offset + i;
      const code = source[j] | (source[j + count] << 8) | (source[j + 2 * count] << 16) | (source[j + 3 * count] << 24);
      if (!stride) words[i] = code;
      else {
        const delta = (code >>> 1) ^ -(code & 1);
        words[i] = delta + (i < stride ? 0 : words[i - stride]);
      }
    }
  }
  return result;
}

type UnpackJob = { resolve: (buffer: ArrayBuffer) => void; reject: (error: Error) => void };
const unpackPool: Worker[] = [];
const unpackJobs = new Map<number, UnpackJob>();
let unpackJobId = 0;
let unpackNextWorker = 0;
let unpackWorkerDisabled = false;

function getUnpackWorker(): Worker | null {
  if (unpackWorkerDisabled || typeof Worker === 'undefined' || (typeof location !== 'undefined' && location.protocol === 'file:')) {
    return null;
  }
  if (unpackPool.length < 2) {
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
      return null;
    }
  }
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
    const buffer = await decodeModelResponse(response, bytes, compressed);
    // An abort can happen during decompression, after fetch has resolved.
    signal.throwIfAborted();
    return buffer;
  }
  if (chunk.packed && typeof DecompressionStream !== 'undefined') {
    try {
      // The pack name includes its content digest, so a cached copy is safe.
      const payload = await read(chunk.packed.url, true, 'force-cache', chunk.packed.bytes);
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
