// Apply once to the full atlas after geometry registration, before packing.
// The exported HRA brain and the two round ligaments face opposite sides to
// their labels. Reassign *only* their geometry pointers. Concept and part IDs,
// names, group membership, vertices, and existing shared URLs stay intact.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';

import { readChunk } from './lib/read-chunk.mjs';

const file = new URL('../public/models/atlas-female.json', import.meta.url);
const atlas = JSON.parse(readFileSync(file));
const parts = new Map(atlas.parts.map(p => [p.id, p]));
const brain = new Map(atlas.parts.filter(p => p.system === 'brain').map(p => [p.name, p]));
const pairs = [];
for (const [name, left] of brain) {
  if (!name.endsWith(' (left)')) continue;
  const right = brain.get(name.replace(' (left)', ' (right)'));
  assert.ok(right, 'Missing homolog for ' + name);
  pairs.push([left, right]);
}
assert.equal(pairs.length, 141);
assert.equal(brain.size, pairs.length * 2 + 1); // Unpaired optic chiasm.
pairs.push([parts.get('HRAF0418'), parts.get('HRAF0417')]);
assert.equal(new Set(pairs.flat()).size, 284);
const center = p => (p.bounds[0][0] + p.bounds[1][0]) / 2;
const fields = ['chunk', 'positions', 'normals', 'indices', 'vertexCount', 'indexCount', 'bounds'];
for (const [left, right] of pairs) {
  assert.ok(center(left) < center(right), left.id + ' already corrected or source has changed');
  assert.match(left.name, /\bleft\b/i);
  assert.match(right.name, /\bright\b/i);
  for (const key of fields) [left[key], right[key]] = [right[key], left[key]];
  left.sourceMeshId = right.id;
  right.sourceMeshId = left.id;
}
// Rebuild bounds of older simplified meshes from their actual vertices.
// Selection, camera framing and the geometry packer use these before loading.
for (const [i, chunk] of atlas.chunks.entries()) {
  const bytes = readChunk(new URL('.', file), chunk.url);
  for (const p of atlas.parts.filter(part => part.chunk === i)) {
    const v = new Float32Array(bytes.buffer, bytes.byteOffset + p.positions, p.vertexCount * 3);
    const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
    for (let j = 0; j < v.length; j++) {
      lo[j % 3] = Math.min(lo[j % 3], v[j]);
      hi[j % 3] = Math.max(hi[j % 3], v[j]);
    }
    const old = p.bounds.flat();
    if ([...lo, ...hi].some((n, j) => Math.abs(n - old[j]) > 0.000002))
      p.bounds = [lo, hi].map(a => a.map(n => Number(n.toFixed(8))));
  }
}
writeFileSync(file, JSON.stringify(atlas));
console.log('Corrected', pairs.length, 'bilateral female geometry assignments.');
