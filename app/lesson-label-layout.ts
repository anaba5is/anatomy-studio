type Point = { x: number; y: number };
type Item = Point & { id: string; width: number; height: number; radius: number; target?: boolean };
type Rect = { left: number; top: number; right: number; bottom: number };
type Position = Point & { id: string; left: number; top: number };
const clamp = (x: number, min: number, max: number) => Math.max(min, Math.min(x, max));

// Project onto the inset rectangle, then extend by the corner radius.
function attach(p: Item, b: Rect): Position {
  const { id, x, y } = p;
  const { left, top, right, bottom } = b;
  const r = clamp(p.radius, 0, Math.min(p.width, p.height) / 2);
  const u = clamp(x, left + r, right - r), v = clamp(y, top + r, bottom - r);
  const d = Math.hypot(x - u, y - v);
  if (d) return { id, left, top, x: u + r * (x - u) / d, y: v + r * (y - v) / d };
  const edge = Math.min(x - left, right - x, y - top, bottom - y);
  if (edge === x - left || edge === right - x) return { id, left, top, x: edge === x - left ? left : right, y };
  return { id, left, top, x, y: edge === y - top ? top : bottom };
}

// Reject a leader through a box using its two axes and the line normal.
function through(a: Point, b: Point, box: Rect) {
  const { left, right, top, bottom } = box;
  if (Math.max(a.x, b.x) < left || Math.min(a.x, b.x) > right ||
      Math.max(a.y, b.y) < top || Math.min(a.y, b.y) > bottom) return false;
  const dx = b.x - a.x, dy = b.y - a.y;
  return Math.abs(dx * (top + bottom - 2 * a.y) - dy * (left + right - 2 * a.x)) <=
    Math.abs(dx) * (bottom - top) + Math.abs(dy) * (right - left);
}

