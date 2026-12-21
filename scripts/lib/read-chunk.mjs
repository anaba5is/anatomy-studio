import { existsSync, readFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gunzipSync } from 'node:zlib';

function resolveDir(dir) {
  return dir instanceof URL ? fileURLToPath(dir) : String(dir);
}

/**
 * Read an uncompressed geometry buffer from `dir`.
 * Transparently gunzips `<name>.bin.gz` when the raw `<name>.bin` is not stored.
 */
export function readChunk(dir, urlOrName) {
  const base = resolveDir(dir);
  const name = basename(urlOrName);
  const direct = join(base, name);
  if (existsSync(direct)) {
    const raw = readFileSync(direct);
    return name.endsWith('.gz') ? gunzipSync(raw) : raw;
  }
  const gz = direct.endsWith('.gz') ? direct : direct + '.gz';
  return gunzipSync(readFileSync(gz));
}

/**
 * Read the raw compressed `.gz` bytes for a chunk from `dir`.
 */
export function readChunkGzip(dir, urlOrName) {
  const base = resolveDir(dir);
  const name = basename(urlOrName);
  const gz = name.endsWith('.gz') ? name : name + '.gz';
  return readFileSync(join(base, gz));
}
