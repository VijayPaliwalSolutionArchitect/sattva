import { de } from './locales/de.js';
import { en } from './locales/en.js';
import { es } from './locales/es.js';
import { fr } from './locales/fr.js';
import { hi } from './locales/hi.js';
import { ja } from './locales/ja.js';
import { pt } from './locales/pt.js';
import type { SupportedLocale, TranslationDictionary } from './types.js';

export * from './types.js';

const DICTIONARIES: Record<SupportedLocale, TranslationDictionary> = {
  en,
  hi,
  es,
  de,
  pt,
  ja,
  fr,
};

export function getTranslations(locale: string): TranslationDictionary {
  if (locale in DICTIONARIES) {
    return DICTIONARIES[locale as SupportedLocale];
  }
  return DICTIONARIES.en;
}
