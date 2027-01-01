import { useEffect, useRef, useState } from 'react';
import {
  Bookmark,
  ChevronDown,
  ChevronUp,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  X,
} from 'lucide-react';
import { webConfig } from '@/config/env';
import { useSattvaStore } from '@/store/useSattvaStore';

function formatTime(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${rem.toString().padStart(2, '0')}`;
}

export function PlayerBar() {
  const {
    activeTalk,
    activeSegments,
    isPlaying,
    currentTimeSec,
    playbackRate,
    isPlayerExpanded,
    savedTalkIds,
    setIsPlaying,
    setCurrentTimeSec,
    setPlaybackRate,
    setPlayerExpanded,
    toggleSaveTalk,
    addJournalEntry,
    closePlayer,
  } = useSattvaStore();
  const [momentSavedToast, setMomentSavedToast] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [activeTab, setActiveTab] = useState<'transcript' | 'chapters'>('transcript');
  const [ttsAudioUrl, setTtsAudioUrl] = useState<string | null>(null);

  // Probe backend Kokoro neural TTS when talk has no audio_url
  useEffect(() => {
    let cancelled = false;
    setTtsAudioUrl(null);
    if (!activeTalk || activeTalk.audio_url) return;

    fetch(`${webConfig.apiBaseUrl}/api/v1/talks/${activeTalk.id}/tts`, { method: 'GET' })
      .then((res) => {
        if (!cancelled && res.ok) {
          setTtsAudioUrl(`${webConfig.apiBaseUrl}/api/v1/talks/${activeTalk.id}/tts`);
        }
      })
      .catch(() => {
        // Fallback to browser Web Speech TTS
      });

    return () => {
      cancelled = true;
    };
  }, [activeTalk]);

  const effectiveAudioUrl = activeTalk?.audio_url || ttsAudioUrl;

  useEffect(() => {
    const audio = audioRef.current;
    if (!activeTalk) {
      window.speechSynthesis?.cancel();
      return;
    }

    if (effectiveAudioUrl && audio) {
      window.speechSynthesis?.cancel();
      audio.playbackRate = playbackRate;
      if (isPlaying) {
        audio.play().catch(() => {
          // Browser autoplay policy fallback
        });
      } else {
        audio.pause();
      }
      return;
    }

    // Browser Web Speech TTS fallback when neither audio_url nor Kokoro WAV is available
    if (!('speechSynthesis' in window)) return;
    let speakTimer: number | undefined;

    if (isPlaying) {
      const spokenText =
        activeSegments.map((s) => s.text).join(' ') || activeTalk.summary || activeTalk.title;
      window.speechSynthesis.cancel();

      // Delay 60ms so Chromium cancel() doesn't abort the new utterance
      speakTimer = window.setTimeout(() => {
        const sentences = spokenText
          .split(/(?<=[.!?।])\s+/)
          .map((s) => s.trim())
          .filter(Boolean);
        const chunks = sentences.length > 0 ? sentences : [spokenText];
        const voices = window.speechSynthesis.getVoices();
        const langPrefix = (activeTalk.language || 'en').slice(0, 2).toLowerCase();
        const preferredVoice =
          voices.find((v) => v.lang.toLowerCase().startsWith(langPrefix)) || voices[0];

        chunks.forEach((chunk, index) => {
          const utterance = new SpeechSynthesisUtterance(chunk);
          utterance.lang = activeTalk.language || 'en';
          if (preferredVoice) utterance.voice = preferredVoice;
          utterance.rate = Math.min(2.0, Math.max(0.75, playbackRate));
          if (index === chunks.length - 1) {
            utterance.onend = () => setIsPlaying(false);
          }
          utterance.onerror = () => setIsPlaying(false);
          window.speechSynthesis.speak(utterance);
        });
      }, 60);
    } else {
      window.speechSynthesis.cancel();
    }

    return () => {
      if (speakTimer) window.clearTimeout(speakTimer);
      window.speechSynthesis?.cancel();
    };
  }, [activeTalk, activeSegments, effectiveAudioUrl, isPlaying, playbackRate, setIsPlaying]);

  // Fallback timer tick when remote audio stream isn't loaded
  useEffect(() => {
    if (!activeTalk || !isPlaying) return;
    const id = window.setInterval(() => {
      const audio = audioRef.current;
      if (audio && !audio.paused && audio.duration) {
        setCurrentTimeSec(audio.currentTime);
      } else {
        setCurrentTimeSec(Math.min(activeTalk.duration_sec, currentTimeSec + playbackRate));
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [activeTalk, isPlaying, currentTimeSec, playbackRate, setCurrentTimeSec]);

  if (!activeTalk) return null;

  const isSaved = savedTalkIds.includes(activeTalk.id);
  const progressPct =
    activeTalk.duration_sec > 0
      ? Math.min(100, (currentTimeSec / activeTalk.duration_sec) * 100)
      : 0;

  const seekTo = (sec: number) => {
    const clamped = Math.max(0, Math.min(activeTalk.duration_sec, sec));
    setCurrentTimeSec(clamped);
    if (audioRef.current) {
      audioRef.current.currentTime = clamped;
    }
  };

  const speeds = [0.75, 1.0, 1.25, 1.5, 2.0];
  const cycleSpeed = () => {
    const idx = speeds.indexOf(playbackRate);
    setPlaybackRate(speeds[(idx + 1) % speeds.length] ?? 1.0);
  };

  return (
    <>
      {effectiveAudioUrl && (
        <audio
          ref={audioRef}
          src={effectiveAudioUrl}
          preload="metadata"
          onEnded={() => setIsPlaying(false)}
        />
      )}

      {/* Expanded Full-Screen Player & Synced Transcript Sheet */}
      {isPlayerExpanded && (
        <div
          role="dialog"
          aria-label="Now Playing"
          className="fixed inset-0 z-50 flex flex-col bg-[var(--sattva-bg-base)]/95 backdrop-blur-xl"
        >
          <div className="mx-auto flex w-full max-w-4xl items-center justify-between px-6 py-4">
            <button
              type="button"
              onClick={() => setPlayerExpanded(false)}
              aria-label="Minimize player"
              className="flex size-10 items-center justify-center rounded-full border border-[var(--sattva-border-subtle)] hover:border-azure-300"
            >
              <ChevronDown className="size-5" />
            </button>
            <span className="sattva-eyebrow text-azure-200">Now Playing</span>
            <button
              type="button"
              onClick={() => toggleSaveTalk(activeTalk.id)}
              aria-label={isSaved ? 'Remove talk from saved' : 'Save talk'}
              className="flex size-10 items-center justify-center rounded-full border border-[var(--sattva-border-subtle)] hover:border-azure-300"
            >
              <Bookmark
                className={`size-4 ${isSaved ? 'fill-azure-500 text-azure-500' : ''}`}
              />
            </button>
          </div>

          <div className="mx-auto grid w-full max-w-4xl flex-1 gap-8 overflow-y-auto px-6 pb-8 md:grid-cols-2">
            {/* Left: Artwork & Controls */}
            <div className="flex flex-col items-center justify-center text-center">
              <div className="sattva-hero-gradient mb-6 flex size-56 items-center justify-center rounded-3xl border border-azure-300/30 shadow-2xl shadow-azure-500/20">
                <span className="font-serif text-4xl text-white">Sattva.</span>
              </div>
              <h2 className="font-serif text-2xl font-semibold text-[var(--sattva-text-primary)]">
                {activeTalk.title}
              </h2>
              <p className="mt-1 text-sm text-[var(--sattva-text-muted)]">
                {activeTalk.work_title ?? 'OSHO Discourses'} ·{' '}
                {activeTalk.recorded_on?.slice(0, 4) ?? '1984'}
              </p>

              {/* Scrubber */}
              <div className="mt-6 w-full">
                <input
                  type="range"
                  aria-label="Seek audio position"
                  min={0}
                  max={activeTalk.duration_sec}
                  value={currentTimeSec}
                  onChange={(e) => seekTo(Number(e.target.value))}
                  className="h-1.5 w-full cursor-pointer accent-azure-500"
                />
                <div className="mt-2 flex items-center justify-between text-xs tabular-nums text-[var(--sattva-text-muted)]">
                  <span>{formatTime(currentTimeSec)}</span>
                  <button
                    type="button"
                    onClick={cycleSpeed}
                    className="rounded-full border border-[var(--sattva-border-subtle)] px-2.5 py-0.5 text-azure-200 hover:border-azure-300"
                  >
                    {playbackRate}x
                  </button>
                  <span>-{formatTime(activeTalk.duration_sec - currentTimeSec)}</span>
                </div>
              </div>

              {/* Transport Controls */}
              <div className="mt-6 flex items-center gap-6">
                <button
                  type="button"
                  onClick={() => seekTo(currentTimeSec - 10)}
                  aria-label="Rewind 10 seconds"
                  className="flex size-11 items-center justify-center rounded-full border border-[var(--sattva-border-subtle)] hover:border-azure-300"
                >
                  <RotateCcw className="size-5" />
                </button>
                <button
                  type="button"
                  onClick={() => setIsPlaying(!isPlaying)}
                  aria-label={isPlaying ? 'Pause' : 'Play'}
                  className="flex size-16 items-center justify-center rounded-full bg-gradient-to-br from-azure-500 to-azure-300 text-white shadow-lg shadow-azure-500/35 transition active:scale-95"
                >
                  {isPlaying ? <Pause className="size-7" /> : <Play className="ml-0.5 size-7" />}
                </button>
                <button
                  type="button"
                  onClick={() => seekTo(currentTimeSec + 30)}
                  aria-label="Forward 30 seconds"
                  className="flex size-11 items-center justify-center rounded-full border border-[var(--sattva-border-subtle)] hover:border-azure-300"
                >
                  <RotateCw className="size-5" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  addJournalEntry({
                    title: `Moment in ${activeTalk.title} (${formatTime(currentTimeSec)})`,
                    body: `Bookmarked audio moment at ${formatTime(currentTimeSec)}.`,
                    mood: 'Clarity',
                    referenceLabel: `${activeTalk.title} · ${formatTime(currentTimeSec)}`,
                  });
                  setMomentSavedToast(true);
                  setTimeout(() => setMomentSavedToast(false), 1800);
                }}
                className="mt-5 rounded-full border border-[var(--sattva-border-subtle)] px-4 py-1.5 text-xs font-medium text-azure-300 hover:border-azure-300"
              >
                {momentSavedToast ? '✓ Moment Saved to Journal' : 'Bookmark This Moment'}
              </button>
            </div>

            {/* Right: Live Synced Transcript & Chapters */}
            <div className="sattva-card flex flex-col overflow-hidden p-5">
              <div className="mb-4 flex items-center justify-between">
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setActiveTab('transcript')}
                    className={`rounded-full px-3.5 py-1 text-xs font-semibold uppercase tracking-wider ${
                      activeTab === 'transcript'
                        ? 'bg-azure-500 text-white'
                        : 'text-[var(--sattva-text-muted)]'
                    }`}
                  >
                    Transcript
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('chapters')}
                    className={`rounded-full px-3.5 py-1 text-xs font-semibold uppercase tracking-wider ${
                      activeTab === 'chapters'
                        ? 'bg-azure-500 text-white'
                        : 'text-[var(--sattva-text-muted)]'
                    }`}
                  >
                    Chapters
                  </button>
                </div>
                <span className="sattva-eyebrow text-azure-300">Tap to seek</span>
              </div>

              <div className="flex-1 space-y-4 overflow-y-auto pr-1">
                {activeTab === 'transcript' ? (
                  activeSegments.length > 0 ? (
                    activeSegments.map((seg) => {
                      const startSec = seg.start_ms / 1000;
                      const endSec = seg.end_ms ? seg.end_ms / 1000 : startSec + 240;
                      const isActive = currentTimeSec >= startSec && currentTimeSec < endSec;
                      return (
                        <button
                          key={seg.id}
                          type="button"
                          onClick={() => seekTo(startSec)}
                          className={`w-full rounded-xl border-l-2 p-3 text-left transition ${
                            isActive
                              ? 'border-azure-500 bg-azure-500/10 text-[var(--sattva-text-primary)]'
                              : 'border-transparent text-[var(--sattva-text-muted)] hover:bg-azure-500/5'
                          }`}
                        >
                          <span className="mb-1 block font-mono text-[11px] text-azure-300">
                            {formatTime(startSec)}
                          </span>
                          <p className="font-serif text-base leading-relaxed">{seg.text}</p>
                        </button>
                      );
                    })
                  ) : (
                    <p className="text-sm text-[var(--sattva-text-muted)]">
                      Transcript segments will appear here when available.
                    </p>
                  )
                ) : (
                  activeTalk.chapters.map((ch) => (
                    <button
                      key={ch.order}
                      type="button"
                      onClick={() => seekTo(ch.start_ms / 1000)}
                      className="flex w-full items-center justify-between rounded-xl border border-[var(--sattva-border-subtle)] p-3 text-left hover:border-azure-300"
                    >
                      <div>
                        <span className="font-mono text-xs text-azure-300">
                          0{ch.order}
                        </span>{' '}
                        <span className="ml-2 font-medium">{ch.title}</span>
                      </div>
                      <span className="text-xs tabular-nums text-[var(--sattva-text-muted)]">
                        {formatTime(ch.start_ms / 1000)}
                      </span>
                    </button>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Persistent Mini Player Bar */}
      <div className="fixed bottom-20 left-3 right-3 z-40 mx-auto max-w-3xl md:bottom-4">
        <div className="sattva-card-elevated overflow-hidden shadow-xl shadow-black/40 backdrop-blur-lg">
          {/* Interactive Seekable Progress Scrubber */}
          <div className="group relative flex h-3 w-full cursor-pointer items-center bg-azure-500/15 px-0">
            <div
              className="pointer-events-none absolute left-0 top-0 h-1 bg-gradient-to-r from-azure-500 via-cyan-400 to-azure-200 transition-all group-hover:h-1.5"
              style={{ width: `${progressPct}%` }}
            />
            <input
              type="range"
              aria-label="Seek lecture position"
              min={0}
              max={Math.max(1, activeTalk.duration_sec)}
              value={currentTimeSec}
              onChange={(e) => seekTo(Number(e.target.value))}
              className="relative z-10 h-3 w-full cursor-pointer appearance-none bg-transparent accent-azure-400 opacity-0 group-hover:opacity-100 focus:opacity-100"
            />
          </div>
          <div className="flex items-center justify-between gap-2 px-4 py-2 sm:gap-3">
            <button
              type="button"
              onClick={() => setPlayerExpanded(true)}
              className="flex min-w-0 flex-1 items-center gap-3 text-left"
            >
              <div className="sattva-hero-gradient flex size-10 shrink-0 items-center justify-center rounded-lg text-xs font-serif text-white">
                S.
              </div>
              <div className="min-w-0">
                <p className="truncate font-serif text-sm font-medium text-[var(--sattva-text-primary)]">
                  {activeTalk.title}
                </p>
                <p className="truncate text-xs tabular-nums text-[var(--sattva-text-muted)]">
                  {formatTime(currentTimeSec)} / {formatTime(activeTalk.duration_sec)}
                </p>
              </div>
            </button>

            <div className="flex items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={() => seekTo(currentTimeSec - 15)}
                aria-label="Rewind 15 seconds"
                title="Rewind 15s"
                className="flex size-8 items-center justify-center rounded-full border border-[var(--sattva-border-subtle)] text-[var(--sattva-text-muted)] transition hover:border-azure-400 hover:text-[var(--sattva-text-primary)]"
              >
                <RotateCcw className="size-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setIsPlaying(!isPlaying)}
                aria-label={isPlaying ? 'Pause audio' : 'Play audio'}
                className="flex size-9 items-center justify-center rounded-full bg-azure-500 text-white shadow-md shadow-azure-500/30 transition active:scale-95"
              >
                {isPlaying ? <Pause className="size-4" /> : <Play className="ml-0.5 size-4" />}
              </button>
              <button
                type="button"
                onClick={() => seekTo(currentTimeSec + 30)}
                aria-label="Forward 30 seconds"
                title="Forward 30s"
                className="flex size-8 items-center justify-center rounded-full border border-[var(--sattva-border-subtle)] text-[var(--sattva-text-muted)] transition hover:border-azure-400 hover:text-[var(--sattva-text-primary)]"
              >
                <RotateCw className="size-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setPlayerExpanded(true)}
                aria-label="Expand player"
                className="flex size-8 items-center justify-center rounded-full border border-[var(--sattva-border-subtle)] sm:size-9"
              >
                <ChevronUp className="size-4" />
              </button>
              <button
                type="button"
                onClick={closePlayer}
                aria-label="Close player"
                className="flex size-8 items-center justify-center rounded-full text-[var(--sattva-text-muted)] hover:text-white sm:size-9"
              >
                <X className="size-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
