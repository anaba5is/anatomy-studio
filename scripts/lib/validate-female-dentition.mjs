import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { triangleSweep } from './preserve-mesh-clearance.mjs';

// The two HRA parts each contain an arch. Find connected teeth using their
// original indices. Coincident points in neighboring teeth must stay separate.
function labelTeeth(mesh, lower, teeth) {
  const { id, positions, indices } = mesh;
  const parent = Int32Array.from({ length: positions.length / 3 }, (_, i) => i);
  function root(i) {
    while (parent[i] !== i) {
      parent[i] = parent[parent[i]];
      i = parent[i];
    }
    return i;
  }
  for (let i = 0; i < indices.length; i += 3) {
    const a = root(indices[i]);
    parent[root(indices[i + 1])] = a;
    parent[root(indices[i + 2])] = a;
  }
  const groups = new Map();
  for (let i = 0; i < parent.length; i++) {
    const key = root(i);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(i);
  }
  assert.equal(groups.size, 14, id + ' should contain 14 independent tooth meshes');
  const labels = new Uint8Array(parent.length);
  for (const vertices of groups.values()) {
    const heights = vertices.map(i => positions[i * 3 + 1] * 1000);
    const lo = Math.min(...heights), hi = Math.max(...heights);
    assert.ok(hi - lo > 10 && hi - lo < 30, id + ' has a truncated or displaced tooth');
    const apex = lower ? lo : hi;
    const span = lower ? hi - lo : lo - hi;
    const label = teeth.length;
    teeth.push({ id, lower, height: y => (y - apex) / span, best: 0 });
    for (const i of vertices) labels[i] = label;
  }
  return { ...mesh, labels };
}

// Sockets are voids. Bound the point-to-triangle distance to the surrounding
// bone, rather than counting vertices embedded in a solid jaw. Only triangles
// in XY buckets intersecting the 0.5 mm search window can qualify.
function checkSockets(row, teeth, jaw) {
  const { buckets, cell, key } = jaw;
  const p = new Vector3(), nearest = new Vector3();
  const radius = 0.0005;
  let count = 0, max = 0;
  for (let i = 0; i < row.labels.length; i++) {
    p.fromArray(row.positions, i * 3);
    if (teeth[row.labels[i]].height(p.y * 1000) > 0.4) continue;
    let best = Infinity;
    for (let x = cell(p.x - radius); x <= cell(p.x + radius); x++) {
      for (let y = cell(p.y - radius); y <= cell(p.y + radius); y++) {
        for (const { face } of buckets.get(key(x, y)) ?? []) {
          const { a, b, c } = face;
          if (p.z + radius < Math.min(a.z, b.z, c.z) || p.z - radius > Math.max(a.z, b.z, c.z)) continue;
          best = Math.min(best, face.closestPointToPoint(p, nearest).distanceToSquared(p));
        }
      }
    }
    assert.ok(best <= radius ** 2, row.id + ' root vertex ' + i + ' has no socket wall within 0.5 mm');
    assert.ok(best > 0.00002 ** 2, row.id + ' root vertex ' + i + ' has lost socket clearance');
    max = Math.max(max, best);
    count++;
  }
  return count + ' vertices, maximum gap ' + (1000 * Math.sqrt(max)).toFixed(3) + ' mm';
}

// Orthographic, double-sided projection. Rasterizing each triangle's bounding
// rectangle avoids tracing a separate ray through the whole skull per pixel.
// This fixed 96 x 56 mm field covers both arches in the HRA reference frame.
const scale = 8, width = 96 * scale, height = 56 * scale;
const rowY = y => 1461 + (y + 0.5) / scale;

