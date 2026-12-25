import { useState } from 'react';
import { Pause, Play, Radio, SkipForward, Sparkles } from 'lucide-react';
import { SpotlightCard } from '@/components/ui/SpotlightCard';
import { ambientAudio, type AmbientSoundscapeId } from '@/lib/ambientAudio';
import { sattvaApi } from '@/lib/api';
import { FALLBACK_TALKS } from '@/lib/fallbackCorpus';
import { useSattvaStore } from '@/store/useSattvaStore';

interface RadioStation {
  id: string;
  name: string;
  subtitle: string;
  ambient: AmbientSoundscapeId;
  talkIds: string[];
}

const STATIONS: RadioStation[] = [
  {
    id: 'morning-awakening',
    name: 'Morning Awakening',
    subtitle: 'Clarity, presence, and dropping ambition',
    ambient: 'flute',
    talkIds: ['talk-being-in-trust', 'talk-art-of-dying'],
  },
  {
    id: 'evening-silence',
    name: 'Evening Silence',
    subtitle: 'Letting go of fear, jealousy, and the past',
    ambient: 'rain',
    talkIds: ['talk-art-of-dying', 'talk-love-and-jealousy'],
  },
  {
    id: 'heart-darshan',
    name: 'Heart & Trust',
    subtitle: 'Love without possession, celebration in freedom',
    ambient: 'drone',
    talkIds: ['talk-love-and-jealousy', 'talk-being-in-trust'],
  },
];

export function RadioPage() {
  const { activeTalk, isPlaying, setIsPlaying, playTalk } = useSattvaStore();
  const [activeStationId, setActiveStationId] = useState<string>(STATIONS[0]!.id);
  const [queueIndex, setQueueIndex] = useState(0);

  const station = STATIONS.find((s) => s.id === activeStationId) ?? STATIONS[0]!;
  const currentTalkId = station.talkIds[queueIndex % station.talkIds.length]!;
  const currentTalk = FALLBACK_TALKS.find((t) => t.id === currentTalkId) ?? FALLBACK_TALKS[0]!;
  const isThisPlaying = isPlaying && activeTalk?.id === currentTalk.id;

  const startStation = async (st: RadioStation, idx = 0) => {
    setActiveStationId(st.id);
    setQueueIndex(idx);
    const tid = st.talkIds[idx % st.talkIds.length]!;
    const talk = await sattvaApi.getTalkDetail(tid);
    const segs = await sattvaApi.getTalkSegments(talk.id);
    playTalk(talk, segs, 0);
    ambientAudio.startAmbient(st.ambient, 0.14);
  };

  const handleToggle = () => {
    if (isThisPlaying) {
      setIsPlaying(false);
      ambientAudio.stopAmbient();
    } else {
      startStation(station, queueIndex);
    }
  };

  const handleNext = () => {
    const nextIdx = (queueIndex + 1) % station.talkIds.length;
    startStation(station, nextIdx);
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <span className="sattva-eyebrow text-azure-300">24/7 Curated Stream · Zero Decision Fatigue</span>
        <h1 className="mt-1 font-serif text-3xl font-semibold md:text-4xl">Sattva Radio</h1>
        <p className="mt-1 text-sm text-[var(--sattva-text-muted)]">
          One tap to tune into continuous discourses paired with gentle ambient soundscapes.
        </p>
      </div>

      {/* Live Now-Playing Hero */}
      <section className="sattva-hero-gradient rounded-[22px] border border-azure-300/35 p-6 text-white shadow-2xl shadow-azure-500/20 md:p-8">
        <div className="flex items-center justify-between">
          <span className="sattva-eyebrow inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1">
            <Radio className="size-3.5" />
            {isThisPlaying ? 'Live · Streaming' : 'Ready to Tune In'}
          </span>
          <span className="sattva-eyebrow text-azure-100">{station.name}</span>
        </div>

        <div className="my-7">
          <h2 className="font-serif text-3xl font-semibold md:text-4xl">{currentTalk.title}</h2>
          <p className="mt-2 max-w-xl text-sm text-azure-50/85">{currentTalk.summary}</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleToggle}
            className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-xs font-bold uppercase tracking-wider text-azure-700 shadow-lg hover:bg-azure-50"
          >
            {isThisPlaying ? <Pause className="size-4" /> : <Play className="size-4 fill-azure-700" />}
            {isThisPlaying ? 'Pause Radio' : 'Tune In Now'}
          </button>

          <button
            type="button"
            onClick={handleNext}
            className="inline-flex items-center gap-2 rounded-full bg-white/15 px-5 py-3 text-xs font-semibold uppercase tracking-wider backdrop-blur-sm hover:bg-white/25"
          >
            <SkipForward className="size-4" />
            Next Discourse
          </button>
        </div>
      </section>

      {/* Station Selector */}
      <div className="grid gap-4 md:grid-cols-3">
        {STATIONS.map((st) => {
          const selected = st.id === station.id;
          return (
            <SpotlightCard
              key={st.id}
              className={`p-5 ${selected ? 'border-azure-500 ring-1 ring-azure-500/40' : ''}`}
            >
              <button
                type="button"
                onClick={() => startStation(st, 0)}
                className="flex h-full w-full flex-col justify-between text-left"
              >
                <div>
                  <span className="sattva-eyebrow inline-flex items-center gap-1.5 text-azure-300">
                    <Sparkles className="size-3.5" />
                    {st.ambient === 'none' ? 'Pure Voice' : `With ${st.ambient}`}
                  </span>
                  <h3 className="mt-2 font-serif text-xl font-semibold">{st.name}</h3>
                  <p className="mt-1 text-xs text-[var(--sattva-text-muted)]">{st.subtitle}</p>
                </div>
                <span className="mt-4 text-xs font-semibold text-azure-300">
                  {selected && isThisPlaying ? '● Playing' : 'Listen →'}
                </span>
              </button>
            </SpotlightCard>
          );
        })}
      </div>
    </div>
  );
}
