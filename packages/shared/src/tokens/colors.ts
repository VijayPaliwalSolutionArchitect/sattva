/**
 * Sattva Azure (#007FFF) Brand Palette & Semantic Color Tokens
 *
 * Designed so saturation is inversely proportional to area and contrast meets
 * WCAG 2.2 AA (>= 4.5:1 on body text) in both Dark (default) and Light modes.
 */

export const azurePalette = {
  azure500: '#007FFF', // Primary CTAs, links, active nav
  azure700: '#0057B8', // Headings, pressed states, deep gradient stop
  azure300: '#339DFF', // Icons, badges, highlights, light gradient stop
  azure200: '#66B2FF', // Pale accents, active nav dot, search match highlight
  azure050: '#E6F2FF', // Light-mode background mist & active transcript text
  ink950: '#0A1626',   // Dark-mode level 0 canvas
  ink850: '#132436',   // Dark-mode level 1 card surface
  ink750: '#1B3049',   // Dark-mode level 2 elevated surface
  slate200: '#C9DDF5', // Light-mode borders & dividers
  slate400: '#8FAAC7', // Muted metadata on dark
  slate500: '#5A7A96', // Inactive transcript paragraphs
  white: '#FFFFFF',
} as const;

export interface SemanticThemeColors {
  mode: 'dark' | 'light';
  bgBase: string;
  bgSurface: string;
  bgElevated: string;
  bgNavPill: string;
  borderSubtle: string;
  borderStrong: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  accentPrimary: string;
  accentDeep: string;
  accentLight: string;
  accentPale: string;
  onAccent: string;
  heroGradientStart: string;
  heroGradientEnd: string;
  glowAmbient: string;
}

export const darkThemeColors: SemanticThemeColors = {
  mode: 'dark',
  bgBase: azurePalette.ink950,
  bgSurface: azurePalette.ink850,
  bgElevated: azurePalette.ink750,
  bgNavPill: 'rgba(19, 36, 54, 0.88)',
  borderSubtle: 'rgba(51, 157, 255, 0.28)',
  borderStrong: 'rgba(0, 127, 255, 0.65)',
  textPrimary: '#F0F6FC',
  textSecondary: '#B3CCE6',
  textMuted: '#7393B3',
  accentPrimary: azurePalette.azure500,
  accentDeep: azurePalette.azure700,
  accentLight: azurePalette.azure300,
  accentPale: azurePalette.azure200,
  onAccent: azurePalette.white,
  heroGradientStart: '#0D2B4E',
  heroGradientEnd: '#0057B8',
  glowAmbient: 'rgba(0, 127, 255, 0.14)',
};

export const lightThemeColors: SemanticThemeColors = {
  mode: 'light',
  bgBase: azurePalette.azure050,
  bgSurface: azurePalette.white,
  bgElevated: '#F5FAFF',
  bgNavPill: 'rgba(255, 255, 255, 0.90)',
  borderSubtle: 'rgba(0, 87, 184, 0.18)',
  borderStrong: 'rgba(0, 127, 255, 0.55)',
  textPrimary: azurePalette.ink950,
  textSecondary: '#233B54',
  textMuted: '#4A6988',
  accentPrimary: azurePalette.azure500,
  accentDeep: azurePalette.azure700,
  accentLight: azurePalette.azure300,
  accentPale: azurePalette.azure700,
  onAccent: azurePalette.white,
  heroGradientStart: '#0057B8',
  heroGradientEnd: '#007FFF',
  glowAmbient: 'rgba(0, 127, 255, 0.08)',
};
