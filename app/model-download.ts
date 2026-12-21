import type { Atlas, SceneState } from './anatomy';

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

/** Static hosts may serve .gz as a compressed response or as a gzip file.
 * Fetch already decodes Content-Encoding; inspect the payload to avoid decoding twice.
 */
export async function decodeModelResponse(response:Response,expectedBytes:number,compressed:boolean):Promise<ArrayBuffer>{
 if(!response.ok)throw new Error('An anatomy file could not be loaded.');
 const payload=await response.arrayBuffer(),signature=new Uint8Array(payload,0,Math.min(2,payload.byteLength));
 const gzip=compressed&&signature[0]===0x1f&&signature[1]===0x8b;
 const buffer=gzip?await new Response(new Blob([payload]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer():payload;
 if(buffer.byteLength!==expectedBytes)throw new Error('An anatomy file was incomplete. Please reload the viewer.');
 return buffer;
}

/** Try the smaller payload first. A missing, stale or corrupt gzip file
 * should not strand the whole atlas when its raw counterpart is available. */
export async function loadModelChunk(
  chunk: { url: string; gzip?: string; bytes: number },
  signal: AbortSignal,
  request: typeof fetch = fetch,
): Promise<ArrayBuffer> {
  async function read(path: string, compressed: boolean, cache: RequestCache) {
    signal.throwIfAborted();
    const response = await request(path.replace(/^\/+/, ''), { signal, cache });
    const buffer = await decodeModelResponse(response, chunk.bytes, compressed);
    // An abort can happen during decompression, after fetch has resolved.
    signal.throwIfAborted();
    return buffer;
  }
  if (chunk.gzip && typeof DecompressionStream !== 'undefined') {
    try {
      return await read(chunk.gzip, true, 'no-cache');
    } catch {
      signal.throwIfAborted();
      return read(chunk.url, false, 'reload');
    }
  }
  return read(chunk.url, false, 'no-cache');
}
