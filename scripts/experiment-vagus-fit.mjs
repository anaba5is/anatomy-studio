// Bounded, in-memory right-vagus experiment. No geometry or build files are written.
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { resolve } from "node:path";
import { Box3, Triangle, Vector3, Ray } from "three";
import { loadFit, windingTester } from "../scripts/lung-fit-tools.mjs";
import { crosses, crossingPoints, validateGeometry } from "../scripts/thorax-contact-tools.mjs";

assert.equal(process.argv.length, 2, "Set VAGUS_SOURCE_BLEND to override the source Blender file");
const sourcePath = process.env.VAGUS_SOURCE_BLEND;
const root = resolve(import.meta.dirname, "..");
// Read-only native-space check and transformed source spline control ranges.
const python = String.raw`
import sys;sys.dont_write_bytecode=True
import bpy,importlib.util,json,numpy as np
from pathlib import Path
from mathutils.bvhtree import BVHTree
spec=importlib.util.spec_from_file_location('imp','scripts/import-zanatomy-thorax.py');imp=importlib.util.module_from_spec(spec);spec.loader.exec_module(imp)
atlas=json.loads(imp.ATLAS_PATH.read_text());bufs=[(imp.MODELS_DIR/Path(c['url']).name).read_bytes() for c in atlas['chunks']];dep=bpy.context.evaluated_depsgraph_get();src=[];dst=[]
for name,pid in imp.LANDMARKS:
 src.append(imp.object_bbox_center(bpy.data.objects[name],dep));v,_=imp.read_bp3d_mesh(atlas,bufs,pid);dst.append((v.min(0)+v.max(0))/2)
scale,R,t=imp.fit_umeyama(np.array(src),np.array(dst));o=bpy.data.objects['Vagus nerve (X).r'];assert all(sp.type=='BEZIER' for sp in o.data.splines);ranges=[]
for sp in o.data.splines:
 pts=sp.bezier_points if sp.type=='BEZIER' else sp.points; y=[]
 for p in pts:
  for c in ([p.co,p.handle_left,p.handle_right] if sp.type=='BEZIER' else [p.co.to_3d()]):y.append((1000*(scale*(R@np.array(o.matrix_world@c))+t))[1])
 ranges.append([min(y),max(y)])
trunk=o.data.splines[2].bezier_points; ends=[float((1000*(scale*(R@np.array(o.matrix_world@p.co))+t))[1]) for p in [trunk[0],trunk[-1]]]
local=[]
for i,p in enumerate(trunk):
 v=1000*(scale*(R@np.array(o.matrix_world@p.co))+t)
 if 1350<v[1]<1370:local.append([i,v.tolist()])
def mesh(name):
 o=bpy.data.objects[name];e=o.evaluated_get(dep);m=e.to_mesh();m.calc_loop_triangles();v=[o.matrix_world@p.co for p in m.vertices];f=[tuple(t.vertices) for t in m.loop_triangles];tree=BVHTree.FromPolygons(v,f,all_triangles=True);e.to_mesh_clear();return v,f,tree
def edge(p,q,tri):
 d=q-p;e1=tri[1]-tri[0];e2=tri[2]-tri[0];h=d.cross(e2);det=e1.dot(h)
 if abs(det)<1e-14:return None
 inv=1/det;ss=p-tri[0];u=inv*ss.dot(h)
 if u<0 or u>1:return None
 v=inv*d.dot(ss.cross(e1))
 if v<0 or u+v>1:return None
 z=inv*e2.dot(ss.cross(e1));return p+d*z if 1e-7<z<1-1e-7 else None
av,at,A=mesh('Vagus nerve (X).r');bv,bt,B=mesh('Right main bronchus');hits=[];count=0
for ai,bi in A.overlap(B):
 x=[av[i] for i in at[ai]];y=[bv[i] for i in bt[bi]];found=[]
 for first,second in [(x,y),(y,x)]:
  for k in range(3):
   z=edge(first[k],first[(k+1)%3],second)
   if z is not None:found.append(z)
 if found:count+=1;hits.extend(1000*(scale*(R@np.array(z))+t) for z in found)
print('VAGUS_AUDIT_JSON='+json.dumps({'splines':len(ranges),'ranges':ranges,'trunkEndsY':ends,'trunkLocal':local,'sourcePairs':count,'sourceBounds':[np.min(hits,0).tolist(),np.max(hits,0).tolist()] if hits else None}))
`;
let native;
if (sourcePath) {
  assert.ok(existsSync(sourcePath), "VAGUS_SOURCE_BLEND does not exist");
  const proc = spawnSync(
    process.env.BLENDER_BIN ?? "blender",
    ["--background", sourcePath, "--python-expr", python],
    {
      cwd: root,
      encoding: "utf8",
      timeout: 45000,
      maxBuffer: 4_000_000,
      env: { ...process.env, PYTHONDONTWRITEBYTECODE: "1" },
    },
  );
  if (proc.error) throw proc.error;
  assert.equal(proc.status, 0, "Source inspection failed: " + proc.stderr.slice(-1200));
  const line = proc.stdout.split("\n").find((x) => x.startsWith("VAGUS_AUDIT_JSON="));
  assert.ok(line, "No source audit result");
  native = JSON.parse(line.slice("VAGUS_AUDIT_JSON=".length));
  assert.equal(native.splines, 21);
  assert.ok(
    native.trunkEndsY.every((y) => y < 1325 || y > 1395),
    "source trunk end enters displacement interval",
  );
  assert.ok(native.sourcePairs > 0, "source crossing negative control missing");
  assert.ok(
    native.ranges.filter((_, i) => i !== 2).every(([lo, hi]) => hi < 1325 || lo > 1395),
    "nontrunk source control enters displacement interval",
  );
  console.log("native source", JSON.stringify(native));
} else console.log("native source not requested: branch-origin preservation cannot be verified");

