import type { Atlas, ClipAxis, Part, Sex } from './anatomy';
import { sectionBounds } from './ct-reference.ts';

export interface SliceEntry {
  index: number;
  y: number;
  level: string;
  soft: string;
  lung?: string;
  bone?: string;
  photo?: string;
  /** Names every pixel. See section-map.ts. */
  map?: string;
  slice?: number;
}
export interface LevelEntry {
  level: string;
  yMin: number;
  yMax: number;
  yCenter: number;
}
export interface SectionManifest {
  version: number;
  sex: Sex;
  region?: 'thorax' | 'abdomen';
  width: number;
  height: number;
  yMin: number;
  yMax: number;
  /** Only the male scans are registered from side to side and front to back. */
  xMin?: number;
  xMax?: number;
  zMin?: number;
  zMax?: number;
  mmPerPixel?: number;
  levels: LevelEntry[];
  slices: SliceEntry[];
  source: string;
  license: string;
  credit?: string;
  numbering?: string;
  /** Name, then the IDs of a midline, right and left part. */
  structures?: Record<number, [string, string, string, string]>;
  midline?: number;
}
export type ImageMode = 'soft' | 'lung' | 'bone' | 'photo';
/** One image in the feet-to-head series. `at` is where the cut goes to show it. */
export interface StackSlice {
  manifest: SectionManifest;
  slice: SliceEntry;
  at: number;
}

export const DIRECTIONS: { axis: ClipAxis; name: string; term: string }[] = [
  { axis: 'y', name: 'Top to bottom', term: 'Axial' },
  { axis: 'z', name: 'Front to back', term: 'Coronal' },
  { axis: 'x', name: 'Side to side', term: 'Sagittal' },
];

// Textbook levels. They describe what is typical, not a finding in one image.
export const LEVEL_LANDMARKS: Record<string, string> = {
  T1: 'Superior thoracic aperture, first ribs, lung apices, subclavian vessels',
  T2: 'Suprasternal notch, upper trachea, arch branches',
  T3: 'Superior vena cava, aortic arch apex, esophagus',
  T4: 'Sternal angle plane (T4-T5 disc), ends of the aortic arch, tracheal carina, azygos arch',
  T5: 'Pulmonary trunk bifurcation, main bronchi, descending aorta',
  T6: 'Left atrium, aortic root, pulmonary veins',
  T7: 'Inferior scapular angle, four-chamber heart',
  T8: 'Caval hiatus (IVC), right and left ventricles',
  T9: 'Xiphisternal junction, cardiac apex, hepatic dome',
  T10: 'Esophageal hiatus, vagal trunks, liver and spleen',
  T11: 'Lower thoracic cavity, costodiaphragmatic recess',
  T12: 'Aortic hiatus with thoracic duct and azygos vein, celiac trunk origin',
  L1: 'Transpyloric plane, SMA origin, renal hilum, pancreas, gallbladder',
  L2: 'Conus medullaris (usually L1-L2), renal vessels, duodenum, psoas major',
  L3: 'Subcostal plane, IMA origin, lower renal poles',
  L4: 'Iliac crests, aortic bifurcation, umbilical level',
  L5: 'Common iliac vessels, IVC confluence, lumbosacral junction',
};

// Short names checked against the images shown at each level. The two people
// differ in the abdomen, so the names do too.
const CHEST: Record<string, string> = {
  C6: 'lower neck',
  C7: 'base of the neck',
  T1: 'root of the neck',
  T2: 'top of the lungs',
  T3: 'branches of the aortic arch',
  T4: 'aortic arch',
  T5: 'where the windpipe divides',
  T6: 'pulmonary arteries',
  T7: 'upper heart',
  T8: 'middle of the heart',
  T9: 'lower heart',
  T10: 'dome of the liver',
};
const LEVEL_NAMES: Record<Sex, Record<string, string>> = {
  male: {
    ...CHEST,
    T11: 'liver and stomach',
    T12: 'liver and spleen',
    L1: 'pancreas and kidneys',
    L2: 'kidneys',
    L3: 'lower kidneys',
    L4: 'below the kidneys',
    L5: 'top of the pelvis',
  },
  female: {
    ...CHEST,
    T11: 'liver and stomach',
    T12: 'liver and spleen',
    L1: 'liver and stomach',
    L2: 'upper kidneys',
    L3: 'kidneys',
    L4: 'lower kidneys',
    L5: 'bowel below the kidneys',
    L6: 'top of the pelvis',
    S1: 'sacrum and hip bones',
    S2: 'middle of the pelvis',
    Pelvis: 'hip joints and pelvic floor',
    C5: 'upper neck',
    C4: 'lower jaw and throat',
    C3: 'lower jaw and tongue',
    C2: 'mouth and throat',
    C1: 'base of the skull',
    Head: 'brain and skull',
  },
};
export const levelName = (level: string, sex: Sex) => LEVEL_NAMES[sex][level] ?? '';

