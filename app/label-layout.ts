import type { Insets } from "./scene-math";

export type LabelPoint = { id: string; x: number; y: number };

/** Reserve two narrow columns inside the camera aperture, clear of the
 * viewer controls. Keep labels in pin order when several anchors coincide. */
export function layoutLabels(
  points: LabelPoint[],
  frame: Insets,
  viewportWidth: number,
  viewportHeight: number,
) {
  const left = Math.max(8, frame.left + 6);
  const right = viewportWidth - Math.max(60, frame.right + 6);
  const top = Math.max(frame.top + 6, viewportWidth < 700 ? 113 : 80);
  const bottom = viewportHeight - frame.bottom - 6;
  const width = Math.min(180, Math.floor((right - left) * 0.39));
  const rows = Math.floor((bottom - top) / 42);
  if (rows < 1 || width < 56) return [];
  const slots = Array.from({ length: rows }, (_, i) => top + 21 + i * 42);
  const free = [new Set(slots), new Set(slots)];
  return points.flatMap((point) => {
    const near = point.x < (left + right) / 2 ? 0 : 1;
    const room = [point.x - left, right - point.x];
    const preferred = room[near] >= Math.min(width, 76) + 20 ? near : 1 - near;
    const side = free[preferred].size ? preferred : 1 - preferred;
    let y: number | undefined;
    for (const slot of free[side]) {
      if (y === undefined || Math.abs(slot - point.y) < Math.abs(y - point.y)) y = slot;
    }
    if (y === undefined) return [];
    free[side].delete(y);
    const maxWidth = Math.min(width, Math.max(56, room[side] - 24));
    const x = side ? right - maxWidth : left + maxWidth;
    return [{ point, x, y, maxWidth, side }];
  });
}
