import { useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Bookmark,
  BookOpen,
  Compass,
  Droplet,
  FileText,
  Flame,
  Home,
  Layers,
  Menu,
  Search,
  Settings,
  Sparkles,
  X,
} from 'lucide-react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { CommandSpotlight } from '@/components/CommandSpotlight';
import { PlayerBar } from '@/components/PlayerBar';
import { ReadModeOverlay } from '@/components/ReadModeOverlay';
import { WelcomeSplash } from '@/components/WelcomeSplash';
import { webConfig } from '@/config/env';
import { useTranslation } from '@/hooks/useTranslation';
import { useSattvaStore } from '@/store/useSattvaStore';

export function AppShell({ children }: { children: ReactNode }) {
  const { theme, setTheme } = useSattvaStore();
  const { t } = useTranslation();
  const location = useLocation();
  const [spotlightOpen, setSpotlightOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [readModeOpen, setReadModeOpen] = useState(false);

  const navItems = [
    { to: '/', label: t.nav.home, icon: Home },
    { to: '/archive', label: t.nav.archive, icon: Layers },
    { to: '/meditations', label: t.nav.meditate, icon: Compass },
    { to: '/paths', label: 'Paths', icon: Flame },
    { to: '/saved', label: t.nav.saved, icon: Bookmark },
  ];

  return (
    <div className="min-h-screen bg-[var(--sattva-bg-base)] text-[var(--sattva-text-primary)]">
      <WelcomeSplash />

      {/* Subtle Ambient Top & Corner Radial Glows */}
      <div aria-hidden="true" className="no-print pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <div className="absolute -right-40 -top-40 h-[36rem] w-[36rem] rounded-full bg-[var(--sattva-fx-glow)] blur-3xl opacity-70" />
        <div className="absolute -left-40 top-1/3 h-[28rem] w-[28rem] rounded-full bg-[var(--sattva-accent-pale)]/15 blur-3xl opacity-60" />
      </div>

      {/* Desktop Glassmorphic Top Bar */}
      <header className="no-print sticky top-0 z-30 border-b border-[var(--sattva-border-subtle)] bg-[var(--sattva-bg-base)]/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 md:px-6">
          <Link to="/" className="flex items-center gap-2.5 font-cursive text-3xl tracking-tight">
            <img
              src="/brand/logo.png"
              alt="Sattva Brand Logo"
              className="size-8 rounded-lg bg-white/95 object-contain p-0.5 shadow-xs"
            />
            <span>
              Sattva<span className="text-azure-500">.</span>
            </span>
          </Link>

          <nav aria-label="Main navigation" className="hidden items-center gap-0.5 lg:flex">
            {navItems.map(({ to, label, icon: Icon }) => {
              const active =
                to === '/' ? location.pathname === '/' : location.pathname.startsWith(to);
              return (
                <NavLink
                  key={to}
                  to={to}
                  end={to === '/'}
                  className="relative inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-xs font-medium transition-colors"
                >
                  {active && (
                    <motion.span
                      layoutId="desktop-nav-pill"
                      transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                      className="absolute inset-0 rounded-full bg-azure-500/15 ring-1 ring-azure-300/30"
                    />
                  )}
                  <Icon
                    className={`relative z-10 size-3.5 ${
                      active ? 'text-azure-300' : 'text-[var(--sattva-text-muted)]'
                    }`}
                  />
                  <span
                    className={`relative z-10 ${
                      active ? 'text-azure-200' : 'text-[var(--sattva-text-secondary)]'
                    }`}
                  >
                    {label}
                  </span>
                </NavLink>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            {/* Global Command Spotlight Trigger */}
            <button
              type="button"
              onClick={() => setSpotlightOpen(true)}
              aria-label="Open Command Spotlight"
              className="hidden items-center gap-2 rounded-full border border-[var(--sattva-border-subtle)] bg-[var(--sattva-bg-surface)] px-3 py-1.5 text-xs text-[var(--sattva-text-muted)] transition hover:border-azure-300 sm:inline-flex"
            >
              <Search className="size-3.5 text-azure-300" />
              <span>Search</span>
              <kbd className="rounded bg-azure-500/15 px-1.5 py-0.5 font-mono text-[10px] text-azure-300">
                ⌘K
              </kbd>
            </button>

            {webConfig.enableAiCompanion && (
              <Link
                to="/ask"
                className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-azure-500 to-azure-300 px-3.5 py-2 text-xs font-semibold uppercase tracking-wider text-white shadow-md shadow-azure-500/25 transition hover:brightness-110 active:scale-95"
              >
                <Sparkles className="size-3.5" />
                {t.nav.ask}
              </Link>
            )}

            <button
              type="button"
              onClick={() => setReadModeOpen(true)}
              aria-label="Royal Read Mode"
              title="Royal Read Mode (Novel Paper)"
              className="flex size-9 items-center justify-center rounded-full border border-[var(--sattva-border-subtle)] text-[var(--sattva-text-secondary)] transition hover:border-azure-300"
            >
              <FileText className="size-4" />
            </button>

            <button
              type="button"
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              aria-label={`Switch to ${theme === 'dark' ? 'Amber' : 'Azure'} theme`}
              title={theme === 'dark' ? 'Azure Theme (Switch to Amber)' : 'Amber Theme (Switch to Azure)'}
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[var(--sattva-border-subtle)] px-3 text-xs font-medium text-[var(--sattva-text-secondary)] transition hover:border-azure-300"
            >
              {theme === 'dark' ? (
                <>
                  <Droplet className="size-3.5 text-azure-300" />
                  <span className="hidden sm:inline">Azure</span>
                </>
              ) : (
                <>
                  <Flame className="size-3.5 text-azure-300" />
                  <span className="hidden sm:inline">Amber</span>
                </>
              )}
            </button>

            <Link
              to="/settings"
              aria-label="Settings"
              className="hidden size-9 items-center justify-center rounded-full border border-[var(--sattva-border-subtle)] text-[var(--sattva-text-secondary)] transition hover:border-azure-300 sm:flex"
            >
              <Settings className="size-4" />
            </Link>

            {/* Mobile Main Menu Toggle */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={mobileMenuOpen ? 'Close main menu' : 'Open main menu'}
              aria-expanded={mobileMenuOpen}
              className="flex size-9 items-center justify-center rounded-full border border-[var(--sattva-border-subtle)] bg-[var(--sattva-bg-surface)] text-[var(--sattva-text-primary)] transition hover:border-azure-300 lg:hidden"
            >
              {mobileMenuOpen ? <X className="size-4" /> : <Menu className="size-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Slide-Down Main Menu */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2 }}
              className="overflow-hidden border-t border-[var(--sattva-border-subtle)] bg-[var(--sattva-bg-base)]/95 backdrop-blur-xl lg:hidden"
            >
              <nav aria-label="Mobile main menu" className="mx-auto grid max-w-6xl grid-cols-2 gap-2 px-4 py-4">
                {navItems.map(({ to, label, icon: Icon }) => {
                  const active =
                    to === '/' ? location.pathname === '/' : location.pathname.startsWith(to);
                  return (
                    <NavLink
                      key={to}
                      to={to}
                      end={to === '/'}
                      onClick={() => setMobileMenuOpen(false)}
                      className={`flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-sm font-medium transition ${
                        active
                          ? 'border-azure-400/50 bg-azure-500/15 text-azure-200'
                          : 'border-[var(--sattva-border-subtle)] bg-[var(--sattva-bg-surface)] text-[var(--sattva-text-secondary)] hover:border-azure-300/40'
                      }`}
                    >
                      <Icon className={`size-4 ${active ? 'text-azure-300' : 'text-[var(--sattva-text-muted)]'}`} />
                      <span>{label}</span>
                    </NavLink>
                  );
                })}
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    setSpotlightOpen(true);
                  }}
                  className="flex items-center gap-2.5 rounded-xl border border-[var(--sattva-border-subtle)] bg-[var(--sattva-bg-surface)] px-3.5 py-2.5 text-sm font-medium text-[var(--sattva-text-secondary)] transition hover:border-azure-300/40"
                >
                  <Search className="size-4 text-azure-300" />
                  <span>Search</span>
                </button>
                <Link
                  to="/settings"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-2.5 rounded-xl border border-[var(--sattva-border-subtle)] bg-[var(--sattva-bg-surface)] px-3.5 py-2.5 text-sm font-medium text-[var(--sattva-text-secondary)] transition hover:border-azure-300/40"
                >
                  <Settings className="size-4 text-[var(--sattva-text-muted)]" />
                  <span>Settings</span>
                </Link>
              </nav>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* Main Content */}
      <main className="relative z-10 mx-auto max-w-6xl px-4 pb-32 pt-6 md:px-6 md:pb-20">
        {children}
      </main>

      {/* Persistent Audio Player */}
      <PlayerBar />

      {/* Global Command Spotlight (Cmd+K / Ctrl+K) */}
      <CommandSpotlight open={spotlightOpen} onClose={() => setSpotlightOpen(false)} />

      {/* Royal Novel-Paper Read Mode */}
      <ReadModeOverlay open={readModeOpen} onClose={() => setReadModeOpen(false)} />

      {/* Mobile Floating Pill Bottom Navigation (Home · Archive · FAB · Corpus · Saved) */}
      <nav
        aria-label="Mobile navigation"
        className="fixed bottom-4 left-1/2 z-30 flex -translate-x-1/2 items-center gap-1 rounded-full border border-[var(--sattva-border-subtle)] bg-[var(--sattva-bg-nav)] px-3 py-1.5 shadow-2xl backdrop-blur-xl lg:hidden"
      >
        <NavLink
          to="/"
          end
          aria-label={t.nav.home}
          className={({ isActive }) =>
            `flex flex-col items-center px-3 py-1.5 text-[10px] ${
              isActive ? 'text-azure-200' : 'text-[var(--sattva-text-muted)]'
            }`
          }
        >
          <Home className="size-5" />
          <span className="mt-0.5">{t.nav.home}</span>
        </NavLink>

        <NavLink
          to="/archive"
          aria-label={t.nav.archive}
          className={({ isActive }) =>
            `flex flex-col items-center px-3 py-1.5 text-[10px] ${
              isActive ? 'text-azure-200' : 'text-[var(--sattva-text-muted)]'
            }`
          }
        >
          <Layers className="size-5" />
          <span className="mt-0.5">{t.nav.archive}</span>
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
          aria-label={t.nav.corpus}
          className={({ isActive }) =>
            `flex flex-col items-center px-3 py-1.5 text-[10px] ${
              isActive ? 'text-azure-200' : 'text-[var(--sattva-text-muted)]'
            }`
          }
        >
          <BookOpen className="size-5" />
          <span className="mt-0.5">{t.nav.corpus}</span>
        </NavLink>

        <NavLink
          to="/saved"
          aria-label={t.nav.saved}
          className={({ isActive }) =>
            `flex flex-col items-center px-3 py-1.5 text-[10px] ${
              isActive ? 'text-azure-200' : 'text-[var(--sattva-text-muted)]'
            }`
          }
        >
          <Bookmark className="size-5" />
          <span className="mt-0.5">{t.nav.saved}</span>
        </NavLink>
      </nav>
    </div>
  );
}
