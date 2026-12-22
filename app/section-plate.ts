import * as T from 'three';
import type { ClipAxis } from './anatomy';
import type { Insets } from './scene-math';
import { clipLabel, holdClip } from './section-bridge';

// The visible half of the cross-section tool: a thin plate on the cut, a
// contour of the part that was taken away, and a handle that moves the cut.
// Nothing here enters the raycaster or the camera bounds.
const VECTOR: Record<ClipAxis, T.Vector3> = {
  x: new T.Vector3(1, 0, 0),
  y: new T.Vector3(0, 1, 0),
  z: new T.Vector3(0, 0, 1),
};
const PLANE: Record<ClipAxis, [ClipAxis, ClipAxis]> = { x: ['z', 'y'], y: ['x', 'z'], z: ['x', 'y'] };
const INK = new T.Color('#171918'), PAPER = new T.Color('#f3f4f2');

function plateMaterial() {
  return new T.ShaderMaterial({
    uniforms: { ink: { value: INK }, size: { value: new T.Vector2(1, 1) } },
    vertexShader: `
      uniform vec2 size;
      varying vec2 at;
      void main() {
        at = position.xy * size;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }
    `,
    fragmentShader: `
      uniform vec3 ink;
      uniform vec2 size;
      varying vec2 at;
      void main() {
        vec2 q = abs(at) - size * .5 + .012;
        float edge = length(max(q, 0.)) + min(max(q.x, q.y), 0.) - .012;
        float px = max(fwidth(edge), 1e-6);
        if (edge > 0.) discard;
        float line = 1. - smoothstep(1.4, 2.4, -edge / px);
        gl_FragColor = vec4(ink, mix(.04, .5, line));
      }
    `,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    toneMapped: false,
  });
}

function ghostMaterial() {
  return new T.ShaderMaterial({
    uniforms: {
      ink: { value: INK },
      plane: { value: new T.Vector4() },
      low: { value: new T.Vector3() },
      high: { value: new T.Vector3() },
    },
    vertexShader: `
      varying vec3 eye;
      varying vec3 n;
      varying vec3 at;
      void main() {
        at = position;
        vec4 p = modelViewMatrix * vec4(position, 1.);
        eye = -p.xyz;
        n = normalMatrix * normal;
        gl_Position = projectionMatrix * p;
      }
    `,
    fragmentShader: `
      uniform vec3 ink;
      uniform vec4 plane;
      uniform vec3 low;
      uniform vec3 high;
      varying vec3 eye;
      varying vec3 n;
      varying vec3 at;
      void main() {
        if (dot(plane.xyz, at) + plane.w > 0.) discard;
        vec3 inside = min(at - low, high - at);
        float fade = smoothstep(0., .03, min(inside.x, min(inside.y, inside.z)));
        float rim = 1. - smoothstep(.0, .5, abs(dot(normalize(eye), normalize(n))));
        gl_FragColor = vec4(ink, (.012 + .2 * rim * rim) * fade);
      }
    `,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    toneMapped: false,
  });
}

export interface PlateState {
  axis: ClipAxis;
  coordinate: number;
  /** Clipping plane, positive on the side that stays. */
  plane: T.Plane;
  bounds: T.Box3;
  /** Extent of the structures that the cut passes through. */
  face: T.Box3;
  low: number;
  high: number;
  dark: boolean;
  ghost: T.BufferGeometry[];
}

