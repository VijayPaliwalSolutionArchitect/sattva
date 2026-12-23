import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Bookmark,
  Flame,
  Headphones,
  Play,
  Share2,
  Sparkles,
  Volume2,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { QuoteCardStudioModal } from '@/components/QuoteCardStudioModal';
import { useTranslation } from '@/hooks/useTranslation';
import { sattvaApi } from '@/lib/api';
import { useSattvaStore } from '@/store/useSattvaStore';

export function HomePage() {
  const {
    locale,
    savedQuoteIds,
    toggleSaveQuote,
    streakDays,
    activeTalk,
    currentTimeSec,
    playTalk,
  } = useSattvaStore();
  const { t } = useTranslation();
  const [studioOpen, setStudioOpen] = useState(false);

  const apiLocale = locale === 'hi' ? 'hi' : 'en';

  const { data: dailyQuote } = useQuery({
    queryKey: ['dailyQuote', apiLocale],
    queryFn: () => sattvaApi.getDailyQuote(apiLocale),
  });

  const { data: dailyTalk } = useQuery({
    queryKey: ['dailyTalk', apiLocale],
    queryFn: () => sattvaApi.getDailyTalk(apiLocale),
  });

  const todayLabel = new Intl.DateTimeFormat(locale, {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  }).format(new Date());

  const isQuoteSaved = dailyQuote ? savedQuoteIds.includes(dailyQuote.id) : false;

  const handlePlayTodayTalk = async () => {
    if (!dailyTalk) return;
    const segments = await sattvaApi.getTalkSegments(dailyTalk.id);
    playTalk(dailyTalk, segments, 0);
  };

  return (
    <div className="space-y-6">
      {/* Greeting Header */}
      <div className="flex items-end justify-between">
        <div>
          <p className="sattva-eyebrow text-azure-300">
            {t.home.eyebrowPrefix} · {todayLabel}
          </p>
          <h1 className="mt-1 font-serif text-3xl font-semibold tracking-tight md:text-4xl">
            {t.home.heading}
            <span className="text-azure-500">.</span>
          </h1>
        </div>
        <Link
          to="/archive"
          className="hidden rounded-full border border-[var(--sattva-border-subtle)] px-4 py-2 text-xs font-medium text-[var(--sattva-text-secondary)] hover:border-azure-300 sm:inline-flex"
        >
          {t.home.browseArchive}
        </Link>
      </div>

      {/* Bento Grid */}
      <div className="grid gap-4 md:grid-cols-12">
        {/* Hero Quote of the Day */}
        <section
          aria-label={t.home.quoteOfDay}
          className="sattva-hero-gradient relative flex flex-col justify-between overflow-hidden rounded-[20px] border border-azure-300/35 p-6 text-white shadow-2xl shadow-azure-500/20 md:col-span-8 md:p-8"
        >
          <div className="flex items-center justify-between">
            <span className="sattva-eyebrow inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 backdrop-blur-sm">
              <span className="size-1.5 rounded-full bg-azure-200" aria-hidden="true" />
              {t.home.quoteOfDay}
            </span>
            {dailyQuote && (
              <span className="font-mono text-xs text-azure-50/80">
                N° {dailyQuote.quote_number}
              </span>
            )}
          </div>

          <div className="my-8">
            <Link to={dailyQuote ? `/quote/${dailyQuote.id}` : '/archive'}>
              <blockquote className="font-serif text-2xl italic leading-snug md:text-4xl">
                “{dailyQuote?.text ?? 'Be — don’t try to become. Acceptness is the door to your being.'}”
              </blockquote>
            </Link>
            <p className="sattva-eyebrow mt-4 text-azure-50/85">
              — {dailyQuote?.attribution ?? 'OSHO · The Art of Living'}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handlePlayTodayTalk}
                aria-label="Listen to source talk"
                className="flex size-11 items-center justify-center rounded-full bg-white/15 transition hover:bg-white/25"
              >
                <Volume2 className="size-4" />
              </button>
              {dailyQuote && (
                <button
                  type="button"
                  onClick={() => toggleSaveQuote(dailyQuote.id)}
                  aria-label={isQuoteSaved ? 'Remove quote from saved' : 'Save quote'}
                  className="flex size-11 items-center justify-center rounded-full bg-white/15 transition hover:bg-white/25"
                >
                  <Bookmark
                    className={`size-4 ${isQuoteSaved ? 'fill-white text-white' : ''}`}
                  />
                </button>
              )}
              {dailyQuote && (
                <button
                  type="button"
                  onClick={() => setStudioOpen(true)}
                  aria-label="Open Quote Card Studio"
                  className="flex size-11 items-center justify-center rounded-full bg-white/15 transition hover:bg-white/25"
                >
                  <Share2 className="size-4" />
                </button>
              )}
            </div>

            <Link
              to={dailyQuote ? `/ask?quote=${dailyQuote.id}` : '/ask'}
              className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-4 py-2 text-xs font-semibold uppercase tracking-wider backdrop-blur-sm transition hover:bg-white/30"
            >
              <Sparkles className="size-3.5" />
              {t.home.askCompanion}
            </Link>
          </div>
        </section>

        {/* Right Column Bento Stack */}
        <div className="grid gap-4 md:col-span-4">
          <Link
            to="/meditations"
            className="sattva-card flex flex-col justify-between p-5 transition hover:border-azure-300/60"
          >
            <div className="flex items-center justify-between">
              <span className="sattva-eyebrow text-azure-300">{t.home.meditateEyebrow}</span>
              <span className="rounded-full bg-azure-500/15 px-2.5 py-0.5 text-[11px] font-medium text-azure-200">
                10 Guided
              </span>
            </div>
            <div className="mt-4">
              <h2 className="font-serif text-xl font-semibold">OSHO Dynamic</h2>
              <p className="mt-1 text-xs text-[var(--sattva-text-muted)]">
                {t.home.meditateMeta}
              </p>
            </div>
          </Link>

          <div className="sattva-card flex items-center justify-between p-5">
            <div>
              <span className="sattva-eyebrow text-azure-300">{t.home.streakEyebrow}</span>
              <p className="mt-1 font-serif text-2xl font-semibold tabular-nums">
                {streakDays} {t.home.streakDaysSuffix}
              </p>
              <p className="text-xs text-[var(--sattva-text-muted)]">{t.home.streakSubtext}</p>
            </div>
            <div className="flex size-12 items-center justify-center rounded-2xl bg-azure-500/15 text-azure-300">
              <Flame className="size-6" />
            </div>
          </div>
        </div>

        {/* Today's Talk */}
        {dailyTalk && (
          <section className="sattva-card flex flex-col justify-between gap-4 p-6 sm:flex-row sm:items-center md:col-span-7">
            <div className="space-y-2">
              <span className="sattva-eyebrow inline-flex items-center gap-1.5 text-azure-300">
                <Headphones className="size-3.5" />
                {t.home.todaysTalk} · {Math.round(dailyTalk.duration_sec / 60)} min ·{' '}
                {dailyTalk.language.toUpperCase()}
              </span>
              <Link to={`/talk/${dailyTalk.id}`} className="block">
                <h2 className="font-serif text-2xl font-semibold hover:text-azure-300">
                  {dailyTalk.title}
                </h2>
              </Link>
              <p className="line-clamp-2 text-sm text-[var(--sattva-text-secondary)]">
                {dailyTalk.summary}
              </p>
            </div>
            <button
              type="button"
              onClick={handlePlayTodayTalk}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-gradient-to-r from-azure-500 to-azure-300 px-5 py-3 text-xs font-semibold uppercase tracking-wider text-white shadow-lg shadow-azure-500/25 transition hover:brightness-110"
            >
              <Play className="size-4 fill-white" />
              {t.home.listenNow}
            </button>
          </section>
        )}

        {/* Continue Listening */}
        <section className="sattva-card flex flex-col justify-between p-6 md:col-span-5">
          <span className="sattva-eyebrow text-azure-300">{t.home.continueListening}</span>
          {activeTalk ? (
            <div className="mt-2">
              <p className="font-serif text-lg font-medium">{activeTalk.title}</p>
              <p className="mt-1 text-xs tabular-nums text-[var(--sattva-text-muted)]">
                {Math.floor(currentTimeSec / 60)}m listened ·{' '}
                {Math.max(0, Math.floor((activeTalk.duration_sec - currentTimeSec) / 60))}m left
              </p>
            </div>
          ) : (
            <div className="mt-2">
              <p className="font-serif text-lg font-medium">Love Beyond Jealousy</p>
              <p className="mt-1 text-xs text-[var(--sattva-text-muted)]">
                The Book of Woman · 35 min
              </p>
            </div>
          )}
          <Link
            to="/corpus"
            className="mt-4 text-xs font-semibold uppercase tracking-wider text-azure-300 hover:underline"
          >
            {t.home.exploreCorpus}
          </Link>
        </section>
      </div>

      {dailyQuote && (
        <QuoteCardStudioModal
          quote={dailyQuote}
          open={studioOpen}
          onClose={() => setStudioOpen(false)}
        />
      )}
    </div>
  );
}