const { atlas, geo } = loadFit(),
  byId = new Map(atlas.parts.map((p) => [p.id, p]));
const part = byId.get("ZA:vagus-r");
assert.ok(part);
const original = geo(part);
validateGeometry(original, part.id);
const vertex = (pos, i) =>
  new Vector3(pos[3 * i] * 1000, pos[3 * i + 1] * 1000, pos[3 * i + 2] * 1000);
const faces = (pos, idx) =>
  Array.from({ length: idx.length / 3 }, (_, i) => {
    const v = [0, 1, 2].map((j) => vertex(pos, idx[3 * i + j]));
    return {
      v,
      box: new Box3().setFromPoints(v),
      indices: [idx[3 * i], idx[3 * i + 1], idx[3 * i + 2]],
    };
  });
const baseFaces = faces(original.pos, original.idx);
// Quantized coordinate identity handles duplicated render seams.
const key = (v) =>
  v
    .toArray()
    .map((x) => Math.round(x * 100000))
    .join(",");
const originalKeys = baseFaces.map((f) => new Set(f.v.map(key)));
const support = [1335, 1385],
  center = 1360,
  maxStep = 8;
const activeFaces = baseFaces
  .map((f, i) => (f.v.some((v) => v.y > support[0] && v.y < support[1]) ? i : -1))
  .filter((i) => i >= 0);
