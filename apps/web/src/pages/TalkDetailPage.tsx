import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Bookmark, Film, Play, Volume2 } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { QuoteCard } from '@/components/QuoteCard';
import { sattvaApi } from '@/lib/api';
import { useSattvaStore } from '@/store/useSattvaStore';

function toYouTubeEmbedUrl(rawUrl: string): string | null {
  try {
    const u = new URL(rawUrl);
    if (u.hostname.includes('youtu.be')) {
      const id = u.pathname.replace('/', '').trim();
      return id ? `https://www.youtube.com/embed/${id}` : null;
    }
    if (u.hostname.includes('youtube.com')) {
      if (u.pathname.startsWith('/shorts/')) {
        const id = u.pathname.split('/shorts/')[1]?.split('/')[0];
        return id ? `https://www.youtube.com/embed/${id}` : null;
      }
      const v = u.searchParams.get('v');
      if (v) return `https://www.youtube.com/embed/${v}`;
    }
  } catch {
    return null;
  }
  return null;
}

export function TalkDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { playTalk, savedTalkIds, toggleSaveTalk } = useSattvaStore();

  const { data: talk } = useQuery({
    queryKey: ['talkDetail', id],
    queryFn: () => sattvaApi.getTalkDetail(id ?? 'talk-art-of-dying'),
  });

  const { data: segments = [] } = useQuery({
    queryKey: ['talkSegments', talk?.id],
    queryFn: () => sattvaApi.getTalkSegments(talk!.id),
    enabled: !!talk?.id,
  });

  if (!talk) return <div className="sattva-card h-72 animate-pulse p-8" />;

  const isSaved = savedTalkIds.includes(talk.id);
  const ytEmbed = talk.video_url ? toYouTubeEmbedUrl(talk.video_url) : null;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => navigate(-1)}
          aria-label="Go back"
          className="flex size-10 items-center justify-center rounded-full border border-[var(--sattva-border-subtle)]"
        >
          <ArrowLeft className="size-4" />
        </button>
        <span className="sattva-eyebrow text-azure-200">Talk</span>
        <button
          type="button"
          onClick={() => toggleSaveTalk(talk.id)}
          aria-label="Save talk"
          className="flex size-10 items-center justify-center rounded-full border border-[var(--sattva-border-subtle)]"
        >
          <Bookmark className={`size-4 ${isSaved ? 'fill-azure-500 text-azure-500' : ''}`} />
        </button>
      </div>

      {/* Hero Artwork & Meta */}
      <div className="sattva-hero-gradient rounded-[22px] border border-azure-300/35 p-6 text-white md:p-8">
        <div className="flex flex-wrap gap-2">
          <span className="sattva-eyebrow rounded-full bg-white/15 px-3 py-1">
            {Math.max(1, Math.round(talk.duration_sec / 60))} min
          </span>
          <span className="sattva-eyebrow rounded-full bg-white/15 px-3 py-1">
            {talk.language.toUpperCase()}
          </span>
          {!talk.audio_url && segments.length > 0 && (
            <span className="sattva-eyebrow inline-flex items-center gap-1 rounded-full bg-white/15 px-3 py-1">
              <Volume2 className="size-3" />
              Voice Synthesis Ready
            </span>
          )}
        </div>
        <h1 className="mt-4 font-serif text-3xl font-semibold md:text-4xl">{talk.title}</h1>
        <p className="mt-1 text-sm text-azure-50/85">
          Series: {talk.work_title ?? 'OSHO Discourses'} · {talk.recorded_on?.slice(0, 4) ?? '2026'}
        </p>

        <button
          type="button"
          onClick={() => playTalk(talk, segments, 0)}
          className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-full bg-white px-6 py-3.5 text-xs font-bold uppercase tracking-wider text-azure-700 shadow-lg transition hover:bg-azure-50 sm:w-auto"
        >
          <Play className="size-4 fill-azure-700" />
          Listen Now
        </button>
      </div>

      {/* Embedded Video / YouTube Player */}
      {talk.video_url && (
        <div className="sattva-card overflow-hidden p-4">
          <div className="mb-3 flex items-center gap-2">
            <Film className="size-4 text-azure-300" />
            <span className="sattva-eyebrow text-azure-300">Video Discourse</span>
          </div>
          {ytEmbed ? (
            <div className="aspect-video w-full overflow-hidden rounded-xl bg-black">
              <iframe
                src={ytEmbed}
                title={talk.title}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                className="h-full w-full border-0"
              />
            </div>
          ) : (
            <video
              src={talk.video_url}
              controls
              className="aspect-video w-full rounded-xl bg-black"
            />
          )}
        </div>
      )}

      {/* Summary */}
      {talk.summary && (
        <div className="sattva-card p-6">
          <span className="sattva-eyebrow text-azure-300">Overview</span>
          <p className="mt-2 text-sm leading-relaxed text-[var(--sattva-text-secondary)]">
            {talk.summary}
          </p>
        </div>
      )}

      {/* Central Idea */}
      {talk.central_idea_title && (
        <div className="sattva-card p-6">
          <span className="sattva-eyebrow text-azure-300">The Central Idea</span>
          <h2 className="mt-2 font-serif text-xl font-semibold">{talk.central_idea_title}</h2>
          <p className="mt-1 text-sm text-[var(--sattva-text-secondary)]">
            {talk.central_idea_body}
          </p>
        </div>
      )}

      {/* Transcript / Ingested Content */}
      {segments.length > 0 && (
        <div className="sattva-card p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="sattva-eyebrow text-azure-300">
              Discourse Transcript ({segments.length} {segments.length === 1 ? 'segment' : 'segments'})
            </h2>
            <button
              type="button"
              onClick={() => playTalk(talk, segments, 0)}
              className="text-xs font-semibold text-azure-300 hover:underline"
            >
              Read &amp; Listen →
            </button>
          </div>
          <div className="space-y-4">
            {segments.map((seg) => (
              <p
                key={seg.id}
                onClick={() => playTalk(talk, segments, seg.start_ms / 1000)}
                className="cursor-pointer rounded-xl border border-transparent p-2 font-serif text-base leading-relaxed text-[var(--sattva-text-primary)] transition hover:border-[var(--sattva-border-subtle)] hover:bg-[var(--sattva-bg-base)]/50"
              >
                {seg.text}
              </p>
            ))}
          </div>
        </div>
      )}

      {/* Chapters */}
      {talk.chapters.length > 0 && (
        <div className="sattva-card p-6">
          <h2 className="sattva-eyebrow mb-4 text-azure-300">Chapters</h2>
          <div className="space-y-2">
            {talk.chapters.map((ch) => (
              <button
                key={ch.order}
                type="button"
                onClick={() => playTalk(talk, segments, ch.start_ms / 1000)}
                className="flex w-full items-center justify-between rounded-xl border border-[var(--sattva-border-subtle)] p-3.5 text-left transition hover:border-azure-300"
              >
                <div className="flex items-center gap-3">
                  <span className="font-mono text-xs text-azure-300">0{ch.order}</span>
                  <span className="font-medium">{ch.title}</span>
                </div>
                <span className="text-xs tabular-nums text-[var(--sattva-text-muted)]">
                  {Math.round(ch.duration_sec / 60)} min
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Related Quotes */}
      {talk.related_quotes.length > 0 && (
        <section className="space-y-3">
          <h2 className="sattva-eyebrow text-azure-300">Related Quotes</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {talk.related_quotes.map((q) => (
              <QuoteCard key={q.id} quote={q} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
