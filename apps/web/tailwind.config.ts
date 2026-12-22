import type { Config } from 'tailwindcss';

export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        azure: {
          50: '#E6F2FF',
          200: '#66B2FF',
          300: '#339DFF',
          500: '#007FFF',
          700: '#0057B8',
        },
        ink: {
          950: '#0A1626',
          850: '#132436',
          750: '#1B3049',
        },
      },
      fontFamily: {
        serif: ['Fraunces', 'Playfair Display', 'Georgia', 'serif'],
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
