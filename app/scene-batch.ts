import { BufferAttribute, BufferGeometry } from 'three';

/**
 * One draw batch for a material in a downloaded chunk. Picker geometries
 * retain their original vertex and index views. Only the GPU batch needs
 * partIndex, and triangle offsets go straight into the final typed array.
 */
export function batchGeometry(ids: number[], sources: (BufferGeometry | undefined)[]) {
  let vertices = 0;
  let indexCount = 0;
  for (const id of ids) {
    const g = sources[id]!;
    vertices += g.getAttribute('position').count;
    indexCount += g.index!.count;
  }
  const result = new BufferGeometry();
  const labels = new Float32Array(vertices);
  result.setAttribute('partIndex', new BufferAttribute(labels, 1));
  if (ids.length === 1) {
    const g = sources[ids[0]]!;
    labels.fill(ids[0]);
    result.setAttribute('position', g.getAttribute('position'));
    result.setAttribute('normal', g.getAttribute('normal'));
    result.setIndex(g.index);
    return result;
  }
  const positions = new Float32Array(3 * vertices);
  const normals = new Int16Array(3 * vertices);
  // The all-ones index is reserved for primitive restart.
  const indices = vertices <= 65535 ? new Uint16Array(indexCount) : new Uint32Array(indexCount);
  let vertex = 0;
  let index = 0;
  for (const id of ids) {
    const g = sources[id]!;
    const position = g.getAttribute('position');
    positions.set(position.array, vertex * 3);
    normals.set(g.getAttribute('normal').array, vertex * 3);
    labels.fill(id, vertex, vertex + position.count);
    const local = g.index!.array;
    for (let j = 0; j < local.length; j++) indices[index++] = local[j] + vertex;
    vertex += position.count;
  }
  result.setAttribute('position', new BufferAttribute(positions, 3));
  result.setAttribute('normal', new BufferAttribute(normals, 3, true));
  result.setIndex(new BufferAttribute(indices, 1));
  return result;
}
