// Answer choices are shown in their own order, so a question's position never points to its answer.
// The order comes from the text alone, so it is the same after a reload or a resumed quiz.
function hash(text: string) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  h = Math.imul(h ^ (h >>> 16), 2246822507);
  return (h ^ (h >>> 13)) >>> 0;
}

/** Display order as indices into `items`. Grading keeps using the original index. */
export function choiceOrder(items: readonly string[], seed: string): number[] {
  const order = items.map((_, i) => i)
    .sort((a, b) => hash(`${seed}\n${items[a]}`) - hash(`${seed}\n${items[b]}`) || a - b);
  // Never leave the choices as they were written.
  if (order.length > 1 && order.every((n, i) => n === i)) order.push(order.shift()!);
  return order;
}
