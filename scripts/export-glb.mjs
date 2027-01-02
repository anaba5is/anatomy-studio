import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SYSTEMS } from '../app/anatomy.ts';
import { getRegions, prepareAtlas } from '../app/discovery.ts';
import { assembleMaleCns } from '../app/male-cns.ts';
import { assembleMaleJoints } from '../app/male-joints.ts';
import { assembleMaleThoraxNerves } from '../app/male-thorax-nerves.ts';
import { partProvenance, resolveOntology } from '../app/ontology.ts';
import { readChunk } from './lib/read-chunk.mjs';

const GLB_MAGIC = 0x46546c67; // 'glTF'
const GLB_VERSION = 2;
const CHUNK_TYPE_JSON = 0x4e4f534a; // 'JSON'
const CHUNK_TYPE_BIN = 0x004e4942; // 'BIN\0'

const TARGET_ARRAY_BUFFER = 34962;
const TARGET_ELEMENT_ARRAY_BUFFER = 34963;
const COMPONENT_UNSIGNED_SHORT = 5123;
const COMPONENT_UNSIGNED_INT = 5125;
const COMPONENT_FLOAT = 5126;

const DEFAULT_MODELS_DIR = new URL('../public/models/', import.meta.url);
const SYSTEM_COLOR_MAP = new Map(SYSTEMS.map((s) => [s.id, s.color]));

