/**
 * Residoz Design System — Color Palette & Theme Tokens
 * Warm Ivory · Deep Fern · Muted Sage · Champagne Brass · Muted Terracotta
 * Version 1.0
 */

export const palette = {
  // Warm Ivory — main canvas family
  ivory: {
    50: '#FDFCF8',
    100: '#F5F1E8', // background (Warm Ivory)
    200: '#EDE8DA',
    300: '#E0D9C6',
  },

  // Mist / Sage — secondary surface family
  mist: {
    50: '#F4F7F4',
    100: '#E8EEE7', // backgroundMist (Pale Mist)
    200: '#DCE6DE', // mist token (Light Mist Sage)
    300: '#C5D3C7',
  },

  // Fern — primary action family (Deep Fern)
  fern: {
    50: '#EBF4EF',
    100: '#C6E0CF',
    200: '#8FC2A1',
    400: '#47745A', // success / Deep Sage
    500: '#28513D', // primary (Deep Fern) ★
    600: '#19382A', // primaryDark / primaryPressed (Dark Forest) ★
  },

  // Sage — secondary / supporting
  sage: {
    100: '#D6E1D8',
    300: '#8EA697', // secondary (Muted Sage) ★
    500: '#647168', // textSecondary (Moss Grey) ★
    600: '#4D5750',
  },

  // Ink — text family (Botanical Ink)
  ink: {
    900: '#17251D', // text ★
    700: '#647168', // textSecondary ★
    400: '#8B928C', // textMuted (Stone) ★
    200: '#AAB3AC', // disabled ★
  },

  // Divider / border
  line: {
    100: '#F0F2EE', // borderLight (Hairline)
    200: '#D9DED7', // border (Soft Line) ★
    300: '#C2C8C0',
  },

  // Brass — accent (Champagne Brass) — use sparingly
  brass: {
    300: '#D4B078',
    400: '#B08A52', // accent ★
    600: '#846431', // accentDark (Antique Brass) ★
  },

  // Terracotta — error family
  terra: {
    50: '#F3E3DE', // errorBackground (Pale Rose) ★
    400: '#A64A42', // error (Muted Terracotta) ★
    600: '#7D2F28',
  },

  // Ochre — warning
  ochre: {
    50: '#FDF3E2', // warning background
    400: '#B38442', // warning (Ochre) ★
  },

  // Pure white — surface base
  white: '#FBF9F3', // surface (Soft Cream) ★
} as const;

// ─── Light Theme ─────────────────────────────────────────────────────────────
export const lightTheme = {
  // Canvas
  bg: palette.ivory[100], // #F5F1E8 Warm Ivory
  bgMist: palette.mist[100], // #E8EEE7 Pale Mist
  surface: palette.white, // #FBF9F3 Soft Cream
  surface2: palette.mist[200], // #DCE6DE Light Mist Sage
  border: palette.line[200], // #D9DED7 Soft Line
  borderLight: palette.line[100], // #F0F2EE Hairline

  // Primary
  primary: palette.fern[500], // #28513D Deep Fern
  primaryPressed: palette.fern[600], // #19382A Dark Forest
  primaryContainer: palette.mist[200], // #DCE6DE selected surface
  onPrimary: palette.ivory[50], // #FDFCF8 text on primary button

  // Secondary
  secondary: palette.sage[300], // #8EA697 Muted Sage

  // Text
  text: palette.ink[900], // #17251D Botanical Ink
  text2: palette.ink[700], // #647168 Moss Grey
  icon: palette.ink[400], // #8B928C Stone
  disabled: palette.ink[200], // #AAB3AC Grey Green

  // Accent (brass — use sparingly)
  accent: palette.brass[400], // #B08A52 Champagne Brass
  accentDark: palette.brass[600], // #846431 Antique Brass

  // Status
  success: palette.fern[400], // #47745A Deep Sage
  warning: palette.ochre[400], // #B38442 Ochre
  warnBg: palette.ochre[50], // #FDF3E2
  danger: palette.terra[400], // #A64A42 Muted Terracotta
  dangerBg: palette.terra[50], // #F3E3DE Pale Rose
};

export type Theme = { [K in keyof typeof lightTheme]: string };

// ─── Dark Theme ──────────────────────────────────────────────────────────────
// Warm-dark: deep botanical ink canvas, sage mid-tones, muted fern primary.
export const darkTheme: Theme = {
  bg: '#1A2420',
  bgMist: '#1E2D27',
  surface: '#1F2E26',
  surface2: '#243B2F',
  border: '#2E4038',
  borderLight: '#263530',

  primary: '#4FA67A',
  primaryPressed: '#3D8A63',
  primaryContainer: '#1A3829',
  onPrimary: '#F5F1E8',

  secondary: '#6D8F7C',

  text: '#E8F1EB',
  text2: '#A5B6AB',
  icon: '#7F9487',
  disabled: '#4A6058',

  accent: '#C8955A',
  accentDark: '#A07040',

  success: '#5A9E78',
  warning: '#C49545',
  warnBg: '#2A2010',
  danger: '#B85B52',
  dangerBg: '#301716',
};

