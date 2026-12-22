/**
 * Curated 40-theme taxonomy for Sattva's quotes, talks, and archive filters.
 */

export interface ThemeDefinition {
  slug: string;
  label: string;
  category: 'heart' | 'mind' | 'meditation' | 'existence';
}

export const CURATED_THEMES: readonly ThemeDefinition[] = [
  { slug: 'love', label: 'Love', category: 'heart' },
  { slug: 'meditation', label: 'Meditation', category: 'meditation' },
  { slug: 'fear', label: 'Fear', category: 'mind' },
  { slug: 'ego', label: 'Ego', category: 'mind' },
  { slug: 'death', label: 'Death', category: 'existence' },
  { slug: 'creativity', label: 'Creativity', category: 'heart' },
  { slug: 'trust', label: 'Trust', category: 'heart' },
  { slug: 'awareness', label: 'Awareness', category: 'meditation' },
  { slug: 'silence', label: 'Silence', category: 'meditation' },
  { slug: 'freedom', label: 'Freedom', category: 'existence' },
  { slug: 'surrender', label: 'Surrender', category: 'heart' },
  { slug: 'compassion', label: 'Compassion', category: 'heart' },
  { slug: 'joy', label: 'Joy', category: 'heart' },
  { slug: 'aloneness', label: 'Aloneness', category: 'existence' },
  { slug: 'witnessing', label: 'Witnessing', category: 'meditation' },
  { slug: 'truth', label: 'Truth', category: 'existence' },
  { slug: 'acceptance', label: 'Acceptance', category: 'heart' },
  { slug: 'jealousy', label: 'Jealousy', category: 'mind' },
  { slug: 'anger', label: 'Anger', category: 'mind' },
  { slug: 'ambition', label: 'Ambition', category: 'mind' },
  { slug: 'relationships', label: 'Relationships', category: 'heart' },
  { slug: 'laughter', label: 'Laughter', category: 'heart' },
  { slug: 'courage', label: 'Courage', category: 'existence' },
  { slug: 'intelligence', label: 'Intelligence', category: 'mind' },
  { slug: 'innocence', label: 'Innocence', category: 'heart' },
  { slug: 'desire', label: 'Desire', category: 'mind' },
  { slug: 'gratitude', label: 'Gratitude', category: 'heart' },
  { slug: 'zen', label: 'Zen', category: 'meditation' },
  { slug: 'tantra', label: 'Tantra', category: 'meditation' },
  { slug: 'tao', label: 'Tao', category: 'existence' },
  { slug: 'rebirth', label: 'Rebirth', category: 'existence' },
  { slug: 'prayer', label: 'Prayer', category: 'meditation' },
  { slug: 'celebration', label: 'Celebration', category: 'heart' },
  { slug: 'authenticity', label: 'Authenticity', category: 'existence' },
  { slug: 'rebellion', label: 'Rebellion', category: 'existence' },
  { slug: 'presence', label: 'Presence', category: 'meditation' },
  { slug: 'mindfulness', label: 'Mindfulness', category: 'meditation' },
  { slug: 'wisdom', label: 'Wisdom', category: 'existence' },
  { slug: 'humility', label: 'Humility', category: 'heart' },
  { slug: 'letting-go', label: 'Letting Go', category: 'meditation' },
] as const;