assert.ok(activeFaces.length > 0);
const box = new Box3();
for (const i of activeFaces) for (const v of baseFaces[i].v) box.expandByPoint(v);
box.expandByScalar(maxStep + 5);
const systems = new Set([
  "skeletal",
  "arterial",
  "venous",
  "cardiac",
  "respiratory",
  "nervous",
  "lymphatic",
  "digestive",
  "connective",
  "muscular",
]);
const obstacles = [];
let skippedDegenerate = 0;
for (const p of atlas.parts) {
  if (p.id === part.id || !systems.has(p.system)) continue;
  const pb = new Box3(
    new Vector3(...p.bounds[0]).multiplyScalar(1000),
    new Vector3(...p.bounds[1]).multiplyScalar(1000),
  ).expandByScalar(15);
  if (!pb.intersectsBox(box)) continue;
  const g = geo(p);
  for (const f of faces(g.pos, g.idx)) {
    if (!f.box.intersectsBox(box)) continue;
    if (new Triangle(...f.v).getArea() < 1e-10) {
      skippedDegenerate++;
      continue;
    }
    obstacles.push({ ...f, id: p.id, faceId: obstacles.length });
  }
}
assert.ok(
  obstacles.some((o) => o.id === "FJ2539"),
  "right bronchus absent",
);
const bronchus = geo(byId.get("FJ2539"));
function edgeTopology(mesh) {
  const edges = new Map();
  const point = (i) => key(vertex(mesh.pos, i));
  for (let i = 0; i < mesh.idx.length; i += 3) {
    const f = [point(mesh.idx[i]), point(mesh.idx[i + 1]), point(mesh.idx[i + 2])];
    for (let j = 0; j < 3; j++) {
      const edge = [f[j], f[(j + 1) % 3]].sort().join("|");
      edges.set(edge, (edges.get(edge) ?? 0) + 1);
    }
  }
  const counts = [...edges.values()];
  return {
    boundary: counts.filter((n) => n === 1).length,
    nonmanifold: counts.filter((n) => n > 2).length,
  };
}
const nerveTopology = edgeTopology(original),
  bronchusTopology = edgeTopology(bronchus);
assert.deepEqual(nerveTopology, { boundary: 0, nonmanifold: 0 }, "unexpected vagus topology");
const winding = windingTester(bronchus.pos, bronchus.idx);
function pairs(fs, only) {
  const set = new Set();
  for (const i of activeFaces)
    for (const o of obstacles) {
      if (only && !only(o.id)) continue;
      if (fs[i].box.intersectsBox(o.box) && crosses(fs[i].v, o.v)) set.add(`${i}|${o.faceId}`);
    }
  return set;
}
function selfPairs(fs) {
  const set = new Set();
  for (const i of activeFaces)
    for (let j = 0; j < fs.length; j++) {
      if (i >= j || [...originalKeys[i]].some((k) => originalKeys[j].has(k))) continue;
      if (fs[i].box.intersectsBox(fs[j].box) && crosses(fs[i].v, fs[j].v)) set.add(`${i}|${j}`);
    }
  // Also examine pairs where only the higher-index face is active.
  for (const i of activeFaces)
    for (let j = 0; j < i; j++) {
      if (activeFaces.includes(j) || [...originalKeys[i]].some((k) => originalKeys[j].has(k)))
        continue;
      if (fs[i].box.intersectsBox(fs[j].box) && crosses(fs[i].v, fs[j].v)) set.add(`${j}|${i}`);
    }
  return set;
}
const priorBronchus = pairs(baseFaces, (id) => id === "FJ2539"),
  priorOther = pairs(baseFaces, (id) => id !== "FJ2539"),
  priorSelf = selfPairs(baseFaces);
