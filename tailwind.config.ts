import type { Config } from 'tailwindcss';

// Brand tokens are the single source of truth for colour — see CLAUDE.md.
const config: Config = {
  content: ['./src/**/*.{ts,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          DEFAULT: '#16405f',
          dark: '#0e2c42',
        },
        amber: {
          DEFAULT: '#b0722a',
          lt: '#faf3ea',
        },
        ink: '#22303c',
        bg: '#fdfcfa',
        line: '#d8dee3',
        slate: '#66727c',
      },
      fontFamily: {
        serif: ['Georgia', 'Cambria', 'Times New Roman', 'serif'],
        sans: ['"Helvetica Neue"', 'Helvetica', 'Arial', 'sans-serif'],
      },
      fontSize: {
        // Senior-first: body sits at 19px, never smaller than 16px anywhere.
        base: ['19px', { lineHeight: '1.6' }],
        lg: ['21px', { lineHeight: '1.55' }],
        xl: ['24px', { lineHeight: '1.4' }],
        '2xl': ['28px', { lineHeight: '1.3' }],
        '3xl': ['34px', { lineHeight: '1.25' }],
        '4xl': ['42px', { lineHeight: '1.15' }],
        '5xl': ['52px', { lineHeight: '1.1' }],
      },
      maxWidth: {
        prose: '68ch',
      },
      borderRadius: {
        card: '10px',
      },
    },
  },
  plugins: [],
};

export default config;
