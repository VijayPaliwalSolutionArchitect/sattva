/**
 * Sattva Spacing, Radii, Elevation & Motion Tokens
 */

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  xxxl: 48,
} as const;

export const radii = {
  sm: 8,
  md: 12,
  card: 16,
  hero: 20,
  pill: 9999,
} as const;

export const motion = {
  tapMs: 150,
  sheetMs: 250,
  fabSpringMs: 400,
  ambientDriftSec: 6,
  easingStandard: 'cubic-bezier(0.22, 1, 0.36, 1)',
} as const;