assert.equal(priorBronchus.size, 28, "unexpected baseline bronchus crossing count");
const changed = (before, after) => [...after].filter((x) => !before.has(x));
// A close source point posterior to the bronchus should see the bronchial
// surface anteriorly and should not be inside it. Source bronchus is nonmanifold;
// this is only a sampled ray/winding screen, not proof of anatomy.
function posteriorStats(pos) {
  const ray = new Ray(),
    hit = new Vector3(),
    tri = new Triangle();
  let projected = 0,
    incorrect = 0,
    inside = 0;
  const airway = obstacles.filter((o) => o.id === "FJ2539");
  for (let i = 0; i < pos.length; i += 3) {
    const p = vertex(pos, i / 3);
    if (p.y < 1338 || p.y > 1382) continue;
    if (Math.abs(winding(pos[i], pos[i + 1], pos[i + 2])) > 0.5) inside++;
    let plus = false,
      minus = false;
    for (const f of airway) {
      if (p.x < f.box.min.x || p.x > f.box.max.x || p.y < f.box.min.y || p.y > f.box.max.y)
        continue;
      tri.set(...f.v);
      ray.set(p, new Vector3(0, 0, 1));
      if (ray.intersectTriangle(tri.a, tri.b, tri.c, false, hit)) plus = true;
      ray.set(p, new Vector3(0, 0, -1));
      if (ray.intersectTriangle(tri.a, tri.b, tri.c, false, hit)) minus = true;
    }
    if (plus || minus) {
      projected++;
      if (!plus || minus) incorrect++;
    }
  }
  return { projected, notClearlyPosterior: incorrect, inside };
}
const a = [new Vector3(-1, -1, 0), new Vector3(1, -1, 0), new Vector3(0, 1, 0)];
const b = [new Vector3(0, 0, -1), new Vector3(0, 0, 1), new Vector3(0.5, 0, 1)];
assert.ok(crosses(a, b));
assert.ok(
  !crosses(
    a,
    b.map((p) => p.clone().add(new Vector3(0, 0, 10))),
  ),
);
const reversed = [a[0], a[2], a[1]];
const normal = (f) => new Triangle(...f).getNormal(new Vector3());
assert.ok(normal(a).dot(normal(reversed)) < 0);
// Preserve the separately fitted recurrent-nerve start relative to the vagus.
const recurrent = geo(byId.get("FIT:recurrent-laryngeal-r"));
const junction = Array.from({ length: 12 }, (_, i) => vertex(recurrent.pos, i))
  .reduce((sum, v) => sum.add(v), new Vector3())
  .divideScalar(12);
const nearPoint = new Vector3(),
  surfaceTriangle = new Triangle();