function turn(a: Point, b: Point, c: Point) {
  return (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
}

export function layoutLessonLabels(
  items: readonly Item[], bounds: Rect, obstacles: readonly Rect[] = [],
  offsets?: ReadonlyMap<string, Point>,
): Position[] {
  if (!items.length) return [];
  // A wide canvas has room to hold the names clear of the body.
  const reach = bounds.right - bounds.left > 760 ? 40 : 22;
  const mid = items.reduce((sum, p) => sum + p.x, 0) / items.length;
  const boxes = [...obstacles];
  const placed: Position[] = [];
  // Fit newly visible labels around already positioned ones.
  const order = offsets?.size && items.some(p => !offsets.has(p.id))
    ? [...items].sort((a, b) => Number(offsets.has(b.id)) - Number(offsets.has(a.id)))
    : items;
  for (const p of order) {
    const { width: w, height: h, x, y } = p;
    const previous = offsets?.get(p.id);
    let score = Infinity;
    let best!: Rect;
    function tryBox(l: number, t: number, bias: number) {
      const left = clamp(l, bounds.left, bounds.right - w);
      const top = clamp(t, bounds.top, bounds.bottom - h);
      const right = left + w, bottom = top + h;
      const box = { left, top, right, bottom };
      const dx = Math.max(0, left - x, x - right), dy = Math.max(0, top - y, y - bottom);
      let cost = bias + Math.abs(Math.hypot(dx, dy) - reach) + Math.abs(t - top) + Math.abs(l - left);
      // Keep the previous attachment through small changes of preferred side.
      // A collision still outweighs the cost of changing sides.
      if (previous) cost += Math.min(72, Math.hypot(left - x - previous.x, top - y - previous.y));
      if (cost >= score) return;
      if (dx < 10 && dy < 10) cost += 50000;
      const end = attach(p, box);
      // Leave room for touch adjustment and the neighboring button's hit padding.
      for (const q of items) {
        const gap = Math.hypot(Math.max(0, left - q.x, q.x - right), Math.max(0, top - q.y, q.y - bottom));
        // A leader passing under another pin can look attached to both muscles.
        if (q !== p && through(p, end, { left: q.x - 7, right: q.x + 7, top: q.y - 7, bottom: q.y + 7 }))
          cost += 2500;
        if (gap < 8) cost += 10000;
        if (q !== p && gap < 20) cost += (20 - gap) * 45;
      }
      for (const b of boxes) {
        const a = Math.min(right, b.right) - Math.max(left, b.left);
        const c = Math.min(bottom, b.bottom) - Math.max(top, b.top);
        if (a > -7 && c > -7) cost += (a + 7) * (c + 7) * 4;
        if (through(p, end, b)) cost += 2000;
      }
      for (let i = 0; i < placed.length && cost < score; i++) {
        const q = order[i], other = placed[i];
        if (through(q, other, box) ||
            (turn(p, end, q) * turn(p, end, other) < 0 && turn(q, other, p) * turn(q, other, end) < 0)) cost += 2000;
      }
      if (cost < score) { score = cost; best = box; }
    }
    if (previous) {
      const l = x + previous.x, t = y + previous.y;
      tryBox(l, t, -16);
      if (score > -10) {
        // Slide the previous box just far enough to clear a new obstruction.
        for (const q of items) {
          tryBox(q.x - w - 20, t, 0);
          tryBox(q.x + 20, t, 0);
          tryBox(l, q.y - h - 20, 0);
          tryBox(l, q.y + 20, 0);
        }
        for (const b of boxes) {
          tryBox(b.left - w - 7, t, 0);
          tryBox(b.right + 7, t, 0);
          tryBox(l, b.top - h - 7, 0);
          tryBox(l, b.bottom + 7, 0);
        }
      }
    }
    for (const sign of [-1, 1]) {
      for (const shift of [0, -1, 1, -2, 2]) {
        tryBox(x + (sign < 0 ? -w - reach : reach), y - h / 2 + shift * (h + 8),
          Math.abs(shift) * 8 + (sign * (x - mid) < 0 ? 28 : 0));
        tryBox(x - w / 2 + shift * w / 3, y + (sign < 0 ? -h - reach : reach), 18 + Math.abs(shift) * 4);
      }
    }
    // Slide around a toolbar or a preceding label instead of switching sides.
    if (score > 18) for (const b of boxes) {
      for (const l of [b.left - w - 7, b.right + 7]) {
        const offset = Math.abs(l + w / 2 - x);
        if (offset < w / 2) {
          tryBox(l, y - h - reach, 18 + offset / 10);
          tryBox(l, y + reach, 19 + offset / 10);
        }
      }
      for (const t of [b.top - h - 7, b.bottom + 7]) {
        const offset = Math.abs(t + h / 2 - y);
        tryBox(x - w - reach, t, 28 + offset);
        tryBox(x + reach, t, 28 + offset);
      }
    }
    boxes.push(best);
    placed.push(attach(p, best));
  }
  return order === items ? placed : items.map(p => placed[order.indexOf(p)]);
}

export type Slice = { y: number; left: number; right: number };
export type Side = -1 | 1;

// The body's edge on one side over a box's height, read between the measured slices.
function edge(body: readonly Slice[], side: Side, top: number, bottom: number) {
  const value = (slice: Slice) => side < 0 ? slice.left : slice.right;
  const at = (y: number) => {
    const next = body.findIndex((slice) => slice.y >= y);
    if (next <= 0) return value(body[next < 0 ? body.length - 1 : 0]);
    const a = body[next - 1], b = body[next];
    return value(a) + (value(b) - value(a)) * ((y - a.y) / (b.y - a.y || 1));
  };
  const all = [at(top), at(bottom), ...body.filter((slice) => slice.y > top && slice.y < bottom).map(value)];
  return side < 0 ? Math.min(...all) : Math.max(...all);
}

/** On a wide screen, set the names in the open space on either side of the body. Every
 * position follows the camera smoothly, and a name changes sides only when its pin has
 * clearly crossed the middle. `sides` carries that choice from one frame to the next. */
export function layoutBesideBody(
  items: readonly Item[], bounds: Rect, body: readonly Slice[],
  obstacles: readonly Rect[], sides: Map<string, Side>,
): Position[] {
  const slices = [...body].sort((a, b) => a.y - b.y);
  const boxes = [...obstacles];
  const placed = new Map<string, Position>();
  const count = { [-1]: 0, [1]: 0 };
  for (const p of [...items].sort((a, b) => a.y - b.y)) {
    const { width: w, height: h } = p;
    const middle = (edge(slices, -1, p.y, p.y) + edge(slices, 1, p.y, p.y)) / 2;
    const off = p.x - middle;
    const side: Side = Math.abs(off) > 36 ? (off < 0 ? -1 : 1)
      : sides.get(p.id) ?? (count[-1] <= count[1] ? -1 : 1);
    const boxAt = (s: Side, top: number): Rect => {
      const outer = edge(slices, s, top, top + h) + s * 28;
      // Stay within reach of the pin when the body fills the screen.
      const x = s < 0 ? Math.min(Math.max(outer, p.x - 300) - w, p.x - w - 24)
        : Math.max(Math.min(outer, p.x + 300), p.x + 24);
      const left = clamp(x, bounds.left, bounds.right - w);
      return { left, top, right: left + w, bottom: top + h };
    };
    const clear = (a: Rect) => boxes.every((b) =>
      a.right + 7 <= b.left || a.left >= b.right + 7 || a.bottom + 7 <= b.top || a.top >= b.bottom + 7) &&
      items.every((q) => q.x < a.left - 7 || q.x > a.right + 7 || q.y < a.top - 7 || q.y > a.bottom + 7);
    const level = clamp(p.y - h / 2, bounds.top, bounds.bottom - h);
    const tops = [level, ...boxes.flatMap((b) => [b.bottom + 7, b.top - h - 7])]
      .filter((t) => t >= bounds.top && t <= bounds.bottom - h)
      .sort((a, b) => Math.abs(a - level) - Math.abs(b - level));
    let chosen = side, box: Rect | undefined;
    for (const s of [side, -side as Side]) {
      const top = tops.find((t) => clear(boxAt(s, t)));
      if (top === undefined || (box && Math.abs(top - level) >= Math.abs(box.top - level))) continue;
      box = boxAt(s, top);
      chosen = s;
      // Cross over only when the near side would push the name far from its pin.
      if (Math.abs(top - level) <= 2 * h) break;
    }
    box ??= boxAt(side, level);
    sides.set(p.id, chosen);
    count[chosen]++;
    boxes.push(box);
    placed.set(p.id, attach(p, box));
  }
  return items.map((p) => placed.get(p.id)!);
}
