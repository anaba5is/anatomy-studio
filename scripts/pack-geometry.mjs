// Run after correcting meshes and generating study packs. Never touch the
// source assets; keep the stable gzip URLs for cached manifests, recovery
// and post-build validators. Only the raw copies are redundant.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, realpathSync, unlinkSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { loadModelChunk, PACKED_TAG } from '../app/model-download.ts';
import { readChunk } from './lib/read-chunk.mjs';

const dir = realpathSync(process.argv[2] ?? new URL('../dist/models/', import.meta.url));
assert.notEqual(dir, realpathSync(new URL('../public/models/', import.meta.url)));
const file = (url) => join(dir, basename(url));

// Use the original meshes for the first interactive frame. The skull, axial
// skeleton and major limb bones give a recognizable view as other layers load.
const firstBones = /\b(?:frontal bone|parietal bone|occipital bone|cranium and maxilla|mandible|clavicle|sternum|manubrium|sacrum|hip bone|ilium compact bone|femur|tibia|humerus|radius|ulna|calcaneus)\b|^(?:(?:left|right) )?(?:\w+ )?rib\b|^(?:\w+ )?(?:cervical|thoracic|lumbar) vertebra\b/i;
const limbDetail = /condyle|groove|styloid|(?:proximal|distal) end/i;

function splitFirstView(atlas, name) {
  if (name !== 'atlas' && name !== 'atlas-female') return;
  if (atlas.chunks.some(chunk => chunk.firstView)) return;
  const originals = atlas.chunks.map((chunk, index) => ({
    chunk,
    index,
    remaining: [],
    first: [],
  }));
  for (const part of atlas.parts) {
    const first = part.system === 'skeletal' && firstBones.test(part.name) && !limbDetail.test(part.name);
    originals[part.chunk][first ? 'first' : 'remaining'].push(part);
  }
  const first = originals.flatMap((group) => group.first);
  assert.ok(first.length > 0, 'No first-view bones in ' + name);
  const sources = new Map();
  for (const { index, chunk, first } of originals) {
    if (first.length) sources.set(index, readChunk(dir, chunk.url));
  }

  function writeGroup(parts, index, stem) {
    const buffers = [];
    let offset = 0;
    for (const part of parts) {
      const source = sources.get(part.chunk);
      for (const [field, length] of [
        ['positions', part.vertexCount * 12],
        ['normals', part.vertexCount * 6],
        ['indices', part.indexCount * 4],
      ]) {
        const start = part[field];
        const end = start + length;
        assert.ok(start >= 0 && end <= source.length, part.id + ' ' + field);
        const padding = (4 - offset % 4) % 4;
        if (padding) buffers.push(Buffer.alloc(padding));
        offset += padding;
        part[field] = offset;
        buffers.push(source.subarray(start, end));
        offset += length;
      }
      part.chunk = index;
    }
    const raw = Buffer.concat(buffers, offset);
    const compressed = gzipSync(raw);
    const digest = createHash('sha256').update(compressed).digest('hex').slice(0, 16);
    const url = '/models/' + stem + '-' + digest + '.bin';
    const gzip = url + '.gz';
    writeFileSync(file(gzip), compressed);
    return { url, gzip, bytes: raw.length, gzipBytes: compressed.length };
  }

  // Keep existing chunks and their indices when untouched. Leave original
  // gzip files available for clients that still have an older manifest.
  const firstIndex = atlas.chunks.length;
  atlas.chunks.push({ ...writeGroup(first, firstIndex, name + '-first-view'), firstView: true });
  for (const { chunk, index, first, remaining } of originals) {
    if (!first.length) continue;
    assert.ok(remaining.length, 'Expected remaining geometry in ' + chunk.url);
    atlas.chunks[index] = writeGroup(remaining, index, basename(chunk.url, '.bin') + '-remaining');
    superseded.add(basename(chunk.url));
  }
}

function pack(raw, parts, positionStride) {
  const output = Buffer.from(raw);
  const ranges = [PACKED_TAG];
  // Operate only on the bit patterns. No rounding, vertex reordering or
  // changes to the original triangle sequence are permitted.
  function transpose(offset, count, stride) {
    ranges.push(offset, count, stride);
    const words = new Uint32Array(raw.buffer, raw.byteOffset + offset, count);
    for (let i = 0; i < count; i++) {
      const delta = words[i] - (i < stride ? 0 : words[i - stride]);
      const code = stride ? (delta << 1) ^ (delta >> 31) : words[i];
      const j = offset + i;
      output[j] = code;
      output[j + count] = code >>> 8;
      output[j + 2 * count] = code >>> 16;
      output[j + 3 * count] = code >>> 24;
    }
  }
  for (const part of parts) {
    transpose(part.positions, part.vertexCount * 3, positionStride);
    transpose(part.indices, part.indexCount, 1);
  }
  const bytes = Buffer.concat([output, Buffer.from(new Uint32Array(ranges).buffer)]);
  return { compressed: gzipSync(bytes), bytes: bytes.length };
}

const needed = new Set();
const superseded = new Set();

for (const name of ['atlas', 'atlas-female', 'study-male', 'study-female', 'bonehub']) {
  const manifest = file(name + '.json');
  const atlas = JSON.parse(readFileSync(manifest));
  splitFirstView(atlas, name);
  let original = 0;
  let transfer = 0;
  for (const [index, chunk] of atlas.chunks.entries()) {
    const raw = readChunk(dir, chunk.url);
    assert.equal(raw.length, chunk.bytes);
    const parts = atlas.parts.filter((p) => p.chunk === index);
    // Some sources have neighboring xyz triplets. Others compress better
    // using the original coordinate words without a predictor.
    const plain = pack(raw, parts, 0);
    const predicted = pack(raw, parts, 3);
    const { bytes, compressed } = predicted.compressed.length < plain.compressed.length ? predicted : plain;
    original += chunk.gzipBytes;
    assert(chunk.gzip && existsSync(file(chunk.gzip)), 'Missing fallback for ' + chunk.url);
    needed.add(basename(chunk.gzip));
    superseded.add(basename(chunk.url));
    if (compressed.length >= chunk.gzipBytes) {
      delete chunk.packed;
      transfer += chunk.gzipBytes;
      continue;
    }
    const digest = createHash('sha256').update(compressed).digest('hex').slice(0, 16);
    const url = chunk.url.replace(/\.bin$/, '.' + digest + '.bin.gz');
    assert.notEqual(url, chunk.url);
    writeFileSync(file(url), compressed);
    chunk.packed = { url, bytes, gzipBytes: compressed.length };
    needed.add(basename(url));

    transfer += compressed.length;
    // Exercise the same decompression, range decoder and relative paths as
    // the browser. A successful fallback must not mask a broken pack.
    const decoded = await loadModelChunk(chunk, new AbortController().signal, (path) => {
      assert.equal(path, url.replace(/^\/+/, ''));
      return new Response(readFileSync(file(path)));
    });
    assert.ok(raw.equals(Buffer.from(decoded)), 'Geometry did not round-trip: ' + url);
  }
  writeFileSync(manifest, JSON.stringify(atlas));
  console.log(name, original, '→', transfer, 'bytes, lossless model downloads');
}

let removedFiles = 0;
for (const name of superseded) {
  if (needed.has(name)) continue;
  const target = join(dir, name);
  if (existsSync(target)) {
    unlinkSync(target);
    removedFiles++;
  }
}
console.log('Pruned', removedFiles, 'superseded chunk files from', dir);
