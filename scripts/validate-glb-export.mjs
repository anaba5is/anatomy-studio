import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { buildGlb } from './export-glb.mjs';

const GLB_MAGIC = 0x46546c67; // 'glTF'
const CHUNK_TYPE_JSON = 0x4e4f534a; // 'JSON'
const CHUNK_TYPE_BIN = 0x004e4942; // 'BIN\0'

function parseAndVerifyGlb(glb, stats, label) {
  assert.ok(Buffer.isBuffer(glb), `${label}: glb must be a Buffer`);
  assert.equal(glb.byteLength, stats.bytes, `${label}: stats.bytes must equal glb.length`);
  assert.ok(glb.byteLength >= 28, `${label}: GLB too small`);

  // 1. 12-byte GLB header
  const magic = glb.readUInt32LE(0);
  const version = glb.readUInt32LE(4);
  const totalLength = glb.readUInt32LE(8);
  assert.equal(glb.subarray(0, 4).toString('ascii'), 'glTF', `${label}: magic ASCII must be glTF`);
  assert.equal(magic, GLB_MAGIC, `${label}: magic uint32 mismatch`);
  assert.equal(version, 2, `${label}: glTF version must be 2`);
  assert.equal(totalLength, glb.byteLength, `${label}: header length must equal buffer length`);

  // 2. JSON chunk
  const jsonChunkLen = glb.readUInt32LE(12);
  const jsonChunkType = glb.readUInt32LE(16);
  assert.equal(jsonChunkType, CHUNK_TYPE_JSON, `${label}: first chunk must be JSON`);
  assert.equal(jsonChunkLen % 4, 0, `${label}: JSON chunk length must be 4-byte aligned`);
  const jsonStart = 20;
  const jsonEnd = jsonStart + jsonChunkLen;
  assert.ok(jsonEnd + 8 <= glb.byteLength, `${label}: JSON chunk exceeds file size`);
  const jsonText = glb.subarray(jsonStart, jsonEnd).toString('utf8');
  const gltf = JSON.parse(jsonText);

  // 3. BIN chunk
  const binChunkLen = glb.readUInt32LE(jsonEnd);
  const binChunkType = glb.readUInt32LE(jsonEnd + 4);
  assert.equal(binChunkType, CHUNK_TYPE_BIN, `${label}: second chunk must be BIN`);
  assert.equal(binChunkLen % 4, 0, `${label}: BIN chunk length must be 4-byte aligned`);
  const binStart = jsonEnd + 8;
  const binEnd = binStart + binChunkLen;
  assert.equal(binEnd, glb.byteLength, `${label}: BIN chunk must end at file boundary`);
  const binChunk = glb.subarray(binStart, binEnd);

  // 4. Top-level glTF 2.0 invariants
  assert.equal(gltf.asset?.version, '2.0', `${label}: asset.version must be 2.0`);
  assert.ok(gltf.asset?.generator, `${label}: asset.generator missing`);
  assert.ok(gltf.asset?.copyright, `${label}: asset.copyright missing`);
  assert.equal(gltf.buffers.length, 1, `${label}: expected single embedded buffer`);
  assert.equal(gltf.buffers[0].byteLength, binChunkLen, `${label}: buffer byteLength mismatch`);
  assert.equal(gltf.nodes.length, stats.parts, `${label}: node count must match stats.parts`);
  assert.equal(gltf.meshes.length, stats.parts, `${label}: mesh count must match stats.parts`);
  assert.equal(gltf.scenes[gltf.scene].nodes.length, stats.parts, `${label}: scene node count mismatch`);

  // 5. BufferViews stay within BIN chunk and are 4-byte aligned
  for (let i = 0; i < gltf.bufferViews.length; i++) {
    const bv = gltf.bufferViews[i];
    assert.equal(bv.buffer, 0, `${label}: bufferView[${i}] buffer must be 0`);
    assert.equal(bv.byteOffset % 4, 0, `${label}: bufferView[${i}] byteOffset must be 4-byte aligned`);
    assert.ok(
      bv.byteOffset >= 0 && bv.byteLength > 0 && bv.byteOffset + bv.byteLength <= binChunkLen,
      `${label}: bufferView[${i}] out of BIN bounds`,
    );
  }

  // 6. Verify every node, mesh primitive, POSITION min/max, NORMAL unit length, and indices
  let vertexSum = 0;
  let triangleSum = 0;
  for (let i = 0; i < gltf.nodes.length; i++) {
    const node = gltf.nodes[i];
    assert.ok(node.extras?.id, `${label}: node[${i}] missing extras.id`);
    assert.ok(node.extras?.conceptId, `${label}: node[${i}] missing extras.conceptId`);
    assert.ok(node.extras?.license, `${label}: node[${i}] missing extras.license`);
    assert.ok(node.extras?.source, `${label}: node[${i}] missing extras.source`);
    assert.equal(typeof node.extras?.shareAlike, 'boolean', `${label}: node[${i}] missing boolean extras.shareAlike`);

    const mesh = gltf.meshes[node.mesh];
    assert.equal(mesh.primitives.length, 1);
    const prim = mesh.primitives[0];
    assert.ok(gltf.materials[prim.material]?.pbrMetallicRoughness?.baseColorFactor?.length === 4);

    const posAcc = gltf.accessors[prim.attributes.POSITION];
    assert.equal(posAcc.componentType, 5126);
    assert.equal(posAcc.type, 'VEC3');
    assert.equal(posAcc.min?.length, 3, `${label}: POSITION accessor missing min`);
    assert.equal(posAcc.max?.length, 3, `${label}: POSITION accessor missing max`);
    for (let k = 0; k < 3; k++) {
      assert.ok(Number.isFinite(posAcc.min[k]), `${label}: non-finite min`);
      assert.ok(Number.isFinite(posAcc.max[k]), `${label}: non-finite max`);
      assert.ok(posAcc.min[k] <= posAcc.max[k], `${label}: min > max`);
    }

    const normAcc = gltf.accessors[prim.attributes.NORMAL];
    assert.equal(normAcc.componentType, 5126);
    assert.equal(normAcc.type, 'VEC3');
    assert.equal(normAcc.count, posAcc.count);
    const normBv = gltf.bufferViews[normAcc.bufferView];
    const normData = new Float32Array(
      binChunk.buffer,
      binChunk.byteOffset + normBv.byteOffset,
      Math.min(normAcc.count, 16) * 3,
    );
    for (let v = 0; v < normData.length; v += 3) {
      const len = Math.hypot(normData[v], normData[v + 1], normData[v + 2]);
      assert.ok(Math.abs(len - 1) < 1e-4, `${label}: normal not unit length (${len})`);
    }

    const idxAcc = gltf.accessors[prim.indices];
    assert.ok(idxAcc.componentType === 5123 || idxAcc.componentType === 5125);
    assert.equal(idxAcc.type, 'SCALAR');
    assert.equal(idxAcc.count % 3, 0);

    vertexSum += posAcc.count;
    triangleSum += idxAcc.count / 3;
  }

  assert.equal(vertexSum, stats.vertices, `${label}: vertex count mismatch`);
  assert.equal(triangleSum, stats.triangles, `${label}: triangle count mismatch`);
  return gltf;
}

