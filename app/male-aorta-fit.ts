import type { Part } from './anatomy';
import { fittedNormals } from './fitted-normals.ts';
import data from './male-aorta-fit.json' with { type: 'json' };

// BodyParts3D 4.0, DBCLS, CC BY 4.0. Vertex shifts (mm) joining the aortic arch
// to the descending thoracic aorta.
const fits = new Map(Object.entries(data));

export function aortaBounds(p: Part): Part {
  const fit = fits.get(p.id);
  if (!fit || fit.count !== p.vertexCount || fit.indices !== p.indexCount) return p;
  const low = p.bounds[0].map((value, i) => Math.min(value, fit.low[i] / 1000));
  const high = p.bounds[1].map((value, i) => Math.max(value, fit.high[i] / 1000));
  return { ...p, bounds: [low, high] };
}

function revision(positions: Float32Array, indices: Uint32Array) {
  const words = new Uint32Array(positions.buffer, positions.byteOffset, positions.length);
  let tag = 2166136261;
  for (const stream of [words, indices]) {
    for (let i = 0; i < stream.length; i++) tag = Math.imul(tag ^ stream[i], 16777619);
  }
  return tag >>> 0;
}

export function fitMaleAorta(id: string, positions: Float32Array, normals: Int16Array, indices: Uint32Array) {
  const fit = fits.get(id);
  if (!fit || positions.length !== fit.count * 3 || normals.length !== positions.length ||
      indices.length !== fit.indices || !fit.revisions.includes(revision(positions, indices))) {
    return { positions, normals };
  }
  const fitted = positions.slice();
  for (const [i, dx, dy, dz] of fit.shifts) {
    fitted[3 * i] += dx / 1000;
    fitted[3 * i + 1] += dy / 1000;
    fitted[3 * i + 2] += dz / 1000;
  }
  return { positions: fitted, normals: fittedNormals(positions, fitted, normals, indices) };
}
