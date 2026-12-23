import { useState } from 'react';
import { Download, Feather, Plus, Trash2 } from 'lucide-react';
import { SpotlightCard } from '@/components/ui/SpotlightCard';
import { type JournalMood, useSattvaStore } from '@/store/useSattvaStore';

const MOODS: JournalMood[] = ['Stillness', 'Clarity', 'Gratitude', 'Release'];

export function JournalPage() {
  const { journalEntries, addJournalEntry, deleteJournalEntry } = useSattvaStore();
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [mood, setMood] = useState<JournalMood>('Stillness');
  const [filterMood, setFilterMood] = useState<JournalMood | 'All'>('All');

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !body.trim()) return;
    addJournalEntry({ title: title.trim(), body: body.trim(), mood });
    setTitle('');
    setBody('');
  };

  const handleExportMarkdown = () => {
    const md = journalEntries
      .map(
        (e) =>
          `## ${e.title}\n- **Date:** ${new Date(e.createdAt).toLocaleDateString()}\n- **State:** ${e.mood}\n\n${e.body}\n`,
      )
      .join('\n---\n\n');
    const blob = new Blob([`# Sattva Contemplation Journal\n\n${md}`], {
      type: 'text/markdown;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'sattva-journal.md';
    a.click();
    URL.revokeObjectURL(url);
  };

  const visible =
    filterMood === 'All'
      ? journalEntries
      : journalEntries.filter((e) => e.mood === filterMood);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="sattva-eyebrow text-azure-300">Private · Local-First</span>
          <h1 className="mt-1 font-serif text-3xl font-semibold md:text-4xl">
            Contemplation Journal
          </h1>
          <p className="mt-1 text-sm text-[var(--sattva-text-muted)]">
            Capture quiet insights after listening or meditating — stored privately on your device.
          </p>
        </div>

        {journalEntries.length > 0 && (
          <button
            type="button"
            onClick={handleExportMarkdown}
            className="inline-flex items-center gap-2 rounded-full border border-[var(--sattva-border-subtle)] px-4 py-2 text-xs font-semibold text-azure-300 hover:border-azure-300"
          >
            <Download className="size-3.5" />
            Export Markdown
          </button>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Composer */}
        <SpotlightCard className="p-6 lg:col-span-5">
          <form onSubmit={handleSave} className="space-y-4">
            <h2 className="sattva-eyebrow flex items-center gap-1.5 text-azure-300">
              <Feather className="size-3.5" />
              New Reflection
            </h2>

            <div className="flex flex-wrap gap-1.5">
              {MOODS.map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMood(m)}
                  className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                    mood === m
                      ? 'bg-azure-500 text-white'
                      : 'border border-[var(--sattva-border-subtle)] text-[var(--sattva-text-secondary)]'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>

            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Title or insight..."
              aria-label="Reflection title"
              className="w-full rounded-xl border border-[var(--sattva-border-subtle)] bg-[var(--sattva-bg-base)] px-3.5 py-2.5 text-sm focus:border-azure-500 focus:outline-none"
            />

            <textarea
              rows={5}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="What surfaced in silence today?"
              aria-label="Reflection body"
              className="w-full rounded-xl border border-[var(--sattva-border-subtle)] bg-[var(--sattva-bg-base)] p-3.5 font-serif text-sm leading-relaxed focus:border-azure-500 focus:outline-none"
            />

            <button
              type="submit"
              disabled={!title.trim() || !body.trim()}
              className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-azure-500 to-azure-300 px-5 py-3 text-xs font-bold uppercase tracking-wider text-white shadow-md shadow-azure-500/25 disabled:opacity-50"
            >
              <Plus className="size-4" />
              Save Reflection
            </button>
          </form>
        </SpotlightCard>

        {/* Entries Timeline */}
        <div className="space-y-4 lg:col-span-7">
          <div className="flex flex-wrap gap-2">
            {(['All', ...MOODS] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setFilterMood(m)}
                className={`rounded-full px-3.5 py-1 text-xs font-medium ${
                  filterMood === m
                    ? 'bg-azure-500 text-white'
                    : 'border border-[var(--sattva-border-subtle)] text-[var(--sattva-text-secondary)]'
                }`}
              >
                {m}
              </button>
            ))}
          </div>

          {visible.map((entry) => (
            <SpotlightCard key={entry.id} className="p-5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="sattva-eyebrow text-azure-300">
                    ● {entry.mood} · {new Date(entry.createdAt).toLocaleDateString()}
                  </span>
                  <h3 className="mt-1 font-serif text-xl font-semibold">{entry.title}</h3>
                </div>
                <button
                  type="button"
                  onClick={() => deleteJournalEntry(entry.id)}
                  aria-label="Delete reflection"
                  className="flex size-8 items-center justify-center rounded-full text-[var(--sattva-text-muted)] hover:bg-azure-500/15 hover:text-azure-300"
                >
                  <Trash2 className="size-4" />
                </button>
              </div>
              <p className="mt-3 whitespace-pre-line font-serif text-base leading-relaxed text-[var(--sattva-text-secondary)]">
                {entry.body}
              </p>
              {entry.referenceLabel && (
                <p className="mt-3 text-xs text-[var(--sattva-text-muted)]">
                  Linked: {entry.referenceLabel}
                </p>
              )}
            </SpotlightCard>
          ))}
        </div>
      </div>
    </div>
  );
}