function junctionGap(fs) {
  let distance = Infinity;
  for (const f of fs)
    distance = Math.min(
      distance,
      surfaceTriangle
        .set(...f.v)
        .closestPointToPoint(junction, nearPoint)
        .distanceTo(junction),
    );
  return distance;
}
const originalJunctionGap = junctionGap(baseFaces);
assert.ok(originalJunctionGap < 1.5, "baseline recurrent junction");
const originalOutside = posteriorStats(original.pos);
console.log(
  "baseline",
  JSON.stringify({
    activeFaces: activeFaces.length,
    nerveTopology,
    bronchusTopology,
    obstacles: new Set(obstacles.map((x) => x.id)).size,
    obstacleTriangles: obstacles.length,
    skippedDegenerate,
    bronchusPairs: priorBronchus.size,
    otherPairs: priorOther.size,
    selfPairs: priorSelf.size,
    posterior: originalOutside,
    window: support,
    recurrentStartMm: junction.toArray().map((x) => +x.toFixed(3)),
    recurrentStartGapMm: +originalJunctionGap.toFixed(6),
  }),
);
function candidate(direction, amplitude) {
  const pos = Float32Array.from(original.pos);
  let maxShift = 0,
    moved = 0;
  for (let i = 0; i < pos.length; i += 3) {
    const y = pos[i + 1] * 1000;
    if (y <= support[0] || y >= support[1]) continue;
    const u = Math.abs(y - center) / 25,
      weight = (1 - u * u) ** 2; // compact C1 displacement; zero at both boundaries
    const delta = direction.clone().multiplyScalar(amplitude * weight);
    maxShift = Math.max(maxShift, delta.length());
    moved++;
    pos[i] += delta.x / 1000;
    pos[i + 1] += delta.y / 1000;
    pos[i + 2] += delta.z / 1000;
  }
  validateGeometry({ pos, idx: original.idx }, "candidate");
  let maxRatio = 1,
    minRatio = 1,
    minimumNormal = 1,
    flips = 0;
  const fs = faces(pos, original.idx);
  for (let i = 0; i < fs.length; i++) {
    const old = baseFaces[i].v,
      now = fs[i].v,
      n0 = normal(old),
      n1 = normal(now),
      dot = n0.dot(n1);
    minimumNormal = Math.min(minimumNormal, dot);
    if (dot <= 0) flips++;
    for (let j = 0; j < 3; j++) {
      const before = old[j].distanceTo(old[(j + 1) % 3]),
        after = now[j].distanceTo(now[(j + 1) % 3]);
      if (before) {
        const ratio = after / before;
        maxRatio = Math.max(maxRatio, ratio);
        minRatio = Math.min(minRatio, ratio);
      }
    }
  }
  for (let i = 0; i < pos.length; i += 3)
    if (original.pos[i + 1] * 1000 <= support[0] || original.pos[i + 1] * 1000 >= support[1])
      assert.deepEqual(
        [...pos.subarray(i, i + 3)],
        [...original.pos.subarray(i, i + 3)],
        "changed protected endpoint/branch",
      );
  assert.ok(maxShift <= amplitude + 0.001);
  return { pos, fs, maxShift, moved, maxRatio, minRatio, minimumNormal, flips };
}
const directions = [
  ["posterior", new Vector3(0, 0, -1)],
  ["right-lateral", new Vector3(-1, 0, 0)],
  ["posterior-lateral", new Vector3(-1, 0, -1).normalize()],
  ["anterior-control", new Vector3(0, 0, 1)],
];
const zero = candidate(new Vector3(0, 0, -1), 0);
assert.deepEqual(zero.pos, original.pos);
assert.deepEqual(
  pairs(zero.fs, (id) => id === "FJ2539"),
  priorBronchus,
);
assert.deepEqual(
  pairs(zero.fs, (id) => id !== "FJ2539"),
  priorOther,
);
assert.deepEqual(selfPairs(zero.fs), priorSelf);
for (const [direction, vector] of directions)
  for (const amount of direction === "anterior-control" ? [4] : [1, 2, 4, 8]) {
    const c = candidate(vector, amount),
      target = pairs(c.fs, (id) => id === "FJ2539"),
      other = pairs(c.fs, (id) => id !== "FJ2539"),
      self = selfPairs(c.fs),
      posterior = posteriorStats(c.pos);
    const newOther = changed(priorOther, other),
      newSelf = changed(priorSelf, self),
      reasons = [];
    const gap = junctionGap(c.fs);
    assert.ok(Math.abs(gap - originalJunctionGap) < 1e-7, "recurrent junction distance changed");
    if (target.size) reasons.push("bronchus crossings remain");
    if (newOther.length) reasons.push("new adjacent crossing pairs");
    if (newSelf.length) reasons.push("new self crossings");
    if (c.flips || c.minRatio < 0.8 || c.maxRatio > 1.25)
      reasons.push("face reversal or >25% edge strain");
    if (posterior.inside || !posterior.projected || posterior.notClearlyPosterior)
      reasons.push("posterior/containment screen inconclusive or failed");
    if (!native) reasons.push("source branch controls unavailable");
    const addedById = {},
      examples = {};
    for (const x of newOther) {
      const [nerveIndex, obstacleIndex] = x.split("|").map(Number),
        obstacle = obstacles[obstacleIndex],
        id = obstacle.id;
      addedById[id] = (addedById[id] ?? 0) + 1;
      if (!examples[id]) {
        const point = crossingPoints(c.fs[nerveIndex].v, obstacle.v)[0];
        if (point) examples[id] = point.toArray().map((v) => +v.toFixed(3));
      }
    }
    if (direction === "anterior-control") {
      assert.ok(target.size > 0, "negative control unexpectedly cleared the bronchus");
      assert.ok(newOther.length > 0, "negative control failed to detect adjacent crossings");
      assert.ok(
        reasons.includes("bronchus crossings remain") &&
          reasons.includes("new adjacent crossing pairs"),
        "negative control did not fail on measured geometry",
      );
    }
    console.log(
      JSON.stringify({
        direction,
        amount,
        rejected: !!reasons.length,
        reasons,
        moved: c.moved,
        maxShift: +c.maxShift.toFixed(3),
        edgeRatio: [+c.minRatio.toFixed(3), +c.maxRatio.toFixed(3)],
        normalMin: +c.minimumNormal.toFixed(3),
        flips: c.flips,
        recurrentStartGapMm: +gap.toFixed(6),
        bronchusPairs: target.size,
        newOther: newOther.length,
        addedById,
        examples,
        newSelf: newSelf.length,
        posterior,
      }),
    );
  }
