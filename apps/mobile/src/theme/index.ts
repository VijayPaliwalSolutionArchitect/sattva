/**
 * Sattva Mobile Theme — Azure (deep ocean) & Amber (warm sanctuary) tokens.
 */
import { azurePalette, darkThemeColors, radii, spacing } from '@sattva/shared';

export const amberThemeColors = {
  ...darkThemeColors,
  bgBase: '#0F0B0A',
  bgSurface: '#1A1311',
  bgElevated: '#251B18',
  bgNavPill: 'rgba(20, 14, 12, 0.94)',
  borderSubtle: 'rgba(255, 232, 205, 0.14)',
  borderStrong: 'rgba(255, 181, 71, 0.55)',
  textPrimary: '#F8EFE3',
  textSecondary: '#E2D3C1',
  textMuted: '#BFAE9C',
  accentPrimary: '#FF8A3D',
  accentDeep: '#C2410C',
  accentLight: '#FFB547',
  accentPale: '#FFB547',
};

export const mobileTheme = {
  palette: azurePalette,
  dark: darkThemeColors,
  light: amberThemeColors,
  azure: darkThemeColors,
  amber: amberThemeColors,
  spacing,
  radii,
} as const;
