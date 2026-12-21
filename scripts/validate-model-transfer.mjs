import { readFileSync } from 'node:fs';
import { readChunk } from './lib/read-chunk.mjs';
import { pectoralContacts } from '../app/pectoral-contact.ts';
import assert from 'node:assert/strict';
import { gzipSync } from 'node:zlib';
import { BufferAttribute, BufferGeometry, DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { loadModelChunk, PACKED_TAG } from '../app/model-download.ts';
import { batchGeometry } from '../app/scene-batch.ts';

// Three source words 10, 13, 11. Their signed differences 10, 3, -2
// become unsigned codes 20, 6, 3 in the first plane. Other planes are zero.
const raw = new Uint32Array([10, 13, 11]);
const wire = new Uint32Array([0, 0, 0, PACKED_TAG, 0, 3, 1]);
new Uint8Array(wire.buffer).set([20, 6, 3]);
const packed = gzipSync(wire);
const chunk = {
  url: '/models/body.bin', bytes: raw.byteLength, gzip: '/models/body.bin.gz',
  packed: { url: '/models/body.a123.bin.gz', bytes: wire.byteLength, gzipBytes: packed.length },
};
for (const [responses, count] of [
  [[new Response(packed)], 1],
  [[new Response(wire, { headers: { 'Content-Encoding': 'gzip' } })], 1],
  [[new Response(null, { status: 404 }), new Response(gzipSync(raw))], 2],
  [[new Response(new Uint8Array(wire.byteLength)), new Response(gzipSync(raw))], 2],
  [[new Response(packed.subarray(0, 10)), new Response(null, { status: 404 }), new Response(raw)], 3],
]) {
  const requests = [];
  const result = await loadModelChunk(chunk, new AbortController().signal, (url) => {
    requests.push(url);
    return responses.shift();
  });
  assert.deepEqual(new Uint32Array(result), raw);
  assert.deepEqual(requests, ['models/body.a123.bin.gz', 'models/body.bin.gz', 'models/body.bin'].slice(0, count));
}
const abort = new AbortController();
let attempts = 0;
await assert.rejects(loadModelChunk(chunk, abort.signal, () => {
  attempts++;
  abort.abort();
  return new Response(packed);
}), { name: 'AbortError' });
assert.equal(attempts, 1);

// Compare shader attributes and triangle offsets to Three's general merger,
// including a single part, nonsequential IDs, and the 16-bit index boundary.
for (const sizes of [[6], [6, 12, 27], [65532, 3], [65533, 3]]) {
  const ids = sizes.map((_, i) => 7 - i * 2);
  const sources = [];
  const legacy = sizes.map((n, i) => {
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(n * 3).fill(i + .5), 3));
    g.setAttribute('normal', new BufferAttribute(new Int16Array(n * 3).fill(-i - 1), 3, true));
    g.setIndex(new BufferAttribute(new Uint32Array([n - 1, 0, 1]), 1));
    sources[ids[i]] = g;
    const original = g.clone();
    original.setAttribute('partIndex', new BufferAttribute(new Float32Array(n).fill(ids[i]), 1));
    return original;
  });
  const expected = mergeGeometries(legacy, false);
  const actual = batchGeometry(ids, sources);
  assert.deepEqual([...actual.index.array], [...expected.index.array]);
  for (const attr of ['normal', 'position', 'partIndex']) {
    assert.deepEqual(actual.attributes[attr].array, expected.attributes[attr].array);
    assert.equal(actual.attributes[attr].normalized, expected.attributes[attr].normalized);
  }
}
console.log('Packed models, gzip and raw recovery, cancellation and typed geometry batches passed.');

// A gzip-only deployment must also work on browsers without native streams.
const nativeDecoder = globalThis.DecompressionStream;
try {
  globalThis.DecompressionStream = undefined;
  const result = await loadModelChunk(chunk, new AbortController().signal, (path) => {
    assert.equal(path, 'models/body.bin.gz');
    return new Response(gzipSync(raw));
  });
  assert.deepEqual(new Uint32Array(result), raw);
} finally {
  globalThis.DecompressionStream = nativeDecoder;
}

// Project through the two small overlap regions. A pectoral hit here used to
// light up the whole chest when the pointer was over the abdominal wall.
const models = new URL('../public/models/', import.meta.url);
const male = JSON.parse(readFileSync(new URL('atlas.json', models)));
for (const suffix of ['', 'M']) {
  const ids = ['FJ1452' + suffix, 'FJ1446' + suffix];
  const sources = ids.map(id => {
    const p = male.parts.find(part => part.id === id);
    const bytes = readChunk(models, male.chunks[p.chunk].url);
    const g = new BufferGeometry();
    const view = (ArrayType, offset, count) => new ArrayType(bytes.buffer, bytes.byteOffset + offset, count);
    g.setAttribute('position', new BufferAttribute(view(Float32Array, p.positions, p.vertexCount * 3), 3));
    g.setAttribute('normal', new BufferAttribute(view(Int16Array, p.normals, p.vertexCount * 3), 3, true));
    g.setIndex(new BufferAttribute(view(Uint32Array, p.indices, p.indexCount), 1));
    return g;
  });
  const batch = batchGeometry([0, 1], sources);
  const original = batch.attributes.position.array.slice();
  const normals = batch.attributes.normal.array.slice();
  const transforms = new Float32Array([0, 0, 0, 1, 0, 0, 0, 1]);
  const contact = pectoralContacts(new Map(ids.map((id, i) => [id, i])), transforms);
  contact.register([0, 1], batch, sources);
  contact.sync(true);
  const [wall, chest] = sources.map(g => new Mesh(g, new MeshBasicMaterial({side: DoubleSide})));
  const ray = new Raycaster(new Vector3(), new Vector3(0, 0, -1));
  for (let x = 75; x <= 82; x++) {
    for (let y = 1196; y <= 1216; y++) {
      ray.ray.origin.set((suffix ? x : -x) / 1000, y / 1000, 1);
      const surface = ray.intersectObject(wall, false)[0];
      const under = ray.intersectObject(chest, false)[0];
      assert(surface && (!under || surface.distance < under.distance), ids[1] + ' exposed at ' + x + ',' + y);
    }
  }
  assert.deepEqual(batch.attributes.position.array.subarray(wall.geometry.attributes.position.array.length), chest.geometry.attributes.position.array);
  transforms[4] = 0.1;
  contact.sync(true);
  assert.deepEqual(batch.attributes.position.array, original);
  assert.deepEqual(batch.attributes.normal.array, normals);
}
console.log('Bilateral chest and oblique hover boundaries and original dissection surfaces verified.');
