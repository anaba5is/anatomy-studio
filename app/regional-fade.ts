import * as T from 'three';
import type { Part, SceneState } from './anatomy';
import { contextMaterial } from './context-surface.ts';

const limits = { bone: 8, muscle: 5, organ: 6, artery: 3, vein: 2, nerve: 3, other: 3 };
const opacity = { bone: 0.36, muscle: 0.23, organ: 0.37, artery: 0.4, vein: 0.4, nerve: 0.37, other: 0.3 };
type LandmarkKind = keyof typeof limits;
const triangleBudget = { bone: 48_000, soft: 102_000 };

function landmarkKind(system: Part['system']): LandmarkKind {
  switch (system) {
    case 'skeletal': case 'borrowed': return 'bone';
    case 'muscular': case 'donor-muscle': return 'muscle';
    case 'arterial': return 'artery';
    case 'venous': return 'vein';
    case 'nervous': return 'nerve';
    case 'connective': case 'lymphatic': return 'other';
    default: return 'organ';
  }
}

export function canFadeRegion(state: SceneState, spread: number) {
  return !!state.ghost && !state.isolate && !state.clip && !state.dissection && !state.hideHints &&
    !state.monochrome && spread === 0 && state.explode === 0 && !Object.keys(state.offsets ?? {}).length;
}

interface Landmark {
  index: number;
  kind: LandmarkKind;
}

export interface RegionalFadePlan {
  target: T.Box3;
  radius: number;
  landmarks: Landmark[];
}

/** Choose from the current scene membership, also during progressive loading. */
export function planRegionalFade(
  parts: readonly Part[],
  bounds: readonly T.Box3[],
  shown: readonly number[],
  selected: ReadonlySet<string>,
  outerSkin: readonly boolean[],
): RegionalFadePlan | undefined {
  const target = new T.Box3();
  for (const i of shown) {
    if (selected.has(parts[i].id)) target.union(bounds[i]);
  }
  if (target.isEmpty()) return;
  const span = target.getSize(new T.Vector3()).length();
  // Very large or dispersed selections have no single anatomical neighborhood.
  if (span > 0.8) return;
  const radius = T.MathUtils.clamp(0.11 + span * 0.36, 0.125, 0.23);
  const center = target.getCenter(new T.Vector3());
  const position = new T.Vector3();
  const candidates = [];
  for (const i of shown) {
    const part = parts[i];
    if (selected.has(part.id) || outerSkin[i] || part.id.startsWith('GUIDE:')) continue;
    const { min, max } = bounds[i];
    const gap = position.set(
      Math.max(0, min.x - target.max.x, target.min.x - max.x),
      Math.max(0, min.y - target.max.y, target.min.y - max.y),
      Math.max(0, min.z - target.max.z, target.min.z - max.z),
    ).length();
    if (gap >= radius * 0.84) continue;
    const centerGap = bounds[i].getCenter(position).distanceTo(center);
    const extent = bounds[i].getSize(position).length();
    const prominence = Math.min(extent, 0.14) * 0.24;
    candidates.push({ index: i, kind: landmarkKind(part.system), score: gap + centerGap * 0.42 - prominence });
  }
  candidates.sort((a, b) => a.score - b.score || a.index - b.index);
  const remaining = { ...limits };
  const landmarks: Landmark[] = [];
  const triangles = { ...triangleBudget };
  const names = new Set<string>();
  for (const { index, kind } of candidates) {
    const part = parts[index];
    const name = part.name.toLowerCase();
    const count = part.indexCount / 3;
    const budget = kind === 'bone' ? 'bone' : 'soft';
    if (!remaining[kind] || count > triangles[budget] || names.has(name)) continue;
    remaining[kind]--;
    triangles[budget] -= count;
    names.add(name);
    landmarks.push({ index, kind });
  }
  return { target, radius, landmarks };
}

const blend = {
  blending: T.CustomBlending,
  blendSrc: T.SrcAlphaFactor,
  blendDst: T.OneMinusSrcAlphaFactor,
  blendSrcAlpha: T.OneFactor,
  blendDstAlpha: T.OneMinusSrcAlphaFactor,
};

// Identical vertex transforms and distance falloff in the depth and color pass.
const vertexShader = `
  varying vec3 location;
  varying vec3 eye;
  varying vec3 facing;
  void main() {
    location = (modelMatrix * vec4(position, 1.)).xyz;
    vec4 view = modelViewMatrix * vec4(position, 1.);
    eye = -view.xyz;
    facing = normalMatrix * normal;
    gl_Position = projectionMatrix * view;
  }
`;
const fadeStart = 0.52;
const minimumPresence = 0.08;

export function isVisibleFadePoint(plan: RegionalFadePlan, point: T.Vector3) {
  return 1 - T.MathUtils.smoothstep(plan.target.distanceToPoint(point) / plan.radius, fadeStart, 1) >= minimumPresence;
}

