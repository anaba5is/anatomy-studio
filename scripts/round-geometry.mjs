// Round the shipped meshes so they compress better. Run after the exact
// build checks and before the shipped-model validators. Source assets and
// the on-demand high-detail meshes keep full precision.
import assert from 'node:assert/strict';
import { readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { readChunk } from './lib/read-chunk.mjs';
import { newlyCrossingVertices } from './lib/preserve-mesh-clearance.mjs';

const GRID = 2 ** 16; // Steps per meter
const NORMAL_STEP = 64; // Of 32767
const NORMAL_MAX = 511 * NORMAL_STEP;

const dir = realpathSync(process.argv[2] ?? new URL('../dist/models/', import.meta.url));
assert.notEqual(dir, realpathSync(new URL('../public/models/', import.meta.url)));
const file = (url) => join(dir, basename(url));

function measure(positions) {
  const low = [Infinity, Infinity, Infinity], high = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i++) {
    low[i % 3] = Math.min(low[i % 3], positions[i]);
    high[i % 3] = Math.max(high[i % 3], positions[i]);
  }
  return [low, high];
}
function normal(v, a, b, c) {
  const x = v[b] - v[a], y = v[b + 1] - v[a + 1], z = v[b + 2] - v[a + 2];
  const u = v[c] - v[a], w = v[c + 1] - v[a + 1], t = v[c + 2] - v[a + 2];
  return [y * t - z * w, z * u - x * t, x * w - y * u];
}
// Twice the smallest area that the validators accept, in square meters.
const FLAT = 2e-13;

/** Restore exact source coordinates whenever rounding damages a surface. */
function round(positions, indices, checkCrossings = false) {
  const rounded = positions.map((v) => Math.round(v * GRID) / GRID);
  let kept = 0, changed = true;
  function restore(a) {
    if ([0, 1, 2].every(k => rounded[a + k] === positions[a + k])) return;
    for (let k = 0; k < 3; k++) rounded[a + k] = positions[a + k];
    kept++;
    changed = true;
  }
  while (changed) {
    changed = false;
    for (let i = 0; i < indices.length; i += 3) {
      const face = [indices[i] * 3, indices[i + 1] * 3, indices[i + 2] * 3];
      const old = normal(positions, ...face), now = normal(rounded, ...face);
      if (Math.hypot(...old) <= FLAT) continue;
      if (Math.hypot(...now) > FLAT && old[0] * now[0] + old[1] * now[1] + old[2] * now[2] > 0) continue;
      for (const a of face) restore(a);
    }
    if (checkCrossings && !changed) {
      for (const id of newlyCrossingVertices(positions, rounded, indices)) restore(id * 3);
    }
  }
  return { rounded, kept };
}
const near = (a, b) => a.flat().every((v, i) => Math.abs(v - b.flat()[i]) < 2e-6);

let moved = 0, turned = 0, points = 0, exactPoints = 0;
for (const name of ['atlas', 'atlas-female', 'study-male', 'study-female', 'bonehub']) {
  const manifest = file(name + '.json');
  const atlas = JSON.parse(readFileSync(manifest));
  let before = 0, after = 0;
  for (const [index, chunk] of atlas.chunks.entries()) {
    // A copy starts at offset zero, so the typed arrays below stay aligned.
    const raw = new Uint8Array(readChunk(dir, chunk.gzip));
    assert.equal(raw.length, chunk.bytes);
    for (const part of atlas.parts) {
      if (part.chunk !== index) continue;
      const positions = new Float32Array(raw.buffer, part.positions, part.vertexCount * 3);
      // Some manifests hold bounds from a later fit. Leave those alone.
      const exact = near(measure(positions), part.bounds);
      // Keep the study packs consistent with the full model at thin
      // orbital surfaces, reconstructed canals, sockets and gum margins.
      const delicate = (name === 'atlas-female' || name === 'study-female') && (
        part.id.startsWith('BH:SKULL_') || /^HRAF(006[6-9]|038[2-9]|039[0-3]|045[67])$/.test(part.id)
      );
      const { rounded, kept } = round(positions, new Uint32Array(raw.buffer, part.indices, part.indexCount), delicate);
      for (let i = 0; i < positions.length; i++) moved = Math.max(moved, Math.abs(rounded[i] - positions[i]));
      positions.set(rounded);
      points += part.vertexCount;
      exactPoints += kept;
      if (exact) part.bounds = measure(positions);
      const normals = new Int16Array(raw.buffer, part.normals, part.vertexCount * 3);
      for (let i = 0; i < normals.length; i += 3) {
        const old = normals.slice(i, i + 3);
        for (let k = 0; k < 3; k++)
          normals[i + k] = Math.max(-NORMAL_MAX, Math.min(NORMAL_MAX, Math.round(old[k] / NORMAL_STEP) * NORMAL_STEP));
        const [a, b, c] = old, [x, y, z] = normals.subarray(i, i + 3);
        const cross = Math.hypot(b * z - c * y, c * x - a * z, a * y - b * x);
        turned = Math.max(turned, Math.atan2(cross, a * x + b * y + c * z));
      }
    }
    const compressed = gzipSync(raw, { level: 9 });
    before += chunk.gzipBytes;
    after += compressed.length;
    chunk.gzipBytes = compressed.length;
    writeFileSync(file(chunk.gzip), compressed);
  }
  writeFileSync(manifest, JSON.stringify(atlas));
  console.log(name, before, '→', after, 'bytes');
}
const degrees = (turned * 180) / Math.PI;
assert.ok(moved <= 0.5 / GRID + 1e-9, `Position moved ${moved} m`);
assert.ok(degrees < 0.2, `Normal turned ${degrees} degrees`);
console.log(`Kept ${exactPoints} of ${points} points exact so that small faces survive.`);
console.log(`Rounded positions by at most ${(moved * 1000).toFixed(4)} mm and normals by ${degrees.toFixed(3)} degrees.`);
