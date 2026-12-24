import assert from 'node:assert/strict';
import { Box3, Vector3 } from 'three';
import { crosses } from '../thorax-contact-tools.mjs';

// A skin-only test misses muscles that pass through the shin bones. The
// femora have open surfaces, so check their named condyles separately.
export function validateFemaleCalves(parts, xyz, surface, close) {
  const pt = new Vector3();
  for (const [offset, tibia, fibula, medial, lateral] of [
    [0, 'HRAF0954', 'HRAF0955', 'HRAF0947', 'HRAF0948'],
    [38, 'HRAF0927', 'HRAF0928', 'HRAF0917', 'HRAF0918'],
  ]) {
    const muscle = n => 'VHF' + String(n + offset).padStart(4, '0');
    const bones = [tibia, fibula].map(id => surface(parts.get(id), 200));
    for (const n of [4, 5, 7, 8, 16, 17, 18, 19, 20, 21, 22, 23, 24]) {
      const id = muscle(n);
      const vertices = xyz(parts.get(id));
      for (let j = 0; j < vertices.length; j += 3) {
        pt.fromArray(vertices, j);
        for (const bone of bones) assert.ok(!bone.inside(pt), id + ' crosses the tibia or fibula');
      }
    }
    close(muscle(5), medial, 2);
    close(muscle(20), lateral, 3);
    close(muscle(5), muscle(20), 3);
    close(muscle(5), muscle(22), 3);
    close(muscle(20), muscle(22), 3);
    close(muscle(4), offset ? 'HRAF0911' : 'HRAF0937', 2);
    close(muscle(4), muscle(3), 2);
    // The segmented muscle bellies stop short of the fibular heads.
    close(muscle(4), fibula, offset ? 18 : 12);
    close(muscle(21), fibula, 2);

    // Check that fibularis longus runs lateral to the shaft and then
    // posterior to the ankle. The source has no complete plantar tendon.
    const center = (id, low, high) => {
      const v = xyz(parts.get(id));
      const sum = new Vector3();
      let count = 0;
      for (let j = 0; j < v.length; j += 3) {
        if (v[j + 1] < low || v[j + 1] > high) continue;
        sum.add(pt.fromArray(v, j));
        count++;
      }
      assert.ok(count > 0, id + ' misses the specified section');
      return sum.multiplyScalar(1000 / count);
    };
    const shaft = center(fibula, 0.26, 0.35);
    const belly = center(muscle(21), 0.26, 0.35);
    const ankle = center(fibula, 0.075, 0.105);
    const end = center(muscle(21), 0.075, 0.105);
    assert.ok((belly.x - shaft.x) * (offset ? -1 : 1) > 5, muscle(21) + ' lost its lateral course');
    assert.ok(end.z < ankle.z && Math.abs(end.x - ankle.x) < 18, muscle(21) + ' misses the ankle');
  }
  checkLegSurfaces(parts, surface);
  console.log('Bilateral calf, shin, short biceps and fibularis surface checks passed.');
}

// Test complete triangles. A bone edge can cross a muscle even when no
// vertex of that muscle is inside the bone. Coordinates below are in mm.
function checkLegSurfaces(parts, surface) {
  // Signed volumes (mL) in the imported VHF buffers, before both fits.
  const original = new Map([
    ['VHF0004', 60.77], ['VHF0042', 58.02],
    ['VHF0021', 100.59], ['VHF0059', 92.01],
  ]);
  const bounds = part => new Box3(...part.bounds.map(p => new Vector3(...p)));
  const regions = [...original.keys()].map(id => bounds(parts.get(id)));
  const grid = new Map();
  let stamp = 0;
  // Insert the four test surfaces first. Stream their neighbors through
  // this grid without retaining the skin and all other leg triangles.
  const targets = [...original.keys()].map(id => parts.get(id));
  const neighbors = [...parts.values()].filter(p =>
    !original.has(p.id) && /^(VHF|HRAF|BH:)/.test(p.id) && regions.some(r => r.intersectsBox(bounds(p))));
  for (const part of [...targets, ...neighbors]) {
    const id = part.id;
    const target = original.has(id);
    let volume = 0;
    const cross = new Vector3();
    for (const { face: { a, b, c } } of surface(part).triangles) {
      const face = [a, b, c].map(p => p.clone().multiplyScalar(1000));
      if (target) volume += face[0].dot(cross.crossVectors(face[1], face[2])) / 6000;
      const box = new Box3().setFromPoints(face);
      const lo = box.min.toArray().map(x => Math.floor(x / 8));
      const hi = box.max.toArray().map(x => Math.floor(x / 8));
      const current = { id, face, box, seen: 0 };
      stamp++;
      for (let x = lo[0]; x <= hi[0]; x++)
        for (let y = lo[1]; y <= hi[1]; y++)
          for (let z = lo[2]; z <= hi[2]; z++) {
            const key = x * 1000000 + y * 1000 + z;
            if (target && !grid.has(key)) grid.set(key, []);
            const cell = grid.get(key);
            if (!cell) continue;
            for (const other of cell) {
              if (other.seen === stamp) continue;
              other.seen = stamp;
              if (!box.intersectsBox(other.box)) continue;
              if (id === other.id && face.some(p => other.face.some(q => p.equals(q)))) continue;
              if (crosses(face, other.face)) assert.fail(id + ' crosses ' + other.id);
            }
            if (target) cell.push(current);
          }
    }
    if (target) assert.ok(Math.abs(volume / original.get(id) - 1) < 0.03, id + ' changed volume');
  }
}
