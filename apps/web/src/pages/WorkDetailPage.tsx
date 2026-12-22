import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, CheckCircle2, Play } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { sattvaApi } from '@/lib/api';

export function WorkDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();

  const { data: work } = useQuery({
    queryKey: ['workDetail', slug],
    queryFn: () => sattvaApi.getWorkDetail(slug ?? 'from-death-to-deathlessness'),
  });

  if (!work) return <div className="sattva-card h-72 animate-pulse p-8" />;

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
        <span className="sattva-eyebrow text-azure-200">{work.kind.replace('_', ' ')}</span>
        <div className="size-10" />
      </div>

      <div className="sattva-card p-6 md:p-8">
        <span className="sattva-eyebrow text-azure-300">
          {work.year ?? 'Archive'} · {work.talk_count} Talks · {work.language.toUpperCase()}
        </span>
        <h1 className="mt-2 font-serif text-3xl font-semibold">{work.title}</h1>
        {work.subtitle && (
          <p className="mt-1 font-serif text-lg italic text-[var(--sattva-text-secondary)]">
            {work.subtitle}
          </p>
        )}
        {work.description && (
          <p className="mt-4 text-sm leading-relaxed text-[var(--sattva-text-secondary)]">
            {work.description}
          </p>
        )}

        {work.central_idea_title && (
          <div className="sattva-card-elevated mt-6 p-5">
            <span className="sattva-eyebrow text-azure-300">The Central Idea</span>
            <h2 className="mt-1.5 font-serif text-xl font-semibold">{work.central_idea_title}</h2>
            <p className="mt-1 text-sm text-[var(--sattva-text-secondary)]">
              {work.central_idea_body}
            </p>
          </div>
        )}
      </div>

      <div className="sattva-card p-6">
        <h2 className="sattva-eyebrow mb-4 text-azure-300">The Talks</h2>
        {work.talks.length === 0 ? (
          <p className="text-sm text-[var(--sattva-text-muted)]">
            Talks for this work are queued in the ingestion pipeline.
          </p>
        ) : (
          <div className="space-y-2">
            {work.talks.map((talk, idx) => (
              <Link
                key={talk.id}
                to={`/talk/${talk.id}`}
                className="flex items-center justify-between rounded-xl border border-[var(--sattva-border-subtle)] p-4 transition hover:border-azure-300"
              >
                <div className="flex items-center gap-3">
                  <span className="font-mono text-xs text-azure-300">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <div>
                    <p className="font-serif text-base font-medium">{talk.title}</p>
                    <p className="text-xs text-[var(--sattva-text-muted)]">
                      {Math.round(talk.duration_sec / 60)} min
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 text-azure-300">
                  {idx === 0 && <CheckCircle2 className="size-4 text-azure-500" />}
                  <Play className="size-4" />
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
