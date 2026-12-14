/**
 * Residoz Design System — Color Palette, Typography & Theme Tokens
 * Warm Ivory · Deep Fern · Muted Sage · Champagne Brass · Muted Terracotta
 * Synchronized with src/index.css @theme tokens.
 */

export const palette = {
  // Warm Ivory — main canvas family
  ivory: {
    50: '#FDFCF8',
    100: '#F5F1E8', // canvas (Warm Ivory)
    200: '#EDE8DA', // canvasDark
    300: '#E0D9C6',
  },

  // Mist / Sage — secondary surface family
  mist: {
    50: '#F4F7F4',
    100: '#E8EEE7', // primarySoft (Pale Mist)
    200: '#DCE6DE', // primaryContainer (Light Mist Sage)
    300: '#C5D3C7',
  },

  // Fern — primary action family (Deep Fern)
  fern: {
    50: '#EBF4EF',
    100: '#C6E0CF',
    200: '#8FC2A1',
    400: '#2F6B4B', // success
    500: '#28513D', // primary (Deep Fern)
    600: '#19382A', // primaryHover / primaryPressed (Dark Forest)
  },

  // Sage — secondary / supporting
  sage: {
    100: '#D6E1D8',
    300: '#8EA697', // secondary (Muted Sage)
    500: '#4F5D54', // inkSecondary
    600: '#3D4841',
  },

  // Ink — text family (Botanical Ink)
  ink: {
    900: '#17251D', // ink
    700: '#4F5D54', // inkSecondary (AA compliant on canvas & white)
    400: '#5C6960', // inkMuted (AA compliant helper text)
    200: '#AAB3AC', // disabled
  },

  // Divider / border
  line: {
    100: '#F0F2EE', // lineSubtle
    200: '#D9DED7', // line
    300: '#C2C8C0', // lineStrong
  },

  // Brass — accent (Champagne Brass) — use sparingly
  brass: {
    100: '#F0D8C0', // accentSoft
    300: '#D4B078',
    400: '#B08A52', // accent
    600: '#846431', // accentDark (Antique Brass)
  },

  // Terracotta — error family
  terra: {
    50: '#F3E3DE', // dangerBg
    400: '#A64A42', // danger
    600: '#7D2F28',
  },

  // Ochre — warning
  ochre: {
    50: '#FDF3E2', // warningBg
    400: '#9A6B27', // warning
  },

  // Info — slate blue
  info: {
    50: '#EAF2FA',
    400: '#2B5B84',
  },

  // Pure white & warm surface
  white: '#FFFFFF',
  cream: '#FBF9F3',
} as const;

export const typography = {
  fonts: {
    sans: "'Plus Jakarta Sans', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
    display: "'Outfit', 'Plus Jakarta Sans', system-ui, sans-serif",
    mono: "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
  },
  scale: {
    pageTitle: { size: '28px', weight: 600, lineHeight: 1.25 },
    sectionTitle: { size: '20px', weight: 600, lineHeight: 1.3 },
    cardTitle: { size: '16px', weight: 600, lineHeight: 1.35 },
    body: { size: '14px', weight: 400, lineHeight: 1.5 },
    label: { size: '13px', weight: 500, lineHeight: 1.4 },
    button: { size: '14px', weight: 500, lineHeight: 1 },
    helper: { size: '12px', weight: 400, lineHeight: 1.4 },
  },
} as const;

// ─── Light Theme ─────────────────────────────────────────────────────────────
export const lightTheme = {
  // Canvas
  bg: palette.ivory[100], // #F5F1E8 Warm Ivory
  bgMist: palette.mist[100], // #E8EEE7 Pale Mist
  surface: palette.white, // #FFFFFF Primary Surface
  surfaceWarm: palette.cream, // #FBF9F3 Secondary Warm Surface
  surface2: palette.mist[200], // #DCE6DE Light Mist Sage
  border: palette.line[200], // #D9DED7 Soft Line
  borderLight: palette.line[100], // #F0F2EE Hairline
  borderStrong: palette.line[300], // #C2C8C0

  // Primary
  primary: palette.fern[500], // #28513D Deep Fern
  primaryHover: palette.fern[600], // #19382A Dark Forest
  primaryPressed: palette.fern[600], // #19382A Dark Forest
  primaryContainer: palette.mist[200], // #DCE6DE selected surface
  onPrimary: palette.ivory[50], // #FDFCF8 text on primary button

  // Secondary
  secondary: palette.sage[300], // #8EA697 Muted Sage

  // Text
  text: palette.ink[900], // #17251D Botanical Ink
  text2: palette.ink[700], // #4F5D54 Secondary Ink
  icon: palette.ink[400], // #5C6960 Muted Ink / Icons
  disabled: palette.ink[200], // #AAB3AC Disabled

  // Accent (brass — use sparingly)
  accent: palette.brass[400], // #B08A52 Champagne Brass
  accentSoft: palette.brass[100], // #F0D8C0
  accentDark: palette.brass[600], // #846431 Antique Brass

  // Status
  success: palette.fern[400], // #2F6B4B
  successBg: palette.fern[50], // #EBF4EF
  warning: palette.ochre[400], // #9A6B27
  warnBg: palette.ochre[50], // #FDF3E2
  danger: palette.terra[400], // #A64A42
  dangerBg: palette.terra[50], // #F3E3DE
  info: palette.info[400], // #2B5B84
  infoBg: palette.info[50], // #EAF2FA
};

export type Theme = { [K in keyof typeof lightTheme]: string };

// ─── Dark Theme ──────────────────────────────────────────────────────────────
// Warm-dark: deep botanical ink canvas, sage mid-tones, muted fern primary.
export const darkTheme: Theme = {
  bg: '#1A2420',
  bgMist: '#1E2D27',
  surface: '#1F2E26',
  surfaceWarm: '#23332B',
  surface2: '#243B2F',
  border: '#2E4038',
  borderLight: '#263530',
  borderStrong: '#3B5247',

  primary: '#4FA67A',
  primaryHover: '#3D8A63',
  primaryPressed: '#3D8A63',
  primaryContainer: '#1A3829',
  onPrimary: '#F5F1E8',

  secondary: '#6D8F7C',

  text: '#E8F1EB',
  text2: '#A5B6AB',
  icon: '#7F9487',
  disabled: '#4A6058',

  accent: '#C8955A',
  accentSoft: '#3D2E1E',
  accentDark: '#A07040',

  success: '#5A9E78',
  successBg: '#193125',
  warning: '#C49545',
  warnBg: '#2A2010',
  danger: '#B85B52',
  dangerBg: '#301716',
  info: '#6CA0CC',
  infoBg: '#1A2836',
};

