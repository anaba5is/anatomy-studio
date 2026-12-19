import type { SceneState } from './anatomy';
import type { PracticalStep } from './practicals';

type Window = [number[], number[]];

// These are camera windows in atlas metres, not new anatomical boundaries.
// Give both right lung-root steps the same orientation and field of view.
function windowAround(x: number, y: number, z: number, radius: number): Window {
  const center = [x, y, z];
  return [center.map((v) => v - radius), center.map((v) => v + radius)];
}

export function widerFocus(step: PracticalStep): Window | undefined {
  if (!step.focusBounds) return undefined;
  switch (step.highlight[0]) {
    case 'ZA:vagus-r':
    case 'FIT:phrenic-r':
      return windowAround(-0.024, 1.342, -0.012, 0.053);
    case 'ZA:nerve-deep-fibular-r':
    case 'ZA:nerve-superficial-fibular-r':
    case 'ZA:nerve-tibial-r':
      // Include the fibular head so a shaft-only view has a proximal landmark.
      return windowAround(-0.1, 0.333, -0.025, 0.12);
    case 'FIT:recurrent-laryngeal-l':
      return windowAround(0.023, 1.39, -0.006, 0.055);
    case 'FIT:recurrent-laryngeal-r':
      return windowAround(-0.033, 1.417, 0, 0.05);
    default: {
      // Triple the field around the authored target, rather than fitting
      // a whole nerve that might span a limb or the length of the spine.
      const [lo, hi] = step.focusBounds;
      return [lo.map((v, i) => v - (hi[i] - v)), hi.map((v, i) => v + (v - lo[i]))];
    }
  }
}

// A paired view must retain its scale while the learner switches targets.
// A step with no authored close-up goes back to its ordinary camera.
export function frameWider(scene: SceneState, step: PracticalStep): SceneState {
  const focusBounds = widerFocus(step);
  return focusBounds ? { ...scene, focusBounds, studyWide: true } : scene;
}
