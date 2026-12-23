import { useMemo } from 'react';
import { getTranslations } from '@sattva/shared';
import { useSattvaStore } from '@/store/useSattvaStore';

/**
 * Returns the active translation dictionary for the user's selected locale.
 */
export function useTranslation() {
  const locale = useSattvaStore((s) => s.locale);
  const setLocale = useSattvaStore((s) => s.setLocale);
  const t = useMemo(() => getTranslations(locale), [locale]);
  return { t, locale, setLocale };
}
