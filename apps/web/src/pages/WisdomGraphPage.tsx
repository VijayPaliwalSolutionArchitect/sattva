import { useMemo, useState } from 'react';
import { CURATED_THEMES } from '@sattva/shared';
import { QuoteCard } from '@/components/QuoteCard';
import { SpotlightCard } from '@/components/ui/SpotlightCard';
import { FALLBACK_QUOTES, FALLBACK_TALKS } from '@/lib/fallbackCorpus';
import { Link } from 'react-router-dom';

const FEATURED_NODES = CURATED_THEMES.slice(0, 12);

const CONNECTIONS: Record<string, string[]> = {
  love: ['trust', 'freedom', 'jealousy', 'acceptance'],
  meditation: ['awareness', 'silence', 'witnessing', 'death'],
  fear: ['death', 'courage', 'trust', 'awareness'],
  ego: ['silence', 'humility', 'jealousy', 'love'],
  death: ['fear', 'meditation', 'letting-go', 'awareness'],
  creativity: ['freedom', 'rebellion', 'joy'],
  trust: ['love', 'acceptance', 'surrender'],
  awareness: ['meditation', 'witnessing', 'presence', 'death'],
  silence: ['meditation', 'ego', 'peace'],
  freedom: ['love', 'creativity', 'aloneness'],
  surrender: ['trust', 'acceptance', 'love'],
  compassion: ['love', 'awareness', 'acceptance'],
};

export function WisdomGraphPage() {
  const [selectedSlug, setSelectedSlug] = useState<string>('love');

  const selectedTheme =
    FEATURED_NODES.find((t) => t.slug === selectedSlug) ?? FEATURED_NODES[0]!;
  const relatedSlugs = CONNECTIONS[selectedSlug] ?? [];

  const matchingQuotes = useMemo(
    () =>
      FALLBACK_QUOTES.filter((q) =>
        q.themes.some((th) => th === selectedSlug || relatedSlugs.includes(th)),
      ),
    [selectedSlug, relatedSlugs],
  );

  const matchingTalks = useMemo(
    () =>
      FALLBACK_TALKS.filter((t) =>
        t.themes.some((th) => th === selectedSlug || relatedSlugs.includes(th)),
      ),
    [selectedSlug, relatedSlugs],
  );

  return (
    <div className="space-y-6">
      <div>
        <span className="sattva-eyebrow text-azure-300">Visual Discovery · 40-Theme Taxonomy</span>
        <h1 className="mt-1 font-serif text-3xl font-semibold md:text-4xl">
          Constellation of Themes
        </h1>
        <p className="mt-1 text-sm text-[var(--sattva-text-muted)]">
          Tap any theme to see how Osho’s insights connect and jump straight to related quotes and talks.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Interactive Constellation Map */}
        <SpotlightCard className="p-6 lg:col-span-5">
          <h2 className="sattva-eyebrow mb-4 text-azure-300">Select a Theme Node</h2>
          <div className="flex flex-wrap gap-2.5">
            {FEATURED_NODES.map((node) => {
              const isSelected = node.slug === selectedSlug;
              const isConnected = relatedSlugs.includes(node.slug);
              return (
                <button
                  key={node.slug}
                  type="button"
                  onClick={() => setSelectedSlug(node.slug)}
                  className={`rounded-full px-4 py-2 text-xs font-semibold transition ${
                    isSelected
                      ? 'bg-azure-500 text-white shadow-lg shadow-azure-500/35'
                      : isConnected
                        ? 'border border-azure-300 bg-azure-500/15 text-azure-200'
                        : 'border border-[var(--sattva-border-subtle)] text-[var(--sattva-text-secondary)] hover:border-azure-300'
                  }`}
                >
                  {node.label}
                </button>
              );
            })}
          </div>

          <div className="mt-6 rounded-2xl border border-[var(--sattva-border-subtle)] bg-[var(--sattva-bg-base)]/60 p-4">
            <span className="sattva-eyebrow text-azure-300">Connected Ideas</span>
            <p className="mt-1 font-serif text-lg font-semibold">{selectedTheme.label}</p>
            <p className="mt-1 text-xs text-[var(--sattva-text-muted)]">
              Flows naturally into:{' '}
              <span className="text-azure-200">
                {relatedSlugs.length > 0 ? relatedSlugs.join(' · ') : 'awareness · silence'}
              </span>
            </p>
          </div>
        </SpotlightCard>

        {/* Discovered Quotes & Talks */}
        <div className="space-y-4 lg:col-span-7">
          {matchingTalks.length > 0 && (
            <div className="space-y-2">
              <h2 className="sattva-eyebrow text-azure-300">Talks on {selectedTheme.label}</h2>
              <div className="grid gap-3 sm:grid-cols-2">
                {matchingTalks.map((talk) => (
                  <Link
                    key={talk.id}
                    to={`/talk/${talk.id}`}
                    className="sattva-card flex items-center justify-between p-4 hover:border-azure-300/60"
                  >
                    <div>
                      <p className="font-serif text-base font-medium">{talk.title}</p>
                      <p className="text-xs text-[var(--sattva-text-muted)]">
                        {Math.round(talk.duration_sec / 60)} min
                      </p>
                    </div>
                    <span className="text-xs font-semibold text-azure-300">Open →</span>
                  </Link>
                ))}
              </div>
            </div>
          )}

          <div className="space-y-2">
            <h2 className="sattva-eyebrow text-azure-300">Related Quotes</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              {matchingQuotes.slice(0, 4).map((q) => (
                <QuoteCard key={q.id} quote={q} />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
