import type { SceneState, SystemId } from './anatomy';
import { spread } from './dissection.ts';

/** True while something from the standard view is off screen. */
export const bodyIncomplete = (scene: SceneState, defaults: SystemId[], hidden: number) =>
  !!scene.isolate || !!scene.only || hidden > 0 || defaults.some((id) => !scene.visible.includes(id));

/**
 * The whole body in one piece. Missing systems and parts return, moved pieces
 * go back and the view fits the body again. The selection, an open section and
 * any extra systems on show stay. Reset also clears those and every setting.
 */
export function wholeBody(scene: SceneState, defaults: SystemId[], hidden = 0): SceneState {
  const missing = bodyIncomplete(scene, defaults, hidden);
  const pulled = !!scene.dissection || scene.explode > 0;
  const next = spread(scene, 0);
  // Pieces that only moved apart glide back without turning the learner's view,
  // and an open section keeps facing its cut.
  const refit = missing || (!pulled && !scene.clip);
  const reset = refit ? scene.reset + 1 : scene.reset;
  if (!scene.only && defaults.every((id) => scene.visible.includes(id))) return { ...next, reset };
  return {
    ...next,
    reset,
    visible: defaults,
    only: undefined,
    regionLayout: undefined,
    // Hand and foot regions of the CT skeleton use their own camera angle.
    angle: scene.only ? undefined : scene.angle,
  };
}
