import type { ReactNode } from 'react';
import {
  Bookmark,
  BookOpen,
  Compass,
  Home,
  Layers,
  Settings,
  Sparkles,
  Sun,
  Moon,
} from 'lucide-react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { PlayerBar } from '@/components/PlayerBar';
import { useSattvaStore } from '@/store/useSattvaStore';
import { webConfig } from '@/config/env';

const NAV_ITEMS = [
  { to: '/', label: 'Home', icon: Home },
  { to: '/archive', label: 'Archive', icon: Layers },
  { to: '/corpus', label: 'Corpus', icon: BookOpen },
  { to: '/meditations', label: 'Meditate', icon: Compass },
  { to: '/saved', label: 'Saved', icon: Bookmark },
];

export function AppShell({ children }: { children: ReactNode }) {
  const { theme, setTheme } = useSattvaStore();
  const location = useLocation();

  return (
    <div className="min-h-screen bg-[var(--sattva-bg-base)] text-[var(--sattva-text-primary)]">
      {/* Desktop Top Navigation */}
      <header className="sticky top-0 z-30 border-b border-[var(--sattva-border-subtle)] bg-[var(--sattva-bg-base)]/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 md:px-6">
          <Link to="/" className="font-serif text-2xl font-semibold tracking-tight">
            Sattva<span className="text-azure-500">.</span>
          </Link>

          <nav aria-label="Main navigation" className="hidden items-center gap-1 md:flex">
            {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                end={to === '/'}
                className={({ isActive }) =>
                  `inline-flex items-center gap-2 rounded-full px-3.5 py-2 text-sm font-medium transition ${
                    isActive
                      ? 'bg-azure-500/15 text-azure-300'
                      : 'text-[var(--sattva-text-secondary)] hover:bg-azure-500/10'
                  }`
                }
              >
                <Icon className="size-4" />
                {label}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            {webConfig.enableAiCompanion && (
              <Link
                to="/ask"
                className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-azure-500 to-azure-300 px-3.5 py-2 text-xs font-semibold uppercase tracking-wider text-white shadow-md shadow-azure-500/25 transition hover:brightness-110"
              >
                <Sparkles className="size-3.5" />
                Ask
              </Link>
            )}
            <button
              type="button"
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
              className="flex size-10 items-center justify-center rounded-full border border-[var(--sattva-border-subtle)] text-[var(--sattva-text-secondary)] hover:border-azure-300"
            >
              {theme === 'dark' ? <Sun className="size-4" /> : <Moon className="size-4" />}
            </button>
            <Link
              to="/settings"
              aria-label="Settings"
              className="flex size-10 items-center justify-center rounded-full border border-[var(--sattva-border-subtle)] text-[var(--sattva-text-secondary)] hover:border-azure-300"
            >
              <Settings className="size-4" />
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-6xl px-4 pb-32 pt-6 md:px-6 md:pb-20">{children}</main>

      {/* Persistent Audio Player */}
      <PlayerBar />

      {/* Mobile Floating Pill Bottom Navigation (PRD §3.4: Home · Archive · FAB · Corpus · Saved) */}
      <nav
        aria-label="Mobile navigation"
        className="fixed bottom-4 left-1/2 z-30 flex -translate-x-1/2 items-center gap-1 rounded-full border border-[var(--sattva-border-subtle)] bg-[var(--sattva-bg-nav)] px-3 py-1.5 shadow-2xl backdrop-blur-xl md:hidden"
      >
        <NavLink
          to="/"
          end
          aria-label="Home"
          className={({ isActive }) =>
            `flex flex-col items-center px-3 py-1.5 text-[10px] ${
              isActive ? 'text-azure-200' : 'text-[var(--sattva-text-muted)]'
            }`
          }
        >
          <Home className="size-5" />
          <span className="mt-0.5">Home</span>
        </NavLink>

        <NavLink
          to="/archive"
          aria-label="Archive"
          className={({ isActive }) =>
            `flex flex-col items-center px-3 py-1.5 text-[10px] ${
              isActive ? 'text-azure-200' : 'text-[var(--sattva-text-muted)]'
            }`
          }
        >
          <Layers className="size-5" />
          <span className="mt-0.5">Archive</span>
        </NavLink>

        {webConfig.enableAiCompanion && (
          <Link
            to="/ask"
            aria-label="Ask Sattva Companion"
            className={`-mt-6 flex size-14 items-center justify-center rounded-full bg-gradient-to-br from-azure-500 to-azure-200 text-white shadow-lg shadow-azure-500/40 ring-4 ring-[var(--sattva-bg-base)] transition active:scale-95 ${
              location.pathname === '/ask' ? 'scale-105' : ''
            }`}
          >
            <Sparkles className="size-6" />
          </Link>
        )}

        <NavLink
          to="/corpus"
          aria-label="Corpus"
          className={({ isActive }) =>
            `flex flex-col items-center px-3 py-1.5 text-[10px] ${
              isActive ? 'text-azure-200' : 'text-[var(--sattva-text-muted)]'
            }`
          }
        >
          <BookOpen className="size-5" />
          <span className="mt-0.5">Corpus</span>
        </NavLink>

        <NavLink
          to="/saved"
          aria-label="Saved"
          className={({ isActive }) =>
            `flex flex-col items-center px-3 py-1.5 text-[10px] ${
              isActive ? 'text-azure-200' : 'text-[var(--sattva-text-muted)]'
            }`
          }
        >
          <Bookmark className="size-5" />
          <span className="mt-0.5">Saved</span>
        </NavLink>
      </nav>
    </div>
  );
}
