import { useState } from 'react';
import { CheckCircle2, Circle, Flame, Play } from 'lucide-react';
import { SpotlightCard } from '@/components/ui/SpotlightCard';
import { sattvaApi } from '@/lib/api';
import { useSattvaStore } from '@/store/useSattvaStore';

interface PathDay {
  day: number;
  title: string;
  prompt: string;
  talkId: string;
}

interface SattvaPath {
  id: string;
  title: string;
  durationLabel: string;
  subtitle: string;
  days: PathDay[];
}

const SATTVA_PATHS: SattvaPath[] = [
  {
    id: 'beyond-fear',
    title: '7 Days Beyond Fear',
    durationLabel: '7-Day Journey',
    subtitle: 'Dissolve anxiety about tomorrow by learning to die to the past every moment.',
    days: [
      { day: 1, title: 'The Burden of Yesterday', prompt: 'What psychological memory am I carrying today that no longer exists?', talkId: 'talk-art-of-dying' },
      { day: 2, title: 'Fear as Unlived Life', prompt: 'Where am I postponing joy for a hypothetical future?', talkId: 'talk-art-of-dying' },
      { day: 3, title: 'The Witness Never Dies', prompt: 'Sit for 5 minutes watching thoughts pass like clouds.', talkId: 'talk-art-of-dying' },
      { day: 4, title: 'Courage in Uncertainty', prompt: 'Notice one area where stepping into the unknown feels alive.', talkId: 'talk-being-in-trust' },
      { day: 5, title: 'Dropping Ambition', prompt: 'Notice the difference between playful effort and anxious becoming.', talkId: 'talk-being-in-trust' },
      { day: 6, title: 'Laughter & Lightness', prompt: 'Find one moment today to laugh at the mind’s seriousness.', talkId: 'talk-being-in-trust' },
      { day: 7, title: 'Resting in Being', prompt: 'End the week in 10 minutes of silent gratitude.', talkId: 'talk-art-of-dying' },
    ],
  },
  {
    id: 'heart-relationships',
    title: '14 Days of Heart & Trust',
    durationLabel: '14-Day Journey',
    subtitle: 'Transform possessiveness and comparison into freedom and celebration.',
    days: [
      { day: 1, title: 'Love Without Ownership', prompt: 'Appreciate someone today without trying to change or hold them.', talkId: 'talk-love-and-jealousy' },
      { day: 2, title: 'Seeing Through Jealousy', prompt: 'When comparison arises, observe the insecurity beneath it.', talkId: 'talk-love-and-jealousy' },
      { day: 3, title: 'Aloneness vs. Loneliness', prompt: 'Spend 15 minutes alone in silence as a celebration.', talkId: 'talk-love-and-jealousy' },
      { day: 4, title: 'Trust as Freedom', prompt: 'Offer someone the gift of complete space today.', talkId: 'talk-being-in-trust' },
    ],
  },
];

export function PathsPage() {
  const { completedPathDays, togglePathDay, playTalk } = useSattvaStore();
  const [selectedId, setSelectedId] = useState(SATTVA_PATHS[0]!.id);

  const activePath = SATTVA_PATHS.find((p) => p.id === selectedId) ?? SATTVA_PATHS[0]!;
  const doneDays = completedPathDays[activePath.id] ?? [];
  const pct = Math.round((doneDays.length / activePath.days.length) * 100);

  const handlePlayDay = async (talkId: string) => {
    const talk = await sattvaApi.getTalkDetail(talkId);
    const segs = await sattvaApi.getTalkSegments(talk.id);
    playTalk(talk, segs, 0);
  };

  return (
    <div className="space-y-6">
      <div>
        <span className="sattva-eyebrow text-azure-300">Guided Wisdom Tracks · Free Forever</span>
        <h1 className="mt-1 font-serif text-3xl font-semibold md:text-4xl">Sattva Paths</h1>
        <p className="mt-1 text-sm text-[var(--sattva-text-muted)]">
          Multi-day contemplative journeys pairing one talk, one reflection, and daily stillness.
        </p>
      </div>

      {/* Path Selector Cards */}
      <div className="grid gap-4 md:grid-cols-2">
        {SATTVA_PATHS.map((path) => {
          const done = (completedPathDays[path.id] ?? []).length;
          const isSelected = path.id === activePath.id;
          return (
            <button
              key={path.id}
              type="button"
              onClick={() => setSelectedId(path.id)}
              className={`rounded-[18px] border p-5 text-left transition ${
                isSelected
                  ? 'border-azure-500 bg-azure-500/10'
                  : 'border-[var(--sattva-border-subtle)] bg-[var(--sattva-bg-surface)] hover:border-azure-300/60'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="sattva-eyebrow inline-flex items-center gap-1.5 text-azure-300">
                  <Flame className="size-3.5" />
                  {path.durationLabel}
                </span>
                <span className="font-mono text-xs text-azure-200">
                  {done}/{path.days.length} days
                </span>
              </div>
              <h2 className="mt-2 font-serif text-xl font-semibold">{path.title}</h2>
              <p className="mt-1 text-xs text-[var(--sattva-text-muted)]">{path.subtitle}</p>
            </button>
          );
        })}
      </div>

      {/* Active Path Days */}
      <SpotlightCard className="p-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-serif text-2xl font-semibold">{activePath.title}</h2>
            <p className="text-xs text-[var(--sattva-text-muted)]">{pct}% completed</p>
          </div>
          <div className="h-2 w-48 overflow-hidden rounded-full bg-azure-500/20">
            <div
              className="h-full rounded-full bg-gradient-to-r from-azure-500 to-azure-200 transition-all"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>

        <div className="space-y-3">
          {activePath.days.map((item) => {
            const isDone = doneDays.includes(item.day);
            return (
              <div
                key={item.day}
                className="flex flex-col justify-between gap-3 rounded-2xl border border-[var(--sattva-border-subtle)] bg-[var(--sattva-bg-base)]/60 p-4 sm:flex-row sm:items-center"
              >
                <div className="flex items-start gap-3">
                  <button
                    type="button"
                    onClick={() => togglePathDay(activePath.id, item.day)}
                    aria-label={`Mark day ${item.day} complete`}
                    className="mt-0.5 text-azure-300"
                  >
                    {isDone ? (
                      <CheckCircle2 className="size-5 text-azure-500" />
                    ) : (
                      <Circle className="size-5" />
                    )}
                  </button>
                  <div>
                    <span className="sattva-eyebrow text-azure-300">Day {item.day}</span>
                    <h3 className="font-serif text-base font-semibold">{item.title}</h3>
                    <p className="mt-0.5 text-xs text-[var(--sattva-text-secondary)]">
                      Reflection: {item.prompt}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handlePlayDay(item.talkId)}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[var(--sattva-border-subtle)] px-3.5 py-2 text-xs font-semibold text-azure-300 hover:border-azure-300"
                >
                  <Play className="size-3.5" />
                  Listen
                </button>
              </div>
            );
          })}
        </div>
      </SpotlightCard>
    </div>
  );
}
