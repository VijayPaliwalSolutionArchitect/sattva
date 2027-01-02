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

function cleanTextForSpeech(raw: string): string {
  return raw
    .replace(/\[\d+\]\s*\(https?:\/\/[^)]+\)/g, '')
    .replace(/\(https?:\/\/[^)]+\)/g, '')
    .replace(/https?:\/\/\S+/g, '')
    .replace(/\[\d+\]/g, '')
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function splitTextIntoSpeechChunks(raw: string, maxChars = 220): string[] {
  const cleaned = cleanTextForSpeech(raw);
  if (!cleaned) return [];
  const sentences = cleaned
    .split(/(?<=[.!?।])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const chunks: string[] = [];
  for (const sentence of sentences) {
    if (sentence.length <= maxChars) {
      chunks.push(sentence);
    } else {
      const words = sentence.split(/\s+/);
      let buf = '';
      for (const word of words) {
        if (buf && buf.length + 1 + word.length > maxChars) {
          chunks.push(buf);
          buf = word;
        } else {
          buf = buf ? `${buf} ${word}` : word;
        }
      }
      if (buf) chunks.push(buf);
    }
  }
  return chunks;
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
  const currentTimeRef = useRef(currentTimeSec);
  currentTimeRef.current = currentTimeSec;
  const [activeTab, setActiveTab] = useState<'transcript' | 'chapters'>('transcript');
  const [ttsAudioUrl, setTtsAudioUrl] = useState<string | null>(null);
  const [ttsProbeDoneForId, setTtsProbeDoneForId] = useState<string | null>(null);
  const [ttsStatus, setTtsStatus] = useState<'idle' | 'loading' | 'ready' | 'fallback'>('idle');
  const [audioError, setAudioError] = useState<string | null>(null);
  const [audioDurationSec, setAudioDurationSec] = useState<number | null>(null);
  const [ttsSegmentIdx, setTtsSegmentIdx] = useState<number>(0);
  const [ttsIsSegmented, setTtsIsSegmented] = useState<boolean>(false);

  const activeTalkId = activeTalk?.id ?? null;
  const rawTalkAudioUrl = activeTalk?.audio_url ?? null;
  // Route private HostAsia S3 URLs through our SigV4-signed /api/v1/media proxy (supports Range 206 seeking)
  const activeTalkAudioUrl = rawTalkAudioUrl
    ? rawTalkAudioUrl.startsWith('/api/v1/media/')
      ? `${webConfig.apiBaseUrl}${rawTalkAudioUrl}`
      : rawTalkAudioUrl.includes('.hostasia.in/')
        ? `${webConfig.apiBaseUrl}/api/v1/media/${rawTalkAudioUrl.split('.hostasia.in/')[1]?.split('/').slice(1).join('/')}`
        : rawTalkAudioUrl
    : null;
  const activeTalkDuration = activeTalk?.duration_sec ?? 0;
  const activeTalkLang = activeTalk?.language || 'en';
  const activeTalkFallbackText = activeTalk?.summary || activeTalk?.title || '';
  const segmentsKey = activeSegments.map((s) => s.id).join('|');

  // Reset segment index when switching talks
  useEffect(() => {
    setTtsSegmentIdx(0);
    setTtsIsSegmented(false);
  }, [activeTalkId]);

  // Probe backend Kokoro neural TTS when talk has no audio_url (uses segment_idx for fast startup)
  useEffect(() => {
    let cancelled = false;
    setTtsAudioUrl(null);
    setAudioError(null);
    setAudioDurationSec(null);
    if (!activeTalkId || activeTalkAudioUrl) {
      setTtsProbeDoneForId(activeTalkId);
      setTtsStatus(activeTalkAudioUrl ? 'ready' : 'idle');
      return;
    }

    setTtsProbeDoneForId(null);
    setTtsStatus('loading');
    const useSegmented = activeSegments.length > 1;
    const url = useSegmented
      ? `${webConfig.apiBaseUrl}/api/v1/talks/${activeTalkId}/tts?segment_idx=${ttsSegmentIdx}`
      : `${webConfig.apiBaseUrl}/api/v1/talks/${activeTalkId}/tts`;

    fetch(url, { method: 'GET' })
      .then((res) => {
        if (!cancelled) {
          const contentType = res.headers.get('content-type') || '';
          const disp = res.headers.get('content-disposition') || '';
          if (res.ok && contentType.includes('audio')) {
            setTtsIsSegmented(disp.includes('_seg'));
            setTtsAudioUrl(url);
            setTtsStatus('ready');
          } else {
            setTtsStatus('fallback');
          }
          setTtsProbeDoneForId(activeTalkId);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setTtsStatus('fallback');
          setTtsProbeDoneForId(activeTalkId);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [activeTalkId, activeTalkAudioUrl, activeSegments.length, ttsSegmentIdx]);

  const effectiveAudioUrl = activeTalkAudioUrl || ttsAudioUrl;

  useEffect(() => {
    const audio = audioRef.current;
    if (!activeTalkId) {
      window.speechSynthesis?.cancel();
      return;
    }

    if (effectiveAudioUrl && audio) {
      window.speechSynthesis?.cancel();
      audio.playbackRate = playbackRate;
      if (isPlaying) {
        audio.play().catch((err) => {
          // If browser blocks autoplay or stream fails, fall back cleanly instead of staying silent
          if (err?.name === 'NotAllowedError') {
            setAudioError('Tap Play to start audio');
            setIsPlaying(false);
          }
        });
      } else {
        audio.pause();
      }
      return;
    }

    // Wait for /tts probe to settle before falling back to Web Speech API
    if (ttsProbeDoneForId !== activeTalkId) return;

    // Browser Web Speech TTS fallback when neither audio_url nor Kokoro WAV is available
    if (!('speechSynthesis' in window)) return;
    let cancelled = false;
    let speakTimer: number | undefined;

    if (isPlaying) {
      const spokenText =
        activeSegments.map((s) => s.text).join(' ').trim() || activeTalkFallbackText;
      const chunks = splitTextIntoSpeechChunks(spokenText);
      if (chunks.length === 0) return;

      window.speechSynthesis.cancel();

      const speakChunk = (index: number) => {
        if (cancelled) return;
        if (index >= chunks.length) {
          setIsPlaying(false);
          return;
        }
        const voices = window.speechSynthesis.getVoices();
        const langPrefix = activeTalkLang.slice(0, 2).toLowerCase();
        const preferredVoice =
          voices.find((v) => v.lang.toLowerCase().startsWith(langPrefix)) || voices[0];

        const utterance = new SpeechSynthesisUtterance(chunks[index]);
        utterance.lang = activeTalkLang;
        if (preferredVoice) utterance.voice = preferredVoice;
        utterance.rate = Math.min(2.0, Math.max(0.75, playbackRate));
        utterance.onend = () => {
          if (!cancelled) {
            speakChunk(index + 1);
          }
        };
        utterance.onerror = (evt) => {
          if (cancelled) return;
          // Ignore transient cancel/interrupt events caused by Chromium speech queue reset
          if (evt.error === 'canceled' || evt.error === 'interrupted') return;
          // Skip a single failing chunk instead of cutting off the whole talk
          if (index + 1 < chunks.length) {
            speakChunk(index + 1);
          } else {
            setIsPlaying(false);
          }
        };
        window.speechSynthesis.speak(utterance);
      };

      // Delay briefly so Chromium cancel() finishes before starting the first utterance
      speakTimer = window.setTimeout(() => speakChunk(0), 80);
    } else {
      window.speechSynthesis.cancel();
    }

    return () => {
      cancelled = true;
      if (speakTimer) window.clearTimeout(speakTimer);
      window.speechSynthesis?.cancel();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTalkId, segmentsKey, activeTalkLang, activeTalkFallbackText, effectiveAudioUrl, ttsProbeDoneForId, isPlaying, playbackRate, setIsPlaying]);

  // Fallback timer tick when remote audio stream isn't loaded
  useEffect(() => {
    if (!activeTalkId || !isPlaying) return;
    const id = window.setInterval(() => {
      const audio = audioRef.current;
      if (audio && !audio.paused && Number.isFinite(audio.duration) && audio.duration > 0) {
        setAudioDurationSec(audio.duration);
        setCurrentTimeSec(audio.currentTime);
      } else if (!effectiveAudioUrl) {
        setCurrentTimeSec(
          Math.min(audioDurationSec ?? activeTalkDuration, currentTimeRef.current + playbackRate)
        );
      }
    }, 500);
    return () => window.clearInterval(id);
  }, [activeTalkId, activeTalkDuration, audioDurationSec, effectiveAudioUrl, isPlaying, playbackRate, setCurrentTimeSec]);

  if (!activeTalk) return null;

  const isSaved = savedTalkIds.includes(activeTalk.id);
  const effectiveDurationSec =
    audioDurationSec && audioDurationSec > 0
      ? audioDurationSec
      : Math.max(1, activeTalk.duration_sec);
  const progressPct =
    effectiveDurationSec > 0
      ? Math.min(100, (currentTimeSec / effectiveDurationSec) * 100)
      : 0;

  const seekTo = (sec: number) => {
    const clamped = Math.max(0, Math.min(effectiveDurationSec, sec));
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
          preload="auto"
          onLoadedMetadata={(e) => {
            const dur = e.currentTarget.duration;
            if (Number.isFinite(dur) && dur > 0) {
              setAudioDurationSec(dur);
            }
          }}
          onDurationChange={(e) => {
            const dur = e.currentTarget.duration;
            if (Number.isFinite(dur) && dur > 0) {
              setAudioDurationSec(dur);
            }
          }}
          onTimeUpdate={(e) => {
            if (!e.currentTarget.paused) {
              setCurrentTimeSec(e.currentTarget.currentTime);
            }
          }}
          onCanPlay={() => {
            setAudioError(null);
            if (isPlaying && audioRef.current?.paused) {
              audioRef.current.playbackRate = playbackRate;
              audioRef.current.play().catch(() => {
                // Handled by main effect
              });
            }
          }}
          onError={() => {
            // If Kokoro WAV URL fails to decode/load, gracefully degrade to Web Speech
            if (!activeTalkAudioUrl && ttsAudioUrl) {
              setTtsAudioUrl(null);
              setTtsStatus('fallback');
            } else {
              setAudioError('Audio stream unavailable');
            }
          }}
          onEnded={() => {
            if (ttsIsSegmented && ttsSegmentIdx + 1 < activeSegments.length) {
              setTtsSegmentIdx((prev) => prev + 1);
            } else {
              setIsPlaying(false);
            }
          }}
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
                {activeTalk.recorded_on?.slice(0, 4) ?? 'Archive'}
              </p>

              {/* Scrubber */}
              <div className="mt-6 w-full">
                <input
                  type="range"
                  aria-label="Seek audio position"
                  min={0}
                  max={effectiveDurationSec}
                  value={Math.min(currentTimeSec, effectiveDurationSec)}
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
                  <span>-{formatTime(Math.max(0, effectiveDurationSec - currentTimeSec))}</span>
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
              max={Math.max(1, effectiveDurationSec)}
              value={Math.min(currentTimeSec, effectiveDurationSec)}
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
                  {formatTime(currentTimeSec)} / {formatTime(effectiveDurationSec)}
                  {ttsStatus === 'loading' && ' · Generating Kokoro voice…'}
                  {ttsStatus === 'ready' && !activeTalkAudioUrl && ' · Kokoro HD'}
                  {ttsStatus === 'fallback' && ' · Browser Voice'}
                  {audioError && ` · ${audioError}`}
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
