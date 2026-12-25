import type {
  AskActionEvent,
  AskSourceRef,
  CursorPage,
  QuoteDTO,
  SegmentDTO,
  TalkDTO,
  UserProfileDTO,
  WorkDTO,
} from '@sattva/shared';
import { webConfig } from '@/config/env';
import {
  FALLBACK_QUOTES,
  FALLBACK_SEGMENTS,
  FALLBACK_TALKS,
  FALLBACK_WORKS,
} from '@/lib/fallbackCorpus';

async function fetchJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }
  return res.json() as Promise<T>;
}

export interface QuoteDetailResponse extends QuoteDTO {
  related_quotes: QuoteDTO[];
}

export interface TalkDetailResponse extends TalkDTO {
  related_quotes: QuoteDTO[];
}

export interface WorkDetailResponse extends WorkDTO {
  talks: TalkDTO[];
}

export interface TokenResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
  expires_in: number;
}

export const sattvaApi = {
  async authGuest(deviceToken: string, locale = 'en', theme = 'dark'): Promise<TokenResponse> {
    return fetchJson<TokenResponse>(`${webConfig.apiBaseUrl}/api/v1/auth/guest`, {
      method: 'POST',
      body: JSON.stringify({
        device_token: deviceToken,
        locale: locale === 'hi' ? 'hi' : 'en',
        theme,
      }),
    });
  },

  async requestOtp(email: string): Promise<{ status: string; dev_otp_preview: string | null }> {
    return fetchJson<{ status: string; dev_otp_preview: string | null }>(
      `${webConfig.apiBaseUrl}/api/v1/auth/otp/request`,
      {
        method: 'POST',
        body: JSON.stringify({ email }),
      },
    );
  },

  async verifyOtp(
    email: string,
    code: string,
    guestDeviceToken?: string,
  ): Promise<TokenResponse> {
    return fetchJson<TokenResponse>(`${webConfig.apiBaseUrl}/api/v1/auth/otp/verify`, {
      method: 'POST',
      body: JSON.stringify({
        email,
        code,
        guest_device_token: guestDeviceToken ?? null,
      }),
    });
  },

  async authGoogle(idToken: string, guestDeviceToken?: string): Promise<TokenResponse> {
    return fetchJson<TokenResponse>(`${webConfig.apiBaseUrl}/api/v1/auth/oauth/google`, {
      method: 'POST',
      body: JSON.stringify({
        id_token: idToken,
        guest_device_token: guestDeviceToken ?? null,
      }),
    });
  },

  async getMe(accessToken: string): Promise<UserProfileDTO> {
    return fetchJson<UserProfileDTO>(`${webConfig.apiBaseUrl}/api/v1/me`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
  },
  async getDailyQuote(locale = 'en'): Promise<QuoteDTO> {
    try {
      return await fetchJson<QuoteDTO>(
        `${webConfig.apiBaseUrl}/api/v1/daily/quote?locale=${encodeURIComponent(locale)}`,
      );
    } catch {
      return FALLBACK_QUOTES[0]!;
    }
  },

  async getDailyTalk(locale = 'en'): Promise<TalkDTO> {
    try {
      return await fetchJson<TalkDTO>(
        `${webConfig.apiBaseUrl}/api/v1/daily/talk?locale=${encodeURIComponent(locale)}`,
      );
    } catch {
      return FALLBACK_TALKS[0]!;
    }
  },

  async listQuotes(params: { q?: string; theme?: string }): Promise<CursorPage<QuoteDTO>> {
    try {
      const qs = new URLSearchParams();
      if (params.q) qs.set('q', params.q);
      if (params.theme) qs.set('theme', params.theme);
      return await fetchJson<CursorPage<QuoteDTO>>(
        `${webConfig.apiBaseUrl}/api/v1/quotes?${qs.toString()}`,
      );
    } catch {
      let items = [...FALLBACK_QUOTES];
      if (params.theme) {
        const t = params.theme.toLowerCase();
        items = items.filter((item) => item.themes.some((x) => x.toLowerCase() === t));
      }
      if (params.q) {
        const q = params.q.toLowerCase();
        items = items.filter(
          (item) =>
            item.text.toLowerCase().includes(q) ||
            item.themes.some((x) => x.toLowerCase().includes(q)),
        );
      }
      return { items, next_cursor: null, total_count: items.length };
    }
  },

  async getQuoteDetail(id: string): Promise<QuoteDetailResponse> {
    try {
      return await fetchJson<QuoteDetailResponse>(
        `${webConfig.apiBaseUrl}/api/v1/quotes/${encodeURIComponent(id)}`,
      );
    } catch {
      const found = FALLBACK_QUOTES.find((q) => q.id === id) ?? FALLBACK_QUOTES[0]!;
      return {
        ...found,
        related_quotes: FALLBACK_QUOTES.filter((q) => q.id !== found.id).slice(0, 2),
      };
    }
  },

  async listTalks(params: { q?: string; theme?: string } = {}): Promise<CursorPage<TalkDTO>> {
    try {
      const qs = new URLSearchParams();
      if (params.q) qs.set('q', params.q);
      if (params.theme) qs.set('theme', params.theme);
      return await fetchJson<CursorPage<TalkDTO>>(
        `${webConfig.apiBaseUrl}/api/v1/talks?${qs.toString()}`,
      );
    } catch {
      let items = [...FALLBACK_TALKS];
      if (params.q) {
        const q = params.q.toLowerCase();
        items = items.filter(
          (t) =>
            t.title.toLowerCase().includes(q) ||
            (t.summary?.toLowerCase().includes(q) ?? false),
        );
      }
      return { items, next_cursor: null, total_count: items.length };
    }
  },

  async getTalkDetail(id: string): Promise<TalkDetailResponse> {
    try {
      return await fetchJson<TalkDetailResponse>(
        `${webConfig.apiBaseUrl}/api/v1/talks/${encodeURIComponent(id)}`,
      );
    } catch {
      const talk =
        FALLBACK_TALKS.find((t) => t.id === id || t.slug === id) ?? FALLBACK_TALKS[0]!;
      return {
        ...talk,
        related_quotes: FALLBACK_QUOTES.filter((q) => q.talk_id === talk.id).slice(0, 2),
      };
    }
  },

  async getTalkSegments(talkId: string): Promise<SegmentDTO[]> {
    try {
      return await fetchJson<SegmentDTO[]>(
        `${webConfig.apiBaseUrl}/api/v1/talks/${encodeURIComponent(talkId)}/segments`,
      );
    } catch {
      return FALLBACK_SEGMENTS[talkId] ?? FALLBACK_SEGMENTS['talk-art-of-dying'] ?? [];
    }
  },

  async listWorks(kind?: string): Promise<CursorPage<WorkDTO>> {
    try {
      const qs = kind ? `?kind=${encodeURIComponent(kind)}` : '';
      return await fetchJson<CursorPage<WorkDTO>>(
        `${webConfig.apiBaseUrl}/api/v1/works${qs}`,
      );
    } catch {
      const items = kind ? FALLBACK_WORKS.filter((w) => w.kind === kind) : FALLBACK_WORKS;
      return { items, next_cursor: null, total_count: items.length };
    }
  },

  async getWorkDetail(slug: string): Promise<WorkDetailResponse> {
    try {
      return await fetchJson<WorkDetailResponse>(
        `${webConfig.apiBaseUrl}/api/v1/works/${encodeURIComponent(slug)}`,
      );
    } catch {
      const work =
        FALLBACK_WORKS.find((w) => w.slug === slug || w.id === slug) ?? FALLBACK_WORKS[0]!;
      return {
        ...work,
        talks: FALLBACK_TALKS.filter((t) => t.work_id === work.id),
      };
    }
  },

  /**
   * Streams grounded AI Companion tokens and cited sources via SSE.
   * Gracefully falls back to local grounded synthesis if the AI Sidecar is offline.
   */
  async streamAsk(
    question: string,
    callbacks: {
      onToken: (token: string) => void;
      onSources: (refs: AskSourceRef[]) => void;
      onAction?: (action: AskActionEvent) => void;
      onDone: () => void;
    },
    options?: {
      fromQuoteId?: string;
      locale?: string;
      mode?: 'standard' | 'compare';
    },
  ): Promise<void> {
    try {
      const res = await fetch(`${webConfig.aiBaseUrl}/api/v1/ask`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question,
          locale: options?.locale ?? 'en',
          mode: options?.mode ?? 'standard',
          context: options?.fromQuoteId ? { from_quote_id: options.fromQuoteId } : undefined,
        }),
      });

      if (!res.ok || !res.body) throw new Error('SSE unavailable');

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const frames = buffer.split('\n\n');
        buffer = frames.pop() ?? '';

        for (const frame of frames) {
          const lines = frame.split('\n');
          let eventType = 'message';
          let dataStr = '';
          for (const line of lines) {
            if (line.startsWith('event: ')) eventType = line.slice(7).trim();
            if (line.startsWith('data: ')) dataStr = line.slice(6).trim();
          }
          if (!dataStr) continue;
          const parsed = JSON.parse(dataStr);
          if (eventType === 'token' && parsed.t) callbacks.onToken(parsed.t);
          if (eventType === 'sources' && parsed.refs) callbacks.onSources(parsed.refs);
          if (eventType === 'action' && parsed.tool && callbacks.onAction) {
            callbacks.onAction(parsed as AskActionEvent);
          }
        }
      }
      callbacks.onDone();
    } catch {
      // Offline grounded fallback using local segments
      const lower = question.toLowerCase();
      const matchedTalk =
        FALLBACK_TALKS.find((t) =>
          t.themes.some((th) => lower.includes(th)) ||
          t.title.toLowerCase().includes(lower),
        ) ?? FALLBACK_TALKS[0]!;
      const segs = FALLBACK_SEGMENTS[matchedTalk.id] ?? [];
      const excerpt = segs[0]?.text ?? matchedTalk.central_idea_body ?? '';

      const answer = `In [${matchedTalk.title}, ${matchedTalk.recorded_on?.slice(0, 4) ?? '1984'}], Osho points to this: "${excerpt}"\n\nTap the source chip below to listen to this exact passage in the player.`;
      for (const word of answer.split(' ')) {
        callbacks.onToken(word + ' ');
        await new Promise((r) => setTimeout(r, 18));
      }
      callbacks.onSources([
        {
          talk_id: matchedTalk.id,
          title: matchedTalk.title,
          recorded_on: matchedTalk.recorded_on,
          start_ms: segs[0]?.start_ms ?? 0,
          excerpt: excerpt.slice(0, 180),
          score: 0.92,
        },
      ]);
      callbacks.onDone();
    }
  },
};
