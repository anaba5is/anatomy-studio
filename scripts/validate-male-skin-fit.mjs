import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Box3, Ray, Triangle, Vector3 } from 'three';
import { fitMaleSkin } from '../app/male-skin-fit.ts';
import { triangleSweep } from './lib/preserve-mesh-clearance.mjs';
import { readChunk } from './lib/read-chunk.mjs';
import { crossingPoints } from './thorax-contact-tools.mjs';

const built = process.argv.includes('--built');
const folder = new URL(built ? '../dist/models/' : '../public/models/', import.meta.url);
const read = name => JSON.parse(readFileSync(new URL(name, folder), 'utf8'));
const atlas = read('atlas.json');
const study = built ? read('study-male.json') : undefined;
const chunks = new Map();
const skin = 'FJ2810';
const heads = ['FJ1397', 'FJ1397M'];
const veins = ['FJ2145', 'FJ2103'];
const trunk = [
  'FJ1452', 'FJ1452M', 'FJ3153', 'FJ3178', 'FJ3290', 'FJ3530', 'FJ3615',
  'FJ3529', 'FJ3614', 'FJ2122', 'FJ2178', 'FJ1464', 'FJ1464M',
];
const targets = [skin, ...heads, ...veins];

function mesh(p, model = atlas) {
  const url = model.chunks[p.chunk].url;
  if (!chunks.has(url)) chunks.set(url, readChunk(folder, url));
  const b = chunks.get(url);
  return {
    id: p.id,
    positions: new Float32Array(b.buffer, b.byteOffset + p.positions, 3 * p.vertexCount),
    normals: new Int16Array(b.buffer, b.byteOffset + p.normals, 3 * p.vertexCount),
    indices: new Uint32Array(b.buffer, b.byteOffset + p.indices, p.indexCount),
  };
}
const fit = m => ({ ...m, ...fitMaleSkin(m.id, m.positions, m.normals, m.indices) });
const source = targets.map(id => mesh(atlas.parts.find(p => p.id === id)));
const changed = source.map(m => {
  const saved = [m.positions.slice(), m.normals.slice(), m.indices.slice()];
  const result = fit(m);
  assert.notEqual(m.positions, result.positions, m.id + ' stream revision');
  assert.deepEqual([m.positions, m.normals, m.indices], saved);
  assert.deepEqual(fit(m), result);
  assert.equal(fit(result).positions, result.positions, m.id + ' fitted twice');
  const unknown = m.positions.slice();
  unknown[0] += 0.001;
  assert.equal(fit({ ...m, positions: unknown }).positions, unknown);
  assert.equal(fit({ ...m, id: 'HRAF0003' }).positions, m.positions);
  const packed = study?.parts.find(p => p.id === m.id);
  if (packed) assert.deepEqual(fit(mesh(packed, study)), result);
  return result;
});
function vertices(m) {
  return Array.from({ length: m.positions.length / 3 }, (_, i) =>
    new Vector3().fromArray(m.positions, 3 * i).multiplyScalar(1000));
}
function shape(m, fitted) {
  const a = vertices(m), b = vertices(fitted);
  const known = new Map(), occupied = new Set();
  let moved = 0, volume0 = 0, volume1 = 0;
  for (const [i, p] of a.entries()) {
    const q = b[i], origin = p.toArray().join(), destination = q.toArray().join();
    if (known.has(origin)) assert.equal(known.get(origin), destination, m.id + ' opened seam');
    known.set(origin, destination);
    occupied.add(destination);
    if (p.equals(q)) continue;
    moved++;
    assert.equal(p.y, q.y);
    if (m.id === skin) {
      assert.ok((p.y > 65 && p.y < 494 && p.z === q.z && p.distanceTo(q) < 11.1) ||
        (p.y > 476 && p.y < 790 && p.z === q.z && Math.abs(p.x) < 190 && p.distanceTo(q) < 8.3) ||
        (p.y > 790 && p.y < 1060 && p.z === q.z && Math.abs(p.x) > 96 && Math.abs(p.x) < 198 &&
          p.z > -120 && p.z < 38 && p.distanceTo(q) < 7.0) ||
        (p.y > 924 && p.y < 1380 && p.x === q.x && Math.abs(p.x) < 146 && p.z > 38 &&
          p.distanceTo(q) < 5) ||
        (p.y > 1380 && p.y < 1510 && p.x === q.x && Math.abs(p.x) < 74 &&
          p.z > -25 && p.distanceTo(q) < 8), 'skin outside fit');
    } else {
      assert.equal(p.z, q.z);
      assert.ok(p.distanceTo(q) < 3.4);
      if (heads.includes(m.id)) assert.ok(p.y > 220 && p.y < 342 && Math.abs(p.x) < 45 && p.z < -31);
      else assert.ok(p.y > 220 && p.y < 398 && p.z < -31, 'venous trunk or junction moved');
    }
  }
  assert.ok(moved > 0 && known.size === occupied.size, m.id + ' collapsed vertices');
  assert.ok(new Box3().setFromPoints(a).containsBox(new Box3().setFromPoints(b)), m.id + ' picker bounds');
  for (let i = 0; i < m.indices.length; i += 3) {
    const triangle = v => new Triangle(v[m.indices[i]], v[m.indices[i + 1]], v[m.indices[i + 2]]);
    const f = triangle(a), g = triangle(b);
    const n = f.getNormal(new Vector3()), q = g.getNormal(new Vector3());
    volume0 += f.a.dot(n) * f.getArea();
    volume1 += g.a.dot(q) * g.getArea();
    if (f.equals(g)) continue;
    assert.ok(n.dot(q) > 0.90, m.id + ' inverted or over-rotated triangle');
    const ratio = g.getArea() / f.getArea();
    // Slivers a few millimeters wide on the thigh stretch more for the same small move.
    const sliver = m.id === skin && f.getArea() < 25 && f.a.y > 476 && f.a.y < 790;
    assert.ok(sliver ? ratio > 0.55 && ratio < 1.8 : ratio > 0.73 && ratio < 1.34, m.id + ' triangle area');
  }
  assert.ok(Math.abs(volume1 / volume0 - 1) < (heads.includes(m.id) ? 0.02 : 0.004), m.id + ' volume change');
}
source.forEach((m, i) => shape(m, changed[i]));

