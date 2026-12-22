/**
 * Stable RFC 7807 machine error codes shared across Core API, AI Sidecar, and clients.
 */

export const SATTVA_ERROR_CODES = {
  AUTH_401: 'AUTH_401',
  FORBIDDEN_403: 'FORBIDDEN_403',
  NOT_FOUND_404: 'NOT_FOUND_404',
  CONFLICT_409: 'CONFLICT_409',
  VALIDATION_422: 'VALIDATION_422',
  RATE_429: 'RATE_429',
  INTERNAL_500: 'INTERNAL_500',
  AI_UNAVAILABLE_503: 'AI_UNAVAILABLE_503',
} as const;

export type SattvaErrorCode = (typeof SATTVA_ERROR_CODES)[keyof typeof SATTVA_ERROR_CODES];
