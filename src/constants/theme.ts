/**
 * Unified Design System — Nestora Property Marketplace
 * Single source of truth for colors, spacing, typography, shadows, and border radius.
 *
 * Brand: premium real-estate identity built on a deep aubergine-purple
 * primary with a warm amber accent used sparingly for highlights and
 * "new activity" emphasis.
 */

// ============================================================================
// COLOR PALETTE
// ============================================================================

export const colors = {
  // Primary brand colors (deep purple - used across main app)
  primary: {
    50: '#F4F1FB',
    100: '#E4DEF6',
    200: '#C6BCEB',
    300: '#A291D8',
    400: '#7C5FC4',
    500: '#5B3FB8', // Main brand purple
    600: '#46309B',
    700: '#372479',
    800: '#2B1A61', // Primary dark (headings, dark surfaces, CTA)
    900: '#1E1247',
    950: '#110A2E',
  },

  // Secondary/accent (warm amber - used sparingly for highlights)
  accent: {
    50: '#FFFDF5',
    100: '#FFF8E1',
    200: '#FFF0B3',
    300: '#FFE480',
    400: '#FFD74D',
    500: '#D4A017', // Amber accent
    600: '#B8860B',
    700: '#8B6508',
    800: '#6B4A06',
    900: '#4D3304',
  },

  // Semantic colors
  success: {
    light: '#E8F5E9',
    main: '#2E7D32',
    dark: '#1B5E20',
  },
  warning: {
    light: '#FFF8E1',
    main: '#F57F17',
    dark: '#E65100',
  },
  error: {
    light: '#FDEDEC',
    main: '#C62828',
    dark: '#B71C1C',
  },
  info: {
    light: '#E3F2FD',
    main: '#1565C0',
    dark: '#0D47A1',
  },

  // Neutral grays
  neutral: {
    0: '#FFFFFF',
    50: '#FAFAFA',
    100: '#F5F5F5',
    200: '#EEEEEE',
    300: '#E0E0E0',
    400: '#BDBDBD',
    500: '#9E9E9E',
    600: '#757575',
    700: '#616161',
    800: '#424242',
    900: '#212121',
    950: '#121212',
  },

  // Background colors
  background: {
    primary: '#F8F7FB', // Main app background (cool lavender-white)
    secondary: '#FFFFFF', // Card/surface background
    tertiary: '#F4F1FB', // Subtle section backgrounds
    inverse: '#2B1A61', // Dark backgrounds (headers, modals)
  },

  // Text colors
  text: {
    primary: '#211B36', // Main headings
    secondary: '#4A4363', // Body text
    tertiary: '#7B7490', // Muted/placeholder text
    quaternary: '#9C95AE', // Disabled/very muted
    inverse: '#FFFFFF', // On dark backgrounds
    accent: '#B8860B', // Amber accent text
    link: '#46309B', // Link/action text
    error: '#C62828',
    success: '#2E7D32',
  },

  // Border colors
  border: {
    light: '#EFEDF6',
    main: '#E7E3F1',
    dark: '#D8D2E8',
    focus: '#2B1A61',
    error: '#EF9A9A',
  },

  // Status colors for badges
  status: {
    available: {
      bg: '#E8F5E9',
      text: '#2E7D32',
      border: '#C8E6C9',
    },
    pending: {
      bg: '#FFF8E1',
      text: '#B8860B',
      border: '#FFECB3',
    },
    sold: {
      bg: '#E3F2FD',
      text: '#1565C0',
      border: '#BBDEFB',
    },
    rented: {
      bg: '#F4F1FB',
      text: '#5B3FB8',
      border: '#C6BCEB',
    },
    inactive: {
      bg: '#F5F5F5',
      text: '#757575',
      border: '#E0E0E0',
    },
  },
} as const;

// ============================================================================
// SPACING SYSTEM (8px base unit)
// ============================================================================

export const spacing = {
  0: 0,
  1: 4,
  2: 8,
  3: 12,
  4: 16,
  5: 20,
  6: 24,
  7: 28,
  8: 32,
  10: 40,
  12: 48,
  14: 56,
  16: 64,
  20: 80,
  24: 96,
} as const;

// Semantic spacing aliases
export const space = {
  xs: spacing[1], // 4
  sm: spacing[2], // 8
  md: spacing[3], // 12
  lg: spacing[4], // 16
  xl: spacing[5], // 20
  '2xl': spacing[6], // 24
  '3xl': spacing[8], // 32
  '4xl': spacing[10], // 40
  '5xl': spacing[12], // 48
} as const;

// ============================================================================
// TYPOGRAPHY
// ============================================================================

