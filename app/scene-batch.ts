import { BufferAttribute, BufferGeometry } from 'three';

export interface RawPartGeometry {
  positions: Float32Array;
  normals: Int16Array;
  indices: Uint32Array | Uint16Array;
}

export type BatchSource = BufferGeometry | RawPartGeometry;

function isBufferGeometry(source: BatchSource): source is BufferGeometry {
  return 'getAttribute' in source;
}

/**
 * One draw batch for a material in a downloaded chunk. Picker geometries
 * retain their original vertex and index views. Only the GPU batch needs
 * partIndex, and triangle offsets go straight into the final typed array.
 */
export function batchGeometry(ids: number[], sources: (BatchSource | undefined)[]) {
  let vertices = 0;
  let indexCount = 0;
  for (const id of ids) {
    const s = sources[id]!;
    if (isBufferGeometry(s)) {
      vertices += s.getAttribute('position').count;
      indexCount += s.index!.count;
    } else {
      vertices += s.positions.length / 3;
      indexCount += s.indices.length;
    }
  }
  const result = new BufferGeometry();
  const labels = new Float32Array(vertices);
  result.setAttribute('partIndex', new BufferAttribute(labels, 1));
  if (ids.length === 1) {
    const s = sources[ids[0]]!;
    labels.fill(ids[0]);
    if (isBufferGeometry(s)) {
      result.setAttribute('position', s.getAttribute('position'));
      result.setAttribute('normal', s.getAttribute('normal'));
      result.setIndex(s.index);
    } else {
      result.setAttribute('position', new BufferAttribute(s.positions, 3));
      result.setAttribute('normal', new BufferAttribute(s.normals, 3, true));
      result.setIndex(new BufferAttribute(s.indices, 1));
    }
    return result;
  }
  const positions = new Float32Array(3 * vertices);
  const normals = new Int16Array(3 * vertices);
  // The all-ones index is reserved for primitive restart.
  const indices = vertices <= 65535 ? new Uint16Array(indexCount) : new Uint32Array(indexCount);
  let vertex = 0;
  let index = 0;
  for (const id of ids) {
    const s = sources[id]!;
    let posArr: ArrayLike<number>;
    let normArr: ArrayLike<number>;
    let local: ArrayLike<number>;
    let count: number;
    if (isBufferGeometry(s)) {
      const position = s.getAttribute('position');
      posArr = position.array;
      normArr = s.getAttribute('normal').array;
      local = s.index!.array;
      count = position.count;
    } else {
      posArr = s.positions;
      normArr = s.normals;
      local = s.indices;
      count = s.positions.length / 3;
    }
    positions.set(posArr, vertex * 3);
    normals.set(normArr, vertex * 3);
    labels.fill(id, vertex, vertex + count);
    for (let j = 0; j < local.length; j++) indices[index++] = local[j] + vertex;
    vertex += count;
  }
  result.setAttribute('position', new BufferAttribute(positions, 3));
  result.setAttribute('normal', new BufferAttribute(normals, 3, true));
  result.setIndex(new BufferAttribute(indices, 1));
  return result;
}
