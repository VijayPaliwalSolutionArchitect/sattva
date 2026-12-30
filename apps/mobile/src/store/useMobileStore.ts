import { create } from 'zustand';

export interface MobileJournalNote {
  id: string;
  title: string;
  body: string;
  createdAt: string;
}

interface MobileState {
  themeMode: 'dark' | 'light';
  savedQuoteIds: string[];
  completedPathDays: number[];
  journalNotes: MobileJournalNote[];
  toggleTheme: () => void;
  toggleSaveQuote: (id: string) => void;
  togglePathDay: (day: number) => void;
  addJournalNote: (title: string, body: string) => void;
}

export const useMobileStore = create<MobileState>((set) => ({
  themeMode: 'dark',
  savedQuoteIds: ['quote-001', 'quote-002'],
  completedPathDays: [1, 2],
  journalNotes: [
    {
      id: 'note-1',
      title: 'Morning Witnessing',
      body: 'Sitting quietly for five minutes before checking messages brings effortless clarity.',
      createdAt: 'Today',
    },
  ],
  toggleTheme: () =>
    set((s) => ({ themeMode: s.themeMode === 'dark' ? 'light' : 'dark' })),
  toggleSaveQuote: (id) =>
    set((s) => ({
      savedQuoteIds: s.savedQuoteIds.includes(id)
        ? s.savedQuoteIds.filter((q) => q !== id)
        : [id, ...s.savedQuoteIds],
    })),
  togglePathDay: (day) =>
    set((s) => ({
      completedPathDays: s.completedPathDays.includes(day)
        ? s.completedPathDays.filter((d) => d !== day)
        : [...s.completedPathDays, day],
    })),
  addJournalNote: (title, body) =>
    set((s) => ({
      journalNotes: [
        { id: `note-${Date.now()}`, title, body, createdAt: 'Just now' },
        ...s.journalNotes,
      ],
    })),
}));
