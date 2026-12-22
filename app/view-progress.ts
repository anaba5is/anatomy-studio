const nothing: ReadonlySet<number> = new Set();

/** Share of the current view's files that have arrived. An empty view is
 * complete, and rounding never reports 100 with a file outstanding. */
export function viewProgress(needed: ReadonlySet<number>, loaded: ReadonlySet<number>): number {
  let done = 0;
  for (const chunk of needed) if (loaded.has(chunk)) done++;
  return done === needed.size ? 100 : Math.min(99, Math.round((done / needed.size) * 100));
}

// Only the small progress display subscribes to every file. The rest of the
// viewer needs one update when its current view becomes interactive.
export function createProgress() {
  let percent = 0;
  let loaded = nothing;
  let count = 0;
  const listeners = new Set<() => void>();
  return {
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
    value: () => percent,
    complete: () => percent === 100,
    /** The percentage describes the last view the scene reported. Check the
     * files themselves before accepting an answer in a new one. */
    covers(needed: ReadonlySet<number>) {
      for (const chunk of needed) if (!loaded.has(chunk)) return false;
      return true;
    },
    update(next: number, files: ReadonlySet<number>) {
      if (next === percent && files === loaded && files.size === count) return;
      percent = next;
      loaded = files;
      count = files.size;
      listeners.forEach((listener) => listener());
    },
  };
}
export type Progress = ReturnType<typeof createProgress>;