export function createSectionPlate(
  scene: T.Scene,
  host: HTMLElement,
  move: (position: number) => void,
) {
  const material = plateMaterial();
  const plate = new T.Mesh(new T.PlaneGeometry(1, 1), material);
  plate.frustumCulled = false;
  plate.renderOrder = 6;
  const shade = ghostMaterial();
  const ghosts: T.Mesh[] = [];
  const empty = new T.BufferGeometry();
  scene.add(plate);

  // Pointer only. The panel's track is the same control for a keyboard.
  const handle = document.createElement('div');
  handle.className = 'section-handle';
  handle.setAttribute('aria-hidden', 'true');
  handle.dataset.sectionHandle = '';
  const grip = document.createElement('i');
  const text = document.createElement('span');
  handle.append(grip, text);
  host.appendChild(handle);

  let state: PlateState | undefined;
  const anchor = new T.Vector3(), other = new T.Vector3(), right = new T.Vector3();
  const travel = new T.Vector2(1, 0);
  let grab: { id: number; x: number; y: number; from: number; travel: T.Vector2 } | undefined;

  function end(event: PointerEvent) {
    if (grab?.id !== event.pointerId) return;
    grab = undefined;
    delete handle.dataset.held;
    holdClip(false);
  }
  handle.addEventListener('pointerdown', (event) => {
    if (!state || grab || (event.pointerType === 'mouse' && event.button)) return;
    event.preventDefault();
    event.stopPropagation();
    handle.setPointerCapture(event.pointerId);
    grab = { id: event.pointerId, x: event.clientX, y: event.clientY, from: state.coordinate, travel: travel.clone() };
    handle.dataset.held = '';
    holdClip(true);
  });
  handle.addEventListener('pointermove', (event) => {
    if (!state || grab?.id !== event.pointerId) return;
    const along = ((event.clientX - grab.x) * grab.travel.x + (event.clientY - grab.y) * grab.travel.y) / grab.travel.lengthSq();
    move((grab.from + along - state.low) / (state.high - state.low));
  });
  handle.addEventListener('pointerup', end);
  handle.addEventListener('pointercancel', end);
  handle.addEventListener('lostpointercapture', end);

  return {
    update(next: PlateState | undefined) {
      state = next;
      plate.visible = !!next;
      handle.hidden = !next;
      if (!next) {
        for (const ghost of ghosts) {
          ghost.visible = false;
          ghost.geometry = empty;
        }
        if (grab) {
          grab = undefined;
          holdClip(false);
        }
        return;
      }
      const { axis, coordinate, bounds, face } = next;
      const [u, v] = PLANE[axis];
      const margin = Math.max(0.008, Math.min(0.03, (face.max[u] - face.min[u]) * 0.08));
      const width = face.max[u] - face.min[u] + 2 * margin;
      const height = face.max[v] - face.min[v] + 2 * margin;
      face.getCenter(plate.position);
      plate.position[axis] = coordinate;
      plate.rotation.set(axis === 'y' ? -Math.PI / 2 : 0, axis === 'x' ? Math.PI / 2 : 0, 0);
      plate.scale.set(width, height, 1);
      material.uniforms.size.value.set(width, height);
      material.uniforms.ink.value = shade.uniforms.ink.value = next.dark ? PAPER : INK;
      const { normal, constant } = next.plane;
      shade.uniforms.plane.value.set(normal.x, normal.y, normal.z, constant);
      shade.uniforms.low.value.copy(bounds.min).subScalar(0.06);
      shade.uniforms.high.value.copy(bounds.max).addScalar(0.06);
      while (ghosts.length < next.ghost.length) {
        const mesh = new T.Mesh(empty, shade);
        mesh.matrixAutoUpdate = false;
        mesh.renderOrder = 5;
        ghosts.push(mesh);
        scene.add(mesh);
      }
      ghosts.forEach((ghost, i) => {
        ghost.visible = i < next.ghost.length;
        ghost.geometry = next.ghost[i] ?? empty;
      });
    },
    /** Keep the handle on the right-hand edge of the plate, inside the free area. */
    place(camera: T.PerspectiveCamera, w: number, h: number, frame: Insets) {
      if (!state) return;
      const { axis } = state;
      const [u, v] = PLANE[axis];
      right.setFromMatrixColumn(camera.matrixWorld, 0);
      const du = right[u], dv = right[v];
      const reach = Math.min(
        plate.scale.x / 2 / Math.max(Math.abs(du), 1e-4),
        plate.scale.y / 2 / Math.max(Math.abs(dv), 1e-4),
      );
      anchor.copy(plate.position);
      anchor[u] += du * reach;
      anchor[v] += dv * reach;
      other.copy(anchor).addScaledVector(VECTOR[axis], 0.05).project(camera);
      anchor.project(camera);
      if (!grab) {
        travel.set(((other.x - anchor.x) * w) / 0.1, (-(other.y - anchor.y) * h) / 0.1);
        // Looking straight down the axis leaves no direction to drag along.
        const least = (0.3 * h) / 0.9;
        if (travel.length() < least) {
          if (travel.length() < 1) travel.set(0, axis === 'y' ? -1 : 1);
          travel.setLength(least);
        }
      }
      const x = T.MathUtils.clamp(((anchor.x + 1) * w) / 2, frame.left + 20, w - frame.right - 24);
      const y = T.MathUtils.clamp(((1 - anchor.y) * h) / 2, frame.top + 28, h - frame.bottom - 28);
      handle.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
      grip.style.transform = `rotate(${Math.round(T.MathUtils.radToDeg(Math.atan2(travel.y, travel.x)) + 90)}deg)`;
      const label = clipLabel();
      if (text.textContent !== label) text.textContent = label;
    },
    dispose() {
      if (grab) holdClip(false);
      plate.geometry.dispose();
      material.dispose();
      shade.dispose();
      empty.dispose();
      scene.remove(plate, ...ghosts);
      handle.remove();
    },
  };
}
export type SectionPlate = ReturnType<typeof createSectionPlate>;
