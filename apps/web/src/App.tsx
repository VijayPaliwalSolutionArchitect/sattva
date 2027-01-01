import { useEffect } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AppShell } from '@/components/AppShell';
import { AdminPage } from '@/pages/AdminPage';
import { ArchivePage } from '@/pages/ArchivePage';
import { AskPage } from '@/pages/AskPage';
import { CorpusPage } from '@/pages/CorpusPage';
import { HomePage } from '@/pages/HomePage';
import { JournalPage } from '@/pages/JournalPage';
import { MeditationsPage } from '@/pages/MeditationsPage';
import { PathsPage } from '@/pages/PathsPage';
import { PrivacyPage } from '@/pages/PrivacyPage';
import { RadioPage } from '@/pages/RadioPage';
import { ReadingRoomPage } from '@/pages/ReadingRoomPage';
import { SavedPage } from '@/pages/SavedPage';
import { SettingsPage } from '@/pages/SettingsPage';
import { TalkDetailPage } from '@/pages/TalkDetailPage';
import { WisdomGraphPage } from '@/pages/WisdomGraphPage';
import { WorkDetailPage } from '@/pages/WorkDetailPage';
import { sattvaApi } from '@/lib/api';
import { useSattvaStore } from '@/store/useSattvaStore';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5,
      retry: 1,
    },
  },
});

export function App() {
  const { theme, locale, accessToken, deviceToken, setAccessToken, setUserProfile } =
    useSattvaStore();

  useEffect(() => {
    document.documentElement.classList.remove('dark', 'light');
    document.documentElement.classList.add(theme);
  }, [theme]);

  useEffect(() => {
    let cancelled = false;
    async function initSession() {
      try {
        let token = accessToken;
        if (!token) {
          const res = await sattvaApi.authGuest(deviceToken, locale, theme);
          token = res.access_token;
          if (!cancelled) setAccessToken(token);
        }
        const profile = await sattvaApi.getMe(token);
        if (!cancelled) setUserProfile(profile);
      } catch {
        // Offline-first fallback when API is unreachable
      }
    }
    initSession();
    return () => {
      cancelled = true;
    };
  }, [accessToken, deviceToken, locale, theme, setAccessToken, setUserProfile]);

  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AppShell>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/archive" element={<ArchivePage />} />
            <Route path="/quote/:id" element={<ReadingRoomPage />} />
            <Route path="/corpus" element={<CorpusPage />} />
            <Route path="/work/:slug" element={<WorkDetailPage />} />
            <Route path="/talk/:id" element={<TalkDetailPage />} />
            <Route path="/meditations" element={<MeditationsPage />} />
            <Route path="/paths" element={<PathsPage />} />
            <Route path="/journal" element={<JournalPage />} />
            <Route path="/radio" element={<RadioPage />} />
            <Route path="/wisdom-graph" element={<WisdomGraphPage />} />
            <Route path="/saved" element={<SavedPage />} />
            <Route path="/ask" element={<AskPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="/privacy" element={<PrivacyPage />} />
            <Route path="/admin" element={<AdminPage />} />
            <Route path="/admin/*" element={<AdminPage />} />
          </Routes>
        </AppShell>
      </BrowserRouter>
    </QueryClientProvider>
  );
}
export default App;