const ORDINALS = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth', 'eleventh', 'twelfth'];
const REGION: Record<string, string> = { cervical: 'C', thoracic: 'T', lumbar: 'L' };
export function vertebraLevel(name: string) {
  const text = name.trim().toLowerCase();
  if (text === 'atlas') return 'C1';
  if (text === 'axis') return 'C2';
  const word = /^(\w+) (cervical|thoracic|lumbar) vertebra$/.exec(text);
  if (word && ORDINALS.includes(word[1])) return REGION[word[2]] + (ORDINALS.indexOf(word[1]) + 1);
  const digit = /^(cervical|thoracic|lumbar) vertebra (\d+)$/.exec(text);
  return digit ? REGION[digit[1]] + digit[2] : undefined;
}

/** Vertebral levels from the model itself, so labels work without any images. */
export function modelLevels(parts: readonly Part[]): LevelEntry[] {
  const found = new Map<string, LevelEntry>();
  for (const { name, bounds } of parts) {
    const level = vertebraLevel(name);
    if (!level || found.has(level)) continue;
    const [lo, hi] = [bounds[0][1], bounds[1][1]];
    found.set(level, { level, yMin: lo, yMax: hi, yCenter: (lo + hi) / 2 });
  }
  return [...found.values()].sort((a, b) => a.yCenter - b.yCenter);
}
/** Published levels win over measured ones. Both run from feet to head. */
export function mergeLevels(model: LevelEntry[], manifests: SectionManifest[]) {
  const all = new Map(model.map((entry) => [entry.level, entry]));
  for (const { levels } of manifests) for (const entry of levels) all.set(entry.level, entry);
  return [...all.values()].sort((a, b) => a.yCenter - b.yCenter);
}
export function levelAt(y: number, levels: LevelEntry[]) {
  let best: LevelEntry | undefined;
  for (const entry of levels) {
    if (y < entry.yMin - 0.004 || y > entry.yMax + 0.004) continue;
    if (!best || Math.abs(entry.yCenter - y) < Math.abs(best.yCenter - y)) best = entry;
  }
  return best;
}

/** Plain names outside the vertebral levels, measured from the bones. */
export interface Zone { name: string; short: string; lo: number; hi: number }
export function bodyZones(parts: readonly Part[]): Zone[] {
  const extent = (test: RegExp) => {
    let lo = Infinity, hi = -Infinity;
    for (const { name, bounds } of parts) {
      if (!test.test(name)) continue;
      lo = Math.min(lo, bounds[0][1]);
      hi = Math.max(hi, bounds[1][1]);
    }
    return Number.isFinite(lo) ? { lo, hi } : undefined;
  };
  const femur = extent(/^(left |right )?femur( \((left|right)\))?$/i);
  const patella = extent(/^(left |right )?patella( \((left|right)\))?$/i);
  const talus = extent(/^(left |right )?talus( \((left|right)\))?$/i);
  const sacrum = extent(/^sacrum$/i);
  const chin = extent(/^(mandible|lower jaw)$/i);
  const zones: Zone[] = [];
  const add = (name: string, short: string, lo?: number, hi?: number) => {
    if (lo !== undefined && hi !== undefined && hi > lo) zones.push({ name, short, lo, hi });
  };
  add('foot and ankle', 'Foot', -0.1, talus?.hi);
  add('lower leg', 'Leg', talus?.hi, patella && patella.lo - 0.03);
  add('knee', 'Knee', patella && patella.lo - 0.03, patella?.hi);
  add('thigh', 'Thigh', patella?.hi, femur && femur.hi - 0.09);
  add('hip and pelvis', 'Pelvis', femur && femur.hi - 0.09, sacrum?.hi);
  add('neck', 'Neck', chin && chin.lo - 0.06, chin?.lo);
  add('head', 'Head', chin?.lo, 9);
  return zones;
}