export const typography = {
  // Font families
  fontFamily: {
    regular: 'System',
    medium: 'System',
    semibold: 'System',
    bold: 'System',
    // For Expo with custom fonts, replace with actual font names
    // regular: 'Inter-Regular',
    // medium: 'Inter-Medium',
    // semibold: 'Inter-SemiBold',
    // bold: 'Inter-Bold',
  },

  // Font sizes
  fontSize: {
    xs: 10,
    sm: 12,
    base: 14,
    lg: 16,
    xl: 18,
    '2xl': 20,
    '3xl': 24,
    '4xl': 28,
    '5xl': 32,
    '6xl': 36,
  },

  // Font weights
  fontWeight: {
    normal: '400',
    medium: '500',
    semibold: '600',
    bold: '700',
    extrabold: '800',
  },

  // Line heights
  lineHeight: {
    tight: 1.2,
    normal: 1.5,
    relaxed: 1.6,
    loose: 1.75,
  },

  // Letter spacing
  letterSpacing: {
    tight: -0.5,
    normal: 0,
    wide: 0.5,
    wider: 1,
    widest: 2,
  },

  // Pre-defined text styles (combines size, weight, lineHeight, letterSpacing)
  styles: {
    // Headings
    h1: { fontSize: 32, fontWeight: '800', lineHeight: 1.2, letterSpacing: -0.8 },
    h2: { fontSize: 28, fontWeight: '800', lineHeight: 1.2, letterSpacing: -0.7 },
    h3: { fontSize: 24, fontWeight: '700', lineHeight: 1.3, letterSpacing: -0.5 },
    h4: { fontSize: 20, fontWeight: '700', lineHeight: 1.3, letterSpacing: -0.3 },
    h5: { fontSize: 18, fontWeight: '700', lineHeight: 1.4 },
    h6: { fontSize: 16, fontWeight: '700', lineHeight: 1.4 },

    // Body
    bodyLarge: { fontSize: 16, fontWeight: '400', lineHeight: 1.6 },
    body: { fontSize: 14, fontWeight: '400', lineHeight: 1.6 },
    bodySmall: { fontSize: 12, fontWeight: '400', lineHeight: 1.5 },
    bodyXSmall: { fontSize: 10, fontWeight: '400', lineHeight: 1.5 },

    // UI elements
    button: { fontSize: 15, fontWeight: '700', lineHeight: 1.4, letterSpacing: 0.3 },
    buttonSmall: { fontSize: 13, fontWeight: '600', lineHeight: 1.4 },
    label: { fontSize: 11, fontWeight: '700', lineHeight: 1.4, letterSpacing: 1.1 },
    caption: { fontSize: 11, fontWeight: '400', lineHeight: 1.5 },
    overline: { fontSize: 10, fontWeight: '700', lineHeight: 1.4, letterSpacing: 1.5, textTransform: 'uppercase' },
  },
} as const;

// ============================================================================
// BORDER RADIUS
// ============================================================================

export const borderRadius = {
  none: 0,
  xs: 4,
  sm: 8,
  md: 10,
  lg: 12,
  xl: 14,
  '2xl': 16,
  '3xl': 18,
  '4xl': 24,
  full: 9999,
  pill: 50,
} as const;

// ============================================================================
// SHADOWS / ELEVATION
// ============================================================================

export const shadows = {
  none: {
    shadowColor: 'transparent',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0,
    shadowRadius: 0,
    elevation: 0,
  },
  xs: {
    shadowColor: '#20184A',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  sm: {
    shadowColor: '#20184A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  md: {
    shadowColor: '#20184A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  lg: {
    shadowColor: '#20184A',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 5,
  },
  xl: {
    shadowColor: '#20184A',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.1,
    shadowRadius: 24,
    elevation: 8,
  },
  // Colored shadows for primary buttons
  primary: {
    shadowColor: '#2B1A61',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.22,
    shadowRadius: 9,
    elevation: 3,
  },
  accent: {
    shadowColor: '#D4A017',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.22,
    shadowRadius: 9,
    elevation: 3,
  },
} as const;

// ============================================================================
// BREAKPOINTS (for responsive design)
// ============================================================================

export const breakpoints = {
  sm: 320,
  md: 375,
  lg: 428,
  xl: 768,
  '2xl': 1024,
} as const;

// ============================================================================
// Z-INDEX SCALE
// ============================================================================

export const zIndex = {
  hide: -1,
  base: 0,
  dropdown: 100,
  sticky: 200,
  fixed: 300,
  modalBackdrop: 400,
  modal: 500,
  popover: 600,
  tooltip: 700,
  toast: 800,
} as const;

// ============================================================================
// TRANSITIONS / ANIMATIONS
// ============================================================================

export const transitions = {
  fast: 150,
  normal: 200,
  slow: 300,
  slower: 400,
} as const;

export const easings = {
  easeInOut: 'ease-in-out',
  easeOut: 'ease-out',
  easeIn: 'ease-in',
  spring: 'spring',
} as const;

// ============================================================================
// COMPONENT-SPECIFIC DEFAULTS
// ============================================================================

export const componentDefaults = {
  button: {
    height: 52,
    heightSmall: 40,
    heightLarge: 56,
    borderRadius: borderRadius.lg,
    paddingHorizontal: space.xl,
    paddingHorizontalSmall: space.lg,
  },
  input: {
    height: 52,
    heightSmall: 44,
    borderRadius: borderRadius.lg,
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
  },
  card: {
    borderRadius: borderRadius['3xl'],
    padding: space.xl,
    borderWidth: 1,
  },
  badge: {
    borderRadius: borderRadius.pill,
    paddingHorizontal: space.md,
    paddingVertical: space.xs,
  },
  avatar: {
    size: {
      xs: 24,
      sm: 32,
      md: 40,
      lg: 48,
      xl: 56,
      '2xl': 72,
    },
    borderRadius: borderRadius.full,
  },
} as const;

// ============================================================================
// EXPORTS
// ============================================================================

export const theme = {
  colors,
  spacing,
  space,
  typography,
  borderRadius,
  shadows,
  breakpoints,
  zIndex,
  transitions,
  easings,
  componentDefaults,
} as const;

export type Theme = typeof theme;
export type Colors = typeof colors;
export type Spacing = typeof spacing;
export type Typography = typeof typography;
export type BorderRadius = typeof borderRadius;
export type Shadows = typeof shadows;
