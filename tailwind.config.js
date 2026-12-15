const colors = require('./projects/slideshow-lib/src/styles/colors');

// The legacy palette's `white` object would replace Tailwind's `white` (breaking text-white/bg-white).
const { white: legacyWhite, ...palette } = colors.COLOR_PALETTE;

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./projects/**/*.{html,ts}",
  ],
  theme: {
    extend: {
      colors: {
        ...palette,
        smoky: legacyWhite.smokyWhite,
        // Live service control design tokens.
        ink: '#101218',
        brand: { DEFAULT: '#2F3C8F', dark: '#232E70', light: '#E8EAF6' },
        live: { DEFAULT: '#D18A1E', bg: '#FBF3E6' },
        gold: '#E0A43A',
        muted: '#A9ACB8',
        paper: '#F4F2EE',
        line: '#E2DED6',
      },
      fontFamily: {
        sans: ['Mukta', '"Noto Sans Devanagari"', '"Helvetica Neue"', 'Arial', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
