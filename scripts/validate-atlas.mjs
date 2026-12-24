import { assembleMaleJoints } from '../app/male-joints.ts';
import { assembleMaleCns } from '../app/male-cns.ts';
import { assembleMaleThoraxNerves } from '../app/male-thorax-nerves.ts';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { readChunk, readChunkGzip } from './lib/read-chunk.mjs';
// Each reference body ships a fixed inventory; a drift in either is a build fault.
const EXPECTED={'atlas.json':{parts:2454,concepts:3702},'atlas-female.json':{parts:1158,concepts:1384}};
const filename=process.argv[2]??'atlas.json';
const base=new URL('../public/models/',import.meta.url),atlas=assembleMaleThoraxNerves(assembleMaleCns(assembleMaleJoints(JSON.parse(fs.readFileSync(new URL(filename,base))))));
const expected=EXPECTED[filename];assert.ok(expected,`No expected inventory recorded for ${filename}.`);
assert.equal(atlas.parts.length,expected.parts);assert.equal(atlas.concepts.length,expected.concepts);
const ids=new Set(atlas.parts.map(p=>p.id));assert.equal(ids.size,expected.parts);
const files=atlas.chunks.map(c=>{const b=readChunk(base,c.url);assert.equal(b.length,c.bytes);return b;});
// A partial geometry update once paired old jaw bytes with new bounds.
for (const info of atlas.chunks) {
  if (info.gzip) assert.equal(readChunkGzip(base, info.gzip).length, info.gzipBytes, info.gzip);
}
if (atlas.sex === 'female') {
  for (const part of atlas.parts) {
    const data = files[part.chunk];
    const xyz = new Float32Array(data.buffer, data.byteOffset + part.positions, part.vertexCount * 3);
    const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < xyz.length; i++) {
      lo[i % 3] = Math.min(lo[i % 3], xyz[i]);
      hi[i % 3] = Math.max(hi[i % 3], xyz[i]);
    }
    const expected = part.bounds.flat();
    assert.ok([...lo, ...hi].every((v, i) => Math.abs(v - expected[i]) < 2e-6), part.id + ' has stale bounds');
  }
}
let tris=0;
for(const p of atlas.parts){assert.ok(p.name.trim()&&p.name!=='-'&&!p.name.includes('Bounds('));assert.ok(p.conceptId!=='-');assert.ok(p.system);const b=files[p.chunk];assert.ok(p.indices+p.indexCount*4<=b.length);const pos=new Float32Array(b.buffer,b.byteOffset+p.positions,p.vertexCount*3),indices=new Uint32Array(b.buffer,b.byteOffset+p.indices,p.indexCount);assert.ok(indices.length>=3);for(const i of indices)assert.ok(i<p.vertexCount,`${p.id}: invalid vertex`);for(const value of pos)assert.ok(Number.isFinite(value));tris+=p.indexCount/3;}
for(const c of atlas.concepts){assert.ok(c.elements.length);for(const id of c.elements)assert.ok(ids.has(id),`${c.id}: missing ${id}`);}
assert.equal(tris,atlas.triangles);
console.log(`Verified ${ids.size} individually indexed meshes, ${atlas.concepts.length} complete concept mappings, ${tris.toLocaleString()} triangles, and every binary buffer.`);

if (atlas.sex === 'male') {
  const { prepareAtlas, searchAtlas, nativeCatalog } = await import('../app/discovery.ts');
  const { gunzipSync } = await import('node:zlib');
  const { provenanceOf } = await import('../app/anatomy.ts');
  const prepared = prepareAtlas(atlas);
  const knees = prepared.parts.filter(p => p.id.startsWith('ZA:knee-'));
  assert.equal(knees.length, 14);
  assert.equal(new Set(knees.map(p => p.chunk)).size, 1);
  const index = knees[0].chunk;
  const info = atlas.chunks[index];
  assert.equal(info.url, '/models/zanatomy-joints-male.bin');
  const zipped = readChunkGzip(base, info.gzip);
  assert.equal(zipped.length, info.gzipBytes);
  assert.ok(gunzipSync(zipped).equals(files[index]));
  assert.equal(assembleMaleJoints(atlas), atlas);
  assert.equal(assembleMaleCns(atlas), atlas);
  assert.equal(assembleMaleThoraxNerves(atlas), atlas);
  assert.ok(!nativeCatalog(prepared).parts.some(p => p.id.startsWith('ZA:knee-')));
  for (const [side,s] of [['left','l'],['right','r']]) {
    for (const [name, key] of [['ACL','acl'],['PCL','pcl'],['LCL','lcl'],['MCL','mcl'],
      ['medial meniscus','medial-meniscus'],['lateral meniscus','lateral-meniscus'],
      ['knee ligaments and menisci','joint']]) {
      const query = side + ' ' + name;
      assert.equal(searchAtlas(prepared, query)[0]?.id, 'ZA:knee-' + key + '-' + s, query);
    }
    const group = atlas.concepts.find(c => c.id === 'ZA:knee-joint-' + s);
    const members = knees.filter(p => p.id.endsWith('-' + s));
    assert.equal(members.length, 7);
    assert.deepEqual(new Set(group.elements), new Set(members.map(p => p.id)));
    for (const p of members) {
      assert.equal(p.system, 'connective');
      assert.equal(provenanceOf('male', p.id), 'registered');
      assert.ok(p.bounds.every(([x,y]) => (s === 'l' ? x > 0 : x < 0) && y > .38 && y < .50));
    }
  }
}