// Keep all surrounding structures in the sweep. A pair count alone misses a
// surface that has moved completely through a wall, so also check depth below.
function contacts(items) {
  const counts = new Map();
  const inRegion = box => (box.max.y >= 40 && box.min.y <= 745) ||
    (box.max.y >= 780 && box.min.y <= 1070 && (box.max.x >= 90 || box.min.x <= -90) &&
      box.max.x >= -205 && box.min.x <= 205 && box.max.z >= -125 && box.min.z <= 45) ||
    (box.max.y >= 895 && box.min.y <= 1400 && box.max.x >= -174 && box.min.x <= 174 && box.max.z >= 5) ||
    (box.max.y >= 1340 && box.min.y <= 1540 && box.max.x >= -110 && box.min.x <= 110 && box.max.z >= -55);
  const record = key => counts.set(key, (counts.get(key) ?? 0) + 1);
  const visit = triangleSweep({
    width: 7,
    inRegion,
    testPair: (a, b) => a.id !== b.id || !a.face.some(p => b.face.some(q => p.equals(q))),
    onCross: (a, b) => {
      const pair = [a.id, b.id].sort().join('/');
      record(pair);
      if (a.id === b.id) record('self ' + pair + '/' + a.offset + '/' + b.offset);
      if (b.id !== skin && a.id !== skin) return;
      const id = a.id === skin ? b.id : a.id;
      if (trunk.includes(id)) record('torso ' + id);
      const points = crossingPoints(a.face, b.face);
      if (points.some(p => p.y > 1405 && p.y < 1490 && p.z > 0)) record('neck ' + id);
      if (points.some(p => p.y > 95 && p.y < 465)) record('leg ' + id);
      // The skin has two walls. Parts may touch the inner one, but must stay under the outer one.
      const [p, q, r] = (a.id === skin ? a : b).face;
      const away = new Vector3().crossVectors(q.clone().sub(p), r.clone().sub(p));
      const outer = away.x * (p.x - 85 * Math.sign(p.x)) + away.z * (p.z + 20) > 0;
      if (outer && points.some(p => p.y > 506 && p.y < 722 && Math.abs(p.x) < 190)) record('thigh ' + id);
    },
  });
  for (const m of items) visit(m, true);
  for (const p of atlas.parts) {
    if (targets.includes(p.id)) continue;
    const box = new Box3(...p.bounds.map(b => new Vector3(...b).multiplyScalar(1000)));
    if (inRegion(box)) visit(mesh(p), false);
  }
  return counts;
}
const before = contacts(source), after = contacts(changed);
for (const key of after.keys()) {
  if (!/^(neck|leg|thigh) /.test(key)) assert.ok(before.has(key), 'new contact ' + key);
}
const cleared = [
  ...trunk.map(id => 'torso ' + id),
  ...['FJ1558', 'FJ1587', 'FJ1573', 'FJ1595'].map(id => 'neck ' + id),
  ...[...heads, ...veins, 'FJ2173', 'FJ2118', 'FJ1434', 'FJ1434M'].map(id => 'leg ' + id),
  'FJ1397/FJ2145', 'FJ1397M/FJ2103',
];
for (const key of cleared) {
  assert.ok(before.has(key), 'missing baseline ' + key);
  assert.ok(!after.has(key), 'residual ' + key);
}