// The male chest and abdomen come from two scans that meet at T12 and L1.
export function buildStack(manifests: SectionManifest[]): StackSlice[] {
  const thorax = manifests.find((m) => m.region === 'thorax');
  const abdomen = manifests.find((m) => m.region === 'abdomen');
  const seam = thorax?.yMin ?? Infinity;
  return [...manifests]
    .sort((a, b) => a.yMin - b.yMin)
    .flatMap((manifest) =>
      manifest.slices.map((slice) => ({
        manifest,
        slice,
        at:
          manifest === abdomen && slice.y >= seam
            ? seam - 0.0006
            : manifest === thorax && abdomen && slice.y <= seam
              ? seam + 0.0006
              : slice.y,
      })),
    );
}
export interface StackHit { index: number; outside: 'above' | 'below' | null }
/** The nearest image, even when the cut has left the scanned range. */
export function nearestSlice(stack: StackSlice[], y: number, margin = 0.012): StackHit | null {
  if (!stack.length) return null;
  let index = 0;
  for (let i = 1; i < stack.length; i++)
    if (Math.abs(stack[i].at - y) < Math.abs(stack[index].at - y)) index = i;
  const outside = y > stack[stack.length - 1].at + margin ? 'above' : y < stack[0].at - margin ? 'below' : null;
  return { index, outside };
}

/** The same place in another person: between the same two vertebral centers. */
export function matchLevel(y: number, from: LevelEntry[], to: LevelEntry[]) {
  const target = new Map(to.map((entry) => [entry.level, entry.yCenter]));
  const shared = from
    .filter((entry) => target.has(entry.level))
    .map((entry) => [entry.yCenter, target.get(entry.level)!])
    .sort((a, b) => a[0] - b[0]);
  if (!shared.length) return null;
  if (y <= shared[0][0]) return shared[0][1] + (y - shared[0][0]);
  const last = shared[shared.length - 1];
  if (y >= last[0]) return last[1] + (y - last[0]);
  const next = shared.findIndex(([center]) => center > y);
  const [a, b] = [shared[next - 1], shared[next]];
  return a[1] + ((y - a[0]) / (b[0] - a[0])) * (b[1] - a[1]);
}

/** Position on the track, 0 at the feet. Levels with images get most of the
 * length. The legs and head are compressed so that the trunk stays precise. */
export function trackScale(lo: number, hi: number, core?: { lo: number; hi: number }) {
  const from = core ? Math.min(hi, Math.max(lo, core.lo)) : lo;
  const to = core ? Math.min(hi, Math.max(lo, core.hi)) : hi;
  const middle = to - from;
  const stops: [number, number][] = [[lo, 0]];
  if (!core || middle < 0.05) stops.push([hi, 1]);
  else {
    const below = Math.min(from - lo, middle * 0.26);
    const above = Math.min(hi - to, middle * 0.16);
    const total = below + middle + above;
    if (from > lo) stops.push([from, below / total]);
    stops.push([to, (below + middle) / total]);
    if (hi > to) stops.push([hi, 1]);
  }
  const map = (value: number, a: 0 | 1, b: 0 | 1) => {
    const first = stops[0], last = stops[stops.length - 1];
    if (value <= first[a]) return first[b];
    if (value >= last[a]) return last[b];
    const i = stops.findIndex((stop) => stop[a] > value);
    const [p, q] = [stops[i - 1], stops[i]];
    return p[b] + ((value - p[a]) / (q[a] - p[a])) * (q[b] - p[b]);
  };
  return { toTrack: (y: number) => map(y, 0, 1), fromTrack: (t: number) => map(t, 1, 0) };
}

/** Keep labels apart by dropping the less important ones. */
export function spaceLabels<L extends { at: number; rank: number }>(labels: L[], gap: number) {
  const kept: L[] = [];
  for (const label of [...labels].sort((a, b) => a.rank - b.rank))
    if (kept.every((other) => Math.abs(other.at - label.at) >= gap)) kept.push(label);
  return kept;
}

