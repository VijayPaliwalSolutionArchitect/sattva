import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Minus, Moon, Pause, Play, Plus, Sun, X } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { useSattvaStore } from '@/store/useSattvaStore';

interface ReadModeOverlayProps {
  open: boolean;
  onClose: () => void;
}

interface ExtractedBlock {
  type: 'h1' | 'h2' | 'quote' | 'p';
  text: string;
}

function extractCurrentPageBlocks(): { title: string; blocks: ExtractedBlock[] } {
  const mainEl = document.querySelector('main');
  if (!mainEl) return { title: 'Sattva Reading Folio', blocks: [] };

  const blocks: ExtractedBlock[] = [];
  const seen = new Set<string>();
  let pageTitle = '';

  const nodes = mainEl.querySelectorAll('h1, h2, h3, blockquote, p, li');
  nodes.forEach((node) => {
    if (node.closest('button, nav, [aria-hidden="true"], .no-read-mode')) return;
    const raw = (node.textContent || '').replace(/\s+/g, ' ').trim();
    if (!raw || raw.length < 3 || seen.has(raw)) return;
    // Skip tiny UI-only labels/arrows
    if (/^(→|⌘K|Ask|Listen|Save|Resolve|Refresh|Open|Browse)/i.test(raw) && raw.length < 24) {
      return;
    }
    seen.add(raw);

    const tag = node.tagName.toLowerCase();
    if (tag === 'h1' && !pageTitle) {
      pageTitle = raw;
      return;
    }
    if (tag === 'h1' || tag === 'h2' || tag === 'h3') {
      blocks.push({ type: 'h2', text: raw });
    } else if (tag === 'blockquote') {
      blocks.push({ type: 'quote', text: raw });
    } else {
      blocks.push({ type: 'p', text: raw });
    }
  });

  return {
    title: pageTitle || document.title.replace(/\s+—\s+.*$/, '') || 'Sattva Folio',
    blocks,
  };
}

/**
 * Whole-Page Royal Novel-Paper Read Mode:
 * Transforms the entire current page into a distraction-free,
 * Dark/Light novel-paper reading & listening sanctuary.
 */
