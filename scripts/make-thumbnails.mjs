// Small WebP copies of the lab covers for the course list. Run with
// node scripts/make-thumbnails.mjs [name ...] after changing a cover.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { everyLab } from '../app/curriculum.ts';
import { sharedLab } from '../app/lessons/undergraduate.ts';

const { default: sharp } = await import('sharp').catch(() => {
  throw new Error('Install the development dependencies first. Thumbnails need sharp.');
});
const covers = new URL('../public/plates/', import.meta.url), folder = new URL('small/', covers);
mkdirSync(folder, { recursive: true });
const names = process.argv.slice(2);
let bytes = 0;
for (const name of names.length ? names : new Set(everyLab.map((l) => sharedLab(l.id)))) {
  const image = await sharp(readFileSync(new URL(name + '.webp', covers)))
    .resize(130, 130, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .webp({ quality: 80, alphaQuality: 85, effort: 6 }).toBuffer();
  writeFileSync(new URL(name + '.webp', folder), image);
  bytes += image.length;
}
console.log('Wrote thumbnails,', bytes, 'bytes');