const rangeShader = `
  varying vec3 location;
  uniform vec3 targetMin;
  uniform vec3 targetMax;
  uniform float radius;
  float presence() {
    vec3 outside = max(max(targetMin - location, location - targetMax), vec3(0.));
    float proximity = 1. - smoothstep(${fadeStart}, 1., length(outside) / radius);
    if (proximity < ${minimumPresence}) discard;
    return proximity;
  }
`;

export function regionalFadeLayer(scene: T.Scene) {
  const region = { targetMin: { value: new T.Vector3() }, targetMax: { value: new T.Vector3() }, radius: { value: 1 } };
  const depth = new T.ShaderMaterial({
    uniforms: region, vertexShader, colorWrite: false,
    fragmentShader: `${rangeShader}
      void main() {
        presence();
        gl_FragColor = vec4(0.);
      }
    `,
  });
  const colors = new Map<string, T.ShaderMaterial>();
  const shell = contextMaterial(true);
  shell.side = T.FrontSide;
  const envelope = new T.Mesh(undefined, shell);
  envelope.visible = false;
  envelope.renderOrder = -3;
  scene.add(envelope);

  function shading(key: string, color: T.Color, kind: LandmarkKind) {
    const cached = colors.get(key);
    if (cached) return cached;
    const ink = color.clone().lerp(new T.Color('#9c9084'), 0.43);
    const material = new T.ShaderMaterial({
      ...blend,
      depthWrite: false,
      depthFunc: T.EqualDepth,
      uniforms: { ...region, ink: { value: ink }, opacity: { value: opacity[kind] } },
      vertexShader,
      fragmentShader: `${rangeShader}
        varying vec3 eye;
        varying vec3 facing;
        uniform vec3 ink;
        uniform float opacity;
        void main() {
          float weight = presence();
          vec3 n = normalize(facing);
          float highlight = max(0., dot(n, normalize(vec3(-.5, .75, .85))));
          float fill = max(0., dot(n, normalize(vec3(.75, .17, .6))));
          float rim = 1. - max(0., dot(n, normalize(eye)));
          vec3 lit = ink * (.48 + .67 * highlight + .19 * fill) + vec3(.04) * rim;
          gl_FragColor = vec4(lit, opacity * weight);
          #include <colorspace_fragment>
        }
      `,
    });
    colors.set(key, material);
    return material;
  }

  const pool: { depth: T.Mesh; color: T.Mesh }[] = [];
  const rendered = new Map<number, T.Mesh>();
  function update(
    plan: RegionalFadePlan | undefined,
    geometryAt: (index: number) => T.BufferGeometry | undefined,
    colorAt: (index: number) => { key: string; color: T.Color },
    skin?: { index: number; opacity: number },
  ) {
    rendered.clear();
    for (const pair of pool) pair.depth.visible = pair.color.visible = false;
    envelope.visible = false;
    if (!plan) return;
    region.targetMin.value.copy(plan.target.min);
    region.targetMax.value.copy(plan.target.max);
    region.radius.value = plan.radius;
    if (skin && skin.opacity > 0) {
      const geometry = geometryAt(skin.index);
      if (geometry) {
        envelope.geometry = geometry;
        envelope.visible = true;
        shell.uniforms.strength.value = Math.min(0.32, skin.opacity * 1.55);
        shell.uniforms.wash.value = Math.min(0.045, skin.opacity * 0.13);
      }
    }
    for (const { index, kind } of plan.landmarks) {
      const geometry = geometryAt(index);
      if (!geometry) continue;
      const slot = rendered.size;
      let pair = pool[slot];
      if (!pair) {
        pair = { depth: new T.Mesh(geometry, depth), color: new T.Mesh(geometry, depth) };
        pool.push(pair);
        scene.add(pair.depth, pair.color);
      }
      const { key, color } = colorAt(index);
      pair.depth.geometry = pair.color.geometry = geometry;
      pair.color.material = shading(`${key}:${kind}`, color, kind);
      // The selected solid has drawn at order 0. Record the closest visible
      // landmark in each layer, then blend just that surface into the view.
      // A nearer soft tissue can tint a bone or the selection behind it.
      pair.depth.renderOrder = kind === 'bone' ? 10 : 12;
      pair.color.renderOrder = pair.depth.renderOrder + 1;
      pair.depth.visible = pair.color.visible = true;
      rendered.set(index, pair.color);
    }
  }
  function theme(dark: boolean) {
    if (dark) shell.uniforms.ink.value.set(0.78, 0.73, 0.66);
    else shell.uniforms.ink.value.set(0.48, 0.4, 0.35);
  }
  function dispose() {
    depth.dispose();
    shell.dispose();
    for (const material of colors.values()) material.dispose();
  }
  return { rendered, update, theme, dispose };
}
