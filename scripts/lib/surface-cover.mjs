import { prepareAtlas } from '../../app/discovery.ts';
import { fitFemaleChunk } from '../../app/female-fit.ts';
import { femaleOverviewExclusions, initial, maleOverviewExclusions } from '../../app/studio.ts';
import { readChunk } from './read-chunk.mjs';

/** What Explore shows first: the state, and the triangles of every part in it. */
export function openingView(atlas, dir) {
  const { sex } = atlas, state = initial(sex);
  if (sex === 'female') state.hidden = femaleOverviewExclusions(state, false, 'default');
  if (sex === 'male') state.hidden = maleOverviewExclusions(state);
  const visible = new Set(state.visible), hidden = new Set(state.hidden);
  const buffers = atlas.chunks.map((chunk, index) => {
    const { buffer } = Uint8Array.from(readChunk(dir, chunk.url));
    fitFemaleChunk(atlas, index, buffer);
    return buffer;
  });
  const parts = prepareAtlas(structuredClone(atlas)).parts
    .filter((part) => visible.has(part.system) && !hidden.has(part.id))
    .map((part) => ({
      part,
      points: new Float32Array(buffers[part.chunk], part.positions, part.vertexCount * 3),
      faces: new Uint32Array(buffers[part.chunk], part.indices, part.indexCount),
    }));
  // The skin is see-through here. It shows, but does not hide what is under it.
  return {
    state,
    under: parts.filter(({ part }) => part.system !== 'integumentary'),
    skin: parts.filter(({ part }) => part.system === 'integumentary'),
  };
}

/** Evenly spread viewing directions. A turn gives a second, different set. */
export function directions(count, turn = 0) {
  return Array.from({ length: count }, (_, k) => {
    const y = 1 - (2 * k + 1) / count, r = Math.sqrt(1 - y * y), angle = turn + k * Math.PI * (3 - Math.sqrt(5));
    return [r * Math.cos(angle), y, r * Math.sin(angle)];
  });
}

/** Which part is in front at each point of a 2 mm grid, or -1. */
export function lookAt(parts, [dx, dy, dz]) {
  const size = 1000, scale = 500, middle = 0.87;
  const flat = Math.hypot(dx, dz), ux = dz / flat, uz = -dx / flat;
  const vx = dy * uz, vy = dz * ux - dx * uz, vz = -dy * ux;
  const depth = new Float32Array(size * size).fill(-Infinity);
  const owner = new Int32Array(size * size).fill(-1);
  parts.forEach(({ points, faces }, index) => {
    const n = points.length / 3, X = new Float32Array(n), Y = new Float32Array(n), Z = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const x = points[i * 3], y = points[i * 3 + 1] - middle, z = points[i * 3 + 2];
      X[i] = (x * ux + z * uz) * scale + size / 2;
      Y[i] = size / 2 - (x * vx + y * vy + z * vz) * scale;
      Z[i] = x * dx + y * dy + z * dz;
    }
    for (let k = 0; k < faces.length; k += 3) {
      const a = faces[k], b = faces[k + 1], c = faces[k + 2];
      const x0 = Math.max(0, Math.ceil(Math.min(X[a], X[b], X[c]))), x1 = Math.min(size - 1, Math.floor(Math.max(X[a], X[b], X[c])));
      const y0 = Math.max(0, Math.ceil(Math.min(Y[a], Y[b], Y[c]))), y1 = Math.min(size - 1, Math.floor(Math.max(Y[a], Y[b], Y[c])));
      if (x0 > x1 || y0 > y1) continue;
      const area = (X[b] - X[a]) * (Y[c] - Y[a]) - (Y[b] - Y[a]) * (X[c] - X[a]);
      if (Math.abs(area) < 1e-9) continue;
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const u = ((x - X[a]) * (Y[c] - Y[a]) - (y - Y[a]) * (X[c] - X[a])) / area;
        const v = ((X[b] - X[a]) * (y - Y[a]) - (Y[b] - Y[a]) * (x - X[a])) / area;
        if (u < 0 || v < 0 || u + v > 1) continue;
        const z = Z[a] + u * (Z[b] - Z[a]) + v * (Z[c] - Z[a]), pixel = y * size + x;
        if (z > depth[pixel]) {
          depth[pixel] = z;
          owner[pixel] = index;
        }
      }
    }
  });
  return owner;
}

/** How much of the opening view each part draws, by ID. Parts that nobody can
 * see from outside are missing. */
export function surfaceShares({ under, skin }) {
  const seen = new Map();
  const add = (parts, view, weight) => {
    for (const index of lookAt(parts, view)) {
      if (index < 0) continue;
      const { id } = parts[index].part;
      seen.set(id, (seen.get(id) ?? 0) + weight);
    }
  };
  let surface = 0;
  for (const view of directions(26)) add(under, view, 1);
  for (const n of seen.values()) surface += n;
  // Few views are enough for one smooth layer.
  const some = directions(6);
  for (const view of some) add(skin, view, 26 / some.length);
  return new Map([...seen].map(([id, n]) => [id, n / surface]));
}
