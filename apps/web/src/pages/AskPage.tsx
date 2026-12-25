import { useState } from 'react';
import {
  BookOpen,
  GitCompare,
  Mic,
  Send,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
  Zap,
} from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import type { AskActionEvent, AskSourceRef } from '@sattva/shared';
import { useTranslation } from '@/hooks/useTranslation';
import { sattvaApi } from '@/lib/api';
import { useSattvaStore } from '@/store/useSattvaStore';

interface ChatTurn {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  sources?: AskSourceRef[];
  actions?: AskActionEvent[];
  rating?: 1 | -1;
}

const STARTER_PROMPTS = [
  'What does Osho say about ambition?',
  'How does meditation dissolve the fear of death?',
  'Why does jealousy arise in love?',
  'Play the talk on dying',
];

export function AskPage() {
  const [searchParams] = useSearchParams();
  const fromQuoteId = searchParams.get('quote') ?? undefined;
  const { playTalk, toggleSaveTalk, locale } = useSattvaStore();
  const { t } = useTranslation();

  const [messages, setMessages] = useState<ChatTurn[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content: t.ask.welcome,
    },
  ]);
  const [input, setInput] = useState('');
  const [streaming, setStreaming] = useState(false);
  const [mode, setMode] = useState<'standard' | 'compare'>('standard');
  const [listeningVoice, setListeningVoice] = useState(false);

  const activeSources =
    [...messages].reverse().find((m) => m.role === 'assistant' && m.sources?.length)?.sources ??
    [];

  const handleOpenSource = async (ref: AskSourceRef) => {
    const talk = await sattvaApi.getTalkDetail(ref.talk_id);
    const segs = await sattvaApi.getTalkSegments(talk.id);
    playTalk(talk, segs, ref.start_ms / 1000);
  };

  const executeAgenticAction = async (action: AskActionEvent) => {
    if (action.tool === 'open_talk_at' && typeof action.result.talk_id === 'string') {
      const talk = await sattvaApi.getTalkDetail(action.result.talk_id);
      const segs = await sattvaApi.getTalkSegments(talk.id);
      const startMs = typeof action.result.start_ms === 'number' ? action.result.start_ms : 0;
      playTalk(talk, segs, startMs / 1000);
    } else if (action.tool === 'save_to_collection' && typeof action.result.item_id === 'string') {
      toggleSaveTalk(action.result.item_id);
    }
  };

  const handleSend = async (promptText?: string) => {
    const q = (promptText ?? input).trim();
    if (!q || streaming) return;
    setInput('');

    const userMsg: ChatTurn = { id: `u-${Date.now()}`, role: 'user', content: q };
    const botId = `a-${Date.now() + 1}`;
    const botMsg: ChatTurn = {
      id: botId,
      role: 'assistant',
      content: '',
      sources: [],
      actions: [],
    };

    setMessages((prev) => [...prev, userMsg, botMsg]);
    setStreaming(true);

    await sattvaApi.streamAsk(
      q,
      {
        onToken: (token) => {
          setMessages((prev) =>
            prev.map((m) => (m.id === botId ? { ...m, content: m.content + token } : m)),
          );
        },
        onSources: (refs) => {
          setMessages((prev) =>
            prev.map((m) => (m.id === botId ? { ...m, sources: refs } : m)),
          );
        },
        onAction: (action) => {
          executeAgenticAction(action);
          setMessages((prev) =>
            prev.map((m) =>
              m.id === botId ? { ...m, actions: [...(m.actions ?? []), action] } : m,
            ),
          );
        },
        onDone: () => setStreaming(false),
      },
      { fromQuoteId, locale, mode },
    );
  };

  const handleVoiceInput = () => {
    const SpeechRec =
      (window as unknown as { SpeechRecognition?: new () => unknown; webkitSpeechRecognition?: new () => unknown })
        .SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => unknown }).webkitSpeechRecognition;

    if (!SpeechRec) return;
    const rec = new SpeechRec() as {
      lang: string;
      onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
      onend: () => void;
      start: () => void;
    };
    rec.lang = locale;
    setListeningVoice(true);
    rec.onresult = (e) => {
      const transcript = e.results[0]?.[0]?.transcript;
      if (transcript) setInput(transcript);
    };
    rec.onend = () => setListeningVoice(false);
    rec.start();
  };

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Main Chat Column */}
      <section className="sattva-card flex h-[74vh] flex-col overflow-hidden lg:col-span-8">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--sattva-border-subtle)] px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-full bg-gradient-to-br from-azure-500 to-azure-200 text-white shadow-md shadow-azure-500/30">
              <Sparkles className="size-5" />
            </div>
            <div>
              <h1 className="font-serif text-lg font-semibold">{t.ask.title}</h1>
              <p className="sattva-eyebrow flex items-center gap-1.5 text-[10px] text-azure-300">
                <span className="size-1.5 rounded-full bg-azure-300" />
                {t.ask.groundedBadge} · {locale.toUpperCase()}
              </p>
            </div>
          </div>

          {/* Standard vs Compare Perspectives Toggle */}
          <button
            type="button"
            onClick={() => setMode(mode === 'standard' ? 'compare' : 'standard')}
            aria-pressed={mode === 'compare'}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
              mode === 'compare'
                ? 'border-azure-500 bg-azure-500 text-white'
                : 'border-[var(--sattva-border-subtle)] text-[var(--sattva-text-secondary)] hover:border-azure-300'
            }`}
          >
            <GitCompare className="size-3.5" />
            Compare Perspectives
          </button>
        </header>

        {/* Thread */}
        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex flex-col ${
                msg.role === 'user' ? 'items-end' : 'items-start'
              }`}
            >
              <div
                className={`max-w-[85%] whitespace-pre-line rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                  msg.role === 'user'
                    ? 'bg-gradient-to-br from-azure-500 to-azure-700 text-white'
                    : 'sattva-card-elevated font-serif text-base text-[var(--sattva-text-primary)]'
                }`}
              >
                {msg.content || (streaming ? 'Listening to the archive…' : '')}
              </div>

              {/* Agentic Tool Action Badges */}
              {msg.actions && msg.actions.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {msg.actions.map((act, idx) => (
                    <span
                      key={idx}
                      className="inline-flex items-center gap-1 rounded-full bg-azure-500/15 px-3 py-1 text-[11px] font-medium text-azure-200"
                    >
                      <Zap className="size-3 text-azure-300" />
                      Action: {act.tool.replaceAll('_', ' ')}
                    </span>
                  ))}
                </div>
              )}

              {msg.role === 'assistant' && msg.sources && msg.sources.length > 0 && (
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  {msg.sources.map((src, i) => (
                    <button
                      key={`${src.talk_id}-${i}`}
                      type="button"
                      onClick={() => handleOpenSource(src)}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[var(--sattva-border-subtle)] bg-[var(--sattva-bg-surface)] px-3 py-1 text-xs text-azure-300 hover:border-azure-300"
                    >
                      <BookOpen className="size-3" />
                      {src.title}
                      {src.recorded_on ? ` · ${src.recorded_on.slice(0, 4)}` : ''}
                    </button>
                  ))}

                  <button
                    type="button"
                    aria-label="Helpful answer"
                    onClick={() =>
                      setMessages((prev) =>
                        prev.map((m) => (m.id === msg.id ? { ...m, rating: 1 } : m)),
                      )
                    }
                    className={`rounded-full p-1.5 ${
                      msg.rating === 1 ? 'text-azure-300' : 'text-[var(--sattva-text-muted)]'
                    }`}
                  >
                    <ThumbsUp className="size-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label="Unhelpful answer"
                    onClick={() =>
                      setMessages((prev) =>
                        prev.map((m) => (m.id === msg.id ? { ...m, rating: -1 } : m)),
                      )
                    }
                    className={`rounded-full p-1.5 ${
                      msg.rating === -1 ? 'text-azure-300' : 'text-[var(--sattva-text-muted)]'
                    }`}
                  >
                    <ThumbsDown className="size-3.5" />
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Suggested Starters & Input */}
        <div className="border-t border-[var(--sattva-border-subtle)] p-4">
          <div className="no-scrollbar mb-3 flex gap-2 overflow-x-auto pb-1">
            {STARTER_PROMPTS.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => handleSend(p)}
                className="shrink-0 rounded-full border border-[var(--sattva-border-subtle)] px-3 py-1 text-xs text-[var(--sattva-text-secondary)] hover:border-azure-300"
              >
                {p}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="flex items-center gap-2"
          >
            <button
              type="button"
              onClick={handleVoiceInput}
              aria-label="Voice input"
              className={`flex size-11 shrink-0 items-center justify-center rounded-full border transition ${
                listeningVoice
                  ? 'border-azure-500 bg-azure-500 text-white'
                  : 'border-[var(--sattva-border-subtle)] text-[var(--sattva-text-secondary)] hover:border-azure-300'
              }`}
            >
              <Mic className="size-4" />
            </button>
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={t.ask.inputPlaceholder}
              aria-label="Ask Sattva Companion"
              className="flex-1 rounded-full border border-[var(--sattva-border-subtle)] bg-[var(--sattva-bg-base)] px-4 py-3 text-sm focus:border-azure-500 focus:outline-none"
            />
            <button
              type="submit"
              disabled={streaming || !input.trim()}
              aria-label="Send question"
              className="flex size-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-azure-500 to-azure-300 text-white shadow-md shadow-azure-500/25 disabled:opacity-50"
            >
              <Send className="size-4" />
            </button>
          </form>
        </div>
      </section>

      {/* Desktop Sources Sidebar */}
      <aside className="sattva-card hidden flex-col p-5 lg:col-span-4 lg:flex">
        <h2 className="sattva-eyebrow text-azure-300">{t.ask.retrievedPassages}</h2>
        <p className="mt-1 text-xs text-[var(--sattva-text-muted)]">{t.ask.retrievedHint}</p>
        <div className="mt-4 space-y-3 overflow-y-auto">
          {activeSources.length === 0 ? (
            <p className="text-sm text-[var(--sattva-text-muted)]">
              Ask a question to inspect cited talk passages here.
            </p>
          ) : (
            activeSources.map((src, i) => (
              <button
                key={`${src.talk_id}-${i}`}
                type="button"
                onClick={() => handleOpenSource(src)}
                className="sattva-card-elevated w-full p-4 text-left transition hover:border-azure-300"
              >
                <p className="sattva-eyebrow text-azure-300">
                  {src.title} {src.recorded_on ? `· ${src.recorded_on.slice(0, 4)}` : ''}
                </p>
                <p className="mt-2 font-serif text-sm leading-relaxed text-[var(--sattva-text-secondary)]">
                  “{src.excerpt}”
                </p>
              </button>
            ))
          )}
        </div>
      </aside>
    </div>
  );
}
