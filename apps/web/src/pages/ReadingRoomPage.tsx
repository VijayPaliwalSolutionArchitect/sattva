import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Bookmark, Copy, Play, Share2, Sparkles } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { sattvaApi } from '@/lib/api';
import { useSattvaStore } from '@/store/useSattvaStore';
import { QuoteCard } from '@/components/QuoteCard';
import { useState } from 'react';

export function ReadingRoomPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { savedQuoteIds, toggleSaveQuote, playTalk } = useSattvaStore();
  const [copied, setCopied] = useState(false);

  const { data: quote } = useQuery({
    queryKey: ['quote', id],
    queryFn: () => sattvaApi.getQuoteDetail(id ?? 'quote-001'),
  });

  if (!quote) {
    return <div className="sattva-card h-72 animate-pulse p-8" />;
  }

  const isSaved = savedQuoteIds.includes(quote.id);

  const handleCopy = () => {
    navigator.clipboard?.writeText(`“${quote.text}” — ${quote.attribution}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handlePlaySource = async () => {
    if (!quote.talk_id) return;
    const talk = await sattvaApi.getTalkDetail(quote.talk_id);
    const segs = await sattvaApi.getTalkSegments(talk.id);
    playTalk(talk, segs, (quote.start_ms ?? 0) / 1000);
  };

  return (
    <div className="mx-auto max-w-2xl space-y-8">
      {/* Top Bar */}
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => navigate(-1)}
          aria-label="Go back"
          className="flex size-10 items-center justify-center rounded-full border border-[var(--sattva-border-subtle)] hover:border-azure-300"
        >
          <ArrowLeft className="size-4" />
        </button>
        <span className="sattva-eyebrow text-azure-200">Quote N° {quote.quote_number}</span>
        <button
          type="button"
          onClick={handleCopy}
          aria-label="Share quote"
          className="flex size-10 items-center justify-center rounded-full border border-[var(--sattva-border-subtle)] hover:border-azure-300"
        >
          <Share2 className="size-4" />
        </button>
      </div>

      {/* Main Contemplative Card */}
      <article className="sattva-card p-8 text-center md:p-12">
        <span className="sattva-eyebrow inline-flex items-center gap-1.5 rounded-full border border-[var(--sattva-border-subtle)] px-3 py-1 text-azure-300">
          <span className="size-1.5 rounded-full bg-azure-300" />
          {quote.themes[0] ?? 'Wisdom'}
        </span>

        <div className="my-4 font-serif text-6xl leading-none text-azure-300" aria-hidden="true">
          “
        </div>

        <blockquote className="font-serif text-2xl leading-relaxed text-[var(--sattva-text-primary)] md:text-3xl">
          {quote.text}
        </blockquote>

        <div className="mx-auto my-6 h-0.5 w-12 rounded-full bg-azure-500" />

        <p className="sattva-eyebrow text-azure-200">OSHO</p>
        <p className="mt-1 font-serif text-base italic text-[var(--sattva-text-secondary)]">
          {quote.work_title ?? 'Recorded Discourses'}
          {quote.work_year ? ` · ${quote.work_year}` : ''}
        </p>

        {/* Action Row */}
        <div className="mt-8 flex items-center justify-center gap-4">
          {quote.talk_id && (
            <button
              type="button"
              onClick={handlePlaySource}
              className="flex flex-col items-center gap-1"
            >
              <span className="flex size-11 items-center justify-center rounded-full border border-[var(--sattva-border-subtle)] hover:border-azure-300">
                <Play className="size-4" />
              </span>
              <span className="sattva-eyebrow text-[10px] text-[var(--sattva-text-muted)]">
                Listen
              </span>
            </button>
          )}

          <button type="button" onClick={handleCopy} className="flex flex-col items-center gap-1">
            <span className="flex size-11 items-center justify-center rounded-full border border-[var(--sattva-border-subtle)] hover:border-azure-300">
              <Copy className="size-4" />
            </span>
            <span className="sattva-eyebrow text-[10px] text-[var(--sattva-text-muted)]">
              {copied ? 'Copied' : 'Copy'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => toggleSaveQuote(quote.id)}
            className="flex flex-col items-center gap-1"
          >
            <span
              className={`flex size-11 items-center justify-center rounded-full border transition ${
                isSaved
                  ? 'border-azure-500 bg-azure-500 text-white'
                  : 'border-[var(--sattva-border-subtle)] hover:border-azure-300'
              }`}
            >
              <Bookmark className={`size-4 ${isSaved ? 'fill-white' : ''}`} />
            </span>
            <span className="sattva-eyebrow text-[10px] text-azure-300">
              {isSaved ? 'Saved' : 'Save'}
            </span>
          </button>

          <Link to={`/ask?quote=${quote.id}`} className="flex flex-col items-center gap-1">
            <span className="flex size-11 items-center justify-center rounded-full border border-[var(--sattva-border-subtle)] hover:border-azure-300">
              <Sparkles className="size-4 text-azure-300" />
            </span>
            <span className="sattva-eyebrow text-[10px] text-[var(--sattva-text-muted)]">
              Ask
            </span>
          </Link>
        </div>
      </article>

      {/* Context & Reference */}
      <div className="sattva-card space-y-5 p-6">
        {quote.context && (
          <div>
            <h2 className="sattva-eyebrow text-azure-300">The Context</h2>
            <p className="mt-1.5 text-sm leading-relaxed text-[var(--sattva-text-secondary)]">
              {quote.context}
            </p>
          </div>
        )}
        <div>
          <h2 className="sattva-eyebrow text-azure-300">Reference</h2>
          <p className="mt-1.5 text-sm text-[var(--sattva-text-secondary)]">
            {quote.talk_title ? `Talk: ${quote.talk_title} · ` : ''}
            {quote.attribution}
          </p>
        </div>
        <div>
          <h2 className="sattva-eyebrow text-azure-300">Themes</h2>
          <div className="mt-2 flex flex-wrap gap-2">
            {quote.themes.map((t) => (
              <Link
                key={t}
                to={`/archive`}
                className="sattva-eyebrow rounded-full border border-[var(--sattva-border-subtle)] px-3 py-1 text-[var(--sattva-text-secondary)] hover:border-azure-300"
              >
                {t}
              </Link>
            ))}
          </div>
        </div>
      </div>

      {/* Related Quotes */}
      {quote.related_quotes.length > 0 && (
        <section className="space-y-3">
          <h2 className="sattva-eyebrow text-azure-300">Related Quotes</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {quote.related_quotes.map((rq) => (
              <QuoteCard key={rq.id} quote={rq} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