// Check two skin walls before the superficial structures. At the posterior
// branch the vein must also precede the medial gastrocnemius.
const meshes = new Map(changed.map(m => [m.id, m]));
for (const id of ['FJ1558', 'FJ1587', 'FJ1452', 'FJ1452M']) meshes.set(id, mesh(atlas.parts.find(p => p.id === id)));
const points = new Map([...meshes].map(([id, m]) => [id, vertices(m)]));
function hits(id, ray) {
  const indices = meshes.get(id).indices, v = points.get(id);
  const p = new Vector3(), depths = [];
  for (let i = 0; i < indices.length; i += 3) {
    if (ray.intersectTriangle(v[indices[i]], v[indices[i + 1]], v[indices[i + 2]], false, p)) {
      depths.push(ray.origin.distanceTo(p));
    }
  }
  return depths.sort((a, b) => a - b);
}
for (const side of [0, 1]) {
  const direction = side === 0 ? -1 : 1;
  const torso = new Ray(new Vector3(40 * direction, 1135, 220), new Vector3(0, 0, -1));
  const [anterior, deep] = hits(skin, torso);
  assert.ok(anterior + 1 < deep && deep < hits(side ? 'FJ1452M' : 'FJ1452', torso)[0]);
  const neck = new Ray(new Vector3(20 * direction, 1440, 100), new Vector3(0, 0, -1));
  const [front, inner] = hits(skin, neck);
  assert.ok(front + 1 < inner && inner < hits(side ? 'FJ1558' : 'FJ1587', neck)[0]);
  for (const [y, z] of [[280, -51.2], [353, -46.8]]) {
    const ray = new Ray(new Vector3(0, y, z), new Vector3(direction, 0, 0));
    const [outer, inside] = hits(skin, ray);
    const [near, far] = hits(veins[side], ray);
    assert.ok(outer + 1 < inside && inside < near && near < far && far < hits(heads[side], ray)[0],
      'posterior branch depth ' + side + ' at ' + y);
  }
}
for (const id of [...veins, 'FJ1423', 'FJ1423M']) assert.ok(before.has('thigh ' + id), 'missing baseline thigh ' + id);
assert.deepEqual([...after.keys()].filter(key => key.startsWith('thigh ')), [], 'a part comes through the thigh skin');
console.log('Male skin, calf muscle and venous clearance passed on ' + (built ? 'built' : 'source') + ' geometry.');
