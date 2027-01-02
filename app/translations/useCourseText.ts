import { useLanguage, useLocalizedCopy } from './LanguageProvider';
import { fold } from './language';

// Translate only what is rendered. Lab IDs, question order and progress use
// the same source records in every language.
export function useCourseText(enabled = true) {
  const { label, answerNames, anatomy, t } = useLanguage();
  const copy = useLocalizedCopy('course', enabled);
  const course = (source: string) => {
    if (!copy) return source;
    if (Object.hasOwn(copy, source)) return copy[source];
    return answerNames(source)?.[0] ?? anatomy(source) ?? label(source);
  };
  const matches = (fields: string[], needle: string) => !needle ||
    fold(fields.join(' ')).includes(needle) ||
    (!!copy && fold(fields.map(course).join(' ')).includes(needle));
  const retryLabel = (n: number) => t(n === 1 ? 'Retry 1 missed' : 'Retry {n} missed', { n });
  return { course, matches, retryLabel };
}