export interface Box { id: string; x: number; y: number; width: number; height: number; cx: number; cy: number }
/** Join boxes that overlap until every remaining box stands apart. */
export function mergeBoxes(boxes: Box[]) {
  const out: Box[] = [];
  for (const start of boxes) {
    let box = start;
    for (let i = 0; i < out.length; ) {
      const other = out[i];
      if (box.x > other.x + other.width || other.x > box.x + box.width || box.y > other.y + other.height || other.y > box.y + box.height) {
        i++;
        continue;
      }
      const x = Math.min(box.x, other.x), y = Math.min(box.y, other.y);
      const width = Math.max(box.x + box.width, other.x + other.width) - x;
      const height = Math.max(box.y + box.height, other.y + other.height) - y;
      box = { id: other.id, x, y, width, height, cx: x + width / 2, cy: y + height / 2 };
      out.splice(i, 1);
      i = 0;
    }
    out.push(box);
  }
  return out;
}

/** Front-to-back and side-to-side cuts are placed by the spine and midline. */
export function spineDepth(parts: readonly Part[]) {
  const t8 = parts.find((p) => vertebraLevel(p.name) === 'T8');
  return t8 ? { back: t8.bounds[0][2], front: t8.bounds[1][2] } : null;
}
export function planeName(axis: ClipAxis, coordinate: number, spine: ReturnType<typeof spineDepth>,
  format = (text: string, { n }: { n: number }) => text.replace('{n}', String(n)),
) {
  const cm = (value: number) => Math.max(1, Math.round(Math.abs(value) * 100));
  if (axis === 'x')
    return Math.abs(coordinate) < 0.005 ? 'midline' : format(coordinate > 0 ? '{n} cm to the left of the midline' : '{n} cm to the right of the midline', { n: cm(coordinate) });
  if (!spine) return '';
  if (coordinate > spine.front) return format('{n} cm in front of the spine', { n: cm(coordinate - spine.front) });
  if (coordinate < spine.back) return format('{n} cm behind the spine', { n: cm(coordinate - spine.back) });
  return 'through the spine';
}

/** Where a new cut starts when the direction changes. */
export function startCoordinate(parts: Map<string, Part>, axis: ClipAxis, selected: string[]) {
  const i = 'xyz'.indexOf(axis);
  const target = selected.length ? sectionBounds(parts, selected, axis) : null;
  if (target) return (target.lo + target.hi) / 2;
  if (axis === 'x') return 0;
  const heart = [...parts.values()].filter((p) => p.system === 'cardiac' && p.bounds[1][1] < 1.42);
  if (!heart.length) return null;
  return (Math.min(...heart.map((p) => p.bounds[0][i])) + Math.max(...heart.map((p) => p.bounds[1][i]))) / 2;
}

const cache = new Map<string, Promise<SectionManifest | null>>();
const usable = (value: unknown): value is SectionManifest => {
  const m = value as SectionManifest | null;
  return !!m && Array.isArray(m.slices) && m.slices.length > 0 && Array.isArray(m.levels) &&
    [m.width, m.height, m.yMin, m.yMax].every(Number.isFinite) &&
    m.slices.every((s) => typeof s.soft === 'string' && Number.isFinite(s.y));
};
/** Loaded once per visit. A failure is forgotten so that a retry can succeed. */
export function loadManifest(url: string) {
  let pending = cache.get(url);
  if (!pending) {
    pending = fetch(url)
      .then((response) => (response.ok ? response.json() : null))
      .then((value: unknown) => (usable(value) ? value : null))
      .catch(() => null);
    cache.set(url, pending);
    void pending.then((value) => {
      if (!value) cache.delete(url);
    });
  }
  return pending;
}
export const MANIFESTS: Record<Sex, string[]> = {
  male: ['./ct/thorax-axial.json', './ct/abdomen-axial.json'],
  female: ['./sections/female.json'],
};
/** Where each female photograph sits in the model, and the outline of the trunk. */
export interface SlicePlace {
  x: number;
  z: number;
  /** The CT sits elsewhere, because the body shifted before it was frozen. */
  ct: [number, number];
  ring: number[];
  limbs?: number[][];
}
export const placeOf = (place: SlicePlace, mode: ImageMode) =>
  mode === 'photo' ? { x: place.x, z: place.z } : { x: place.ct[0], z: place.ct[1] };
let places: Promise<SlicePlace[] | null> | undefined;
export function loadPlaces() {
  places ??= fetch('./sections/female-place.json')
    .then((response) => (response.ok ? response.json() : null))
    .then((value: { slices?: unknown } | null) => (Array.isArray(value?.slices) ? value.slices as SlicePlace[] : null))
    .catch(() => null);
  void places.then((value) => {
    if (!value) places = undefined;
  });
  return places;
}
export const atlasLevels = (atlas: Atlas) => modelLevels(atlas.parts);
