import { useEffect, useState } from 'react';
import { Bell, Pause, Play, Sparkles, X } from 'lucide-react';
import { MEDITATION_TECHNIQUES, type MeditationTechnique } from '@sattva/shared';
import { useTranslation } from '@/hooks/useTranslation';
import { useSattvaStore } from '@/store/useSattvaStore';

function playSoftBell() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(528, ctx.currentTime);
    gain.gain.setValueAtTime(0.18, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 2.4);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 2.5);
  } catch {
    // AudioContext blocked or unavailable
  }
}

function formatClock(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function MeditationsPage() {
  const { recordMeditation } = useSattvaStore();
  const { t } = useTranslation();
  const [activeTech, setActiveTech] = useState<MeditationTechnique | null>(null);
  const [stageIdx, setStageIdx] = useState(0);
  const [remainingSec, setRemainingSec] = useState(0);
  const [running, setRunning] = useState(false);

  const startSession = (tech: MeditationTechnique) => {
    setActiveTech(tech);
    setStageIdx(0);
    setRemainingSec(tech.stages[0]?.durationSec ?? 600);
    setRunning(true);
    playSoftBell();
  };

  useEffect(() => {
    if (!activeTech || !running) return;
    const id = window.setInterval(() => {
      setRemainingSec((prev) => {
        if (prev > 1) return prev - 1;
        const nextIdx = stageIdx + 1;
        if (nextIdx < activeTech.stages.length) {
          setStageIdx(nextIdx);
          playSoftBell();
          return activeTech.stages[nextIdx]!.durationSec;
        }
        playSoftBell();
        setRunning(false);
        recordMeditation(activeTech.totalMinutes);
        return 0;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [activeTech, running, stageIdx, recordMeditation]);

  const currentStage = activeTech?.stages[stageIdx];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-3xl font-semibold md:text-4xl">{t.meditations.title}</h1>
        <p className="mt-1 text-sm text-[var(--sattva-text-muted)]">{t.meditations.subtitle}</p>
      </div>

      {/* Featured Hero */}
      <div className="sattva-hero-gradient flex flex-col justify-between gap-4 rounded-[20px] border border-azure-300/35 p-6 text-white sm:flex-row sm:items-center md:p-8">
        <div>
          <span className="sattva-eyebrow text-azure-100">Best Before Sunrise · 60 min · 5 Stages</span>
          <h2 className="mt-2 font-serif text-3xl font-semibold">OSHO Dynamic</h2>
          <p className="mt-1 max-w-xl text-sm text-azure-50/90">
            {MEDITATION_TECHNIQUES[0]!.description}
          </p>
        </div>
        <button
          type="button"
          onClick={() => startSession(MEDITATION_TECHNIQUES[0]!)}
          className="inline-flex shrink-0 items-center gap-2 rounded-full bg-white px-6 py-3 text-xs font-bold uppercase tracking-wider text-azure-700 shadow-lg hover:bg-azure-50"
        >
          <Play className="size-4 fill-azure-700" />
          Begin Session
        </button>
      </div>

      {/* Grid of Techniques */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {MEDITATION_TECHNIQUES.map((tech) => (
          <article key={tech.id} className="sattva-card flex flex-col justify-between p-5">
            <div>
              <span className="sattva-eyebrow text-azure-300">
                {tech.totalMinutes} min · {tech.stages.length} stages
              </span>
              <h3 className="mt-1.5 font-serif text-xl font-semibold">{tech.name}</h3>
              <p className="mt-1 text-xs text-[var(--sattva-text-muted)]">{tech.subtitle}</p>
              <p className="mt-3 text-sm leading-relaxed text-[var(--sattva-text-secondary)]">
                {tech.description}
              </p>
            </div>
            <div className="mt-5 flex items-center justify-between">
              <span className="text-[11px] text-[var(--sattva-text-muted)]">{tech.bestTime}</span>
              <button
                type="button"
                onClick={() => startSession(tech)}
                aria-label={`Start ${tech.name}`}
                className="flex size-10 items-center justify-center rounded-full bg-azure-500 text-white shadow-md shadow-azure-500/25 hover:brightness-110"
              >
                <Play className="ml-0.5 size-4 fill-white" />
              </button>
            </div>
          </article>
        ))}
      </div>

      {/* Active Session Full-Bleed Overlay (SP-12) */}
      {activeTech && currentStage && (
        <div
          role="dialog"
          aria-label="Active meditation session"
          className="fixed inset-0 z-50 flex flex-col items-center justify-between bg-[#060E19] px-6 py-10 text-white"
        >
          <div className="text-center">
            <span className="sattva-eyebrow text-azure-300">{activeTech.name}</span>
            <h2 className="mt-2 font-serif text-2xl font-semibold">
              Stage {currentStage.order} of {activeTech.stages.length} — {currentStage.name}
            </h2>
            <p className="mt-2 max-w-md text-sm text-azure-100/80">{currentStage.instruction}</p>
          </div>

          {/* Breathing Orb & Clock */}
          <div className="relative flex size-64 items-center justify-center rounded-full border border-azure-300/40 bg-gradient-to-br from-azure-700/40 to-azure-500/20 shadow-[0_0_80px_rgba(0,127,255,0.35)]">
            <div className="text-center">
              <Sparkles className="mx-auto mb-2 size-6 text-azure-200" />
              <p className="font-mono text-5xl font-semibold tabular-nums">
                {formatClock(remainingSec)}
              </p>
            </div>
          </div>

          {/* Stage Dots & Controls */}
          <div className="flex flex-col items-center gap-6">
            <div className="flex items-center gap-2.5">
              {activeTech.stages.map((s, idx) => (
                <button
                  key={s.order}
                  type="button"
                  onClick={() => {
                    setStageIdx(idx);
                    setRemainingSec(s.durationSec);
                    playSoftBell();
                  }}
                  aria-label={`Jump to stage ${s.order}: ${s.name}`}
                  className={`h-2.5 rounded-full transition-all ${
                    idx === stageIdx ? 'w-8 bg-azure-500' : 'w-2.5 bg-azure-500/30'
                  }`}
                />
              ))}
            </div>

            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => setRunning(!running)}
                className="inline-flex items-center gap-2 rounded-full bg-azure-500 px-6 py-3 text-xs font-semibold uppercase tracking-wider text-white"
              >
                {running ? <Pause className="size-4" /> : <Play className="size-4" />}
                {running ? 'Pause' : 'Resume'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveTech(null);
                  setRunning(false);
                }}
                aria-label="End meditation session"
                className="flex size-11 items-center justify-center rounded-full border border-azure-300/30 hover:border-azure-300"
              >
                <X className="size-5" />
              </button>
            </div>

            <p className="inline-flex items-center gap-1.5 text-xs text-azure-200/70">
              <Bell className="size-3.5" />
              Keep the screen relaxed — the bell will guide each stage transition.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
