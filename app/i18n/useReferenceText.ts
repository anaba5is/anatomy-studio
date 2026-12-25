import { useLanguage, useLocalizedCopy } from './LanguageProvider';

export function useReferenceText(enabled = true) {
  const { label, anatomy } = useLanguage();
  const copy = useLocalizedCopy('reference', enabled);
  return (source: string) => copy && Object.hasOwn(copy, source) ? copy[source] : anatomy(source) ?? label(source);
}
