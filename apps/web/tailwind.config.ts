import type { Config } from 'tailwindcss';

export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        azure: {
          50: 'rgb(var(--sattva-accent-50) / <alpha-value>)',
          200: 'rgb(var(--sattva-accent-200) / <alpha-value>)',
          300: 'rgb(var(--sattva-accent-300) / <alpha-value>)',
          400: 'rgb(var(--sattva-accent-400) / <alpha-value>)',
          500: 'rgb(var(--sattva-accent-500) / <alpha-value>)',
          700: 'rgb(var(--sattva-accent-700) / <alpha-value>)',
        },
        ink: {
          950: '#0A1626',
          850: '#132436',
          750: '#1B3049',
        },
      },
      fontFamily: {
        cursive: ['"Great Vibes"', '"Cormorant Garamond"', 'cursive'],
        display: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        serif: ['"Lora"', '"Cormorant Garamond"', 'Georgia', 'serif'],
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'monospace'],
      },
      borderRadius: {
        card: '16px',
        hero: '20px',
      },
    },
  },
  plugins: [],
} satisfies Config;
