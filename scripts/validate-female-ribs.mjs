// Count intersecting triangle pairs in the actual composite, independently of
// the voxel-based registration. This measures non-coplanar crossings only.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Box3, Vector3 } from 'three';
import { readChunk } from './lib/read-chunk.mjs';
import { crosses } from './thorax-contact-tools.mjs';

export function validateFemaleRibs(folder) {
  const atlas = JSON.parse(readFileSync(new URL('atlas-female.json', folder)));
  const parts = new Map(atlas.parts.map((p) => [p.id, p]));
  const groups = new Map(atlas.concepts.map((c) => [c.id, c.elements]));
  const buffers = new Map();
  const cage = groups.get('BH:rib-cage');
  assert.equal(cage.length, 26);
  assert.equal(groups.get('HRA:lungs').length, 27);

  function geometry(id) {
    const p = parts.get(id);
    if (!buffers.has(p.chunk)) buffers.set(p.chunk, readChunk(folder, atlas.chunks[p.chunk].url));
    const bytes = buffers.get(p.chunk);
    const xyz = new Float32Array(bytes.buffer, bytes.byteOffset + p.positions, p.vertexCount * 3);
    const index = new Uint32Array(bytes.buffer, bytes.byteOffset + p.indices, p.indexCount);
    const vertices = Array.from({ length: p.vertexCount }, (_, i) =>
      new Vector3().fromArray(xyz, i * 3).multiplyScalar(1000),
    );
    return { vertices, index };
  }

  // Check the posterior seat and the corresponding cartilage bar on both sides.
  const touches = (a, b, mm) => a.some((v) => b.some((w) => v.distanceToSquared(w) < mm * mm));
  for (const side of ['LEFT', 'RIGHT']) {
    const { vertices: bars } = geometry('BH:COSTAL_CARTILAGES_' + side);
    const size = bars.length / 10;
    assert.ok(Number.isInteger(size));
    for (let n = 2; n <= 10; n++) {
      const rib = 'BH:RIB_' + n + '_' + side;
      const { vertices } = geometry(rib);
      const spine = geometry('HRAF0' + (830 + n)).vertices;
      assert.ok(touches(vertices, spine, 3), rib + ' has lost its vertebral seat');
      assert.ok(
        touches(vertices, bars.slice((n - 1) * size, n * size), 1.2),
        rib + ' lost its cartilage',
      );
    }
  }

  function eachFace(ids, visit) {
    for (const id of ids) {
      const { vertices, index } = geometry(id);
      for (let i = 0; i < index.length; i += 3) {
        const face = [vertices[index[i]], vertices[index[i + 1]], vertices[index[i + 2]]];
        visit(id, face, new Box3().setFromPoints(face));
      }
    }
  }

  // Use 8 mm cells for the broad phase and deduplicate pairs in adjacent cells.
  const grid = new Map();
  function cells(box, visit) {
    const lo = box.min.toArray().map((n) => Math.floor(n / 8));
    const hi = box.max.toArray().map((n) => Math.floor(n / 8));
    for (let x = lo[0]; x <= hi[0]; x++)
      for (let y = lo[1]; y <= hi[1]; y++)
        for (let z = lo[2]; z <= hi[2]; z++) visit(x * 1000000 + y * 1000 + z);
  }
  eachFace(cage, (id, face, box) => {
    const record = { id, face, box, stamp: 0 };
    cells(box, (key) => {
      if (!grid.has(key)) grid.set(key, []);
      grid.get(key).push(record);
    });
  });

  let stamp = 0;
  function count(ids) {
    const byPart = new Map();
    eachFace(ids, (_, face, box) => {
      stamp++;
      cells(box, (key) => {
        for (const r of grid.get(key) ?? []) {
          if (r.stamp === stamp) continue;
          r.stamp = stamp;
          if (box.intersectsBox(r.box) && crosses(face, r.face))
            byPart.set(r.id, (byPart.get(r.id) ?? 0) + 1);
        }
      });
    });
    return byPart;
  }

  const lungs = count(groups.get('HRA:lungs'));
  const adjacent = count([
    ...groups.get('HRA:liver'),
    ...groups.get('HRA:spleen'),
    ...groups.get('HRA:kidney'),
    ...groups.get('HRA:heart'),
    ...groups.get('HRA:mammary_gland'),
    'HRAF0003',
    ...Array.from({ length: 36 }, (_, i) => 'HRAF0' + (773 + i)),
  ]);
  const sum = (hits) => [...hits.values()].reduce((a, b) => a + b, 0);
  const total = sum(lungs);
  assert.ok(sum(count(['FIT:diaphragm'])) < 2450, 'Diaphragm crossings increased');
  assert.ok(
    sum(count(['BH:CLAVICLE_LEFT', 'BH:CLAVICLE_RIGHT'])) <= 320,
    'Clavicle crossings increased',
  );
  assert.ok(
    sum(count(['BH:SCAPULA_LEFT', 'BH:SCAPULA_RIGHT'])) <= 815,
    'Scapular crossings increased',
  );
  assert.ok(
    sum(count(['FIT:deep-back-left', 'FIT:deep-back-right'])) <= 40,
    'Deep back crossings increased',
  );
  assert.equal(adjacent.size, 0, 'Rib cage crosses the skin, an airway or an adjacent organ');
  // First ribs, medial cartilage and some posterior right ribs still overlap.
  // Allow minor changes from the production vertex rounding pass.
  assert.ok(total < 1050, 'Excess female lung and chest-wall intersections: ' + total);
  for (const id of lungs.keys()) {
    assert.match(
      id,
      /^BH:(COSTAL_CARTILAGES_(LEFT|RIGHT)|RIB_1_LEFT|RIB_(1|[5-9]|10)_RIGHT)$/,
      id + ' has a new lung intersection',
    );
  }
  console.log('Female lung and chest-wall crossings:', total, 'triangle pairs.');
}
