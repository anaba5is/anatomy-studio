import * as T from 'three';
import type { Part } from './anatomy';

type Kind = 'bone' | 'muscle';
interface OrientationPart { index: number; kind: Kind }

// Take complete available groups in this order. A configured hidden side stays
// hidden even when the rest of that group is visible.
const groups: { kind: Kind; pattern: RegExp }[] = [
  { kind: 'bone', pattern: /^(?:(?:first|second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth|eleventh|twelfth) rib|rib (?:[1-9]|1[0-2]))$/ },
  { kind: 'bone', pattern: /^(?:manubrium|(?:body of )?sternum|clavicle)$/ },
  { kind: 'bone', pattern: /^(?:hip bone|ilium compact bone|sacrum)$/ },
  { kind: 'bone', pattern: /^(?:humerus|radius|ulna)$/ },
  { kind: 'bone', pattern: /^(?:femur|tibia)$/ },
  { kind: 'muscle', pattern: /^external oblique$/ },
  { kind: 'bone', pattern: /^(?:(?:ninth|tenth|eleventh|twelfth) thoracic vertebra|thoracic vertebra (?:9|10|11|12)|(?:first|second|third) lumbar vertebra|lumbar vertebra [1-3])$/ },
  { kind: 'bone', pattern: /^(?:frontal bone|parietal bone|occipital bone|mandible|cranium and maxilla)$/ },
  { kind: 'bone', pattern: /^scapula$/ },
];

export function planFadeOrientation(
  parts: readonly Part[], shown: readonly number[], selected: ReadonlySet<string>, skinVisible: boolean,
) {
  const available = groups.map((group) => ({ ...group, indices: [] as number[], triangles: 0 }));
  const names = new Set<string>();
  for (const index of shown) {
    const part = parts[index];
    if (selected.has(part.id)) continue;
    const raw = part.name.toLowerCase().trim();
    const name = raw.replace(/^(?:left|right) | \((?:left|right)\)$/g, '');
    const side = raw.match(/^(left|right) | \((left|right)\)$/);
    const key = `${name}:${side?.[1] ?? side?.[2] ?? ''}`;
    if (names.has(key)) continue;
    const isBone = part.system === 'skeletal' || part.system === 'borrowed';
    const isMuscle = part.system === 'muscular' || part.system === 'donor-muscle';
    const group = available.find(({ kind, pattern }) => (kind === 'bone' ? isBone : isMuscle) && pattern.test(name));
    if (!group) continue;
    names.add(key);
    group.indices.push(index);
    group.triangles += part.indexCount / 3;
  }
  const landmarks: OrientationPart[] = [];
  const remaining = skinVisible ? { bone: 143_000, muscle: 24_000 } : { bone: 112_000, muscle: 55_000 };
  for (const { kind, indices, triangles } of available) {
    if (landmarks.length + indices.length > 56 || triangles > remaining[kind]) continue;
    remaining[kind] -= triangles;
    for (const index of indices) landmarks.push({ index, kind });
  }
  return landmarks;
}

export function fadeOrientationLayer(scene: T.Scene) {
  const strength = { value: 0 };
  const vertexShader = `
    varying vec3 eye;
    varying vec3 facing;
    void main() {
      vec4 view = modelViewMatrix * vec4(position, 1.);
      eye = -view.xyz;
      facing = normalMatrix * normal;
      gl_Position = projectionMatrix * view;
    }
  `;
  const fragmentShader = `
    varying vec3 eye;
    varying vec3 facing;
    uniform vec3 ink;
    uniform float opacity;
    uniform float strength;
    void main() {
      vec3 n = normalize(facing);
      float rim = 1. - max(0., dot(n, normalize(eye)));
      float light = .6 + .42 * max(0., dot(n, normalize(vec3(-.5, .75, .85))));
      gl_FragColor = vec4(ink * light, strength * opacity * (.57 + .43 * rim));
      #include <colorspace_fragment>
    }
  `;
  function material(color: string, opacity: number) {
    return new T.ShaderMaterial({
      vertexShader, fragmentShader, uniforms: { strength, ink: { value: new T.Color(color) }, opacity: { value: opacity } },
      depthTest: false,
      depthWrite: false,
      blending: T.CustomBlending,
      blendSrc: T.SrcAlphaFactor,
      blendDst: T.OneMinusSrcAlphaFactor,
      blendSrcAlpha: T.OneFactor,
      blendDstAlpha: T.OneMinusSrcAlphaFactor,
    });
  }
  const materials = { bone: material('#827a70', 0.32), muscle: material('#9b8077', 0.27) };
  const meshes: T.Mesh[] = [];
  let used = 0;
  function update(landmarks: OrientationPart[], geometryAt: (i: number) => T.BufferGeometry | undefined) {
    used = 0;
    for (const { index, kind } of landmarks) {
      const geometry = geometryAt(index);
      if (!geometry) continue;
      let mesh = meshes[used];
      if (!mesh) {
        mesh = new T.Mesh(geometry, materials[kind]);
        mesh.renderOrder = -2;
        scene.add(mesh);
        meshes.push(mesh);
      }
      mesh.geometry = geometry;
      mesh.material = materials[kind];
      used++;
    }
    for (let i = 0; i < meshes.length; i++) meshes[i].visible = i < used && strength.value > 0;
  }
  function show(worldSpan: number) {
    const next = T.MathUtils.smoothstep(worldSpan, 0.25, 0.46);
    if (!!next !== !!strength.value) {
      for (let i = 0; i < used; i++) meshes[i].visible = next > 0;
    }
    strength.value = next;
  }
  function dispose() {
    for (const material of Object.values(materials)) material.dispose();
  }
  return { update, show, dispose };
}
