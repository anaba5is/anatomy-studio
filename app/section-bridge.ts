import type { ClipPlane } from './anatomy';

// The cut moves many times a second while it is dragged. The scene and the
// cross-section panel follow this store directly, and the page state is only
// written when the movement settles, so the whole page never renders per move.
let base: ClipPlane | undefined;
let live: ClipPlane | undefined;
let byHandle = false;
let label = '';
let held = false;
const listeners = new Set<() => void>();
const releases = new Set<() => void>();
const emit = () => {
  for (const listener of listeners) listener();
};

/** The moving cut, or the saved one once the page has caught up or replaced it. */
export function liveClip(saved: ClipPlane | undefined) {
  return live && saved === base ? live : saved;
}
export function moveClip(saved: ClipPlane, position: number, handle = false) {
  const next = Math.min(1, Math.max(0, position));
  if (liveClip(saved)!.position === next) return;
  base = saved;
  live = { ...saved, position: next };
  byHandle = handle;
  emit();
}
/** The camera follows the cut only when it was not moved in the 3D view. */
export const movedByHandle = () => byHandle;
export function holdClip(value: boolean) {
  if (held === value) return;
  held = value;
  emit();
  if (!value) for (const listener of releases) listener();
}
export const clipHeld = () => held;
export function onClipRelease(listener: () => void) {
  releases.add(listener);
  return () => {
    releases.delete(listener);
  };
}
export function subscribeClip(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
export function setClipLabel(value: string) {
  if (label === value) return;
  label = value;
  emit();
}
export const clipLabel = () => label;
