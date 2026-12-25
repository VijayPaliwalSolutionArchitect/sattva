import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { motion, useReducedMotion } from 'framer-motion';
import {
  Bookmark,
  Compass,
  Feather,
  Flame,
  Headphones,
  Play,
  Share2,
  Sparkles,
  Volume2,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { QuoteCardStudioModal } from '@/components/QuoteCardStudioModal';
import { SpotlightCard } from '@/components/ui/SpotlightCard';
import { useTranslation } from '@/hooks/useTranslation';
import { sattvaApi } from '@/lib/api';
import { localizeQuote, localizeTalk } from '@/lib/localizeContent';
import { useSattvaStore } from '@/store/useSattvaStore';

const MOOD_CHECKIN = [
  {
    id: 'restless',
    label: 'Restless',
    recommendation: 'Release tension through 5-stage OSHO Dynamic or listen to "The Art of Dying".',
    ctaLabel: 'Start OSHO Dynamic',
    to: '/meditations',
  },
  {
    id: 'clarity',
    label: 'Seeking Clarity',
    recommendation: 'Listen to "Being in Trust" or ask Sattva Companion any question.',
    ctaLabel: 'Ask Companion',
    to: '/ask',
  },
  {
    id: 'love',
    label: 'Heart & Love',
    recommendation: 'Explore "Love Beyond Jealousy" from The Book of Woman.',
    ctaLabel: 'Open Talk',
    to: '/talk/talk-love-and-jealousy',
  },
  {
    id: 'silence',
    label: 'Deep Silence',
    recommendation: 'One-tap Sattva Radio: Evening Silence with Himalayan Rain.',
    ctaLabel: 'Tune In',
    to: '/radio',
  },
] as const;

function getTimeOfDayRhythm() {
  const hour = new Date().getHours();
  if (hour >= 5 && hour < 10) return { label: 'Dawn Stillness', glow: 'from-[#0D2B4E] via-[#0057B8] to-[#339DFF]' };
  if (hour >= 10 && hour < 17) return { label: 'Midday Clarity', glow: 'from-[#0A2540] via-[#0057B8] to-[#007FFF]' };
  if (hour >= 17 && hour < 21) return { label: 'Evening Quiet', glow: 'from-[#091C36] via-[#004A99] to-[#007FFF]' };
  return { label: 'Night Witness', glow: 'from-[#060E19] via-[#0D2B4E] to-[#0057B8]' };
}

export function HomePage() {
  const {
    locale,
    savedQuoteIds,
    toggleSaveQuote,
    streakDays,
    activeTalk,
    currentTimeSec,
    playTalk,
    completedPathDays,
    journalEntries,
  } = useSattvaStore();
  const { t } = useTranslation();
  const prefersReducedMotion = useReducedMotion();
  const [studioOpen, setStudioOpen] = useState(false);
  const [selectedMood, setSelectedMood] = useState<(typeof MOOD_CHECKIN)[number] | null>(null);

  const apiLocale = locale === 'hi' ? 'hi' : 'en';
  const rhythm = getTimeOfDayRhythm();

  const { data: rawDailyQuote } = useQuery({
    queryKey: ['dailyQuote', apiLocale],
    queryFn: () => sattvaApi.getDailyQuote(apiLocale),
  });

  const { data: rawDailyTalk } = useQuery({
    queryKey: ['dailyTalk', apiLocale],
    queryFn: () => sattvaApi.getDailyTalk(apiLocale),
  });

  const dailyQuote = rawDailyQuote ? localizeQuote(rawDailyQuote, locale) : undefined;
  const dailyTalk = rawDailyTalk ? localizeTalk(rawDailyTalk, locale) : undefined;

  const todayLabel = new Intl.DateTimeFormat(locale, {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  }).format(new Date());

  const isQuoteSaved = dailyQuote ? savedQuoteIds.includes(dailyQuote.id) : false;
  const fearPathDone = (completedPathDays['beyond-fear'] ?? []).length;

  const handlePlayQuoteMoment = async () => {
    const targetTalkId = dailyQuote?.talk_id ?? dailyTalk?.id;
    if (!targetTalkId) return;
    const talk = await sattvaApi.getTalkDetail(targetTalkId);
    const segments = await sattvaApi.getTalkSegments(talk.id);
    playTalk(talk, segments, (dailyQuote?.start_ms ?? 0) / 1000);
  };

  const handlePlayTodayTalk = async () => {
    if (!dailyTalk) return;
    const segments = await sattvaApi.getTalkSegments(dailyTalk.id);
    playTalk(dailyTalk, segments, 0);
  };

  return (
    <div className="space-y-6">
      {/* Greeting Header */}
      <motion.div
        initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="flex flex-wrap items-end justify-between gap-4"
      >
        <div>
          <p className="sattva-eyebrow text-azure-300">
            {t.home.eyebrowPrefix} · {todayLabel} · {rhythm.label}
          </p>
          <h1 className="mt-1 font-display text-4xl font-semibold italic tracking-tight md:text-5xl">
            {t.home.heading}
            <span className="text-azure-500">.</span>
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <Link
            to="/radio"
            className="rounded-full border border-[var(--sattva-border-subtle)] px-4 py-2 text-xs font-medium text-[var(--sattva-text-secondary)] transition hover:border-azure-300"
          >
            Sattva Radio
          </Link>
          <Link
            to="/wisdom-graph"
            className="hidden rounded-full border border-[var(--sattva-border-subtle)] px-4 py-2 text-xs font-medium text-[var(--sattva-text-secondary)] transition hover:border-azure-300 md:inline-flex"
          >
            Wisdom Graph
          </Link>
          <Link
            to="/paths"
            className="rounded-full border border-[var(--sattva-border-subtle)] px-4 py-2 text-xs font-medium text-[var(--sattva-text-secondary)] transition hover:border-azure-300"
          >
            Sattva Paths
          </Link>
          <Link
            to="/archive"
            className="hidden rounded-full border border-[var(--sattva-border-subtle)] px-4 py-2 text-xs font-medium text-[var(--sattva-text-secondary)] transition hover:border-azure-300 sm:inline-flex"
          >
            {t.home.browseArchive}
          </Link>
        </div>
      </motion.div>

      {/* Stitch-Researched Emotion-First Check-In Bar */}
      <div className="rounded-[22px] border border-[var(--sattva-border-subtle)] bg-[var(--sattva-bg-surface)] p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="sattva-eyebrow text-azure-300">How are you feeling today?</span>
          <div className="flex flex-wrap gap-2">
            {MOOD_CHECKIN.map((mood) => {
              const active = selectedMood?.id === mood.id;
              return (
                <button
                  key={mood.id}
                  type="button"
                  onClick={() => setSelectedMood(active ? null : mood)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                    active
                      ? 'bg-azure-500 text-white shadow-md shadow-azure-500/25'
                      : 'border border-[var(--sattva-border-subtle)] text-[var(--sattva-text-secondary)] hover:border-azure-300'
                  }`}
                >
                  {mood.label}
                </button>
              );
            })}
          </div>
        </div>
        {selectedMood && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--sattva-border-subtle)] pt-3">
            <p className="text-sm text-[var(--sattva-text-secondary)]">
              {selectedMood.recommendation}
            </p>
            <Link
              to={selectedMood.to}
              className="rounded-full bg-azure-500 px-4 py-1.5 text-xs font-semibold text-white hover:brightness-110"
            >
              {selectedMood.ctaLabel} →
            </Link>
          </div>
        )}
      </div>

      {/* Symmetrical 12-Column Bento Grid (8+4 · 6+3+3 · 6+6 · 12) */}
      <div className="grid gap-5 md:grid-cols-12">
        {/* Hero Quote of the Day (8 cols) */}
        <motion.section
          aria-label={t.home.quoteOfDay}
          initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
          className="sattva-hero-gradient relative flex flex-col justify-between overflow-hidden rounded-[22px] border border-azure-300/35 p-6 text-white shadow-2xl shadow-azure-500/20 md:col-span-8 md:p-8"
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
              <blockquote className="font-serif text-2xl italic leading-snug transition hover:opacity-95 md:text-4xl">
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
                onClick={handlePlayQuoteMoment}
                aria-label="Listen to quote moment"
                title="Play exact moment in talk"
                className="flex size-11 items-center justify-center rounded-full bg-white/15 transition hover:bg-white/25 active:scale-95"
              >
                <Volume2 className="size-4" />
              </button>
              {dailyQuote && (
                <button
                  type="button"
                  onClick={() => toggleSaveQuote(dailyQuote.id)}
                  aria-label={isQuoteSaved ? 'Remove quote from saved' : 'Save quote'}
                  className="flex size-11 items-center justify-center rounded-full bg-white/15 transition hover:bg-white/25 active:scale-95"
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
                  className="flex size-11 items-center justify-center rounded-full bg-white/15 transition hover:bg-white/25 active:scale-95"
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
        </motion.section>

        {/* Right Column Bento Stack (4 cols, flush with Hero height) */}
        <div className="grid grid-rows-2 gap-5 md:col-span-4">
          <SpotlightCard delay={0.06} className="p-5">
            <Link to="/meditations" className="flex h-full flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="sattva-eyebrow flex items-center gap-1.5 text-azure-300">
                  <Compass className="size-3.5" />
                  {t.home.meditateEyebrow}
                </span>
                <span className="rounded-full bg-azure-500/15 px-2.5 py-0.5 text-[11px] font-medium text-azure-200">
                  Ambient + Bells
                </span>
              </div>
              <div className="mt-4">
                <h2 className="font-serif text-xl font-semibold">OSHO Dynamic</h2>
                <p className="mt-1 text-xs text-[var(--sattva-text-muted)]">
                  {t.home.meditateMeta}
                </p>
              </div>
            </Link>
          </SpotlightCard>

          <SpotlightCard delay={0.12} className="p-5">
            <div className="flex items-center justify-between">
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
          </SpotlightCard>
        </div>

        {/* Today's Talk (6 cols, symmetrical fallback while loading) */}
        <SpotlightCard delay={0.16} className="p-6 md:col-span-6">
          {dailyTalk ? (
            <div className="flex h-full flex-col justify-between gap-4 sm:flex-row sm:items-center">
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
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-gradient-to-r from-azure-500 to-azure-300 px-5 py-3 text-xs font-semibold uppercase tracking-wider text-white shadow-lg shadow-azure-500/25 transition hover:brightness-110 active:scale-95"
              >
                <Play className="size-4 fill-white" />
                {t.home.listenNow}
              </button>
            </div>
          ) : (
            <div className="flex h-full flex-col justify-between gap-3">
              <span className="sattva-eyebrow text-azure-300">{t.home.todaysTalk}</span>
              <h2 className="font-serif text-2xl font-semibold">The Art of Dying</h2>
              <p className="text-sm text-[var(--sattva-text-secondary)]">
                Osho speaks on dying to the past every moment so consciousness remains fresh.
              </p>
              <Link
                to="/archive"
                className="text-xs font-semibold uppercase tracking-wider text-azure-300 hover:underline"
              >
                Open Discourse →
              </Link>
            </div>
          )}
        </SpotlightCard>

        {/* Sattva Paths Progress Bento (3 cols) */}
        <SpotlightCard delay={0.2} className="p-6 md:col-span-3">
          <Link to="/paths" className="flex h-full flex-col justify-between">
            <div>
              <span className="sattva-eyebrow text-azure-300">Sattva Paths</span>
              <h2 className="mt-1.5 font-serif text-lg font-semibold">7 Days Beyond Fear</h2>
              <p className="mt-1 text-xs text-[var(--sattva-text-muted)]">
                Day {Math.min(7, fearPathDone + 1)} of 7 · {fearPathDone}/7 completed
              </p>
            </div>
            <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-azure-500/20">
              <div
                className="h-full rounded-full bg-gradient-to-r from-azure-500 to-azure-200"
                style={{ width: `${Math.round((fearPathDone / 7) * 100)}%` }}
              />
            </div>
          </Link>
        </SpotlightCard>

        {/* Private Journal Bento (3 cols) */}
        <SpotlightCard delay={0.24} className="p-6 md:col-span-3">
          <Link to="/journal" className="flex h-full flex-col justify-between">
            <div>
              <span className="sattva-eyebrow inline-flex items-center gap-1.5 text-azure-300">
                <Feather className="size-3.5" />
                Contemplation Journal
              </span>
              <p className="mt-2 font-serif text-lg font-medium">
                {journalEntries[0]?.title ?? 'Write a morning reflection'}
              </p>
            </div>
            <p className="mt-3 text-xs font-semibold uppercase tracking-wider text-azure-300">
              {journalEntries.length} private {journalEntries.length === 1 ? 'note' : 'notes'} →
            </p>
          </Link>
        </SpotlightCard>

        {/* Continue Listening & Featured Media Library Bento (12 cols split) */}
        <SpotlightCard delay={0.28} className="p-6 md:col-span-6">
          <div className="flex h-full flex-col justify-between gap-3">
            <div>
              <span className="sattva-eyebrow text-azure-300">{t.home.continueListening}</span>
              <p className="mt-1.5 font-serif text-xl font-medium">
                {activeTalk ? activeTalk.title : 'Love Beyond Jealousy'}
              </p>
              <p className="mt-1 text-xs tabular-nums text-[var(--sattva-text-muted)]">
                {activeTalk
                  ? `${Math.floor(currentTimeSec / 60)}m listened · Audio + Synced Transcript`
                  : 'The Book of Woman · 35 min · Audio + Transcript'}
              </p>
            </div>
            <Link
              to="/corpus"
              className="text-xs font-semibold uppercase tracking-wider text-azure-300 hover:underline"
            >
              {t.home.exploreCorpus}
            </Link>
          </div>
        </SpotlightCard>

        {/* New Rich Bento Card: Curated Media & Series Explorer */}
        <SpotlightCard delay={0.32} className="p-6 md:col-span-6">
          <div className="flex h-full flex-col justify-between gap-3">
            <div>
              <div className="flex items-center justify-between">
                <span className="sattva-eyebrow text-azure-300">Media &amp; Discourses</span>
                <span className="rounded-full bg-azure-500/15 px-2.5 py-0.5 text-[11px] font-medium text-azure-200">
                  100+ Quotes · Audio · Text
                </span>
              </div>
              <h2 className="mt-1.5 font-display text-2xl font-semibold italic">
                From Death to Deathlessness
              </h2>
              <p className="mt-1 text-xs text-[var(--sattva-text-muted)]">
                10-Talk Flagship Series · Chapters, Live Synced Transcripts &amp; PDF Read Mode
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link
                to="/work/from-death-to-deathlessness"
                className="rounded-full bg-azure-500/15 px-3.5 py-1.5 text-xs font-semibold text-azure-300 hover:bg-azure-500/25"
              >
                Open Series →
              </Link>
              <Link
                to="/wisdom-graph"
                className="rounded-full border border-[var(--sattva-border-subtle)] px-3.5 py-1.5 text-xs font-medium text-[var(--sattva-text-secondary)] hover:border-azure-300"
              >
                Explore 40 Themes
              </Link>
            </div>
          </div>
        </SpotlightCard>

        {/* Rectangular Brand Sanctuary Banner */}
        <SpotlightCard delay={0.36} className="overflow-hidden p-0 md:col-span-12">
          <div className="relative overflow-hidden rounded-2xl">
            <img
              src="/brand/og-cover.png"
              alt="Sattva — Osho's Wisdom, Free for All"
              className="h-56 w-full object-cover object-center transition duration-700 hover:scale-[1.02] sm:h-72 md:h-80"
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
            <div className="absolute bottom-4 right-4 flex flex-wrap gap-2">
              <Link
                to="/archive"
                className="rounded-full bg-black/60 px-4 py-1.5 text-xs font-semibold text-white backdrop-blur-md transition hover:bg-azure-500"
              >
                Browse Archive →
              </Link>
              <Link
                to="/ask"
                className="rounded-full bg-azure-500/90 px-4 py-1.5 text-xs font-semibold text-white backdrop-blur-md transition hover:bg-azure-400"
              >
                Ask Companion
              </Link>
            </div>
          </div>
        </SpotlightCard>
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
