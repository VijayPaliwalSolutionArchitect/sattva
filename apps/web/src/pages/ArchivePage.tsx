import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Search, X } from 'lucide-react';
import { CURATED_THEMES } from '@sattva/shared';
import { QuoteCard } from '@/components/QuoteCard';
import { useTranslation } from '@/hooks/useTranslation';
import { sattvaApi } from '@/lib/api';
import { useSattvaStore } from '@/store/useSattvaStore';
import { Link } from 'react-router-dom';

export function ArchivePage() {
  const [query, setQuery] = useState('');
  const [selectedTheme, setSelectedTheme] = useState<string>('');
  const { recentSearches, addRecentSearch } = useSattvaStore();
  const { t } = useTranslation();

  const { data: quotesPage, isLoading } = useQuery({
    queryKey: ['quotes', query, selectedTheme],
    queryFn: () => sattvaApi.listQuotes({ q: query || undefined, theme: selectedTheme || undefined }),
  });

  const { data: talksPage } = useQuery({
    queryKey: ['talksSearch', query],
    queryFn: () => sattvaApi.listTalks({ q: query || undefined }),
    enabled: query.trim().length > 1,
  });

  const quotes = quotesPage?.items ?? [];
  const matchingTalks = talksPage?.items ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-semibold md:text-4xl">{t.archive.title}</h1>
          <p className="mt-1 text-sm text-[var(--sattva-text-muted)]">{t.archive.subtitle}</p>
        </div>
        <div className="flex gap-2">
          <Link
            to="/corpus"
            className="rounded-full border border-[var(--sattva-border-subtle)] px-3.5 py-1.5 text-xs font-medium text-[var(--sattva-text-secondary)] hover:border-azure-300"
          >
            Corpus Library
          </Link>
          <Link
            to="/wisdom-graph"
            className="rounded-full border border-[var(--sattva-border-subtle)] px-3.5 py-1.5 text-xs font-medium text-[var(--sattva-text-secondary)] hover:border-azure-300"
          >
            Wisdom Graph
          </Link>
        </div>
      </div>

      {/* Search Field */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          addRecentSearch(query);
        }}
        className="relative"
      >
        <Search
          className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-azure-300"
          aria-hidden="true"
        />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t.archive.searchPlaceholder}
          aria-label="Search quotes, themes, talks"
          className="w-full rounded-2xl border border-[var(--sattva-border-subtle)] bg-[var(--sattva-bg-surface)] py-3.5 pl-12 pr-12 text-sm text-[var(--sattva-text-primary)] placeholder:text-[var(--sattva-text-muted)] focus:border-azure-500 focus:outline-none"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery('')}
            aria-label="Clear search"
            className="absolute right-3 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-full text-[var(--sattva-text-muted)] hover:bg-azure-500/15"
          >
            <X className="size-4" />
          </button>
        )}
      </form>

      {/* Recent Searches */}
      {!query && recentSearches.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="sattva-eyebrow text-[var(--sattva-text-muted)]">Recent:</span>
          {recentSearches.map((term) => (
            <button
              key={term}
              type="button"
              onClick={() => setQuery(term)}
              className="rounded-full border border-[var(--sattva-border-subtle)] px-3 py-1 text-xs text-[var(--sattva-text-secondary)] hover:border-azure-300"
            >
              {term}
            </button>
          ))}
        </div>
      )}

      {/* Horizontally Scrollable Theme Chips */}
      <div
        role="tablist"
        aria-label="Filter by theme"
        className="no-scrollbar flex gap-2 overflow-x-auto pb-2"
      >
        <button
          type="button"
          onClick={() => setSelectedTheme('')}
          className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-medium transition ${
            selectedTheme === ''
              ? 'bg-azure-500 text-white shadow-md shadow-azure-500/25'
              : 'border border-[var(--sattva-border-subtle)] text-[var(--sattva-text-secondary)] hover:border-azure-300'
          }`}
        >
          All
        </button>
        {CURATED_THEMES.slice(0, 14).map((theme) => (
          <button
            key={theme.slug}
            type="button"
            onClick={() => setSelectedTheme(theme.slug === selectedTheme ? '' : theme.slug)}
            className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-medium transition ${
              selectedTheme === theme.slug
                ? 'bg-azure-500 text-white shadow-md shadow-azure-500/25'
                : 'border border-[var(--sattva-border-subtle)] text-[var(--sattva-text-secondary)] hover:border-azure-300'
            }`}
          >
            {theme.label}
          </button>
        ))}
      </div>

      {/* Count Row */}
      <div className="flex items-center justify-between text-xs text-[var(--sattva-text-muted)]">
        <span className="tabular-nums font-medium">
          {quotesPage?.total_count ?? quotes.length} quotes
          {query && matchingTalks.length > 0 ? ` · ${matchingTalks.length} talks` : ''}
        </span>
        <span className="sattva-eyebrow text-azure-300">The Curated Corpus</span>
      </div>

      {/* Matching Talks Section when searching */}
      {query && matchingTalks.length > 0 && (
        <section className="space-y-2">
          <h2 className="sattva-eyebrow text-azure-300">In Talks</h2>
          <div className="grid gap-3 md:grid-cols-2">
            {matchingTalks.map((talk) => (
              <Link
                key={talk.id}
                to={`/talk/${talk.id}`}
                className="sattva-card flex items-center justify-between p-4 hover:border-azure-300/60"
              >
                <div>
                  <p className="font-serif text-base font-medium">{talk.title}</p>
                  <p className="text-xs text-[var(--sattva-text-muted)]">
                    {talk.work_title} · {Math.round(talk.duration_sec / 60)} min
                  </p>
                </div>
                <span className="text-xs font-semibold text-azure-300">Open →</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Quote Grid */}
      {isLoading ? (
        <div className="grid gap-4 md:grid-cols-2">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="sattva-card h-40 animate-pulse p-5" />
          ))}
        </div>
      ) : quotes.length === 0 ? (
        <div className="sattva-card p-10 text-center">
          <p className="font-serif text-xl">No quotes matched “{query}”.</p>
          <p className="mt-2 text-sm text-[var(--sattva-text-muted)]">
            Try clearing the filter or asking Sattva Companion directly.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {quotes.map((quote) => (
            <QuoteCard key={quote.id} quote={quote} highlightQuery={query} />
          ))}
        </div>
      )}
    </div>
  );
}
