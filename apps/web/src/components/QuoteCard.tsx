import { Bookmark, ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { QuoteDTO } from '@sattva/shared';
import { localizeQuote } from '@/lib/localizeContent';
import { useSattvaStore } from '@/store/useSattvaStore';

interface QuoteCardProps {
  quote: QuoteDTO;
  highlightQuery?: string;
}

function renderHighlighted(text: string, query?: string) {
  if (!query || !query.trim()) return text;
  const escaped = query.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const parts = text.split(new RegExp(`(${escaped})`, 'gi'));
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
  const { savedQuoteIds, toggleSaveQuote, locale } = useSattvaStore();
  const localized = localizeQuote(quote, locale);
  const isSaved = savedQuoteIds.includes(quote.id);
  const primaryTheme = quote.themes[0]?.toUpperCase() ?? 'WISDOM';

  return (
    <article className="sattva-card group relative flex flex-col justify-between p-5 transition hover:border-azure-300/60">
      <div className="mb-3 flex items-center justify-between gap-2">
        <span className="sattva-eyebrow inline-flex items-center gap-1.5 text-azure-300">
          <span className="inline-block size-1.5 rounded-full bg-azure-300" aria-hidden="true" />
          {primaryTheme}
        </span>
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            toggleSaveQuote(quote.id);
          }}
          aria-label={isSaved ? 'Remove quote from saved' : 'Save quote'}
          aria-pressed={isSaved}
          className="flex size-9 items-center justify-center rounded-full transition hover:bg-azure-500/15"
        >
          <Bookmark
            className={`size-4 transition ${
              isSaved ? 'fill-azure-500 text-azure-500' : 'text-[var(--sattva-text-muted)]'
            }`}
          />
        </button>
      </div>

      <Link to={`/quote/${quote.id}`} className="block flex-1">
        <p className="font-serif text-lg leading-relaxed text-[var(--sattva-text-primary)]">
          “{renderHighlighted(localized.text, highlightQuery)}”
        </p>

        <div className="mt-4 flex items-center justify-between text-xs text-[var(--sattva-text-muted)]">
          <span>
            {quote.work_title ?? 'OSHO Discourses'}
            {quote.work_year ? ` · ${quote.work_year}` : ''}
          </span>
          <ChevronRight className="size-4 text-azure-300 transition-transform group-hover:translate-x-0.5" />
        </div>
      </Link>
    </article>
  );
}
