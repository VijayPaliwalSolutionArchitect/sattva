import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { SegmentDTO, SupportedLocale, TalkDTO } from '@sattva/shared';
import { webConfig } from '@/config/env';

export type ReaderFontSize = 'sm' | 'md' | 'lg' | 'xl';
export type ReaderLineHeight = 'compact' | 'editorial' | 'airy';

interface SattvaState {
  theme: 'dark' | 'light';
  locale: SupportedLocale;
  readerFontSize: ReaderFontSize;
  readerLineHeight: ReaderLineHeight;
  accessToken: string | null;
  deviceToken: string;
  savedQuoteIds: string[];
  savedTalkIds: string[];
  recentSearches: string[];
  streakDays: number;
  totalMeditationMinutes: number;

  // Persistent Audio Player State
  activeTalk: TalkDTO | null;
  activeSegments: SegmentDTO[];
  isPlaying: boolean;
  currentTimeSec: number;
  playbackRate: number;
  isPlayerExpanded: boolean;

  setTheme: (theme: 'dark' | 'light') => void;
  setLocale: (locale: SupportedLocale) => void;
  setReaderFontSize: (size: ReaderFontSize) => void;
  setReaderLineHeight: (lh: ReaderLineHeight) => void;
  setAccessToken: (token: string | null) => void;
  toggleSaveQuote: (quoteId: string) => void;
  toggleSaveTalk: (talkId: string) => void;
  addRecentSearch: (query: string) => void;
  clearRecentSearches: () => void;
  recordMeditation: (minutes: number) => void;

  playTalk: (talk: TalkDTO, segments?: SegmentDTO[], startSec?: number) => void;
  setIsPlaying: (playing: boolean) => void;
  setCurrentTimeSec: (sec: number) => void;
  setPlaybackRate: (rate: number) => void;
  setPlayerExpanded: (expanded: boolean) => void;
  closePlayer: () => void;
}

function generateDeviceToken(): string {
  return `web-${Math.random().toString(36).slice(2)}-${Date.now().toString(36)}`;
}

export const useSattvaStore = create<SattvaState>()(
  persist(
    (set) => ({
      theme: webConfig.defaultTheme,
      locale: 'en',
      readerFontSize: 'lg',
      readerLineHeight: 'editorial',
      accessToken: null,
      deviceToken: generateDeviceToken(),
      savedQuoteIds: ['quote-001', 'quote-002'],
      savedTalkIds: ['talk-art-of-dying'],
      recentSearches: ['ego', 'trust', 'death and letting go'],
      streakDays: 12,
      totalMeditationMinutes: 140,

      activeTalk: null,
      activeSegments: [],
      isPlaying: false,
      currentTimeSec: 0,
      playbackRate: 1.0,
      isPlayerExpanded: false,

      setTheme: (theme) => {
        document.documentElement.classList.remove('dark', 'light');
        document.documentElement.classList.add(theme);
        set({ theme });
      },
      setLocale: (locale) => {
        document.documentElement.lang = locale;
        set({ locale });
      },
      setReaderFontSize: (readerFontSize) => set({ readerFontSize }),
      setReaderLineHeight: (readerLineHeight) => set({ readerLineHeight }),
      setAccessToken: (accessToken) => set({ accessToken }),
      toggleSaveQuote: (quoteId) =>
        set((state) => ({
          savedQuoteIds: state.savedQuoteIds.includes(quoteId)
            ? state.savedQuoteIds.filter((id) => id !== quoteId)
            : [quoteId, ...state.savedQuoteIds],
        })),
      toggleSaveTalk: (talkId) =>
        set((state) => ({
          savedTalkIds: state.savedTalkIds.includes(talkId)
            ? state.savedTalkIds.filter((id) => id !== talkId)
            : [talkId, ...state.savedTalkIds],
        })),
      addRecentSearch: (query) =>
        set((state) => {
          const clean = query.trim();
          if (!clean) return state;
          const next = [clean, ...state.recentSearches.filter((q) => q !== clean)].slice(0, 8);
          return { recentSearches: next };
        }),
      clearRecentSearches: () => set({ recentSearches: [] }),
      recordMeditation: (minutes) =>
        set((state) => ({
          streakDays: state.streakDays + 1,
          totalMeditationMinutes: state.totalMeditationMinutes + minutes,
        })),

      playTalk: (talk, segments = [], startSec = 0) =>
        set({
          activeTalk: talk,
          activeSegments: segments,
          isPlaying: true,
          currentTimeSec: startSec,
        }),
      setIsPlaying: (isPlaying) => set({ isPlaying }),
      setCurrentTimeSec: (currentTimeSec) => set({ currentTimeSec }),
      setPlaybackRate: (playbackRate) => set({ playbackRate }),
      setPlayerExpanded: (isPlayerExpanded) => set({ isPlayerExpanded }),
      closePlayer: () => set({ activeTalk: null, isPlaying: false, isPlayerExpanded: false }),
    }),
    {
      name: 'sattva-web-store-v1',
      partialize: (state) => ({
        theme: state.theme,
        locale: state.locale,
        readerFontSize: state.readerFontSize,
        readerLineHeight: state.readerLineHeight,
        accessToken: state.accessToken,
        deviceToken: state.deviceToken,
        savedQuoteIds: state.savedQuoteIds,
        savedTalkIds: state.savedTalkIds,
        recentSearches: state.recentSearches,
        streakDays: state.streakDays,
        totalMeditationMinutes: state.totalMeditationMinutes,
        playbackRate: state.playbackRate,
      }),
    },
  ),
);
