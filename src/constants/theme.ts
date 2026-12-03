/**
 * Unified Design System - Nestora Property Marketplace
 * Single source of truth for colors, spacing, typography, shadows, and border radius
 */

// ============================================================================
// COLOR PALETTE
// ============================================================================

export const colors = {
  // Primary brand colors (green theme - used across main app)
  primary: {
    50: '#F0F4F2',
    100: '#DCE8E3',
    200: '#B9D1C7',
    300: '#8FB7A5',
    400: '#619A7F',
    500: '#3D7D5A',  // Main brand green
    600: '#2D6348',
    700: '#1E4A36',
    800: '#173F35',  // Primary dark (was primary)
    900: '#0E2D26',
    950: '#061813',
  },

  // Secondary/accent (gold - used sparingly for highlights)
  accent: {
    50: '#FFFDF5',
    100: '#FFF8E1',
    200: '#FFF0B3',
    300: '#FFE480',
    400: '#FFD74D',
    500: '#D4A017',  // Gold accent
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
    primary: '#F8F8F5',      // Main app background
    secondary: '#FFFFFF',    // Card/surface background
    tertiary: '#F0F4F2',     // Subtle section backgrounds
    inverse: '#173F35',      // Dark backgrounds (headers, modals)
  },

  // Text colors
  text: {
    primary: '#1A2A24',      // Main headings
    secondary: '#4A5D55',    // Body text
    tertiary: '#7B827C',     // Muted/placeholder text
    quaternary: '#929890',   // Disabled/very muted
    inverse: '#FFFFFF',      // On dark backgrounds
    accent: '#D4A017',       // Gold accent text
    link: '#2D6348',         // Link/action text
    error: '#C62828',
    success: '#2E7D32',
  },

  // Border colors
  border: {
    light: '#EEF0EC',
    main: '#E8EBE5',
    dark: '#DCE1DB',
    focus: '#173F35',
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
      text: '#F57F17',
      border: '#FFECB3',
    },
    sold: {
      bg: '#E3F2FD',
      text: '#1565C0',
      border: '#BBDEFB',
    },
    rented: {
      bg: '#F3E5F5',
      text: '#7B1FA2',
      border: '#E1BEE7',
    },
    inactive: {
      bg: '#F5F5F5',
      text: '#757575',
      border: '#E0E0E0',
    },
  },

  // Legacy support (for gradual migration)
  legacy: {
    navy: '#0D1B2A',
    navyLight: '#172A40',
    gold: '#D4A017',
    goldLight: '#E8BD4A',
    authBackground: '#F7F8FA',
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
  xs: spacing[1],    // 4
  sm: spacing[2],    // 8
  md: spacing[3],    // 12
  lg: spacing[4],    // 16
  xl: spacing[5],    // 20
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
    shadowColor: '#071321',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  sm: {
    shadowColor: '#071321',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  md: {
    shadowColor: '#071321',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  lg: {
    shadowColor: '#071321',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 5,
  },
  xl: {
    shadowColor: '#071321',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.1,
    shadowRadius: 24,
    elevation: 8,
  },
  // Colored shadows for primary buttons
  primary: {
    shadowColor: '#173F35',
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