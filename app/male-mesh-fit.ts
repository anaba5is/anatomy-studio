import type { Part } from './anatomy';
import { fittedNormals } from './fitted-normals.ts';

export type VertexShiftFit = {
  count: number;
  indices: number;
  low: number[];
  high: number[];
  revisions: number[];
  shifts: number[][];
};

// FNV-1a fingerprint over raw float32 position words and uint32 triangle indices.
export function meshRevision(positions: Float32Array, indices: Uint32Array) {
  const words = new Uint32Array(positions.buffer, positions.byteOffset, positions.length);
  let tag = 2166136261;
  for (const stream of [words, indices]) {
    for (let i = 0; i < stream.length; i++) tag = Math.imul(tag ^ stream[i], 16777619);
  }
  return tag >>> 0;
}

export function shiftFitBounds(fits: ReadonlyMap<string, VertexShiftFit>, p: Part): Part {
  const fit = fits.get(p.id);
  if (!fit || fit.count !== p.vertexCount || fit.indices !== p.indexCount) return p;
  const low = p.bounds[0].map((value, i) => Math.min(value, fit.low[i] / 1000));
  const high = p.bounds[1].map((value, i) => Math.max(value, fit.high[i] / 1000));
  return { ...p, bounds: [low, high] };
}

export function applyVertexShifts(
  fits: ReadonlyMap<string, VertexShiftFit>,
  id: string,
  positions: Float32Array,
  normals: Int16Array,
  indices: Uint32Array,
) {
  const fit = fits.get(id);
  if (!fit || positions.length !== fit.count * 3 || normals.length !== positions.length ||
      indices.length !== fit.indices || !fit.revisions.includes(meshRevision(positions, indices))) {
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
