import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Minus, Pause, Play, Plus, X } from 'lucide-react';
import { localizeQuote, localizeTalk } from '@/lib/localizeContent';
import { FALLBACK_QUOTES, FALLBACK_SEGMENTS, FALLBACK_TALKS } from '@/lib/fallbackCorpus';
import { useSattvaStore } from '@/store/useSattvaStore';

interface ReadModeOverlayProps {
  open: boolean;
  onClose: () => void;
}

/**
 * Royal Novel-Paper Read Mode:
 * Distraction-free parchment reading sanctuary with zero card/CSS clutter —
 * purely Read & Listen.
 */
export function ReadModeOverlay({ open, onClose }: ReadModeOverlayProps) {
  const { locale, activeTalk, isPlaying, setIsPlaying, playTalk } = useSattvaStore();
  const prefersReducedMotion = useReducedMotion();
  const [fontStep, setFontStep] = useState<0 | 1 | 2>(1);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && open) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const featuredQuote = localizeQuote(FALLBACK_QUOTES[0]!, locale);
  const featuredTalk = localizeTalk(activeTalk ?? FALLBACK_TALKS[0]!, locale);
  const segments = FALLBACK_SEGMENTS[featuredTalk.id] ?? FALLBACK_SEGMENTS['talk-art-of-dying'] ?? [];

  const isThisPlaying = isPlaying && activeTalk?.id === featuredTalk.id;

  const handleToggleListen = () => {
    if (isThisPlaying) {
      setIsPlaying(false);
    } else {
      playTalk(featuredTalk, segments, 0);
    }
  };

  const sizeClass =
    fontStep === 0 ? 'text-base leading-relaxed' : fontStep === 1 ? 'text-lg leading-loose' : 'text-xl leading-loose';

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-label="Royal Read Mode"
          initial={prefersReducedMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={prefersReducedMotion ? undefined : { opacity: 0 }}
          transition={{ duration: 0.25 }}
          className="fixed inset-0 z-50 flex flex-col overflow-y-auto bg-[#FAF6EE] text-[#1C1917]"
        >
          {/* Minimal Top Bar */}
          <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#E6DEC8] bg-[#FAF6EE]/95 px-6 py-3.5 backdrop-blur-sm">
            <span className="font-cursive text-2xl text-[#1C1917]">
              Sattva<span className="text-[#0057B8]">.</span>{' '}
              <span className="font-sans text-[11px] font-semibold uppercase tracking-[0.14em] text-[#786B59]">
                Read Mode
              </span>
            </span>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setFontStep((s) => (s > 0 ? ((s - 1) as 0 | 1 | 2) : 0))}
                aria-label="Decrease text size"
                className="flex size-8 items-center justify-center rounded-full border border-[#DDD3BC] text-[#574C3E] hover:bg-[#EFE7D6]"
              >
                <Minus className="size-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setFontStep((s) => (s < 2 ? ((s + 1) as 0 | 1 | 2) : 2))}
                aria-label="Increase text size"
                className="flex size-8 items-center justify-center rounded-full border border-[#DDD3BC] text-[#574C3E] hover:bg-[#EFE7D6]"
              >
                <Plus className="size-3.5" />
              </button>
              <button
                type="button"
                onClick={onClose}
                aria-label="Exit Read Mode"
                className="ml-2 inline-flex items-center gap-1.5 rounded-full border border-[#DDD3BC] px-3.5 py-1.5 text-xs font-semibold text-[#3F362B] hover:bg-[#EFE7D6]"
              >
                <X className="size-3.5" />
                Exit
              </button>
            </div>
          </div>

          {/* Book-Page Reading Column */}
          <article className="mx-auto w-full max-w-[65ch] flex-1 px-6 py-12 md:py-16">
            <p className="font-sans text-[11px] font-semibold uppercase tracking-[0.16em] text-[#8C7A62]">
              {featuredTalk.work_title ?? 'OSHO Discourses'} ·{' '}
              {featuredTalk.recorded_on?.slice(0, 4) ?? '1984'}
            </p>

            <h1 className="mt-3 font-display text-4xl font-semibold italic text-[#1C1917] md:text-5xl">
              {featuredTalk.title}
            </h1>

            <div className="my-6 h-px w-16 bg-[#C9B99B]" />

            {/* Epigraph Quote */}
            <blockquote className="my-8 border-l-2 border-[#0057B8]/50 pl-5 font-serif text-xl italic leading-relaxed text-[#2D261E]">
              “{featuredQuote.text}”
              <footer className="mt-2 font-sans text-[11px] font-semibold not-italic uppercase tracking-[0.12em] text-[#786B59]">
                — {featuredQuote.attribution}
              </footer>
            </blockquote>

            {/* Discourse Summary & Transcript Paragraphs */}
            {featuredTalk.summary && (
              <p className={`mb-6 font-serif text-[#332B22] ${sizeClass}`}>
                {featuredTalk.summary}
              </p>
            )}

            <div className={`space-y-6 font-serif text-[#29231C] ${sizeClass}`}>
              {segments.map((seg, idx) => (
                <p
                  key={seg.id}
                  className={
                    idx === 0
                      ? 'first-letter:float-left first-letter:mr-3 first-letter:font-display first-letter:text-5xl first-letter:font-semibold first-letter:leading-none first-letter:text-[#0057B8]'
                      : ''
                  }
                >
                  {seg.text}
                </p>
              ))}
            </div>
          </article>

          {/* Quiet Bottom Listen Bar */}
          <div className="sticky bottom-0 border-t border-[#E6DEC8] bg-[#FAF6EE]/95 px-6 py-3 backdrop-blur-sm">
            <div className="mx-auto flex max-w-[65ch] items-center justify-between">
              <div>
                <p className="font-serif text-sm font-medium text-[#1C1917]">
                  {featuredTalk.title}
                </p>
                <p className="font-sans text-[11px] text-[#786B59]">
                  {Math.round(featuredTalk.duration_sec / 60)} min audio discourse
                </p>
              </div>
              <button
                type="button"
                onClick={handleToggleListen}
                className="inline-flex items-center gap-2 rounded-full bg-[#1C1917] px-5 py-2 text-xs font-semibold uppercase tracking-wider text-[#FAF6EE] transition hover:bg-[#0057B8]"
              >
                {isThisPlaying ? <Pause className="size-3.5" /> : <Play className="size-3.5" />}
                {isThisPlaying ? 'Pause' : 'Listen'}
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
