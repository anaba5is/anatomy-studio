import type { Beat, Practical, PracticalStep } from './practicals.ts';
import type { LessonSet } from './studio.ts';

// These labs put the words on the model and keep one short caption below it.
export const captioned = (lesson?: LessonSet) => !!lesson?.steps.length && lesson.steps.every((s) => s.beats?.length);

/** The undergraduate labs write their captions by hand, in English only for now. */
export const handwritten = (lesson?: LessonSet) => captioned(lesson) && !lesson!.steps[0].sizes;

// The preclinical labs are written as short paragraphs in every language. The lab shows them
// one caption at a time, cut only between sentences, so no wording is added or lost.
const LONGEST = 34;
// A period after one letter is an abbreviation, as in "M. deltoideus".
const ENDS = /(?<=(?<!(?<!\p{L})\p{L})[.!?]["”»)]?)\s+(?=["“„«(¿¡]?[\p{Lu}\p{N}])|(?<=[。！？]["”」）]?)(?!["”」）]|$)/u;
export const sentences = (text: string) => text.split(ENDS).map((s) => s.trim()).filter(Boolean);
const words = (text: string) => text.split(/\s+/).length;

/** How many sentences go in each caption, from the English text. */
export function captionSizes(text: string): number[] {
  const sizes: number[] = [];
  let length = Infinity;
  for (const sentence of sentences(text)) {
    const n = words(sentence);
    if (length + n > LONGEST) {
      sizes.push(1);
      length = n;
    } else {
      sizes[sizes.length - 1]++;
      length += n;
    }
  }
  return sizes;
}

/** The same caption in any language. A translation can use more or fewer sentences than the English. */
export function captionOf(text: string, sizes: number[], at: number): string {
  let all = sentences(text);
  // A translation can join two sentences with a semicolon.
  if (all.length < sizes.length) all = all.flatMap((s) => s.split(/(?<=[;；,，])\s*/));
  const total = sizes.reduce((sum, n) => sum + n, 0);
  const ends = [0];
  let done = 0;
  for (const [i, n] of sizes.entries()) {
    done += n;
    // Every caption keeps at least one sentence, however the translation divides them.
    const last = all.length - (sizes.length - 1 - i);
    ends.push(Math.min(last, Math.max(ends[i] + 1, Math.round((done / total) * all.length))));
  }
  return all.slice(ends[at], ends[at + 1]).join(/\p{Script=Han}/u.test(text) ? '' : ' ');
}

/** "Acromial part of right deltoid" and its neighbors share one name, the whole muscle. */
export function wholeNames(names: string[]): string[] {
  const whole = (name: string) => /^.+ (?:part|head) of (.+)$/i.exec(name)?.[1];
  const count = new Map<string, number>();
  for (const name of new Set(names)) {
    const key = whole(name)?.toLowerCase();
    if (key) count.set(key, (count.get(key) ?? 0) + 1);
  }
  return names.map((name) => {
    const of = whole(name);
    return of && count.get(of.toLowerCase())! > 1 ? of[0].toUpperCase() + of.slice(1) : name;
  });
}

function withCaptions(step: PracticalStep): PracticalStep {
  if (step.beats) return step;
  const sizes = captionSizes(step.text);
  return { ...step, sizes, beats: sizes.map((_, i): Beat => ({ text: captionOf(step.text, sizes, i) })) };
}
export const captionLab = (lab: Practical): Practical => ({ ...lab, steps: lab.steps.map(withCaptions) });

/** What a translation breaks when it is cut into captions, or nothing. */
export function captionFault(text: string, sizes: number[]): string | undefined {
  const parts = sizes.map((_, i) => captionOf(text, sizes, i));
  const squash = (value: string) => value.replace(/\s+/g, '');
  if (parts.some((p) => !p)) return 'leaves a caption blank';
  if (squash(parts.join('')) !== squash(text)) return 'loses words between captions';
}
