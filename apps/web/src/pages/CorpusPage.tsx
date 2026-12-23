import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { BookOpen, ChevronRight, Layers } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useTranslation } from '@/hooks/useTranslation';
import { sattvaApi } from '@/lib/api';

export function CorpusPage() {
  const [kind, setKind] = useState('');
  const { t } = useTranslation();

  const kinds = [
    { key: '', label: t.corpus.allWorks },
    { key: 'series', label: t.corpus.series },
    { key: 'book', label: t.corpus.books },
    { key: 'qa_book', label: t.corpus.qaBooks },
  ];

  const { data: worksPage } = useQuery({
    queryKey: ['works', kind],
    queryFn: () => sattvaApi.listWorks(kind || undefined),
  });

  const works = worksPage?.items ?? [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-3xl font-semibold md:text-4xl">{t.corpus.title}</h1>
        <p className="mt-1 text-sm text-[var(--sattva-text-muted)]">{t.corpus.subtitle}</p>
      </div>

      {/* Kind Pills */}
      <div className="flex flex-wrap gap-2">
        {kinds.map((k) => (
          <button
            key={k.key}
            type="button"
            onClick={() => setKind(k.key)}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold uppercase tracking-wider transition ${
              kind === k.key
                ? 'bg-azure-500 text-white shadow-md shadow-azure-500/25'
                : 'border border-[var(--sattva-border-subtle)] text-[var(--sattva-text-secondary)] hover:border-azure-300'
            }`}
          >
            {k.label}
          </button>
        ))}
      </div>

      {/* Works Grid */}
      <div className="grid gap-4 md:grid-cols-2">
        {works.map((work) => (
          <Link
            key={work.id}
            to={`/work/${work.slug}`}
            className="sattva-card group flex items-start gap-4 p-5 transition hover:border-azure-300/60"
          >
            <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl border border-[var(--sattva-border-subtle)] bg-azure-500/10 text-azure-300">
              {work.kind === 'series' ? (
                <Layers className="size-5" />
              ) : (
                <BookOpen className="size-5" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <span className="sattva-eyebrow text-azure-300">
                {work.kind.replace('_', ' ')} · {work.year ?? 'Archive'}
              </span>
              <h2 className="mt-1 font-serif text-xl font-semibold group-hover:text-azure-300">
                {work.title}
              </h2>
              {work.subtitle && (
                <p className="mt-0.5 text-sm text-[var(--sattva-text-secondary)]">
                  {work.subtitle}
                </p>
              )}
              <p className="mt-2 text-xs text-[var(--sattva-text-muted)]">
                {work.talk_count} talks · {work.language.toUpperCase()}
              </p>
            </div>
            <ChevronRight className="size-5 shrink-0 text-azure-300 transition-transform group-hover:translate-x-0.5" />
          </Link>
        ))}
      </div>
    </div>
  );
}
