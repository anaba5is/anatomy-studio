import type { Atlas, ModelChunk, SceneState } from './anatomy';

/** Each worker takes the next unrequested chunk. A shared link or search
 * can change the view mid-download, without restarting in-flight requests.
 * Study and comparison views omit the Explore state for manifest order. */
export function createChunkQueue(atlas: Atlas) {
  const pending = atlas.chunks.map((_, i) => i);
  let previous: SceneState | undefined;
  return (state?: SceneState) => {
    if (!pending.length) return;
    if (state !== previous) {
      if (state) prioritizeExplore(pending, atlas, state);
      else pending.sort((a, b) => a - b);
      previous = state;
    }
    return pending.shift();
  };
}

// Bring the current selection or region forward, then the visible skeleton
// so there is a recognizable body to explore.
function prioritizeExplore(pending: number[], atlas: Atlas, state: SceneState) {
  const selected = new Set(state.selected);
  const scope = state.only ? new Set(state.only) : null;
  const visible = new Set(state.visible);
  const hidden = new Set(state.hidden);
  const priority = atlas.chunks.map(() => ({ selected: 0, scoped: 0, bones: 0, visible: 0 }));
  for (const { id, chunk, system } of atlas.parts) {
    const picked = selected.has(id);
    if (state.isolate ? !picked : hidden.has(id) || !(scope ? scope.has(id) : picked || visible.has(system))) continue;
    const rank = priority[chunk];
    if (picked) rank.selected++;
    if (scope) rank.scoped++;
    if (system === 'skeletal') rank.bones++;
    rank.visible = 1;
  }
  pending.sort((a, b) =>
    priority[b].selected - priority[a].selected ||
    priority[b].scoped - priority[a].scoped ||
    priority[b].bones - priority[a].bones ||
    priority[b].visible - priority[a].visible ||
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
    const { gunzipSync } = await import('three/examples/jsm/libs/fflate.module.js');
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
      return unpackGeometry(payload, chunk.bytes);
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
