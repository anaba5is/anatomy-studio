import { isOuterSkin, type ClipAxis, type Part, type SceneState } from "./anatomy.ts";

// CT is registered to an assembled reference. Never imply a displaced
// structure or an illustrative marker was segmented in the scan.
export function canPairCT(scene: SceneState, grabbing: boolean) {
  if (grabbing) return false;
  if (scene.isolate) return true;
  return !scene.explode && !Object.values(scene.offsets ?? {}).some((v) => v.some((n) => n !== 0));
}

export function ctFootprint(
  frame: { width: number; height: number; xMin: number; xMax: number; zMin: number; zMax: number },
  bounds: [number[], number[]],
) {
  const [lo, hi] = bounds;
  const { width, height, xMin, xMax, zMin, zMax } = frame;
  if (hi[0] <= xMin || lo[0] >= xMax || hi[2] <= zMin || lo[2] >= zMax) return null;
  const x = (v: number) => Math.min(width, Math.max(0, ((v - xMin) * width) / (xMax - xMin)));
  const y = (v: number) => Math.min(height, Math.max(0, ((zMax - v) * height) / (zMax - zMin)));
  const left = x(lo[0]),
    top = y(hi[2]),
    right = x(hi[0]),
    bottom = y(lo[2]);
  return {
    x: left,
    y: top,
    width: right - left,
    height: bottom - top,
    cx: (left + right) / 2,
    cy: (top + bottom) / 2,
  };
}

// Match the renderer's bounds for assembled anatomy. The panel and the initial
// cut need the same padding and skin exclusions as the clipping plane.
export function sectionBounds(parts: Map<string, Part>, ids: string[], axis: ClipAxis) {
  const i = 'xyz'.indexOf(axis);
  const visible = ids.map(id => parts.get(id)).filter((p): p is Part => !!p);
  const solid = visible.some(p => !isOuterSkin(p));
  let lo = Infinity, hi = -Infinity;
  for (const p of visible) {
    if (solid && isOuterSkin(p)) continue;
    lo = Math.min(lo, p.bounds[0][i]);
    hi = Math.max(hi, p.bounds[1][i]);
  }
  if (!Number.isFinite(lo) || !Number.isFinite(hi)) return null;
  const pad = Math.max(0.002, (hi - lo) * 0.01);
  return { lo: lo - pad, hi: hi + pad };
}
export const axialBounds = (parts: Map<string, Part>, ids: string[]) => sectionBounds(parts, ids, 'y');

const T8 = /^(eighth thoracic vertebra|thoracic vertebra 8)$/i;

// Open on something worth seeing: the selected structure, then the middle of a
// region, then the heart at T8 when the trunk is in view.
export function initialCut(parts: Map<string, Part>, visible: string[], scene: SceneState) {
  if (!canPairCT(scene, false)) return 0.55;
  const body = axialBounds(parts, visible);
  if (!body) return 0.55;
  const at = (y: number) => Math.min(1, Math.max(0, (y - body.lo) / (body.hi - body.lo)));
  const height = body.hi - body.lo;
  const target = axialBounds(parts, scene.selected);
  // A whole system spans the body. Its center is an arbitrary place to cut.
  if (target && target.hi - target.lo < Math.max(0.6, height * 0.6)) return at((target.lo + target.hi) / 2);
  if (height < 0.75) return 0.5;
  for (const { name, bounds } of parts.values()) {
    if (T8.test(name)) return at((bounds[0][1] + bounds[1][1]) / 2);
  }
  return 0.55;
}
