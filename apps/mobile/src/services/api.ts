import type { CursorPage, QuoteDTO, TalkDTO, WorkDTO } from '@sattva/shared';
import { MOBILE_QUOTES, MOBILE_TALKS, MOBILE_WORKS } from '@/data/corpus';

const API_BASE = process.env.EXPO_PUBLIC_API_BASE_URL || 'http://192.168.1.14:8000';
const AI_BASE = process.env.EXPO_PUBLIC_AI_BASE_URL || 'http://192.168.1.14:8001';

async function getJson<T>(url: string): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3500);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return (await res.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}

export const mobileApi = {
  async getDailyQuote(locale = 'en'): Promise<QuoteDTO> {
    try {
      return await getJson<QuoteDTO>(`${API_BASE}/api/v1/daily/quote?locale=${locale}`);
    } catch {
      return MOBILE_QUOTES[0]!;
    }
  },
  async getDailyTalk(locale = 'en'): Promise<TalkDTO> {
    try {
      return await getJson<TalkDTO>(`${API_BASE}/api/v1/daily/talk?locale=${locale}`);
    } catch {
      return MOBILE_TALKS[0]!;
    }
  },
  async listQuotes(q?: string, theme?: string): Promise<QuoteDTO[]> {
    try {
      const params = new URLSearchParams({ limit: '100' });
      if (q) params.set('q', q);
      if (theme) params.set('theme', theme);
      const page = await getJson<CursorPage<QuoteDTO>>(
        `${API_BASE}/api/v1/quotes?${params.toString()}`
      );
      return page.items.length > 0 ? page.items : MOBILE_QUOTES;
    } catch {
      return MOBILE_QUOTES.filter((item) => {
        const matchQ =
          !q ||
          item.text.toLowerCase().includes(q.toLowerCase()) ||
          (item.attribution || '').toLowerCase().includes(q.toLowerCase());
        const matchTheme = !theme || item.themes.includes(theme);
        return matchQ && matchTheme;
      });
    }
  },
  async listTalks(q?: string): Promise<TalkDTO[]> {
    try {
      const params = new URLSearchParams({ limit: '50' });
      if (q) params.set('q', q);
      const page = await getJson<CursorPage<TalkDTO>>(
        `${API_BASE}/api/v1/talks?${params.toString()}`
      );
      return page.items.length > 0 ? page.items : MOBILE_TALKS;
    } catch {
      return MOBILE_TALKS.filter(
        (t) =>
          !q ||
          t.title.toLowerCase().includes(q.toLowerCase()) ||
          (t.summary || '').toLowerCase().includes(q.toLowerCase())
      );
    }
  },
  async listWorks(): Promise<WorkDTO[]> {
    try {
      const page = await getJson<CursorPage<WorkDTO>>(`${API_BASE}/api/v1/works?limit=50`);
      return page.items.length > 0 ? page.items : MOBILE_WORKS;
    } catch {
      return MOBILE_WORKS;
    }
  },
  async askCompanion(question: string): Promise<{ answer: string; sources: string[] }> {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 5000);
      const res = await fetch(`${AI_BASE}/api/v1/ask`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question, locale: 'en' }),
        signal: controller.signal,
      });
      clearTimeout(timer);
      if (res.ok) {
        const data = (await res.json()) as {
          answer?: string;
          citations?: Array<{ talk_title?: string }>;
        };
        if (data.answer) {
          return {
            answer: data.answer,
            sources: (data.citations || []).map((c) => c.talk_title || 'Osho Discourse'),
          };
        }
      }
    } catch {
      // Offline grounded fallback
    }
    const lower = question.toLowerCase();
    const matched =
      MOBILE_QUOTES.find(
        (q) =>
          q.themes.some((t) => lower.includes(t)) ||
          q.text.toLowerCase().includes(lower.split(' ')[0] || '')
      ) || MOBILE_QUOTES[0]!;
    return {
      answer: `Osho speaks directly to this: “${matched.text}”\n\n${matched.context || 'Watch without judgment — awareness itself transforms the mind.'}`,
      sources: [matched.attribution || 'OSHO Discourse'],
    };
  },
};
