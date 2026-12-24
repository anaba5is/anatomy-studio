// Noncoplanar crossings of nonadjacent triangles. Index in millimeters.
// Retain only meshes that later meshes need to be tested against.
import { Box3, Vector3 } from 'three';
import { crosses } from '../thorax-contact-tools.mjs';

export function triangleSweep({ inRegion = () => true, testPair = () => true, onCross, width = 2 }) {
  const bins = new Map();
  let stamp = 0;
  return function visit(part, keep) {
    const points = Array.from({ length: part.positions.length / 3 }, (_, i) =>
      new Vector3().fromArray(part.positions, 3 * i).multiplyScalar(1000),
    );
    const indices = part.indices;
    for (let i = 0; i < indices.length; i += 3) {
      const face = [points[indices[i]], points[indices[i + 1]], points[indices[i + 2]]];
      const box = new Box3().setFromPoints(face);
      if (!inRegion(box)) continue;
      const item = { id: part.id, face, box, offset: i, seen: 0 };
      const lo = box.min.clone().divideScalar(width).floor();
      const hi = box.max.clone().divideScalar(width).floor();
      stamp++;
      for (let x = lo.x; x <= hi.x; x++)
        for (let y = lo.y; y <= hi.y; y++)
          for (let z = lo.z; z <= hi.z; z++) {
            const key = x * 1000000 + y * 1000 + z;
            if (keep && !bins.has(key)) bins.set(key, []);
            const cell = bins.get(key);
            if (!cell) continue;
            for (const other of cell) {
              if (other.seen === stamp) continue;
              other.seen = stamp;
              if (!other.box.intersectsBox(box) || face.some(p => other.face.includes(p))) continue;
              if (testPair(item, other) && crosses(face, other.face)) onCross(item, other);
            }
            if (keep) cell.push(item);
          }
    }
  };
}

// A thin optic sheath, socket wall or gum margin can fold across another
// face when both triangles survive rounding individually. Restore only
// the endpoints of pairs that did not cross in the source.
export function newlyCrossingVertices(source, rounded, indices) {
  const protect = new Set();
  const ids = face => indices.subarray(face.offset, face.offset + 3);
  const original = face => Array.from(ids(face), i =>
    new Vector3().fromArray(source, 3 * i).multiplyScalar(1000));
  const visit = triangleSweep({
    width: 3,
    onCross(a, b) {
      if (crosses(original(a), original(b))) return;
      for (const id of [...ids(a), ...ids(b)]) protect.add(id);
    },
  });
  visit({ positions: rounded, indices }, true);
  return protect;
}
