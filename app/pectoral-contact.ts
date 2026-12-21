import { BufferAttribute, type BufferGeometry } from 'three';

const pairs = new Map([['FJ1446', 'FJ1452'], ['FJ1446M', 'FJ1452M']]);

function ramp(a: number, b: number, value: number) {
  const t = Math.max(0, Math.min(1, (value - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

// In the assembled male reference, the anterior surface of each abdominal
// head protrudes through the external oblique by up to 0.81 mm. Taper the
// display correction to zero before the posterior surface and upper chest.
// Atlas coordinates are metres; the contact measurements below are mm.
export function seatedPositions(source: Float32Array) {
  const result = source.slice();
  for (let i = 0; i < source.length; i += 3) {
    const x = Math.abs(source[i]) * 1000;
    const y = source[i + 1] * 1000;
    const z = source[i + 2] * 1000;
    result[i + 2] -= 0.00115 * ramp(73.6, 77.5, x) * ramp(95, 84, x)
      * ramp(1188, 1198, y) * ramp(1221, 1215, y) * ramp(107.5, 109, z + 0.3 * (x - 78));
  }
  return result;
}

// Keep the raycaster and the merged render batch on exactly the same surface.
// Only two small ranges change, and only when the layers meet or separate.
export function pectoralContacts(indexById: Map<string, number>, transforms: Float32Array) {
  const updates: ((enabled: boolean) => void)[] = [];
  function register(indices: number[], geometry: BufferGeometry, sources: (BufferGeometry | undefined)[]) {
    for (const [id, other] of pairs) {
      const i = indexById.get(id), j = indexById.get(other);
      if (i === undefined || j === undefined || !indices.includes(i)) continue;
      const batch = geometry.getAttribute('position') as BufferAttribute;
      const picker = sources[i]!.getAttribute('position') as BufferAttribute;
      const original = picker.array as Float32Array;
      const adjusted = seatedPositions(original);
      const normals = sources[i]!.getAttribute('normal') as BufferAttribute;
      const batchNormals = geometry.getAttribute('normal') as BufferAttribute;
      const originalNormals = normals.array as Int16Array;
      const adjustedNormals = originalNormals.slice();
      // Recompute only where the surface changed. Keep authored normals
      // elsewhere, including at hard edges and duplicate vertices.
      const temp = sources[i]!.clone();
      temp.setAttribute('position', new BufferAttribute(adjusted, 3));
      temp.deleteAttribute('normal');
      temp.computeVertexNormals();
      const computed = temp.getAttribute('normal').array;
      for (let k = 0; k < adjusted.length; k += 3) {
        if (adjusted[k + 2] === original[k + 2]) continue;
        for (let c = k; c < k + 3; c++) adjustedNormals[c] = Math.round(computed[c] * 32767);
      }
      temp.dispose();
      let offset = 0;
      for (const index of indices) {
        if (index === i) break;
        offset += sources[index]!.getAttribute('position').count * 3;
      }
      let seated = false;
      updates.push(enabled => {
        const a = i * 4, b = j * 4;
        const together = enabled && !!sources[j] && transforms[a + 3] === 1 && transforms[b + 3] === 1
          && transforms[a] === transforms[b] && transforms[a + 1] === transforms[b + 1]
          && transforms[a + 2] === transforms[b + 2];
        if (together === seated) return;
        seated = together;
        picker.array = seated ? adjusted : original;
        if (batch !== picker) batch.array.set(picker.array, offset);
        normals.array = seated ? adjustedNormals : originalNormals;
        if (batchNormals !== normals) batchNormals.array.set(normals.array, offset);
        batchNormals.needsUpdate = true;
        batch.needsUpdate = true;
      });
    }
  }
  return { register, sync: (enabled: boolean) => { for (const update of updates) update(enabled); } };
}
