import type { ClipAxis } from './anatomy';
import type { ImageMode, SectionManifest } from './section-reference';

// Front-to-back and side-to-side images, rebuilt from the transverse series.
// Images are read once at reduced size, then any plane is a short copy loop.
export interface Volume {
  key: string;
  width: number;
  height: number;
  /** Height in meters of each image, from feet to head. */
  at: number[];
  data: Uint8ClampedArray[];
}
let last: Volume | undefined;
let pixels: ImageData | undefined;

/** The images take about 35 MB, so drop them when the tool closes. */
export function releaseVolume() {
  last = pixels = undefined;
}

export async function loadVolume(
  manifest: SectionManifest,
  mode: ImageMode,
  width: number,
  signal: AbortSignal,
  progress: (percent: number) => void,
) {
  const key = `${manifest.sex}:${mode}:${width}`;
  if (last?.key === key) return last;
  const height = Math.round((width * manifest.height) / manifest.width);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d', { willReadFrequently: true })!;
  const { slices } = manifest;
  const data: Uint8ClampedArray[] = [];
  let next = 0, done = 0;
  const worker = async () => {
    while (next < slices.length && !signal.aborted) {
      const index = next++;
      const response = await fetch(slices[index][mode] ?? slices[index].soft, { signal });
      if (!response.ok) throw new Error('Image unavailable');
      const bitmap = await createImageBitmap(await response.blob());
      context.drawImage(bitmap, 0, 0, width, height);
      bitmap.close();
      data[index] = context.getImageData(0, 0, width, height).data;
      progress(Math.round((100 * ++done) / slices.length));
    }
  };
  await Promise.all(Array.from({ length: 6 }, worker));
  signal.throwIfAborted();
  last = { key, width, height, at: slices.map((slice) => slice.y), data };
  return last;
}

/** `across` is the place of the cut in the transverse image, from 0 to 1. */
export function drawPlane(canvas: HTMLCanvasElement, volume: Volume, axis: ClipAxis, across: number, metersPerPixel: number) {
  const { width, height, at, data } = volume;
  const coronal = axis === 'z';
  const columns = coronal ? width : height;
  const rows = Math.round((at[at.length - 1] - at[0]) / metersPerPixel);
  if (canvas.width !== columns || canvas.height !== rows) {
    canvas.width = columns;
    canvas.height = rows;
  }
  const context = canvas.getContext('2d')!;
  if (pixels?.width !== columns || pixels.height !== rows) pixels = context.createImageData(columns, rows);
  const image = pixels;
  const lines = coronal ? height : width;
  const line = Math.min(lines - 1, Math.max(0, Math.round(across * lines)));
  const start = 4 * (coronal ? line * width : line);
  const stride = 4 * (coronal ? 1 : width);
  let upper = at.length - 1;
  for (let row = 0, out = 0; row < rows; row++) {
    const y = at[at.length - 1] - row * metersPerPixel;
    while (upper > 1 && at[upper - 1] > y) upper--;
    const t = Math.min(1, Math.max(0, (y - at[upper - 1]) / (at[upper] - at[upper - 1])));
    const a = data[upper - 1], b = data[upper];
    for (let column = 0, from = start; column < columns; column++, from += stride, out += 4) {
      image.data[out] = a[from] + (b[from] - a[from]) * t;
      image.data[out + 1] = a[from + 1] + (b[from + 1] - a[from + 1]) * t;
      image.data[out + 2] = a[from + 2] + (b[from + 2] - a[from + 2]) * t;
      image.data[out + 3] = 255;
    }
  }
  context.putImageData(image, 0, 0);
}
