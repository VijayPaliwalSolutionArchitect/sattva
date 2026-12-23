/**
 * Shared TypeScript API Contracts for Sattva Web & Mobile Clients.
 * Mirrors the Pydantic v2 DTOs served by services/api and services/ai.
 */

export type WorkKind = 'series' | 'book' | 'qa_book';
export type SavedItemType = 'quote' | 'talk' | 'segment' | 'chat_answer' | 'work';
export type ThemeMode = 'dark' | 'light' | 'system';

export interface ProblemDetails {
  type: string;
  title: string;
  status: number;
  detail: string;
  code: string;
  request_id?: string;
}

export interface CursorPage<T> {
  items: T[];
  next_cursor: string | null;
  total_count?: number;
}

export interface ThemeSummary {
  slug: string;
  label: string;
  category: string;
  quote_count: number;
  talk_count: number;
}

export interface QuoteDTO {
  id: string;
  quote_number: number;
  text: string;
  context: string | null;
  themes: string[];
  work_id: string | null;
  work_title: string | null;
  work_year: number | null;
  talk_id: string | null;
  talk_title: string | null;
  segment_id: string | null;
  start_ms: number | null;
  language: string;
  date_used: string | null;
  verified: boolean;
  attribution: string;
  is_saved?: boolean;
}

export interface TalkChapterDTO {
  order: number;
  title: string;
  start_ms: number;
  duration_sec: number;
}

export interface TalkDTO {
  id: string;
  slug: string;
  work_id: string | null;
  work_title: string | null;
  title: string;
  recorded_on: string | null;
  language: string;
  duration_sec: number;
  summary: string | null;
  central_idea_title: string | null;
  central_idea_body: string | null;
  audio_url: string | null;
  video_url: string | null;
  artwork_url: string | null;
  chapters: TalkChapterDTO[];
  themes: string[];
  is_saved?: boolean;
}

export interface SegmentDTO {
  id: string;
  talk_id: string;
  idx: number;
  start_ms: number;
  end_ms: number | null;
  text: string;
  lang: string;
}

export interface WorkDTO {
  id: string;
  slug: string;
  title: string;
  subtitle: string | null;
  kind: WorkKind;
  language: string;
  year: number | null;
  description: string | null;
  central_idea_title: string | null;
  central_idea_body: string | null;
  cover_url: string | null;
  talk_count: number;
  total_duration_sec: number;
  license_note: string | null;
}

export interface CollectionDTO {
  id: string;
  name: string;
  position: number;
  item_count: number;
}

export interface SavedItemDTO {
  id: string;
  item_type: SavedItemType;
  item_id: string;
  collection_id: string | null;
  note: string | null;
  created_at: string;
  quote?: QuoteDTO | null;
  talk?: TalkDTO | null;
}

export interface UserProfileDTO {
  id: string;
  email: string | null;
  display_name: string | null;
  auth_provider: 'guest' | 'email_otp' | 'google' | 'apple';
  locale: 'en' | 'hi' | 'es' | 'de' | 'pt' | 'ja' | 'fr';
  theme: ThemeMode;
  streak_days: number;
  total_meditation_minutes: number;
}

export interface AskSourceRef {
  talk_id: string;
  title: string;
  recorded_on: string | null;
  start_ms: number;
  excerpt: string;
  score: number;
}

export interface AskActionEvent {
  tool: string;
  result: Record<string, unknown>;
}
