import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Bookmark, Copy, FileText, Image as ImageIcon, Play, Sparkles, Type } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { QuoteCard } from '@/components/QuoteCard';
import { QuoteCardStudioModal } from '@/components/QuoteCardStudioModal';
import { ReadModeOverlay } from '@/components/ReadModeOverlay';
import { useTranslation } from '@/hooks/useTranslation';
import { sattvaApi } from '@/lib/api';
import { localizeQuote } from '@/lib/localizeContent';
import {
  type ReaderFontSize,
  type ReaderLineHeight,
  useSattvaStore,
} from '@/store/useSattvaStore';

const FONT_SIZE_CLASSES: Record<ReaderFontSize, string> = {
  sm: 'text-lg md:text-xl',
  md: 'text-xl md:text-2xl',
  lg: 'text-2xl md:text-3xl',
  xl: 'text-3xl md:text-4xl',
};

const LINE_HEIGHT_CLASSES: Record<ReaderLineHeight, string> = {
  compact: 'leading-snug',
  editorial: 'leading-relaxed',
  airy: 'leading-loose',
};

export function ReadingRoomPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const {
    savedQuoteIds,
    toggleSaveQuote,
    playTalk,
    readerFontSize,
    readerLineHeight,
    setReaderFontSize,
    setReaderLineHeight,
  } = useSattvaStore();
  const { t } = useTranslation();
  const [copied, setCopied] = useState(false);
  const [studioOpen, setStudioOpen] = useState(false);
  const [showTypeBar, setShowTypeBar] = useState(false);
  const [readModeOpen, setReadModeOpen] = useState(false);

  const { locale } = useTranslation();
  const { data: rawQuote } = useQuery({
    queryKey: ['quote', id],
    queryFn: () => sattvaApi.getQuoteDetail(id ?? 'quote-001'),
  });

  if (!rawQuote) {
    return <div className="sattva-card h-72 animate-pulse p-8" />;
  }

  const quote = localizeQuote(rawQuote, locale);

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
        <span className="sattva-eyebrow text-azure-200">
          {t.readingRoom.quoteLabel} {quote.quote_number}
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowTypeBar(!showTypeBar)}
            aria-label={t.readingRoom.typography}
            className={`flex size-10 items-center justify-center rounded-full border transition ${
              showTypeBar
                ? 'border-azure-500 bg-azure-500/15 text-azure-300'
                : 'border-[var(--sattva-border-subtle)] hover:border-azure-300'
            }`}
          >
            <Type className="size-4" />
          </button>
          <button
            type="button"
            onClick={() => setReadModeOpen(true)}
            aria-label="Royal Read Mode"
            title="Royal Read Mode (Novel Paper)"
            className="flex size-10 items-center justify-center rounded-full border border-[var(--sattva-border-subtle)] hover:border-azure-300"
          >
            <FileText className="size-4" />
          </button>
          <button
            type="button"
            onClick={() => setStudioOpen(true)}
            aria-label={t.readingRoom.createCard}
            className="flex size-10 items-center justify-center rounded-full border border-[var(--sattva-border-subtle)] hover:border-azure-300"
          >
            <ImageIcon className="size-4" />
          </button>
        </div>
      </div>

      {/* Typography Controls Popover */}
      {showTypeBar && (
        <div className="sattva-card-elevated flex flex-wrap items-center justify-between gap-4 p-4">
          <div className="flex items-center gap-1.5">
            {(['sm', 'md', 'lg', 'xl'] as const).map((sz) => (
              <button
                key={sz}
                type="button"
                onClick={() => setReaderFontSize(sz)}
                className={`rounded-full px-3 py-1 text-xs font-semibold uppercase ${
                  readerFontSize === sz
                    ? 'bg-azure-500 text-white'
                    : 'border border-[var(--sattva-border-subtle)]'
                }`}
              >
                {sz}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-1.5">
            {(['compact', 'editorial', 'airy'] as const).map((lh) => (
              <button
                key={lh}
                type="button"
                onClick={() => setReaderLineHeight(lh)}
                className={`rounded-full px-3 py-1 text-xs font-medium capitalize ${
                  readerLineHeight === lh
                    ? 'bg-azure-500 text-white'
                    : 'border border-[var(--sattva-border-subtle)]'
                }`}
              >
                {lh}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Main Contemplative Card */}
      <article className="sattva-card p-8 text-center md:p-12">
        <span className="sattva-eyebrow inline-flex items-center gap-1.5 rounded-full border border-[var(--sattva-border-subtle)] px-3 py-1 text-azure-300">
          <span className="size-1.5 rounded-full bg-azure-300" />
          {quote.themes[0] ?? 'Wisdom'}
        </span>

        <div className="my-4 font-serif text-6xl leading-none text-azure-300" aria-hidden="true">
          “
        </div>

        <blockquote
          className={`font-serif text-[var(--sattva-text-primary)] ${FONT_SIZE_CLASSES[readerFontSize]} ${LINE_HEIGHT_CLASSES[readerLineHeight]}`}
        >
          {quote.text}
        </blockquote>

        <div className="mx-auto my-6 h-0.5 w-12 rounded-full bg-azure-500" />

        <p className="sattva-eyebrow text-azure-200">OSHO</p>
        <p className="mt-1 font-serif text-base italic text-[var(--sattva-text-secondary)]">
          {quote.work_title ?? 'Recorded Discourses'}
          {quote.work_year ? ` · ${quote.work_year}` : ''}
        </p>

        {/* Action Row */}
        <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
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
                {t.readingRoom.listen}
              </span>
            </button>
          )}

          <button type="button" onClick={handleCopy} className="flex flex-col items-center gap-1">
            <span className="flex size-11 items-center justify-center rounded-full border border-[var(--sattva-border-subtle)] hover:border-azure-300">
              <Copy className="size-4" />
            </span>
            <span className="sattva-eyebrow text-[10px] text-[var(--sattva-text-muted)]">
              {copied ? t.readingRoom.copied : t.readingRoom.copy}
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
              {isSaved ? t.readingRoom.saved : t.readingRoom.save}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setReadModeOpen(true)}
            aria-label="Royal Read Mode"
            title="Royal Read Mode (Novel Paper)"
            className="flex size-10 items-center justify-center rounded-full border border-[var(--sattva-border-subtle)] hover:border-azure-300"
          >
            <FileText className="size-4" />
          </button>
          <button
            type="button"
            onClick={() => setStudioOpen(true)}
            className="flex flex-col items-center gap-1"
          >
            <span className="flex size-11 items-center justify-center rounded-full border border-[var(--sattva-border-subtle)] hover:border-azure-300">
              <ImageIcon className="size-4 text-azure-300" />
            </span>
            <span className="sattva-eyebrow text-[10px] text-[var(--sattva-text-muted)]">
              {t.readingRoom.createCard}
            </span>
          </button>

          <Link to={`/ask?quote=${quote.id}`} className="flex flex-col items-center gap-1">
            <span className="flex size-11 items-center justify-center rounded-full border border-[var(--sattva-border-subtle)] hover:border-azure-300">
              <Sparkles className="size-4 text-azure-300" />
            </span>
            <span className="sattva-eyebrow text-[10px] text-[var(--sattva-text-muted)]">
              {t.readingRoom.ask}
            </span>
          </Link>
        </div>
      </article>

      {/* Context & Reference */}
      <div className="sattva-card space-y-5 p-6">
        {quote.context && (
          <div>
            <h2 className="sattva-eyebrow text-azure-300">{t.readingRoom.theContext}</h2>
            <p className="mt-1.5 text-sm leading-relaxed text-[var(--sattva-text-secondary)]">
              {quote.context}
            </p>
          </div>
        )}
        <div>
          <h2 className="sattva-eyebrow text-azure-300">{t.readingRoom.reference}</h2>
          <p className="mt-1.5 text-sm text-[var(--sattva-text-secondary)]">
            {quote.talk_title ? `Talk: ${quote.talk_title} · ` : ''}
            {quote.attribution}
          </p>
        </div>
        <div>
          <h2 className="sattva-eyebrow text-azure-300">{t.readingRoom.themes}</h2>
          <div className="mt-2 flex flex-wrap gap-2">
            {quote.themes.map((th) => (
              <Link
                key={th}
                to="/archive"
                className="sattva-eyebrow rounded-full border border-[var(--sattva-border-subtle)] px-3 py-1 text-[var(--sattva-text-secondary)] hover:border-azure-300"
              >
                {th}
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

      <QuoteCardStudioModal
        quote={quote}
        open={studioOpen}
        onClose={() => setStudioOpen(false)}
      />

      <ReadModeOverlay open={readModeOpen} onClose={() => setReadModeOpen(false)} />
    </div>
  );
}
