// First-visit hints. Each line disappears once the visitor has done it with the
// real controls. This file holds the rules, without any DOM or React state.
export type HintId = 'turn' | 'select' | 'inside' | 'back';
export const HINTS: HintId[] = ['turn', 'select', 'inside', 'back'];

export type HintState = {
  /** Increases when the visitor turns the body. */
  turns: number;
  /** The selected structure, if any. */
  chosen?: string;
  /** One system is showing by itself. */
  solo: boolean;
  /** The systems list applies: no region, diagram or CT skeleton is open. */
  whole: boolean;
  /** The systems list is open beside the body. */
  listOpen: boolean;
  /** A Show all button is on screen. */
  canShowAll: boolean;
};

export type HintProgress = { done: HintId[]; last?: Pick<HintState, 'turns' | 'chosen'> };
export const freshHints: HintProgress = { done: [] };

/** Records what the visitor has just done, in any order. */
export function followHints(now: HintProgress, state: HintState): HintProgress {
  const { turns, chosen } = state;
  const last = now.last ?? { turns, chosen };
  const did: Record<HintId, boolean> = {
    turn: turns > last.turns,
    select: !!chosen && chosen !== last.chosen,
    inside: state.solo,
    back: now.done.includes('inside') && !state.solo,
  };
  const done = HINTS.filter((id) => now.done.includes(id) || did[id]);
  if (now.last && done.length === now.done.length && turns === last.turns && chosen === last.chosen) return now;
  return { done, last: { turns, chosen } };
}

/** The hint to show, or undefined while its control is not on screen. */
export function currentHint({ done }: HintProgress, state: HintState): HintId | undefined {
  if (state.solo) return state.canShowAll ? 'back' : undefined;
  const next = HINTS.find((id) => !done.includes(id));
  return next === 'inside' && !state.whole ? undefined : next;
}

/** `keys` is the wording for someone using a keyboard. */
export function hintText(id: HintId, listOpen: boolean): { act: string; keys?: string } {
  switch (id) {
    case 'turn':
      return { act: 'Drag to turn the body', keys: 'Press the arrow keys to turn the body' };
    case 'select':
      return { act: 'Select any part to read about it', keys: 'Press / to find a part by name' };
    case 'inside':
      return listOpen
        ? { act: 'To look inside, choose Heart under Systems' }
        : { act: 'To look inside, open Layers, then Heart', keys: 'Press L for Layers, then choose Heart' };
    case 'back':
      return { act: 'Choose Show all to bring the body back' };
  }
}

/** Addresses that open something specific. They never start the hints. */
export const sharedParams = [
  'structure', 'fma', 'uberon', 'concept', 'fade', 'embed', 'spotter', 'region', 'practical',
  'course', 'compare', 'model', 'layout', 'section', 'lab', 'block', 'ear', 'track', 'level',
  'practice', 'round', 'quiz', 'isolate',
];
export const plainVisit = (params: URLSearchParams) => !sharedParams.some((key) => params.has(key));
