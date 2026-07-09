import type { Config } from 'tailwindcss';

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        border: '#26324a',
        ink: '#f7f3ff',
        muted: '#9da6c7',
        surface: '#101629',
        wash: '#070a13',
        brand: {
          50: '#0b2f28',
          100: '#104d3f',
          500: '#14f195',
          600: '#10d985',
          700: '#0eb775',
        },
        solana: {
          purple: '#9945ff',
          violet: '#7c3cff',
          green: '#14f195',
          mint: '#3ef4c7',
          magenta: '#dc1fff',
          night: '#070a13',
        },
        risk: {
          50: '#35111f',
          100: '#5e1f34',
          600: '#ff4d7d',
          700: '#dd3769',
        },
      },
      boxShadow: {
        panel:
          '0 18px 50px rgba(0, 0, 0, 0.32), inset 0 1px 0 rgba(255, 255, 255, 0.04)',
        glow: '0 0 32px rgba(20, 241, 149, 0.22)',
      },
    },
  },
  plugins: [],
} satisfies Config;
