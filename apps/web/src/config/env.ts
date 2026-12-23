/**
 * Typed environment configuration for Sattva Web.
 */

export const webConfig = {
  apiBaseUrl: (import.meta.env.VITE_API_BASE_URL as string | undefined) || 'http://localhost:8000',
  aiBaseUrl: (import.meta.env.VITE_AI_BASE_URL as string | undefined) || 'http://localhost:8001',
  googleClientId: (import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined) || '',
  defaultTheme: ((import.meta.env.VITE_DEFAULT_THEME as string | undefined) === 'light'
    ? 'light'
    : 'dark') as 'dark' | 'light',
  enableAiCompanion: (import.meta.env.VITE_ENABLE_AI_COMPANION as string | undefined) !== 'false',
} as const;
