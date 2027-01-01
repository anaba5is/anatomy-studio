import { fittedNormals } from './fitted-normals.ts';
import data from './male-shoulder-fit.json' with { type: 'json' };

// BodyParts3D 4.0, DBCLS, CC BY 4.0. Smooth, thickness-preserving easing of the
// bilateral pectoralis major humeral tendon insertion onto the lateral lip of the
// bicipital groove so no vertex penetrates > 2 mm into the humerus.
// Each row gives [vertexIndex, expectedX, expectedY, expectedZ, dx, dy, dz] in mm.
const deltas = data.deltas as Record<string, number[][]>;

export function fitMaleShoulder(id: string, positions: Float32Array, normals: Int16Array, indices: Uint32Array) {
  const rows = deltas[id];
  if (!rows || normals.length !== positions.length) return { positions, normals };
  // Only apply to the measured source or 0.008 mm rounded production build.
  if (
    rows.some(
      ([i, x, y, z]) =>
        3 * i + 2 >= positions.length ||
        Math.abs(1000 * positions[3 * i] - x) > 0.015 ||
        Math.abs(1000 * positions[3 * i + 1] - y) > 0.015 ||
        Math.abs(1000 * positions[3 * i + 2] - z) > 0.015,
    )
  ) {
    return { positions, normals };
  }
  const fitted = positions.slice();
  for (const [i, , , , dx, dy, dz] of rows) {
    fitted[3 * i] += dx / 1000;
    fitted[3 * i + 1] += dy / 1000;
    fitted[3 * i + 2] += dz / 1000;
  }
  return { positions: fitted, normals: fittedNormals(positions, fitted, normals, indices) };
}
