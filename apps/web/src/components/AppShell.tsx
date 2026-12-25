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
  NotebookPen,
  Radio,
  Search,
  Settings,
  Share2,
  ShieldCheck,
  Sliders,
  Sparkles,
  UploadCloud,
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

const DRAWER_PREF_KEY = 'sattva_drawer_expanded';

export function AppShell({ children }: { children: ReactNode }) {
  const { theme, setTheme } = useSattvaStore();
  const { t } = useTranslation();
  const location = useLocation();
  const [spotlightOpen, setSpotlightOpen] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [readModeOpen, setReadModeOpen] = useState(false);
  const [drawerExpanded, setDrawerExpanded] = useState<boolean>(() => {
    const saved = localStorage.getItem(DRAWER_PREF_KEY);
    return saved === null ? true : saved === 'true';
  });

  const toggleDesktopDrawer = () => {
    setDrawerExpanded((prev) => {
      const next = !prev;
      localStorage.setItem(DRAWER_PREF_KEY, String(next));
      return next;
    });
  };

  const drawerSections = [
    {
      title: 'Explore',
      items: [
        { to: '/', label: t.nav.home, icon: Home, exact: true },
        { to: '/archive', label: t.nav.archive, icon: Layers, exact: false },
        { to: '/corpus', label: t.nav.corpus, icon: BookOpen, exact: false },
        { to: '/radio', label: 'Sattva Radio', icon: Radio, exact: false },
        { to: '/wisdom-graph', label: 'Wisdom Graph', icon: Share2, exact: false },
      ],
    },
    {
      title: 'Practice',
      items: [
        { to: '/meditations', label: t.nav.meditate, icon: Compass, exact: false },
        { to: '/paths', label: 'Paths', icon: Flame, exact: false },
        { to: '/journal', label: 'Journal', icon: NotebookPen, exact: false },
        { to: '/saved', label: t.nav.saved, icon: Bookmark, exact: false },
      ],
    },
    {
      title: 'Studio & Operations',
      items: [
        { to: '/admin', label: 'Admin Console', icon: ShieldCheck, exact: true },
        { to: '/admin/ingest', label: 'Input & Ingestion', icon: UploadCloud, exact: false },
        { to: '/admin/settings', label: 'Admin Settings', icon: Sliders, exact: false },
        { to: '/settings', label: 'App Settings', icon: Settings, exact: false },
      ],
    },
  ];

  const miniRailItems = [
    { to: '/', label: t.nav.home, icon: Home, exact: true },
    { to: '/archive', label: t.nav.archive, icon: Layers, exact: false },
    { to: '/corpus', label: t.nav.corpus, icon: BookOpen, exact: false },
    { to: '/meditations', label: t.nav.meditate, icon: Compass, exact: false },
    { to: '/saved', label: t.nav.saved, icon: Bookmark, exact: false },
    { to: '/admin/ingest', label: 'Ingest', icon: UploadCloud, exact: false },
    { to: '/admin/settings', label: 'Admin', icon: Sliders, exact: false },
  ];

  const isRouteActive = (to: string, exact: boolean) =>
    exact ? location.pathname === to : location.pathname.startsWith(to);

  return (
    <div className="min-h-screen bg-[var(--sattva-bg-base)] text-[var(--sattva-text-primary)]">
      <WelcomeSplash />

      {/* Subtle Ambient Top & Corner Radial Glows */}
      <div
        aria-hidden="true"
        className="no-print pointer-events-none fixed inset-0 z-0 overflow-hidden"
      >
        <div className="absolute -right-40 -top-40 h-[36rem] w-[36rem] rounded-full bg-[var(--sattva-fx-glow)] blur-3xl opacity-70" />
        <div className="absolute -left-40 top-1/3 h-[28rem] w-[28rem] rounded-full bg-[var(--sattva-accent-pale)]/15 blur-3xl opacity-60" />
      </div>

      {/* YouTube-Style Top Bar */}
      <header className="no-print sticky top-0 z-30 border-b border-[var(--sattva-border-subtle)] bg-[var(--sattva-bg-base)]/85 backdrop-blur-xl">
        <div className="flex items-center justify-between gap-3 px-3 py-2.5 md:px-5">
          {/* Left: Hamburger + Brand */}
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={toggleDesktopDrawer}
              aria-label={drawerExpanded ? 'Collapse navigation drawer' : 'Expand navigation drawer'}
              className="hidden size-9 items-center justify-center rounded-full text-[var(--sattva-text-secondary)] transition hover:bg-azure-500/15 hover:text-azure-200 lg:flex"
            >
              <Menu className="size-5" />
            </button>
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(true)}
              aria-label="Open navigation drawer"
              className="flex size-9 items-center justify-center rounded-full text-[var(--sattva-text-secondary)] transition hover:bg-azure-500/15 hover:text-azure-200 lg:hidden"
            >
              <Menu className="size-5" />
            </button>

            <Link to="/" className="flex items-center gap-2.5 font-cursive text-3xl tracking-tight">
              <img
                src="/brand/logo.png"
                alt="Sattva Brand Logo"
                className="size-8 rounded-lg object-cover shadow-xs ring-1 ring-amber-300/25"
              />
              <span>
                Sattva<span className="text-azure-500">.</span>
              </span>
            </Link>
          </div>

          {/* Center: YouTube-Style Search Trigger */}
          <button
            type="button"
            onClick={() => setSpotlightOpen(true)}
            aria-label="Open Command Spotlight"
            className="hidden max-w-md flex-1 items-center justify-between gap-3 rounded-full border border-[var(--sattva-border-subtle)] bg-[var(--sattva-bg-surface)] px-4 py-2 text-xs text-[var(--sattva-text-muted)] transition hover:border-azure-300 sm:flex"
          >
            <span className="flex items-center gap-2">
              <Search className="size-3.5 text-azure-300" />
              <span>Search talks, quotes, works, or commands...</span>
            </span>
            <kbd className="rounded bg-azure-500/15 px-1.5 py-0.5 font-mono text-[10px] text-azure-300">
              ⌘K
            </kbd>
          </button>

          {/* Right: Actions */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSpotlightOpen(true)}
              aria-label="Search"
              className="flex size-9 items-center justify-center rounded-full border border-[var(--sattva-border-subtle)] text-[var(--sattva-text-secondary)] transition hover:border-azure-300 sm:hidden"
            >
              <Search className="size-4" />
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
              title={
                theme === 'dark' ? 'Azure Theme (Switch to Amber)' : 'Amber Theme (Switch to Azure)'
              }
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
          </div>
        </div>
      </header>

      {/* Body Layout: YouTube-Style Left Main Drawer + Main Content */}
      <div className="relative z-10 flex min-h-[calc(100vh-57px)]">
        {/* Desktop Persistent Left Drawer (Expanded or Mini-Rail) */}
        <aside
          aria-label="Main navigation drawer"
          className={`no-print sticky top-[57px] hidden h-[calc(100vh-57px)] shrink-0 flex-col overflow-y-auto border-r border-[var(--sattva-border-subtle)] bg-[var(--sattva-bg-base)]/70 backdrop-blur-xl transition-all duration-200 lg:flex ${
            drawerExpanded ? 'w-60 px-3 py-4' : 'w-[72px] px-1.5 py-3'
          }`}
        >
          {drawerExpanded ? (
            <div className="space-y-5">
              {drawerSections.map((section, idx) => (
                <div
                  key={section.title}
                  className={
                    idx > 0 ? 'border-t border-[var(--sattva-border-subtle)] pt-4' : undefined
                  }
                >
                  <p className="mb-1.5 px-3 text-[10px] font-bold uppercase tracking-[0.16em] text-[var(--sattva-text-muted)]">
                    {section.title}
                  </p>
                  <div className="space-y-0.5">
                    {section.items.map(({ to, label, icon: Icon, exact }) => {
                      const active = isRouteActive(to, exact);
                      return (
                        <NavLink
                          key={to}
                          to={to}
                          end={exact}
                          className={`flex items-center gap-3 rounded-xl px-3 py-2 text-[13px] font-medium transition ${
                            active
                              ? 'bg-azure-500/15 text-azure-200 ring-1 ring-azure-300/25'
                              : 'text-[var(--sattva-text-secondary)] hover:bg-[var(--sattva-bg-surface)] hover:text-[var(--sattva-text-primary)]'
                          }`}
                        >
                          <Icon
                            className={`size-4 shrink-0 ${
                              active ? 'text-azure-300' : 'text-[var(--sattva-text-muted)]'
                            }`}
                          />
                          <span className="truncate">{label}</span>
                        </NavLink>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center gap-1.5">
              {miniRailItems.map(({ to, label, icon: Icon, exact }) => {
                const active = isRouteActive(to, exact);
                return (
                  <NavLink
                    key={to}
                    to={to}
                    end={exact}
                    title={label}
                    className={`flex w-full flex-col items-center justify-center rounded-xl py-2.5 text-[10px] font-medium transition ${
                      active
                        ? 'bg-azure-500/15 text-azure-200'
                        : 'text-[var(--sattva-text-muted)] hover:bg-[var(--sattva-bg-surface)] hover:text-[var(--sattva-text-primary)]'
                    }`}
                  >
                    <Icon className={`size-5 ${active ? 'text-azure-300' : ''}`} />
                    <span className="mt-1 truncate max-w-[62px]">{label}</span>
                  </NavLink>
                );
              })}
            </div>
          )}
        </aside>

        {/* Mobile Slide-Over Left Drawer */}
        <AnimatePresence>
          {mobileDrawerOpen && (
            <>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setMobileDrawerOpen(false)}
                className="fixed inset-0 z-40 bg-black/60 backdrop-blur-xs lg:hidden"
              />
              <motion.aside
                initial={{ x: '-100%' }}
                animate={{ x: 0 }}
                exit={{ x: '-100%' }}
                transition={{ type: 'spring', stiffness: 360, damping: 34 }}
                aria-label="Mobile navigation drawer"
                className="fixed inset-y-0 left-0 z-50 flex w-72 flex-col overflow-y-auto border-r border-[var(--sattva-border-subtle)] bg-[var(--sattva-bg-base)] p-4 shadow-2xl lg:hidden"
              >
                <div className="mb-4 flex items-center justify-between border-b border-[var(--sattva-border-subtle)] pb-3">
                  <Link
                    to="/"
                    onClick={() => setMobileDrawerOpen(false)}
                    className="flex items-center gap-2 font-cursive text-2xl"
                  >
                    <img
                      src="/brand/logo.png"
                      alt="Sattva"
                      className="size-7 rounded-lg object-cover ring-1 ring-amber-300/25"
                    />
                    <span>
                      Sattva<span className="text-azure-500">.</span>
                    </span>
                  </Link>
                  <button
                    type="button"
                    onClick={() => setMobileDrawerOpen(false)}
                    aria-label="Close navigation drawer"
                    className="flex size-8 items-center justify-center rounded-full border border-[var(--sattva-border-subtle)]"
                  >
                    <X className="size-4" />
                  </button>
                </div>

                <div className="space-y-5">
                  {drawerSections.map((section, idx) => (
                    <div
                      key={section.title}
                      className={
                        idx > 0 ? 'border-t border-[var(--sattva-border-subtle)] pt-4' : undefined
                      }
                    >
                      <p className="mb-1.5 px-2 text-[10px] font-bold uppercase tracking-[0.16em] text-[var(--sattva-text-muted)]">
                        {section.title}
                      </p>
                      <div className="space-y-1">
                        {section.items.map(({ to, label, icon: Icon, exact }) => {
                          const active = isRouteActive(to, exact);
                          return (
                            <NavLink
                              key={to}
                              to={to}
                              end={exact}
                              onClick={() => setMobileDrawerOpen(false)}
                              className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                                active
                                  ? 'bg-azure-500/15 text-azure-200 ring-1 ring-azure-300/25'
                                  : 'text-[var(--sattva-text-secondary)] hover:bg-[var(--sattva-bg-surface)]'
                              }`}
                            >
                              <Icon
                                className={`size-4 ${
                                  active ? 'text-azure-300' : 'text-[var(--sattva-text-muted)]'
                                }`}
                              />
                              <span>{label}</span>
                            </NavLink>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </motion.aside>
            </>
          )}
        </AnimatePresence>

        {/* Main Content */}
        <main className="min-w-0 flex-1 px-4 pb-32 pt-6 md:px-8 md:pb-24">
          <div className="mx-auto max-w-6xl">{children}</div>
        </main>
      </div>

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