export function ReadModeOverlay({ open, onClose }: ReadModeOverlayProps) {
  const { theme } = useSattvaStore();
  const location = useLocation();
  const prefersReducedMotion = useReducedMotion();
  const [fontStep, setFontStep] = useState<0 | 1 | 2>(1);
  const [paperTheme, setPaperTheme] = useState<'light' | 'dark'>(
    theme === 'light' ? 'light' : 'dark'
  );
  const [pageData, setPageData] = useState<{ title: string; blocks: ExtractedBlock[] }>({
    title: 'Sattva Folio',
    blocks: [],
  });
  const [speaking, setSpeaking] = useState(false);

  // Sync default paper theme when app theme changes
  useEffect(() => {
    setPaperTheme(theme === 'light' ? 'light' : 'dark');
  }, [theme]);

  // Extract the whole current page whenever Read Mode opens or route changes
  useEffect(() => {
    if (!open) {
      window.speechSynthesis?.cancel();
      setSpeaking(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setPageData(extractCurrentPageBlocks());
    }, 40);
    return () => window.clearTimeout(timer);
  }, [open, location.pathname]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && open) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.speechSynthesis?.cancel();
    };
  }, [open, onClose]);

  const handleToggleListen = () => {
    if (!('speechSynthesis' in window)) return;
    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }
    const fullText = [pageData.title, ...pageData.blocks.map((b) => b.text)].join('. ');
    if (!fullText.trim()) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(fullText);
    utterance.rate = 0.94;
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    setSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  const isDark = paperTheme === 'dark';
  const sizeClass =
    fontStep === 0
      ? 'text-base leading-relaxed'
      : fontStep === 1
        ? 'text-lg leading-loose'
        : 'text-xl leading-loose';

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-label="Whole-Page Royal Read Mode"
          initial={prefersReducedMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={prefersReducedMotion ? undefined : { opacity: 0 }}
          transition={{ duration: 0.25 }}
          style={{
            backgroundColor: isDark ? '#0B111B' : '#FAF6EE',
            color: isDark ? '#EFECE6' : '#1C1917',
          }}
          className="fixed inset-0 z-50 flex flex-col overflow-y-auto transition-colors duration-300"
        >
          {/* Minimal Top Bar */}
          <div
            className={`sticky top-0 z-10 flex items-center justify-between border-b px-6 py-3.5 backdrop-blur-md transition-colors ${
              isDark
                ? 'border-[#1E2A3D] bg-[#0B111B]/95'
                : 'border-[#E6DEC8] bg-[#FAF6EE]/95'
            }`}
          >
            <span className="font-cursive text-2xl">
              Sattva<span className={isDark ? 'text-[#60A5FA]' : 'text-[#0057B8]'}>.</span>{' '}
              <span
                className={`font-sans text-[11px] font-semibold uppercase tracking-[0.14em] ${
                  isDark ? 'text-[#94A3B8]' : 'text-[#786B59]'
                }`}
              >
                Read Mode
              </span>
            </span>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPaperTheme((p) => (p === 'dark' ? 'light' : 'dark'))}
                aria-label={`Switch Read Mode to ${isDark ? 'Light Paper' : 'Dark Paper'}`}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                  isDark
                    ? 'border-[#27354D] text-[#E2E8F0] hover:bg-[#172233]'
                    : 'border-[#DDD3BC] text-[#574C3E] hover:bg-[#EFE7D6]'
                }`}
              >
                {isDark ? <Sun className="size-3.5 text-amber-300" /> : <Moon className="size-3.5" />}
                <span className="hidden sm:inline">{isDark ? 'Light Paper' : 'Dark Paper'}</span>
              </button>

              <button
                type="button"
                onClick={() => setFontStep((s) => (s > 0 ? ((s - 1) as 0 | 1 | 2) : 0))}
                aria-label="Decrease text size"
                className={`flex size-8 items-center justify-center rounded-full border transition ${
                  isDark
                    ? 'border-[#27354D] text-[#CBD5E1] hover:bg-[#172233]'
                    : 'border-[#DDD3BC] text-[#574C3E] hover:bg-[#EFE7D6]'
                }`}
              >
                <Minus className="size-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setFontStep((s) => (s < 2 ? ((s + 1) as 0 | 1 | 2) : 2))}
                aria-label="Increase text size"
                className={`flex size-8 items-center justify-center rounded-full border transition ${
                  isDark
                    ? 'border-[#27354D] text-[#CBD5E1] hover:bg-[#172233]'
                    : 'border-[#DDD3BC] text-[#574C3E] hover:bg-[#EFE7D6]'
                }`}
              >
                <Plus className="size-3.5" />
              </button>
              <button
                type="button"
                onClick={onClose}
                aria-label="Exit Read Mode"
                className={`ml-1 inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                  isDark
                    ? 'border-[#27354D] text-[#F1F5F9] hover:bg-[#172233]'
                    : 'border-[#DDD3BC] text-[#3F362B] hover:bg-[#EFE7D6]'
                }`}
              >
                <X className="size-3.5" />
                Exit
              </button>
            </div>
          </div>

          {/* Whole-Page Book Folio Column */}
          <article
            style={{
              backgroundColor: isDark ? '#0B111B' : '#FAF6EE',
              color: isDark ? '#EFECE6' : '#1C1917',
            }}
            className="mx-auto w-full max-w-[68ch] flex-1 px-6 py-12 md:py-16"
          >
            <p
              className={`font-sans text-[11px] font-semibold uppercase tracking-[0.16em] ${
                isDark ? 'text-[#94A3B8]' : 'text-[#8C7A62]'
              }`}
            >
              Sattva Royal Folio · {location.pathname === '/' ? 'Home' : location.pathname.slice(1)}
            </p>

            <h1 className="mt-3 font-display text-4xl font-semibold italic md:text-5xl">
              {pageData.title}
            </h1>

            <div className={`my-6 h-px w-16 ${isDark ? 'bg-[#334155]' : 'bg-[#C9B99B]'}`} />

            <div className="space-y-6">
              {pageData.blocks.length === 0 ? (
                <p className={`font-serif ${sizeClass}`}>
                  This page has no prose blocks to display in Read Mode.
                </p>
              ) : (
                pageData.blocks.map((block, idx) => {
                  if (block.type === 'h2') {
                    return (
                      <h2
                        key={`${idx}-${block.text.slice(0, 16)}`}
                        className={`pt-4 font-display text-2xl font-semibold italic ${
                          isDark ? 'text-[#F8FAFC]' : 'text-[#1C1917]'
                        }`}
                      >
                        {block.text}
                      </h2>
                    );
                  }
                  if (block.type === 'quote') {
                    return (
                      <blockquote
                        key={`${idx}-${block.text.slice(0, 16)}`}
                        className={`my-6 border-l-2 pl-5 font-serif text-xl italic leading-relaxed ${
                          isDark
                            ? 'border-[#60A5FA]/60 text-[#E2E8F0]'
                            : 'border-[#0057B8]/50 text-[#2D261E]'
                        }`}
                      >
                        {block.text}
                      </blockquote>
                    );
                  }
                  return (
                    <p
                      key={`${idx}-${block.text.slice(0, 16)}`}
                      className={`font-serif ${sizeClass} ${
                        isDark ? 'text-[#D6D3CD]' : 'text-[#29231C]'
                      } ${
                        idx === 0
                          ? `first-letter:float-left first-letter:mr-3 first-letter:font-display first-letter:text-5xl first-letter:font-semibold first-letter:leading-none ${
                              isDark ? 'first-letter:text-[#60A5FA]' : 'first-letter:text-[#0057B8]'
                            }`
                          : ''
                      }`}
                    >
                      {block.text}
                    </p>
                  );
                })
              )}
            </div>
          </article>

          {/* Quiet Bottom Listen Bar */}
          <div
            className={`sticky bottom-0 border-t px-6 py-3 backdrop-blur-md transition-colors ${
              isDark
                ? 'border-[#1E2A3D] bg-[#0B111B]/95'
                : 'border-[#E6DEC8] bg-[#FAF6EE]/95'
            }`}
          >
            <div className="mx-auto flex max-w-[68ch] items-center justify-between">
              <div>
                <p className="font-serif text-sm font-medium">{pageData.title}</p>
                <p className={`font-sans text-[11px] ${isDark ? 'text-[#94A3B8]' : 'text-[#786B59]'}`}>
                  {pageData.blocks.length} reading blocks · Whole-page Read &amp; Listen
                </p>
              </div>
              <button
                type="button"
                onClick={handleToggleListen}
                className={`inline-flex items-center gap-2 rounded-full px-5 py-2 text-xs font-semibold uppercase tracking-wider transition ${
                  isDark
                    ? 'bg-[#60A5FA] text-[#0B111B] hover:bg-[#93C5FD]'
                    : 'bg-[#1C1917] text-[#FAF6EE] hover:bg-[#0057B8]'
                }`}
              >
                {speaking ? <Pause className="size-3.5" /> : <Play className="size-3.5" />}
                {speaking ? 'Pause' : 'Listen'}
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
