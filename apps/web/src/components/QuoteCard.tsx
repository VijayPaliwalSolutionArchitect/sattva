import { useState } from 'react';
import { Bookmark, ChevronRight, Loader2, Play } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { QuoteDTO } from '@sattva/shared';
import { sattvaApi } from '@/lib/api';
import { localizeQuote } from '@/lib/localizeContent';
import { useSattvaStore } from '@/store/useSattvaStore';

interface QuoteCardProps {
  quote: QuoteDTO;
  highlightQuery?: string;
}

function cleanQuoteDisplay(text: string): string {
  return text.replace(/\*\*(.*?)\*\*/g, '$1').replace(/__(.*?)__/g, '$1').trim();
}

function formatTimestamp(ms: number | null | undefined): string | null {
  if (ms == null || ms < 0) return null;
  const totalSec = Math.floor(ms / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

function renderHighlighted(text: string, query?: string) {
  const cleaned = cleanQuoteDisplay(text);
  if (!query || !query.trim()) return cleaned;
  const escaped = query.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const parts = cleaned.split(new RegExp(`(${escaped})`, 'gi'));
  return parts.map((part, i) =>
    part.toLowerCase() === query.trim().toLowerCase() ? (
      <mark key={i} className="rounded bg-azure-500/20 px-1 text-azure-200">
        {part}
      </mark>
    ) : (
      part
    ),
  );
}

export function QuoteCard({ quote, highlightQuery }: QuoteCardProps) {
  const { savedQuoteIds, toggleSaveQuote, locale, playTalk } = useSattvaStore();
  const [loadingAudio, setLoadingAudio] = useState(false);
  const localized = localizeQuote(quote, locale);
  const isSaved = savedQuoteIds.includes(quote.id);
  const primaryTheme = quote.themes[0]?.toUpperCase() ?? 'WISDOM';
  const startLabel = formatTimestamp(quote.start_ms);

  const handleQuickListen = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!quote.talk_id || loadingAudio) return;
    setLoadingAudio(true);
    try {
      const [talk, segments] = await Promise.all([
        sattvaApi.getTalkDetail(quote.talk_id),
        sattvaApi.getTalkSegments(quote.talk_id),
      ]);
      const startSec = Math.max(0, (quote.start_ms ?? 0) / 1000);
      playTalk(talk, segments, startSec);
    } catch {
      // Fallback: if API fails momentarily, user can still open the quote/talk page
    } finally {
      setLoadingAudio(false);
    }
  };

  return (
    <article className="sattva-card group relative flex flex-col justify-between p-5 transition hover:border-azure-300/60">
      <div className="mb-3 flex items-center justify-between gap-2">
        <span className="sattva-eyebrow inline-flex items-center gap-1.5 text-azure-300">
          <span className="inline-block size-1.5 rounded-full bg-azure-300" aria-hidden="true" />
          {primaryTheme}
          {startLabel && quote.talk_id ? (
            <span className="ml-1 rounded-full bg-azure-500/15 px-1.5 py-0.5 font-mono text-[10px] tracking-normal text-azure-200">
              {startLabel}
            </span>
          ) : null}
        </span>
        <div className="flex items-center gap-1">
          {quote.talk_id ? (
            <button
              type="button"
              onClick={handleQuickListen}
              disabled={loadingAudio}
              title={
                startLabel
                  ? `Listen from ${startLabel} in source talk`
                  : 'Listen to source talk'
              }
              aria-label={
                startLabel
                  ? `Listen to quote from ${startLabel}`
                  : 'Listen to source talk'
              }
              className="flex size-8 items-center justify-center rounded-full border border-azure-400/35 bg-azure-500/15 text-azure-200 transition hover:bg-azure-500 hover:text-white disabled:opacity-60"
            >
              {loadingAudio ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <Play className="size-3.5 translate-x-[0.5px] fill-current" />
              )}
            </button>
          ) : null}
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              toggleSaveQuote(quote.id);
            }}
            aria-label={isSaved ? 'Remove quote from saved' : 'Save quote'}
            aria-pressed={isSaved}
            className="flex size-8 items-center justify-center rounded-full transition hover:bg-azure-500/15"
          >
            <Bookmark
              className={`size-4 transition ${
                isSaved ? 'fill-azure-500 text-azure-500' : 'text-[var(--sattva-text-muted)]'
              }`}
            />
          </button>
        </div>
      </div>

      <Link to={`/quote/${quote.id}`} className="block flex-1">
        <p className="font-serif text-lg leading-relaxed text-[var(--sattva-text-primary)]">
          “{renderHighlighted(localized.text, highlightQuery)}”
        </p>

        <div className="mt-4 flex items-center justify-between gap-2 text-xs text-[var(--sattva-text-muted)]">
          <span className="truncate">
            {quote.work_title ?? 'OSHO Discourses'}
            {quote.work_year ? ` · ${quote.work_year}` : ''}
          </span>
          <span className="inline-flex shrink-0 items-center gap-1 text-azure-300">
            {quote.talk_id ? (
              <span className="hidden text-[11px] font-medium sm:inline">Source</span>
            ) : null}
            <ChevronRight className="size-4 transition-transform group-hover:translate-x-0.5" />
          </span>
        </div>
      </Link>
    </article>
  );
}
