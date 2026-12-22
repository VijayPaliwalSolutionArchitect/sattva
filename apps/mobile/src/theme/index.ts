/**
 * Sattva Mobile Theme — derived directly from @sattva/shared Azure tokens.
 */
import {
  azurePalette,
  darkThemeColors,
  lightThemeColors,
  radii,
  spacing,
} from '@sattva/shared';

export const mobileTheme = {
  palette: azurePalette,
  dark: darkThemeColors,
  light: lightThemeColors,
  spacing,
  radii,
} as const;
