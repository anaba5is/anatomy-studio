import { chapterFor, labsFor, levelOf } from './curriculum';

/** A lab's number in its level and the block it belongs to. Hiding female labs never renumbers the rest. */
export function labPlace(id: string) {
  const number = labsFor(levelOf(id), false).findIndex((lab) => lab.id === id) + 1;
  return number ? { number, block: chapterFor(id)!.title } : undefined;
}