function draw(mesh, angle, depth, owners, teeth, cover) {
  const { positions, indices, labels } = mesh;
  const c = Math.cos(angle * Math.PI / 180), s = Math.sin(angle * Math.PI / 180);
  const projected = new Float64Array(positions.length);
  for (let i = 0; i < positions.length; i += 3) {
    const x = positions[i] * 1000 - 2, z = positions[i + 2] * 1000 - 5;
    const u = (c * x - s * z) * scale + width / 2 - 0.5;
    const v = (positions[i + 1] * 1000 - 1461) * scale - 0.5;
    if (labels) assert.ok(u >= 0 && u < width && v >= 0 && v < height, mesh.id + ' leaves the dental field');
    projected[i] = u;
    projected[i + 1] = v;
    projected[i + 2] = s * x + c * z;
  }
  for (let j = 0; j < indices.length; j += 3) {
    const a = indices[j] * 3, b = indices[j + 1] * 3, d = indices[j + 2] * 3;
    const ax = projected[a], ay = projected[a + 1], az = projected[a + 2];
    const bx = projected[b], by = projected[b + 1], dx = projected[d], dy = projected[d + 1];
    const y0 = Math.max(0, Math.ceil(Math.min(ay, by, dy)));
    const y1 = Math.min(height - 1, Math.floor(Math.max(ay, by, dy)));
    if (y0 > y1) continue;
    const x0 = Math.max(0, Math.ceil(Math.min(ax, bx, dx)));
    const x1 = Math.min(width - 1, Math.floor(Math.max(ax, bx, dx)));
    if (x0 > x1) continue;
    const ux = bx - ax, uy = by - ay, uz = projected[b + 2] - az;
    const vx = dx - ax, vy = dy - ay, vz = projected[d + 2] - az;
    const det = ux * vy - uy * vx;
    if (!det) continue;
    const label = labels?.[indices[j]];
    for (let y = y0; y <= y1; y++) {
      const root = label && teeth[label].height(rowY(y)) < 0.4;
      for (let x = x0; x <= x1; x++) {
        const u = ((x - ax) * vy - (y - ay) * vx) / det;
        if (u < 0 || u > 1) continue;
        const v = ((y - ay) * ux - (x - ax) * uy) / det;
        if (v < 0 || u + v > 1) continue;
        const z = az + u * uz + v * vz;
        const pixel = y * width + x;
        // Require the same jaw or gum to protect every deep sample. Another
        // tooth or the opposite arch must not hide a deficient socket.
        if (root && z > cover[pixel]) assert.fail(mesh.id + ' exposes a root at ' + angle + ' degrees');
        if (z > depth[pixel]) {
          depth[pixel] = z;
          if (label) owners[pixel] = label;
        }
      }
    }
  }
}

// A tooth can pass through a socket wall even when its vertices are near
// that wall. Check the actual triangles, including the interior of each face.
function checkDentalContacts(arches, mesh) {
  const visit = triangleSweep({
    inRegion: box => box.min.y <= 1520 && box.max.y >= 1458 && box.max.z >= -30,
    onCross: (a, b) => assert.fail(a.id + ' crosses ' + b.id),
  });
  // The four dental surfaces must be disjoint and free of folds. Test
  // their neighbors against them without treating all soft-tissue contacts
  // in the atlas as errors.
  for (const { gum, row } of arches) {
    visit(row, true);
    visit(gum, true);
  }
  for (const { jaw } of arches) visit(jaw, false);
  for (const n of [452, 453, 454, 455, 458, 459, 460, 461, 462, 463, 464])
    visit(mesh('HRAF0' + n), false);
}

// The source does not mark the cemento-enamel junction. The apical 40% and
// the outermost quarter of tooth height are regression regions for this model.
export function validateFemaleDentition(parts, xyz, buffers, surface) {
  function mesh(id) {
    const part = parts.get(id);
    assert.ok(part, id + ' missing from the composite');
    const positions = xyz(part);
    const file = buffers.get(part.chunk);
    const indices = new Uint32Array(file.buffer, file.byteOffset + part.indices, part.indexCount);
    return { id, positions, indices };
  }
  const teeth = [null];
  const arches = [
    { jaw: mesh('BH:SKULL_MANDIBLE'), gum: mesh('HRAF0457'), row: labelTeeth(mesh('HRAF0465'), true, teeth) },
    { jaw: mesh('BH:SKULL_CRANIAL_MAXILLA'), gum: mesh('HRAF0456'), row: labelTeeth(mesh('HRAF0466'), false, teeth) },
  ];
  checkDentalContacts(arches, mesh);
  const support = arches.map(({ row, jaw }) => checkSockets(row, teeth, surface(parts.get(jaw.id), 500)));
  const cover = new Float64Array(width * height);
  const depth = new Float64Array(cover.length);
  const owners = new Uint8Array(cover.length);
  for (const angle of [-85, -55, -30, 0, 30, 55, 85]) {
    depth.fill(-Infinity);
    owners.fill(0);
    for (const { jaw, gum, row } of arches) {
      cover.fill(-Infinity);
      draw(jaw, angle, cover);
      draw(gum, angle, cover);
      for (let i = 0; i < cover.length; i++) {
        if (cover[i] > depth[i]) {
          depth[i] = cover[i];
          owners[i] = 0;
        }
      }
      draw(row, angle, depth, owners, teeth, cover);
    }
    const crowns = new Uint32Array(teeth.length);
    for (let i = 0; i < owners.length; i++) {
      const label = owners[i];
      if (label && teeth[label].height(rowY(Math.floor(i / width))) > 0.75) crowns[label]++;
    }
    let lower = 0, upper = 0;
    for (let i = 1; i < teeth.length; i++) {
      const area = crowns[i] / scale ** 2;
      teeth[i].best = Math.max(teeth[i].best, area);
      if (teeth[i].lower) lower += area;
      else upper += area;
    }
    assert.ok(lower > 150 && upper > 150, 'Crown area lost at ' + angle + ' degrees');
  }
  for (const tooth of teeth.slice(1))
    assert.ok(tooth.best > 12, tooth.id + ' has a crown hidden across all seven views');
  console.log('Checked 28 teeth in seven views. Lower ' + support[0] + '. Upper ' + support[1] + '.');
}
