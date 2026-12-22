/**
 * Sattva Typography Tokens
 *
 * Editorial serif ("Fraunces" / "Playfair Display") for quotes & titles,
 * geometric sans ("Inter") for UI controls, eyebrows, and tabular numerals.
 */

export const fontFamilies = {
  serif: '"Fraunces", "Playfair Display", Georgia, serif',
  sans: '"Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
  mono: '"JetBrains Mono", ui-monospace, SFMono-Regular, monospace',
} as const;

export const typeScale = {
  display: { fontSize: 34, lineHeight: 1.15, fontWeight: '600' as const },
  title: { fontSize: 22, lineHeight: 1.25, fontWeight: '600' as const },
  quoteHero: { fontSize: 26, lineHeight: 1.38, fontWeight: '500' as const },
  body: { fontSize: 16, lineHeight: 1.6, fontWeight: '400' as const },
  caption: { fontSize: 13, lineHeight: 1.5, fontWeight: '400' as const },
  eyebrow: {
    fontSize: 11,
    lineHeight: 1.3,
    letterSpacing: '0.08em',
    fontWeight: '600' as const,
    textTransform: 'uppercase' as const,
  },
} as const;
