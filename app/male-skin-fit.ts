import field from './male-skin-fit.json' with { type: 'json' };
import { fittedNormals } from './fitted-normals.ts';

// BodyParts3D 4.0, DBCLS, CC BY 4.0. Accept only the measured source and
// rounded atlas streams. The skin, medial heads and veins share this fit.
const revisions = new Map<string, number[]>([
  ['FJ2810', [2836523530, 2369237875]],
  ['FJ1397', [2484225557, 2351477557]],
  ['FJ1397M', [2644097680, 2536169534]],
  ['FJ2145', [1800547258, 1437414233]],
  ['FJ2103', [3096580879, 2901851114]],
]);

function revision(positions: Float32Array, indices: Uint32Array) {
  const values = new Uint32Array(positions.buffer, positions.byteOffset, positions.length);
  let tag = 2166136261;
  for (const stream of [values, indices]) {
    for (let i = 0; i < stream.length; i++) tag = Math.imul(tag ^ stream[i], 16777619);
  }
  return tag >>> 0;
}

function fade(a: number, b: number, value: number) {
  const t = Math.min(1, Math.max(0, (value - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

function cubic(distance: number) {
  const t = Math.abs(distance);
  return t < 1 ? 2 / 3 - t * t + 0.5 * t ** 3 : (2 - t) ** 3 / 6;
}

// A tensor product of uniform cubic B-splines. Both sides of the skin wall
// follow the same field. Sample coordinates are in millimeters.
function offset(grid: number[], row: number, column: number, rows: number, cols: number, start = 0) {
  const r = Math.floor(row), c = Math.floor(column);
  let value = 0;
  for (let i = Math.max(0, r - 1); i <= Math.min(rows - 1, r + 2); i++) {
    let sum = 0;
    for (let j = Math.max(0, c - 1); j <= Math.min(cols - 1, c + 2); j++) {
      sum += cubic(column - j) * grid[start + i * cols + j];
    }
    value += cubic(row - i) * sum;
  }
  return value;
}

// The skin was tight over the thighs, so veins and muscle came through it.
// scripts/fit-male-thigh-skin.py writes these grids. Inner wall first, then outer.
function thigh(x: number, y: number, z: number) {
  const across = Math.abs(x);
  if (y <= 476 || y >= 790 || across >= 190 || x === 0) return 0;
  const grid = x < 0 ? field.thighRight : field.thighLeft;
  const row = (y - 484) / 26, col = (z + 100) / 22;
  const inner = offset(grid, row, col, 12, 10) * fade(90, 36, across) *
    fade(476, 512, y) * fade(706, 668, y) * fade(8, -14, z) * fade(-104, -48, z);
  const outer = offset(grid, row, col, 12, 10, 120) * fade(88, 136, across) *
    fade(480, 524, y) * fade(790, 712, y);
  return Math.sign(x) * (outer - inner);
}

// Ease lateral hip skin outward over the proximal iliotibial tract (FJ1423/FJ1423M).
function hip(x: number, y: number, z: number) {
  const across = Math.abs(x);
  if (y <= 790 || y >= 1060 || across <= 96 || across >= 198 || z <= -120 || z >= 38 || x === 0) return 0;
  const grid = x < 0 ? field.hipRight : field.hipLeft;
  const row = (y - 760) / 28, col = (z + 100) / 20;
  return Math.sign(x) * offset(grid, row, col, 11, 8) *
    fade(96, 145, across) * fade(198, 168, across) *
    fade(790, 845, y) * fade(1060, 1005, y) *
    fade(-120, -76, z) * fade(38, -5, z);
}

function skin(x: number, y: number, z: number) {
  if (y > 1380 && y < 1510 && Math.abs(x) < 74 && z > -25) {
    return offset(field.neck, (y - 1380) / 14, (x + 72) / 12, 11, 13) *
      fade(1380, 1409, y) * fade(1510, 1483, y) * fade(74, 46, Math.abs(x)) * fade(-25, 6, z);
  }
  if (y > 924 && y < 1380 && Math.abs(x) < 146 && z > 38) {
    return offset(field.torso, (y - 895) / 27, (x + 150) / 25, 19, 13) *
      fade(924, 955, y) * fade(1380, 1368, y) * fade(146, 120, Math.abs(x)) * fade(38, 55, z);
  }
  if (y >= 494) return thigh(x, y, z);
  if (y <= 65) return 0;
  const grid = x < 0 ? field.right : field.left;
  const row = (y - 60) / 28, col = (z + 120) / 20;
  const medial = offset(grid, row, col, 17, 9);
  const lateral = offset(grid, row, col, 17, 9, 17 * 9);
  const shift = lateral + fade(-96, -60, -Math.abs(x)) * (medial - lateral);
  // Anchor the distal posterior wall around the small saphenous vein.
  const preserve = fade(240, 218, y) * fade(-57, -63, z) * fade(51, 66, Math.abs(x));
  return (x < 0 ? 1 : -1) * shift * fade(65, 103, y) * fade(494, 451, y) * (1 - preserve) + thigh(x, y, z);
}

export function fitMaleSkin(id: string, positions: Float32Array, normals: Int16Array, indices: Uint32Array) {
  const known = revisions.get(id);
  if (!known || normals.length !== positions.length || !known.includes(revision(positions, indices))) {
    return { positions, normals };
  }
  const fitted = positions.slice();
  const side = id === 'FJ1397' || id === 'FJ2145' ? 1 : -1;
  const vein = id === 'FJ2145' || id === 'FJ2103';
  for (let i = 0; i < positions.length; i += 3) {
    const x = 1000 * positions[i], y = 1000 * positions[i + 1], z = 1000 * positions[i + 2];
    if (id === 'FJ2810') {
      fitted[y > 924 ? i + 2 : i] += skin(x, y, z) / 1000;
      fitted[i] += hip(x, y, z) / 1000;
      continue;
    }
    // Preserve both attachments. The posterior venous branch follows the
    // free calf surface below the area where it crosses the muscle.
    let shift = -3.25 * fade(220, 254, y) * fade(342, 254, y) *
      fade(-45, -29, side * x) * fade(-31, -48, z);
    if (vein && z < -35) shift += 2.5 * Math.max(0, 1 - ((y - 347.5) / 50.5) ** 2) ** 3;
    fitted[i] += side * shift / 1000;
  }
  // Preserve the orientation of narrow faces in the simplified tributary.
  if (vein) for (const [i, correction] of field[id]) fitted[3 * i] += side * correction / 1000;
  return { positions: fitted, normals: fittedNormals(positions, fitted, normals, indices) };
}