function srgbChannelToLinear(value) {
  const c = value / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

function hexToLinearRgba(hex) {
  const clean = (hex || '#cccccc').replace(/^#/, '');
  const r = Number.parseInt(clean.slice(0, 2), 16) || 0;
  const g = Number.parseInt(clean.slice(2, 4), 16) || 0;
  const b = Number.parseInt(clean.slice(4, 6), 16) || 0;
  return [
    Number(srgbChannelToLinear(r).toFixed(6)),
    Number(srgbChannelToLinear(g).toFixed(6)),
    Number(srgbChannelToLinear(b).toFixed(6)),
    1,
  ];
}

function align4(n) {
  return (n + 3) & ~3;
}

function loadAtlas(sex = 'male', modelsDir = DEFAULT_MODELS_DIR) {
  const normalizedSex = sex === 'female' ? 'female' : 'male';
  const manifestName = normalizedSex === 'female' ? 'atlas-female.json' : 'atlas.json';
  const manifestUrl =
    modelsDir instanceof URL ? new URL(manifestName, modelsDir) : resolve(String(modelsDir), manifestName);
  const raw = JSON.parse(readFileSync(manifestUrl, 'utf8'));
  const assembled = assembleMaleThoraxNerves(assembleMaleCns(assembleMaleJoints(raw)));
  return prepareAtlas(assembled);
}

function selectParts(atlas, options) {
  const { fma, uberon, concept, structure, region, system, permissiveOnly } = options;
  const partById = new Map(atlas.parts.map((p) => [p.id, p]));
  const hasPrimarySelector = Boolean(fma || uberon || concept || structure || region);
  let selected = [];

  if (hasPrimarySelector) {
    const seen = new Set();
    const addParts = (list) => {
      for (const part of list) {
        if (!seen.has(part.id)) {
          seen.add(part.id);
          selected.push(part);
        }
      }
    };

    if (fma) {
      const match = resolveOntology(atlas, String(fma), 'fma');
      if (match) addParts(match.parts);
    }
    if (uberon) {
      const match = resolveOntology(atlas, String(uberon), 'uberon');
      if (match) addParts(match.parts);
    }
    if (concept) {
      const match = resolveOntology(atlas, String(concept));
      if (match) addParts(match.parts);
    }
    if (structure) {
      const query = String(structure).trim();
      const lower = query.toLowerCase();
      const direct = partById.get(query) ?? atlas.parts.find((p) => p.id.toLowerCase() === lower);
      if (direct) {
        addParts([direct]);
      } else {
        const ontologyMatch = resolveOntology(atlas, query);
        if (ontologyMatch) {
          addParts(ontologyMatch.parts);
        } else {
          addParts(atlas.parts.filter((p) => p.name.toLowerCase() === lower));
        }
      }
    }
    if (region) {
      const query = String(region).trim().toLowerCase();
      const regions = getRegions(atlas);
      const match = regions.find(
        (r) => r.id.toLowerCase() === query || r.title.toLowerCase() === query,
      );
      if (match) {
        addParts(match.elements.map((id) => partById.get(id)).filter(Boolean));
      }
    }
  } else {
    selected = [...atlas.parts];
  }

  if (system) {
    const systems = new Set(
      (Array.isArray(system) ? system : String(system).split(','))
        .map((s) => s.trim().toLowerCase())
        .filter(Boolean),
    );
    selected = selected.filter((p) => systems.has(p.system.toLowerCase()));
  }

  if (permissiveOnly) {
    selected = selected.filter((p) => !partProvenance(atlas, p).shareAlike);
  }

  return selected;
}

/**
 * Build a glTF 2.0 binary (.glb) buffer for a filtered subset of the Anatomy Studio atlas.
 */
export function buildGlb({
  sex = 'male',
  fma,
  uberon,
  concept,
  structure,
  region,
  system,
  permissiveOnly = false,
  modelsDir = DEFAULT_MODELS_DIR,
} = {}) {
  if (sex !== 'male' && sex !== 'female') {
    throw new Error(`Invalid sex "${sex}". Expected "male" or "female".`);
  }

  const atlas = loadAtlas(sex, modelsDir);
  const parts = selectParts(atlas, { fma, uberon, concept, structure, region, system, permissiveOnly });

  if (parts.length === 0) {
    throw new Error('No anatomical parts matched the requested filters.');
  }

  const chunkCache = new Map();
  const getChunk = (chunkIndex) => {
    let buf = chunkCache.get(chunkIndex);
    if (!buf) {
      buf = readChunk(modelsDir, atlas.chunks[chunkIndex].url);
      chunkCache.set(chunkIndex, buf);
    }
    return buf;
  };

  const materials = [];
  const materialIndexBySystem = new Map();
  const getMaterialIndex = (sysId) => {
    let idx = materialIndexBySystem.get(sysId);
    if (idx === undefined) {
      idx = materials.length;
      materialIndexBySystem.set(sysId, idx);
      const hex = SYSTEM_COLOR_MAP.get(sysId) ?? '#cccccc';
      materials.push({
        name: sysId,
        pbrMetallicRoughness: {
          baseColorFactor: hexToLinearRgba(hex),
          metallicFactor: 0,
          roughnessFactor: 0.65,
        },
      });
    }
    return idx;
  };

  const binChunks = [];
  let binOffset = 0;

  const appendBin = (typedOrBuffer) => {
    const pad = align4(binOffset) - binOffset;
    if (pad > 0) {
      binChunks.push(Buffer.alloc(pad));
      binOffset += pad;
    }
    const offset = binOffset;
    const bytes = Buffer.isBuffer(typedOrBuffer)
      ? typedOrBuffer
      : Buffer.from(typedOrBuffer.buffer, typedOrBuffer.byteOffset, typedOrBuffer.byteLength);
    binChunks.push(bytes);
    binOffset += bytes.byteLength;
    return { byteOffset: offset, byteLength: bytes.byteLength };
  };

  const bufferViews = [];
  const accessors = [];
  const meshes = [];
  const nodes = [];

  let totalVertices = 0;
  let totalTriangles = 0;
  const licenseSet = new Set();
  const sourceLicenses = new Map();

  for (const part of parts) {
    const chunkBuf = getChunk(part.chunk);
    const { vertexCount, indexCount } = part;
    const prov = partProvenance(atlas, part);
    licenseSet.add(prov.license);
    if (!sourceLicenses.has(prov.source)) {
      sourceLicenses.set(prov.source, new Set());
    }
    sourceLicenses.get(prov.source).add(prov.license);

    // 1. POSITION (Float32 VEC3) with exact min/max bounds
    const srcPos = new Float32Array(
      chunkBuf.buffer,
      chunkBuf.byteOffset + part.positions,
      vertexCount * 3,
    );
    const posCopy = new Float32Array(srcPos);
    const min = [Infinity, Infinity, Infinity];
    const max = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < posCopy.length; i += 3) {
      const x = posCopy[i];
      const y = posCopy[i + 1];
      const z = posCopy[i + 2];
      if (x < min[0]) min[0] = x;
      if (y < min[1]) min[1] = y;
      if (z < min[2]) min[2] = z;
      if (x > max[0]) max[0] = x;
      if (y > max[1]) max[1] = y;
      if (z > max[2]) max[2] = z;
    }
    const posSlice = appendBin(posCopy);
    const posViewIdx = bufferViews.length;
    bufferViews.push({
      buffer: 0,
      byteOffset: posSlice.byteOffset,
      byteLength: posSlice.byteLength,
      target: TARGET_ARRAY_BUFFER,
    });
    const posAccessorIdx = accessors.length;
    accessors.push({
      bufferView: posViewIdx,
      componentType: COMPONENT_FLOAT,
      count: vertexCount,
      type: 'VEC3',
      min,
      max,
    });

    // 2. NORMAL (Int16 normalized -> Float32 unit VEC3)
    const srcNorm = new Int16Array(
      chunkBuf.buffer,
      chunkBuf.byteOffset + part.normals,
      vertexCount * 3,
    );
    const normFloat = new Float32Array(vertexCount * 3);
    for (let i = 0; i < srcNorm.length; i += 3) {
      const nx = srcNorm[i] / 32767;
      const ny = srcNorm[i + 1] / 32767;
      const nz = srcNorm[i + 2] / 32767;
      const len = Math.hypot(nx, ny, nz);
      if (len > 1e-6) {
        normFloat[i] = nx / len;
        normFloat[i + 1] = ny / len;
        normFloat[i + 2] = nz / len;
      } else {
        normFloat[i] = 0;
        normFloat[i + 1] = 1;
        normFloat[i + 2] = 0;
      }
    }
    const normSlice = appendBin(normFloat);
    const normViewIdx = bufferViews.length;
    bufferViews.push({
      buffer: 0,
      byteOffset: normSlice.byteOffset,
      byteLength: normSlice.byteLength,
      target: TARGET_ARRAY_BUFFER,
    });
    const normAccessorIdx = accessors.length;
    accessors.push({
      bufferView: normViewIdx,
      componentType: COMPONENT_FLOAT,
      count: vertexCount,
      type: 'VEC3',
    });

    // 3. Indices (Uint16 when vertexCount <= 65535, otherwise Uint32)
    const srcIndices = new Uint32Array(
      chunkBuf.buffer,
      chunkBuf.byteOffset + part.indices,
      indexCount,
    );
    const useUint16 = vertexCount <= 65535;
    const indexTyped = useUint16 ? Uint16Array.from(srcIndices) : new Uint32Array(srcIndices);
    const idxSlice = appendBin(indexTyped);
    const idxViewIdx = bufferViews.length;
    bufferViews.push({
      buffer: 0,
      byteOffset: idxSlice.byteOffset,
      byteLength: idxSlice.byteLength,
      target: TARGET_ELEMENT_ARRAY_BUFFER,
    });
    const idxAccessorIdx = accessors.length;
    accessors.push({
      bufferView: idxViewIdx,
      componentType: useUint16 ? COMPONENT_UNSIGNED_SHORT : COMPONENT_UNSIGNED_INT,
      count: indexCount,
      type: 'SCALAR',
    });

    const meshIdx = meshes.length;
    meshes.push({
      name: part.name,
      primitives: [
        {
          attributes: {
            POSITION: posAccessorIdx,
            NORMAL: normAccessorIdx,
          },
          indices: idxAccessorIdx,
          material: getMaterialIndex(part.system),
          mode: 4,
        },
      ],
    });

    nodes.push({
      name: part.name,
      mesh: meshIdx,
      extras: {
        id: part.id,
        conceptId: part.conceptId,
        name: part.name,
        system: part.system,
        source: prov.source,
        license: prov.license,
        shareAlike: prov.shareAlike,
      },
    });

    totalVertices += vertexCount;
    totalTriangles += indexCount / 3;
  }

  // Pad final BIN chunk to 4-byte boundary with 0x00
  const binPad = align4(binOffset) - binOffset;
  if (binPad > 0) {
    binChunks.push(Buffer.alloc(binPad));
    binOffset += binPad;
  }
  const binBuffer = Buffer.concat(binChunks, binOffset);

  const copyrightParts = [...sourceLicenses.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([src, lics]) => `${src} (${[...lics].sort().join(', ')})`);

  const gltf = {
    asset: {
      version: '2.0',
      generator: 'Anatomy Studio glTF Exporter',
      copyright: copyrightParts.join('; '),
    },
    scene: 0,
    scenes: [
      {
        name: 'Anatomy Studio',
        nodes: nodes.map((_, i) => i),
      },
    ],
    nodes,
    meshes,
    materials,
    accessors,
    bufferViews,
    buffers: [{ byteLength: binBuffer.byteLength }],
  };

  const jsonRaw = Buffer.from(JSON.stringify(gltf), 'utf8');
  const jsonPaddedLen = align4(jsonRaw.byteLength);
  const jsonChunkData =
    jsonPaddedLen === jsonRaw.byteLength
      ? jsonRaw
      : Buffer.concat([jsonRaw, Buffer.alloc(jsonPaddedLen - jsonRaw.byteLength, 0x20)]);

  const totalLength = 12 + 8 + jsonChunkData.byteLength + 8 + binBuffer.byteLength;
  const header = Buffer.alloc(12);
  header.writeUInt32LE(GLB_MAGIC, 0);
  header.writeUInt32LE(GLB_VERSION, 4);
  header.writeUInt32LE(totalLength, 8);

  const jsonHeader = Buffer.alloc(8);
  jsonHeader.writeUInt32LE(jsonChunkData.byteLength, 0);
  jsonHeader.writeUInt32LE(CHUNK_TYPE_JSON, 4);

  const binHeader = Buffer.alloc(8);
  binHeader.writeUInt32LE(binBuffer.byteLength, 0);
  binHeader.writeUInt32LE(CHUNK_TYPE_BIN, 4);

  const glb = Buffer.concat([header, jsonHeader, jsonChunkData, binHeader, binBuffer], totalLength);
  const licenses = [...licenseSet].sort();

  return {
    glb,
    stats: {
      parts: parts.length,
      vertices: totalVertices,
      triangles: totalTriangles,
      bytes: glb.byteLength,
      licenses,
    },
  };
}

function printUsage() {
  console.log(`Usage: node scripts/export-glb.mjs [options] --out <file.glb>

Export selected Anatomy Studio meshes to a glTF 2.0 binary (.glb) file.

Options:
  --sex <male|female>     Reference body atlas (default: male)
  --fma <code|id>         Select by FMA ontology ID (e.g. FMA7088)
  --uberon <code|id>      Select by UBERON ontology ID
  --concept <id>          Select by atlas concept ID (e.g. HRA:heart)
  --structure <id|name>   Select by part ID or structure name
  --region <id|title>     Select by teaching region (e.g. thorax, heart)
  --system <id>           Filter by anatomical system (e.g. skeletal, cardiac)
  --permissive-only       Exclude share-alike (CC BY-SA) parts
  --out, -o <path>        Output .glb file path (required)
  --help, -h              Show this help message

Examples:
  node scripts/export-glb.mjs --fma FMA7088 --out heart.glb
  node scripts/export-glb.mjs --sex female --region thorax --out female-thorax.glb
  node scripts/export-glb.mjs --system skeletal --permissive-only --out skeleton-ccby.glb`);
}

function parseArgs(argv) {
  const opts = { sex: 'male', permissiveOnly: false, help: false };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--help' || arg === '-h') {
      opts.help = true;
    } else if (arg === '--permissive-only') {
      opts.permissiveOnly = true;
    } else if (arg === '--sex') {
      opts.sex = argv[++i];
    } else if (arg === '--fma') {
      opts.fma = argv[++i];
    } else if (arg === '--uberon') {
      opts.uberon = argv[++i];
    } else if (arg === '--concept') {
      opts.concept = argv[++i];
    } else if (arg === '--structure') {
      opts.structure = argv[++i];
    } else if (arg === '--region') {
      opts.region = argv[++i];
    } else if (arg === '--system') {
      opts.system = argv[++i];
    } else if (arg === '--out' || arg === '-o') {
      opts.out = argv[++i];
    } else {
      throw new Error(`Unknown option: ${arg}`);
    }
  }
  return opts;
}

const isMain =
  process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isMain) {
  try {
    const opts = parseArgs(process.argv.slice(2));
    if (opts.help) {
      printUsage();
      process.exit(0);
    }
    if (!opts.out) {
      printUsage();
      process.exit(1);
    }
    const { glb, stats } = buildGlb(opts);
    const outPath = resolve(opts.out);
    mkdirSync(dirname(outPath), { recursive: true });
    writeFileSync(outPath, glb);
    console.log(
      `Exported ${stats.parts} parts (${stats.vertices.toLocaleString()} vertices, ${stats.triangles.toLocaleString()} triangles, ${stats.bytes.toLocaleString()} bytes) to ${outPath} [${stats.licenses.join(', ')}]`,
    );
  } catch (err) {
    console.error(`Error: ${err instanceof Error ? err.message : String(err)}`);
    process.exit(1);
  }
}