// 1. Male Heart via FMA7088
const maleHeart = buildGlb({ sex: 'male', fma: 'FMA7088' });
const maleHeartGltf = parseAndVerifyGlb(maleHeart.glb, maleHeart.stats, 'male FMA7088');
assert.ok(maleHeart.stats.parts >= 10, 'Expected multiple heart structures for FMA7088');
assert.ok(maleHeart.stats.triangles > 1000, 'Expected substantial triangle count for heart');
assert.ok(
  maleHeartGltf.nodes.some((n) => n.extras.conceptId === 'FMA7088' || n.extras.id === 'FJ2428'),
  'Expected male heart parts in FMA7088 export',
);

// 2. Female Heart via both HRA:heart and FMA7088 cross-map, plus female thorax region
const femaleHeart = buildGlb({ sex: 'female', concept: 'HRA:heart' });
parseAndVerifyGlb(femaleHeart.glb, femaleHeart.stats, 'female HRA:heart');
assert.ok(femaleHeart.stats.parts >= 1, 'Expected female HRA:heart parts');

const femaleHeartByFma = buildGlb({ sex: 'female', fma: 'FMA7088' });
parseAndVerifyGlb(femaleHeartByFma.glb, femaleHeartByFma.stats, 'female FMA7088');
assert.equal(femaleHeartByFma.stats.parts, femaleHeart.stats.parts, 'Expected female FMA7088 to match HRA:heart');

