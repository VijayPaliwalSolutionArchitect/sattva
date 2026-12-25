import type { CursorPage, QuoteDTO, TalkDTO } from '@sattva/shared';

const API_BASE = process.env.EXPO_PUBLIC_API_BASE_URL || 'http://localhost:8000';

async function getJson<T>(path: string): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json() as Promise<T>;
}

export const mobileApi = {
  getDailyQuote: (locale = 'en') => getJson<QuoteDTO>(`/api/v1/daily/quote?locale=${locale}`),
  getDailyTalk: (locale = 'en') => getJson<TalkDTO>(`/api/v1/daily/talk?locale=${locale}`),
  listQuotes: (q?: string) =>
    getJson<CursorPage<QuoteDTO>>(`/api/v1/quotes${q ? `?q=${encodeURIComponent(q)}` : ''}`),
};
