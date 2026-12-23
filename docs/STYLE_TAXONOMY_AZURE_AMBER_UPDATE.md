# Sattva Style Taxonomy — Azure Dark & Warm Amber Light

| Field | Value |
|---|---|
| Document ID | `SATTVA-STYLE-TAXONOMY-v2.0` |
| Taxonomy | `Design System / CSS Tokens / Motion / Accessibility` |
| Applied To | `apps/web/src/styles/index.css` & `apps/web/src/components/ui/SpotlightCard.tsx` |

## Token & Interaction Summary
- **Dark Theme (Default — Azure Blue)**: `--sattva-bg-base: #050d1a`, `--sattva-bg-surface: #0d2040`, `--sattva-accent: #2da0ff`, `--sattva-accent-light: #50e6ff`.
- **Light Theme (`html.light` — Warm Amber)**: `--sattva-bg-base: #fdf8f2`, `--sattva-bg-surface: #ffffff`, `--sattva-accent: #d95d16`, `--sattva-accent-light: #ffb547`.
- **Pointer-Tracking `.sattva-fx` Spotlight + Gradient Border Mask**: Added to `SpotlightCard.tsx` and `index.css` (`--mx`, `--my` with `mask-composite: exclude`).