const femaleThorax = buildGlb({ sex: 'female', region: 'thorax' });
const femaleThoraxGltf = parseAndVerifyGlb(femaleThorax.glb, femaleThorax.stats, 'female region thorax');
assert.ok(femaleThorax.stats.parts >= 10, 'Expected multiple parts in female thorax');
assert.ok(
  femaleThoraxGltf.nodes.some((n) => n.extras.source === 'HuBMAP HRA'),
  'Expected HuBMAP HRA provenance in female thorax export',
);

// 3. Permissive-only filtering excludes shareAlike: true (ZA:, BP43:) parts
const maleConnectiveAll = buildGlb({ sex: 'male', system: 'connective' });
const maleConnectiveAllGltf = parseAndVerifyGlb(
  maleConnectiveAll.glb,
  maleConnectiveAll.stats,
  'male connective (all)',
);
assert.ok(
  maleConnectiveAllGltf.nodes.some((n) => n.extras.id.startsWith('ZA:') && n.extras.shareAlike),
  'Expected ZA: shareAlike parts in unfiltered male connective system',
);

const maleConnectivePermissive = buildGlb({
  sex: 'male',
  system: 'connective',
  permissiveOnly: true,
});
const maleConnectivePermGltf = parseAndVerifyGlb(
  maleConnectivePermissive.glb,
  maleConnectivePermissive.stats,
  'male connective (permissiveOnly)',
);
assert.ok(
  maleConnectivePermissive.stats.parts < maleConnectiveAll.stats.parts,
  'Expected permissiveOnly to exclude shareAlike connective parts',
);
for (const node of maleConnectivePermGltf.nodes) {
  assert.equal(node.extras.shareAlike, false, `${node.extras.id} must not be shareAlike`);
  assert.ok(!node.extras.id.startsWith('ZA:'), `ZA: part leaked: ${node.extras.id}`);
  assert.ok(!node.extras.id.startsWith('BP43:'), `BP43: part leaked: ${node.extras.id}`);
}
assert.ok(
  maleConnectivePermissive.stats.licenses.every((l) => !l.includes('SA')),
  `Unexpected share-alike license in permissiveOnly export: ${maleConnectivePermissive.stats.licenses.join(', ')}`,
);

// Also verify nervous system (contains BP43: and ZA: peripheral nerves)
const maleNervousPermissive = buildGlb({
  sex: 'male',
  system: 'nervous',
  permissiveOnly: true,
});
const maleNervousPermGltf = parseAndVerifyGlb(
  maleNervousPermissive.glb,
  maleNervousPermissive.stats,
  'male nervous (permissiveOnly)',
);
for (const node of maleNervousPermGltf.nodes) {
  assert.equal(node.extras.shareAlike, false, `${node.extras.id} must not be shareAlike`);
  assert.ok(!node.extras.id.startsWith('BP43:'), `BP43: part leaked: ${node.extras.id}`);
  assert.ok(!node.extras.id.startsWith('ZA:'), `ZA: part leaked: ${node.extras.id}`);
}

// 4. CLI --help exits cleanly
const exporterPath = fileURLToPath(new URL('./export-glb.mjs', import.meta.url));
const helpOut = execFileSync(process.execPath, [exporterPath, '--help'], { encoding: 'utf8' });
assert.match(helpOut, /Usage:/);
assert.match(helpOut, /--permissive-only/);

console.log(
  `Verified GLB exporter: male FMA7088 (${maleHeart.stats.parts} parts, ${maleHeart.stats.vertices.toLocaleString()} verts, ${maleHeart.stats.triangles.toLocaleString()} tris, ${maleHeart.stats.bytes.toLocaleString()} bytes), female FMA7088 (${femaleHeartByFma.stats.parts} parts), female thorax (${femaleThorax.stats.parts} parts), and permissive-only filtering.`,
);
