import { Bookmark, Play, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { FALLBACK_QUOTES, FALLBACK_TALKS } from '@/lib/fallbackCorpus';
import { useSattvaStore } from '@/store/useSattvaStore';
import { sattvaApi } from '@/lib/api';

export function SavedPage() {
  const { savedQuoteIds, savedTalkIds, toggleSaveQuote, toggleSaveTalk, playTalk } =
    useSattvaStore();

  const savedQuotes = FALLBACK_QUOTES.filter((q) => savedQuoteIds.includes(q.id));
  const savedTalks = FALLBACK_TALKS.filter((t) => savedTalkIds.includes(t.id));
  const totalCount = savedQuotes.length + savedTalks.length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-3xl font-semibold md:text-4xl">Your Collection</h1>
        <p className="mt-1 text-sm text-[var(--sattva-text-muted)]">
          {totalCount} saved {totalCount === 1 ? 'item' : 'items'} — a private anthology.
        </p>
      </div>

      {totalCount === 0 ? (
        <div className="sattva-card p-10 text-center">
          <Bookmark className="mx-auto mb-3 size-8 text-azure-300" />
          <p className="font-serif text-xl">Nothing saved yet</p>
          <p className="mt-1 text-sm text-[var(--sattva-text-muted)]">
            The first quote that moves you, keep it close.
          </p>
          <Link
            to="/archive"
            className="mt-5 inline-flex rounded-full bg-azure-500 px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-white"
          >
            Browse Archive
          </Link>
        </div>
      ) : (
        <div className="space-y-6">
          {savedQuotes.length > 0 && (
            <section className="space-y-3">
              <h2 className="sattva-eyebrow text-azure-300">Saved Quotes</h2>
              <div className="grid gap-4 md:grid-cols-2">
                {savedQuotes.map((q) => (
                  <article key={q.id} className="sattva-card flex flex-col justify-between p-5">
                    <div className="mb-3 flex items-center justify-between">
                      <span className="sattva-eyebrow text-azure-300">
                        ● {q.themes[0] ?? 'Wisdom'}
                      </span>
                      <button
                        type="button"
                        onClick={() => toggleSaveQuote(q.id)}
                        aria-label="Remove saved quote"
                        className="flex size-8 items-center justify-center rounded-full text-azure-300 hover:bg-azure-500/15"
                      >
                        <Trash2 className="size-4" />
                      </button>
                    </div>
                    <Link to={`/quote/${q.id}`}>
                      <p className="font-serif text-lg leading-relaxed">“{q.text}”</p>
                      <p className="mt-3 text-xs text-[var(--sattva-text-muted)]">
                        {q.attribution}
                      </p>
                    </Link>
                  </article>
                ))}
              </div>
            </section>
          )}

          {savedTalks.length > 0 && (
            <section className="space-y-3">
              <h2 className="sattva-eyebrow text-azure-300">Saved Talks</h2>
              <div className="grid gap-3 md:grid-cols-2">
                {savedTalks.map((talk) => (
                  <div
                    key={talk.id}
                    className="sattva-card flex items-center justify-between gap-3 p-4"
                  >
                    <Link to={`/talk/${talk.id}`} className="min-w-0 flex-1">
                      <p className="truncate font-serif text-lg font-medium">{talk.title}</p>
                      <p className="text-xs text-[var(--sattva-text-muted)]">
                        {talk.work_title} · {Math.round(talk.duration_sec / 60)} min
                      </p>
                    </Link>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={async () => {
                          const segs = await sattvaApi.getTalkSegments(talk.id);
                          playTalk(talk, segs, 0);
                        }}
                        aria-label={`Play ${talk.title}`}
                        className="flex size-9 items-center justify-center rounded-full bg-azure-500 text-white"
                      >
                        <Play className="ml-0.5 size-4 fill-white" />
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleSaveTalk(talk.id)}
                        aria-label="Remove saved talk"
                        className="flex size-9 items-center justify-center rounded-full text-[var(--sattva-text-muted)] hover:text-azure-300"
                      >
                        <Trash2 className="size-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
