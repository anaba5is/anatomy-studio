import type { Part } from './anatomy';
import { applyVertexShifts, shiftFitBounds } from './male-mesh-fit.ts';
import data from './male-pelvic-fit.json' with { type: 'json' };

// BodyParts3D 4.0, DBCLS, CC BY 4.0. Rows are vertex index and XYZ offsets
// in mm. The iliac fits use the ipsilateral muscle and the opposite tips.
// The lateral sacral fit follows the paired shaft relative to the median
// sacral vein, between the original sacrum and rectum. Junctions stay fixed.
const fits = new Map(Object.entries(data));

// Set to false to restore just the source lateral sacral vein.
export const sacralFitEnabled = true;
if (!sacralFitEnabled) fits.delete('FJ3526');

export function pelvicVeinBounds(p: Part): Part {
  return shiftFitBounds(fits, p);
}

export function fitPelvicVein(id: string, positions: Float32Array, normals: Int16Array, indices: Uint32Array) {
  return applyVertexShifts(fits, id, positions, normals, indices);
}
