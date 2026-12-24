import { fitSummary } from '../app/anatomy.ts';
import { assembleMaleJoints } from '../app/male-joints.ts';
import { assembleMaleCns } from '../app/male-cns.ts';
import { assembleMaleThoraxNerves } from '../app/male-thorax-nerves.ts';
// Independent geometry checks, performed on the shipped meshes after applying
// exactly the transforms used for picking and display. No SciPy needed.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { readChunk, readChunkGzip } from './lib/read-chunk.mjs';
import { Ray, Triangle, Vector3 } from 'three';
import { withGuides } from '../app/guides.ts';
import { getRegions } from '../app/discovery.ts';
import { fitFemaleChunk, fittedBounds } from '../app/female-fit.ts';

import { triangleSweep } from './lib/preserve-mesh-clearance.mjs';
import { validateFemaleDentition } from './lib/validate-female-dentition.mjs';
import { validateFemaleArms } from './lib/validate-female-arms.mjs';
import { validateFemaleCalves } from './lib/validate-female-calves.mjs';
import { validateFemaleRibs } from './validate-female-ribs.mjs';

const built = process.argv.includes('--built');
const folder = new URL(built ? '../dist/models/' : '../public/models/', import.meta.url);
validateFemaleRibs(folder);
checkFit(true);
if (!built) checkFit(false);
// A Z ray through the deep V2 and V3 paths can miss the double skin boundary.
// Require both orthogonal views to enclose every vertex of these four meshes.
if (!built) checkFit(false, 1);
if (!built) checkFit(false, 2);
function checkFit(female, axis = 0) {
  const source = withGuides(assembleMaleThoraxNerves(assembleMaleCns(assembleMaleJoints(JSON.parse(
    readFileSync(new URL(female ? 'atlas-female.json' : 'atlas.json', folder), 'utf8'),
  )))));
  const atlas = { ...source, parts: fittedBounds(source.parts) };
  const originals = new Map(source.parts.map((p) => [p.id, p]));
  const parts = new Map(atlas.parts.map((p) => [p.id, p]));
  const buffers = new Map();
  const raw = new Map();
  const population = (id) => atlas.concepts.find((c) => c.id === id).elements;
  const transformed = (p) => ['borrowed', 'donor-muscle'].includes(p.system);
  for (const [i, chunk] of atlas.chunks.entries()) {
    const file = readChunk(folder, chunk.url);
    if (/\/(organs-|brachiocephalic-female|diaphragm-female)/.test(chunk.url)) {
      const compressed = readChunkGzip(folder, chunk.gzip);
      assert.equal(compressed.length, chunk.gzipBytes);
      assert.ok(gunzipSync(compressed).equals(file), 'Fitted organ gzip differs from the mesh buffer');
      assert.ok(
        atlas.parts.filter((p) => p.chunk === i).every((p) => p.fittedSource && p.id.startsWith('FIT:')),
      );
    }
    if (chunk.url.endsWith('/bp43-peripheral.bin')) {
      const gz = readChunkGzip(folder, chunk.gzip);
      assert.equal(gz.length, chunk.gzipBytes);
      assert.ok(gunzipSync(gz).equals(file));
      const added = atlas.parts.filter(p => p.chunk === i);
      assert.equal(added.length, 59);
      for (const p of added) {
        assert.ok(p.id.startsWith('BP43:') && p.fittedSource === 'BodyParts3D 4.3');
        assert.ok(/right/i.test(p.name) ? p.bounds[1][0] < 0 : p.bounds[0][0] > 0, p.id);
      }
    }
    raw.set(i, file);
    const copy = Buffer.from(file);
    fitFemaleChunk(atlas, i, copy.buffer, copy.byteOffset);
    buffers.set(i, copy);
    if (!atlas.parts.some((p) => p.chunk === i && transformed(p)))
      assert.ok(copy.equals(file), 'Native chunk modified');
  }
  function xyz(p, files = buffers) {
    const file = files.get(p.chunk);
    const v = new Float32Array(file.buffer, file.byteOffset + p.positions, p.vertexCount * 3);
    return axis ? v.map((_, i) => v[i - i % 3 + (i + axis) % 3]) : v;
  }
  const skin = parts.get(female ? 'HRAF0003' : 'FJ2810');
  assert.equal(skin.name, 'Skin');
  function surface(shell, scale = 100) {
    const vertices = xyz(shell),
      file = buffers.get(shell.chunk);
    const indices = new Uint32Array(file.buffer, file.byteOffset + shell.indices, shell.indexCount);
    const triangles = [],
      buckets = new Map();
    const cell = (n) => Math.floor(n * scale);
    const key = (x, y) => 1000 * x + y;
    for (let i = 0; i < indices.length; i += 3) {
      const [a, b, c] = [0, 1, 2].map((j) => new Vector3().fromArray(vertices, 3 * indices[i + j]));
      const ux = b.x - a.x,
        uy = b.y - a.y,
        vx = c.x - a.x,
        vy = c.y - a.y,
        det = ux * vy - uy * vx;
      const tri = { face: new Triangle(a, b, c), ux, uy, vx, vy, det };
      triangles.push(tri);
      for (let x = cell(Math.min(a.x, b.x, c.x)); x <= cell(Math.max(a.x, b.x, c.x)); x++) {
        for (let y = cell(Math.min(a.y, b.y, c.y)); y <= cell(Math.max(a.y, b.y, c.y)); y++) {
          const k = key(x, y);
          if (!buckets.has(k)) buckets.set(k, []);
          buckets.get(k).push(tri);
        }
      }
    }
    // Ray crossing along local +z after cycling both surface and test coordinates.
    // The tiny offset avoids the ray passing through a shared edge exactly.
    function inside(p) {
      const x = p.x + 1.7e-10,
        y = p.y + 1.1e-10;
      let count = 0,
        behind = 0;
      for (const {
        face: { a, b, c },
        ux,
        uy,
        vx,
        vy,
        det,
      } of buckets.get(key(cell(x), cell(y))) ?? []) {
        if (!det) continue;
        const u = ((x - a.x) * vy - (y - a.y) * vx) / det;
        if (u < 0 || u > 1) continue;
        const v = ((y - a.y) * ux - (x - a.x) * uy) / det;
        if (v < 0 || u + v > 1) continue;
        if (a.z + (b.z - a.z) * u + (c.z - a.z) * v > p.z) count++;
        else behind++;
      }
      // BP3D skin includes both dermal boundaries. A point in the torso has
      // two crossings anteriorly and two posteriorly, unlike the HRA single shell.
      return female ? (count & 1) !== 0 : count >= 2 && behind >= 2;
    }
    return { triangles, buckets, cell, key, inside };
  }
  const { triangles, buckets, cell, key, inside } = surface(skin);
  const near = new Vector3();
  function gap(p) {
    let best = Infinity;
    for (let i = cell(p.x) - 1; i <= cell(p.x) + 1; i++) {
      for (let j = cell(p.y) - 1; j <= cell(p.y) + 1; j++) {
        for (const t of buckets.get(key(i, j)) ?? []) {
          best = Math.min(best, t.face.closestPointToPoint(p, near).distanceTo(p));
        }
      }
    }
    // A larger distance requires a complete search beyond the local 1 cm cells.
    if (best > 0.01)
      for (const t of triangles) best = Math.min(best, t.face.closestPointToPoint(p, near).distanceTo(p));
    return best * 1000;
  }
  const deep = ['BP43:FJ3951', 'BP43:FJ3954', 'BP43:FJ3985', 'BP43:FJ3988'];
  const peripheral = atlas.parts.filter(p => p.id.startsWith('BP43:')).map(p => p.id);
  const right = female ? [] : getRegions(source).filter(r=>r.id==='right-shoulder-nerves' || r.id==='right-hand-nerves').flatMap(r=>r.focus);
  const neck = atlas.parts.filter(p=>p.id.startsWith('GUIDE:neck-')).map(p=>p.id);
  if (!female) {
    assert.equal(neck.length,14);
    assert.equal(right.length,12);
  }
  const maleGroups = axis ? deep : ['FIT:lungs', 'FIT:thyroid-male', 'ZA:knee-joint-l', 'ZA:knee-joint-r', ...peripheral.filter(id => !deep.includes(id)), ...right, ...neck];
  for (const group of female
    ? [
        'BH:arm',
        'BH:skull',
        'BH:ribs',
        'BH:costal-cartilages',
        'BH:foot-left',
        'BH:foot-right',
        'VHF:all',
        ...atlas.parts.filter((p) => p.fittedSource).map((p) => p.id),
      ]
    : maleGroups) {
    const ids = population(group);
    let count = 0,
      before = 0,
      after = 0,
      max = 0,
      maxId = '',
      beyond1 = 0;
    for (const id of ids) {
      const part = parts.get(id),
        orig = xyz(part, raw),
        fit = xyz(part);
      const min = new Vector3(Infinity, Infinity, Infinity),
        maxPoint = new Vector3(-Infinity, -Infinity, -Infinity),
        pt = new Vector3();
      let localMax = 0;
      for (let k = 0; k < fit.length; k += 3) {
        if (!inside(pt.fromArray(orig, k))) before++;
        pt.fromArray(fit, k);
        min.min(pt);
        maxPoint.max(pt);
        count++;
        if (inside(pt)) continue;
        after++;
        const mm = gap(pt);
        if (mm > 1) beyond1++;
        localMax = Math.max(localMax, mm);
        if (mm > max) {
          max = mm;
          maxId = id;
        }
      }
      if (localMax > 1 && process.argv.includes('--detail'))
        console.log(id, part.name, localMax.toFixed(3) + ' mm');
      for (const [side, measured] of [min, maxPoint].entries()) {
        // Some untouched donor bounds predate vertex simplification. The
        // transformed bounds must match the emitted Float32 vertices precisely.
        const tolerance = female ? (built ? 0.000025 : 2e-6) : originals.get(id) === part ? 0.0005 : 2e-6;
        assert.ok(
          measured.distanceTo(new Vector3(...part.bounds[side].map((_, i) => part.bounds[side][(i + axis) % 3]))) < tolerance,
          id + ' frame bounds disagree with render geometry',
        );
      }
    }
    if (group.startsWith('BP43:') || right.includes(group) || neck.includes(group)) {
      assert.equal(after, 0, group + ' outside skin on axis ' + axis);
      continue;
    }
    assert.equal(beyond1, 0, group + ' extends over 1 mm outside reference skin at ' + maxId);
    assert.ok(after / count < 0.001, group + ' has too many vertices outside the reference skin');
    console.log(
      group,
      count,
      'vertices, outside skin before → after',
      before,
      '→',
      after,
      'beyond 1 mm',
      beyond1,
      'maximum',
      max.toFixed(3) + ' mm',
      maxId,
    );
  }

  if (axis) return;

  // Skin containment alone could put a disconnected hand inside the arm.
  // Bound nearest opposing vertex distances at every major articulation.
  const close = (first, second, limit) => {
    const a = xyz(parts.get(first)),
      b = xyz(parts.get(second));
    let least = Infinity;
    for (let i = 0; i < a.length; i += 3)
      for (let j = 0; j < b.length; j += 3) {
        const dist = (a[i] - b[j]) ** 2 + (a[i + 1] - b[j + 1]) ** 2 + (a[i + 2] - b[j + 2]) ** 2;
        if (dist < least) least = dist;
      }
    assert.ok(Math.sqrt(least) * 1000 < limit, first + ' and ' + second + ' have separated');
  };
  if (!female) {
    for (const [nerve, bone, limit] of [
      [3927,1775,4], [3891,1822,4], [3932,1775,5], [3894,1822,5],
      [3968,1770,6], [4033,1817,6], [3951,3394,3], [3985,3394,3],
      [3942,3289,2], [3903,3289,2], [3956,3289,3], [3990,3289,3],
      [4158,1498,8], [4158,2214,10], [4281,3188,3], [4284,3183,4], [4285,3186,4], [4286,3187,5],
      [4264,3167,12], [4267,3158,8], [4244,3237,12], [4256,3279,18],
    ]) close('BP43:FJ' + nerve, 'FJ' + bone + (bone === 1498 ? 'M' : ''), limit);
    for (const slug of ['superior-subscapular','inferior-subscapular','thoracodorsal','dorsal-scapular','subclavian','medial-pectoral','lateral-pectoral'])
      close('ZA:nerve-'+slug+'-r','ZA:nerve-brachial-plexus-r',2);
    for(const [slug,id,limit] of [['ain','FJ1503',3],['digital-thumb','FJ3198',4],['digital-index','FJ3193',4],
      ['digital-middle','FJ3196',4],['digital-ring','FJ3197',4],['superior-subscapular','FJ1504',3],['thoracodorsal','FJ3384',4]])
      close('ZA:nerve-'+slug+'-r',id,limit);
    for(const [n,b] of [[4264,3167],[4267,3158],[4244,3362]])
      close('GUIDE:neck-FJ'+n,'FJ'+b,12);
    console.log('Peripheral nerve skin, frame and landmark checks passed.');
    close('FIT:thyroid-male', 'FJ2541', 4);
    return;
  }
  validateFemaleDentition(parts, xyz, buffers, surface);
  validateFemaleArms(parts, xyz, buffers, close, population);
  validateFemaleCalves(parts, xyz, surface, close);

  // Check meshes, independently of the manifest bounds. A left member
  // must lie to the anatomical left of its homolog, even close to midline.
  const centerX = p => {
    const v = xyz(p);
    let sum = 0;
    for (let i = 0; i < v.length; i += 3) sum += v[i];
    return sum / p.vertexCount;
  };
  const brain = new Map(atlas.parts.filter(p => p.system === 'brain').map(p => [p.name, p]));
  let bilateral = 0;
  for (const [name, left] of brain) {
    if (!name.endsWith(' (left)')) continue;
    const right = brain.get(name.replace(' (left)', ' (right)'));
    assert.ok(right && centerX(left) > centerX(right), name + ' on wrong side');
    assert.equal(left.sourceMeshId, right.id);
    assert.equal(right.sourceMeshId, left.id);
    bilateral++;
  }
  assert.equal(bilateral, 141);
  for (const [ligament, tube, ovary, sign] of [
    ['HRAF0417', 'HRAF0409', 'HRAF0426', -1], ['HRAF0418', 'HRAF0414', 'HRAF0425', 1],
  ]) {
    assert.ok(sign * centerX(parts.get(ligament)) > 0);
    close(ligament, tube, 3);
    close(ligament, ovary, 5);
  }
  console.log('Verified 141 brain pairs and both round ligaments against the reference frame.');
  close('FIT:brachiocephalic-vein-left', 'HRAF0714', 3);
  close('FIT:brachiocephalic-vein-right', 'HRAF0714', 3);
  const legDonors = source.parts.filter(p => p.id.startsWith('VHF'));
  assert.ok(legDonors.length);
  for (const part of legDonors) assert.match(fitSummary('female', [part], false), /Fitted/);
  assert.equal(fitSummary('female', [skin], false), null);
  assert.equal(fitSummary('female', legDonors, true), null);
  assert.match(fitSummary('female', [parts.get('FIT:diaphragm')], false), /Reconstruction/);
  assert.ok(parts.get('FIT:diaphragm').fittedSource.startsWith('Derived from female'));
  assert.ok(!atlas.parts.some(p=>p.system==='borrowed' || p.fittedSource==='BodyParts3D'));
  close('FIT:stomach', 'FIT:esophagus', 6);
  close('FIT:stomach', 'HRAF0507', 6);

  // A visible globe can still cross the lateral rim or roof. Test the bone
  // itself, then check globe insertions and both ends of each optic nerve.
  {
    const cranium = surface(parts.get('BH:SKULL_CRANIAL_MAXILLA'), 400);
    const inBone = cranium.inside;
    const hra = n => 'HRAF' + String(n).padStart(4, '0');
    const point = new Vector3();
    // One right lateral rectus crossed the rim between vertices. Test
    // entire triangles against bone and the muscles against the nerves.
    // Nerve and sheath share boundaries, as do the muscles at some of
    // their anterior insertions, so do not require all pairs to be disjoint.
    const skull = 'BH:SKULL_CRANIAL_MAXILLA';
    const nerves = new Set([66, 67, 68, 69].map(hra));
    const muscles = new Set(Array.from({ length: 12 }, (_, i) => hra(382 + i)));
    const visit = triangleSweep({
      inRegion: box => box.max.y >= 1530 && box.min.y <= 1580 && box.max.z >= -50,
      testPair: (a, b) =>
        (b.id === skull && a.id !== skull) ||
        (a.id === b.id && a.id !== skull) ||
        (muscles.has(a.id) && nerves.has(b.id)) ||
        (muscles.has(a.id) && muscles.has(b.id) && a.box.max.z < 0 && b.box.max.z < 0),
      onCross: (a, b) => assert.fail(a.id + ' crosses ' + b.id + ' in the orbit'),
    });
    const checkFaces = (id, retain) => {
      const p = parts.get(id), file = buffers.get(p.chunk);
      const indices = new Uint32Array(file.buffer, file.byteOffset + p.indices, p.indexCount);
      visit({ id, positions: xyz(p), indices }, retain);
    };
    checkFaces(skull, true);
    for (const [start, end] of [[20, 69], [382, 393], [633, 646]]) {
      for (let n = start; n <= end; n++) {
        const id = hra(n);
        checkFaces(id, nerves.has(id) || muscles.has(id));
        const values = xyz(parts.get(id));
        for (let i = 0; i < values.length; i += 3) {
          point.fromArray(values, i);
          assert.ok(inside(point), id + ' outside skin');
          assert.ok(!inBone(point), id + ' intersects the bony orbit');
        }
      }
    }
    console.log('Verified 76 orbital surfaces against the skull and muscle clearance at both optic canals.');
    for (const [globe, first, disc, nerve] of [[26, 388, 23, 67], [65, 382, 46, 69]]) {
      for (let i = first; i < first + 6; i++) close(hra(i), hra(globe), 0.5);
      close(hra(nerve), hra(disc), 1);
      close(hra(nerve), hra(70), 0.5);
    }
    // Both frenula must meet the corresponding gingiva without passing
    // through the jaws. The unadjusted upper frenulum touched the lower gum.
    const mandible = surface(parts.get('BH:SKULL_MANDIBLE'), 400);
    const inJaw = mandible.inside;
    for (const [lip, gum] of [[453, 456], [454, 457]]) {
      close(hra(lip), hra(gum), 0.4);
      const values = xyz(parts.get(hra(lip)));
      for (let j = 0; j < values.length; j += 3) {
        point.fromArray(values, j);
        assert.ok(inside(point) && !inBone(point) && !inJaw(point), hra(lip) + ' outside oral vestibule');
      }
    }
    // Profile rays are parallel to the anterior axis. These are regression
    // ranges for this assembly, not clinical tissue depth reference intervals.
    const front = (mesh, y) => {
      const origin = new Vector3(0.00135, y / 1000, 0.12);
      const line = new Ray(origin, new Vector3(0, 0, -1));
      let hit = -Infinity;
      const probe = new Vector3();
      for (const { face: { a, b, c } } of mesh.triangles) {
        if (line.intersectTriangle(a, b, c, false, probe)) hit = Math.max(hit, probe.z * 1000);
      }
      assert.ok(Number.isFinite(hit), 'Missing facial profile at ' + y);
      return hit;
    };
    for (const [mesh, y, lo, hi] of [
      [cranium, 1604, 2, 4], [cranium, 1560, 7, 10],
      [cranium, 1502, 14, 18], [mandible, 1458, 9, 13],
    ]) {
      const depth = front({triangles}, y) - front(mesh, y);
      assert.ok(depth > lo && depth < hi, 'Female profile drift at ' + y + ' mm: ' + depth);
    }
    for (const n of [446, 447, 448, 449, 450, 451, 457]) {
      const v = xyz(parts.get(hra(n)));
      for (let i = 0; i < v.length; i += 3) {
        point.fromArray(v, i);
        assert.ok(inside(point) && !inBone(point) && !inJaw(point), hra(n) + ' crosses bone or skin');
      }
    }
    for (const id of [185, 186, 320, 321]) close(hra(id), hra(353), 1);
    for (let n = 353; n < 359; n++) close(hra(n), hra(n + 1), 0.2);
    console.log('Checked eyes, optic nerves, facial profile, oral tissues and brainstem continuity.');
  }

  // Female head anatomy checks: brain must stay inside the cranial vault,
  // and parotid glands must remain realistically sized inside the cheek/retromandibular bed.
  {
    const skull = xyz(parts.get('BH:SKULL_CRANIAL_MAXILLA'));
    const c = [0, 1.572, -0.068];
    const nab = 72, neb = 36;
    const outerR = new Float32Array(nab * neb);
    const binOf = (x, y, z) => {
      const dx = x - c[0], dy = y - c[1], dz = z - c[2];
      const r = Math.hypot(dx, dy, dz);
      const az = Math.atan2(dx, dz);
      const el = Math.asin(Math.max(-1, Math.min(1, dy / (r || 1e-9))));
      const ia = Math.max(0, Math.min(nab - 1, Math.floor(((az + Math.PI) / (2 * Math.PI)) * nab)));
      const ie = Math.max(0, Math.min(neb - 1, Math.floor(((el + Math.PI / 2) / Math.PI) * neb)));
      return { r, el, idx: ia * neb + ie };
    };
    for (let i = 0; i < skull.length; i += 3) {
      const { r, idx } = binOf(skull[i], skull[i + 1], skull[i + 2]);
      if (r > outerR[idx]) outerR[idx] = r;
    }
    let brainOut = 0, maxOver = -Infinity;
    for (const p of atlas.parts) {
      if (p.system !== 'brain') continue;
      const v = xyz(p);
      for (let i = 0; i < v.length; i += 3) {
        if (v[i + 1] <= 1.52) continue;
        const { r, el, idx } = binOf(v[i], v[i + 1], v[i + 2]);
        if (el <= -0.5 || outerR[idx] <= 0.02) continue;
        const over = (r - outerR[idx]) * 1000;
        if (over > maxOver) maxOver = over;
        if (over > 0) brainOut++;
      }
    }
    assert.equal(brainOut, 0, 'Female brain protrudes outside cranial vault (' + brainOut + ' verts, max ' + maxOver.toFixed(2) + ' mm)');
    for (const pid of ['HRAF0448', 'HRAF0449']) {
      const p = parts.get(pid);
      const [lo, hi] = p.bounds;
      const heightMm = (hi[1] - lo[1]) * 1000;
      const maxAbsX = Math.max(Math.abs(lo[0]), Math.abs(hi[0])) * 1000;
      assert.ok(heightMm <= 65, pid + ' height ' + heightMm.toFixed(1) + ' mm exceeds 65 mm');
      assert.ok(maxAbsX <= 66, pid + ' lateral extent ' + maxAbsX.toFixed(1) + ' mm exceeds zygomatic arch');
      const v = xyz(p);
      const pt = new Vector3();
      for (let i = 0; i < v.length; i += 3) assert.ok(inside(pt.fromArray(v, i)), pid + ' extends outside skin');
    }
    console.log('Female cranial vault containment (max vs outer ' + maxOver.toFixed(2) + ' mm) and parotid fit passed.');
  }

  for (const [clavicle, scapula, humerus, tibia, talus] of [
    ['BH:CLAVICLE_LEFT', 'BH:SCAPULA_LEFT', 'BH:HUMERUS_LEFT', 'HRAF0954', 'BH:TALUS_LEFT'],
    ['BH:CLAVICLE_RIGHT', 'BH:SCAPULA_RIGHT', 'BH:HUMERUS_RIGHT', 'HRAF0927', 'BH:TALUS_RIGHT'],
  ]) {
    close('HRAF0824', clavicle, 2);
    close(clavicle, scapula, 4);
    close(scapula, humerus, 2);
    close(tibia, talus, 3);
  }
  console.log('Bilateral shoulder, elbow, wrist and ankle proximity passed.');
}
