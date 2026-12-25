import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  BookOpen,
  Compass,
  Feather,
  Flame,
  Headphones,
  Home,
  Layers,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { MEDITATION_TECHNIQUES } from '@sattva/shared';
import { FALLBACK_QUOTES, FALLBACK_TALKS } from '@/lib/fallbackCorpus';

interface CommandSpotlightProps {
  open: boolean;
  onClose: () => void;
}

const QUICK_ROUTES = [
  { label: 'Home Bento Dashboard', to: '/', icon: Home, group: 'Navigate' },
  { label: 'Sattva Radio (24/7 Curated Stream)', to: '/radio', icon: Headphones, group: 'Navigate' },
  { label: 'Constellation of Themes (Wisdom Graph)', to: '/wisdom-graph', icon: Layers, group: 'Navigate' },
  { label: 'Sattva Paths (7 & 21-Day Journeys)', to: '/paths', icon: Flame, group: 'Navigate' },
  { label: 'Private Reflection Journal', to: '/journal', icon: Feather, group: 'Navigate' },
  { label: 'The Archive (Quotes & Search)', to: '/archive', icon: Layers, group: 'Navigate' },
  { label: 'Corpus Library (Series & Books)', to: '/corpus', icon: BookOpen, group: 'Navigate' },
  { label: 'Meditations Studio', to: '/meditations', icon: Compass, group: 'Navigate' },
  { label: 'Ask Sattva Companion (AI)', to: '/ask', icon: Sparkles, group: 'Navigate' },
];

export function CommandSpotlight({ open, onClose }: CommandSpotlightProps) {
  const [query, setQuery] = useState('');
  const navigate = useNavigate();
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (open) onClose();
      } else if (e.key === 'Escape' && open) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const routes = QUICK_ROUTES.filter((r) => !q || r.label.toLowerCase().includes(q));
    const talks = FALLBACK_TALKS.filter(
      (t) =>
        !q ||
        t.title.toLowerCase().includes(q) ||
        t.themes.some((th) => th.toLowerCase().includes(q)),
    ).slice(0, 3);
    const quotes = FALLBACK_QUOTES.filter(
      (item) =>
        !q ||
        item.text.toLowerCase().includes(q) ||
        item.themes.some((th) => th.toLowerCase().includes(q)),
    ).slice(0, 3);
    const meds = MEDITATION_TECHNIQUES.filter(
      (m) => !q || m.name.toLowerCase().includes(q) || m.subtitle.toLowerCase().includes(q),
    ).slice(0, 2);

    return { routes, talks, quotes, meds };
  }, [query]);

  const go = (to: string) => {
    navigate(to);
    setQuery('');
    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-label="Global Command Spotlight"
          initial={prefersReducedMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={prefersReducedMotion ? undefined : { opacity: 0 }}
          transition={{ duration: 0.16 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/70 px-4 pt-20 backdrop-blur-md"
        >
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.97, y: -8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={prefersReducedMotion ? undefined : { opacity: 0, scale: 0.98, y: -6 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl overflow-hidden rounded-2xl border border-azure-300/35 bg-[var(--sattva-bg-surface)] shadow-2xl shadow-azure-500/20"
          >
            {/* Input Bar */}
            <div className="flex items-center gap-3 border-b border-[var(--sattva-border-subtle)] px-4 py-3.5">
              <Search className="size-5 text-azure-300" />
              <input
                autoFocus
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Jump to a screen, search quotes, talks, or meditations..."
                className="flex-1 bg-transparent text-sm text-[var(--sattva-text-primary)] placeholder:text-[var(--sattva-text-muted)] focus:outline-none"
              />
              <button
                type="button"
                onClick={onClose}
                aria-label="Close spotlight"
                className="flex size-8 items-center justify-center rounded-lg text-[var(--sattva-text-muted)] hover:bg-azure-500/15"
              >
                <X className="size-4" />
              </button>
            </div>

            {/* Results */}
            <div className="max-h-[60vh] space-y-4 overflow-y-auto p-4">
              {results.routes.length > 0 && (
                <div>
                  <p className="sattva-eyebrow mb-2 px-2 text-azure-300">Destinations</p>
                  <div className="space-y-1">
                    {results.routes.map((r) => {
                      const Icon = r.icon;
                      return (
                        <button
                          key={r.to}
                          type="button"
                          onClick={() => go(r.to)}
                          className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm text-[var(--sattva-text-primary)] transition hover:bg-azure-500/15"
                        >
                          <Icon className="size-4 text-azure-300" />
                          <span>{r.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {results.talks.length > 0 && (
                <div>
                  <p className="sattva-eyebrow mb-2 px-2 text-azure-300">Talks</p>
                  <div className="space-y-1">
                    {results.talks.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => go(`/talk/${t.id}`)}
                        className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm transition hover:bg-azure-500/15"
                      >
                        <span className="flex items-center gap-3">
                          <Headphones className="size-4 text-azure-300" />
                          <span className="font-serif">{t.title}</span>
                        </span>
                        <span className="text-xs text-[var(--sattva-text-muted)]">
                          {Math.round(t.duration_sec / 60)} min
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {results.quotes.length > 0 && (
                <div>
                  <p className="sattva-eyebrow mb-2 px-2 text-azure-300">Quotes</p>
                  <div className="space-y-1">
                    {results.quotes.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => go(`/quote/${item.id}`)}
                        className="block w-full rounded-xl px-3 py-2.5 text-left transition hover:bg-azure-500/15"
                      >
                        <p className="line-clamp-1 font-serif text-sm">“{item.text}”</p>
                        <p className="text-[11px] text-[var(--sattva-text-muted)]">
                          {item.attribution}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {results.meds.length > 0 && (
                <div>
                  <p className="sattva-eyebrow mb-2 px-2 text-azure-300">Meditations</p>
                  <div className="space-y-1">
                    {results.meds.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => go('/meditations')}
                        className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm transition hover:bg-azure-500/15"
                      >
                        <span className="flex items-center gap-3">
                          <Compass className="size-4 text-azure-300" />
                          <span>{m.name}</span>
                        </span>
                        <span className="text-xs text-[var(--sattva-text-muted)]">
                          {m.totalMinutes} min
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
