import type { Part } from './anatomy';
import { applyVertexShifts, shiftFitBounds } from './male-mesh-fit.ts';
import data from './male-aorta-fit.json' with { type: 'json' };

// BodyParts3D 4.0, DBCLS, CC BY 4.0. Vertex shifts (mm) joining the aortic arch
// to the descending thoracic aorta.
const fits = new Map(Object.entries(data));

export function aortaBounds(p: Part): Part {
  return shiftFitBounds(fits, p);
}

export function fitMaleAorta(id: string, positions: Float32Array, normals: Int16Array, indices: Uint32Array) {
  return applyVertexShifts(fits, id, positions, normals, indices);
}
