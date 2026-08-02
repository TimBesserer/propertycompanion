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
          // Brand accent: borders, the lit window, ✓ glyphs, focus rings.
          DEFAULT: '#b0722a',
          // White text on #b0722a is 3.97:1 — under the 4.5:1 AA floor for
          // normal-size text. `deep` is the same hue at 5.07:1 and is used for
          // every amber surface that carries text (buttons, badges, chips).
          // It is the original site's hover shade, so nothing new was invented.
          deep: '#9a621f',
          lt: '#faf3ea',
        },
        ink: '#22303c',
        bg: '#fdfcfa',
        line: '#d8dee3',
        // The brand's #66727c is 4.47:1 on the warm amber-lt panels — under the
        // AA floor. Darkened just enough to pass on every background we use:
        // 5.17:1 on the page, 5.30:1 on white, 4.81:1 on amber-lt.
        slate: '#616d77',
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
