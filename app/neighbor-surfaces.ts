import type { Part } from './anatomy.ts';

// Copy at most 768 bytes per part. Keeping a subarray here would pin the
// entire decoded model chunk after switching bodies or leaving a lab.
export const neighborVertices = new WeakMap<Part, Float32Array>();

export function registerNeighborSurface(part: Part, positions: Float32Array) {
  if (part.id.startsWith('GUIDE:') || part.system === 'integumentary') return;
  neighborVertices.delete(part);

  if (positions.length < 3 || positions.length % 3) return;
  const count = positions.length / 3;
  const n = Math.min(64, count);
  const xyz = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const src = 3 * Math.round((i * (count - 1)) / Math.max(1, n - 1));
    for (let j = 0; j < 3; j++) {
      const value = positions[src + j];
      if (!Number.isFinite(value)) return;
      xyz[i * 3 + j] = value;
    }
  }
  neighborVertices.set(part, xyz);
}
