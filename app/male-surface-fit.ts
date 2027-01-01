import { fitMaleMidline, lineaAlbaId } from './male-abdomen-fit.ts';
import { fitMaleAorta } from './male-aorta-fit.ts';
import { fitLeftGluteus, leftGluteusId } from './male-gluteal-fit.ts';
import { fitPelvicVein } from './male-pelvic-fit.ts';
import { fitMaleShoulder } from './male-shoulder-fit.ts';
import { fitMaleSkin } from './male-skin-fit.ts';

// Apply a fit once, before picking, neighbor lookup and render batching.
export function fitMaleSurface(id: string, positions: Float32Array, normals: Int16Array, indices: Uint32Array) {
  if (id === lineaAlbaId) return fitMaleMidline(id, positions, normals);
  if (id === leftGluteusId) return fitLeftGluteus(positions, normals, indices);
  const aorta = fitMaleAorta(id, positions, normals, indices);
  if (aorta.positions !== positions) return aorta;
  const shoulder = fitMaleShoulder(id, positions, normals, indices);
  if (shoulder.positions !== positions) return shoulder;
  const pelvic = fitPelvicVein(id, positions, normals, indices);
  if (pelvic.positions !== positions) return pelvic;
  return fitMaleSkin(id, positions, normals, indices);
}
