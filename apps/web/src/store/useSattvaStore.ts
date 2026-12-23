import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { SegmentDTO, SupportedLocale, TalkDTO, UserProfileDTO } from '@sattva/shared';
import { webConfig } from '@/config/env';

export type ReaderFontSize = 'sm' | 'md' | 'lg' | 'xl';
export type ReaderLineHeight = 'compact' | 'editorial' | 'airy';
export type JournalMood = 'Stillness' | 'Clarity' | 'Gratitude' | 'Release';

export interface JournalEntry {
  id: string;
  createdAt: string;
  mood: JournalMood;
  title: string;
  body: string;
  referenceLabel?: string;
}

interface SattvaState {
  theme: 'dark' | 'light';
  locale: SupportedLocale;
  readerFontSize: ReaderFontSize;
  readerLineHeight: ReaderLineHeight;
  accessToken: string | null;
  deviceToken: string;
  userProfile: UserProfileDTO | null;
  savedQuoteIds: string[];
  savedTalkIds: string[];
  recentSearches: string[];
  streakDays: number;
  totalMeditationMinutes: number;
  completedPathDays: Record<string, number[]>;
  journalEntries: JournalEntry[];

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
  setUserProfile: (profile: UserProfileDTO | null) => void;
  signOut: () => void;
  toggleSaveQuote: (quoteId: string) => void;
  toggleSaveTalk: (talkId: string) => void;
  addRecentSearch: (query: string) => void;
  clearRecentSearches: () => void;
  recordMeditation: (minutes: number) => void;
  togglePathDay: (pathId: string, day: number) => void;
  addJournalEntry: (entry: Omit<JournalEntry, 'id' | 'createdAt'>) => void;
  deleteJournalEntry: (id: string) => void;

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
      userProfile: null,
      savedQuoteIds: ['quote-001', 'quote-002'],
      savedTalkIds: ['talk-art-of-dying'],
      recentSearches: ['ego', 'trust', 'death and letting go'],
      streakDays: 12,
      totalMeditationMinutes: 140,
      completedPathDays: { 'beyond-fear': [1, 2] },
      journalEntries: [
        {
          id: 'j-seed-1',
          createdAt: '2026-12-22T07:30:00Z',
          mood: 'Stillness',
          title: 'Morning sitting after Dynamic',
          body: 'Noticed how quickly restlessness settles when I stop fighting the mind and simply watch.',
          referenceLabel: 'OSHO · The Art of Dying',
        },
      ],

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
      setUserProfile: (userProfile) => set({ userProfile }),
      signOut: () =>
        set({
          accessToken: null,
          userProfile: null,
          deviceToken: generateDeviceToken(),
        }),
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
      togglePathDay: (pathId, day) =>
        set((state) => {
          const current = state.completedPathDays[pathId] ?? [];
          const next = current.includes(day)
            ? current.filter((d) => d !== day)
            : [...current, day].sort((a, b) => a - b);
          return {
            completedPathDays: { ...state.completedPathDays, [pathId]: next },
          };
        }),
      addJournalEntry: (entry) =>
        set((state) => ({
          journalEntries: [
            {
              ...entry,
              id: `j-${Date.now()}`,
              createdAt: new Date().toISOString(),
            },
            ...state.journalEntries,
          ],
        })),
      deleteJournalEntry: (id) =>
        set((state) => ({
          journalEntries: state.journalEntries.filter((e) => e.id !== id),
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
        userProfile: state.userProfile,
        savedQuoteIds: state.savedQuoteIds,
        savedTalkIds: state.savedTalkIds,
        recentSearches: state.recentSearches,
        streakDays: state.streakDays,
        totalMeditationMinutes: state.totalMeditationMinutes,
        completedPathDays: state.completedPathDays,
        journalEntries: state.journalEntries,
        playbackRate: state.playbackRate,
      }),
    },
  ),
);
