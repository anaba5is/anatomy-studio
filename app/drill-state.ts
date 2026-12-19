import type { LandmarkDrill } from './landmark-drills';
import { lessonScene, type Session } from './studio.ts';
import type { SceneState } from './anatomy';

export type PracticeScope = 'step' | 'lab' | 'block';

// This state is transient. It never becomes a quiz attempt or a progress record.
export type DrillState = {
  item: LandmarkDrill;
  scope?: PracticeScope;
  slot?: number;
  // Both lists belong to this run only. Shared links identify a prompt,
  // never a learner's previous choices or the set they missed.
  missed?: LandmarkDrill[];
  retryItems?: LandmarkDrill[];
  result?: 'found' | 'shown';
  picked?: string;
  orientation?: Pick<SceneState, 'view' | 'angle'>;
};

export function pickLandmark(state: DrillState, id: string): DrillState {
  if (state.result) return state;
  const correct = state.item.ids.includes(id);
  return {
    ...state,
    picked: id,
    result: correct ? 'found' : undefined,
    missed: correct ? state.missed : includeCurrent(state),
  };
}

function includeCurrent(state: DrillState): LandmarkDrill[] {
  const missed = state.missed ?? [];
  return missed.includes(state.item) ? missed : [...missed, state.item];
}

export function practiceMisses(state: DrillState): LandmarkDrill[] {
  return state.result === 'shown' ? includeCurrent(state) : (state.missed ?? []);
}

// Start from the whole guided view even if a chip had focused a single part.
// Keep the original lesson scene intact, including any manually moved parts.
export function drillView(run: Session, scene: SceneState, state: DrillState): SceneState {
  const base = lessonScene(run, scene.reset);
  return {
    ...base,
    ...state.orientation,
    pan: scene.pan,
    rotate: scene.rotate,
    command: scene.command,
    selected: state.result ? state.item.ids : state.picked ? [state.picked] : [],
    monochrome: !state.result,
  };
}
