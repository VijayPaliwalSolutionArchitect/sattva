/**
 * Typed i18n contract for Sattva's 7 international languages:
 * English, Hindi, Spanish, German, Portuguese, Japanese, French.
 */

export type SupportedLocale = 'en' | 'hi' | 'es' | 'de' | 'pt' | 'ja' | 'fr';

export interface LanguageMeta {
  code: SupportedLocale;
  name: string;
  nativeName: string;
}

export const SUPPORTED_LANGUAGES: readonly LanguageMeta[] = [
  { code: 'en', name: 'English', nativeName: 'English' },
  { code: 'hi', name: 'Hindi', nativeName: 'हिन्दी' },
  { code: 'es', name: 'Spanish', nativeName: 'Español' },
  { code: 'de', name: 'German', nativeName: 'Deutsch' },
  { code: 'pt', name: 'Portuguese', nativeName: 'Português' },
  { code: 'ja', name: 'Japanese', nativeName: '日本語' },
  { code: 'fr', name: 'French', nativeName: 'Français' },
] as const;

export interface TranslationDictionary {
  nav: {
    home: string;
    archive: string;
    corpus: string;
    meditate: string;
    saved: string;
    ask: string;
  };
  home: {
    eyebrowPrefix: string;
    heading: string;
    browseArchive: string;
    quoteOfDay: string;
    askCompanion: string;
    meditateEyebrow: string;
    meditateMeta: string;
    streakEyebrow: string;
    streakDaysSuffix: string;
    streakSubtext: string;
    todaysTalk: string;
    listenNow: string;
    continueListening: string;
    exploreCorpus: string;
  };
  archive: {
    title: string;
    subtitle: string;
    searchPlaceholder: string;
    recent: string;
    all: string;
    quotesCountSuffix: string;
    curatedCorpus: string;
  };
  readingRoom: {
    quoteLabel: string;
    theContext: string;
    reference: string;
    themes: string;
    listen: string;
    copy: string;
    copied: string;
    save: string;
    saved: string;
    ask: string;
    createCard: string;
    typography: string;
  };
  corpus: {
    title: string;
    subtitle: string;
    allWorks: string;
    series: string;
    books: string;
    qaBooks: string;
  };
  meditations: {
    title: string;
    subtitle: string;
    beginSession: string;
    pause: string;
    resume: string;
    bellHint: string;
  };
  saved: {
    title: string;
    emptyTitle: string;
    emptySubtitle: string;
    browseArchive: string;
    savedQuotes: string;
    savedTalks: string;
  };
  ask: {
    title: string;
    groundedBadge: string;
    welcome: string;
    inputPlaceholder: string;
    retrievedPassages: string;
    retrievedHint: string;
  };
  settings: {
    title: string;
    subtitle: string;
    appearance: string;
    themeLabel: string;
    languageSection: string;
    languageLabel: string;
    playbackSection: string;
    playbackSpeed: string;
    aboutSection: string;
    aboutBody: string;
  };
  quoteStudio: {
    title: string;
    subtitle: string;
    templateLabel: string;
    formatLabel: string;
    downloadPng: string;
    portrait: string;
    story: string;
  };
}
