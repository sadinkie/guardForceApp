import { moderateScale, scale, verticalScale, wp, hp } from './responsive';

/**
 * Global Spacing System
 * Use these instead of hardcoded pixel values
 */
export const spacing = {
  xs: moderateScale(4),
  sm: moderateScale(8),
  md: moderateScale(12),
  base: moderateScale(16),
  lg: moderateScale(20),
  xl: moderateScale(24),
  xxl: moderateScale(32),
  xxxl: moderateScale(40),
  huge: moderateScale(48),
};

/**
 * Font Size System
 * All font sizes scale based on device size
 */
export const fontSize = {
  xs: moderateScale(12),
  sm: moderateScale(14),
  base: moderateScale(16),
  md: moderateScale(18),
  lg: moderateScale(20),
  xl: moderateScale(22),
  xxl: moderateScale(24),
  xxxl: moderateScale(28),
  huge: moderateScale(32),
  massive: moderateScale(52),
  giant: moderateScale(58),
};

/**
 * Color Palette
 * Centralized color system for consistency
 */
export const colors = {
  // Background colors
  background: {
    primary: '#1C1C1C',
    secondary: '#2A2A2A',
    tertiary: '#333333',
    overlay: 'rgba(0, 0, 0, 0.7)',
    overlayDark: 'rgba(0, 0, 0, 0.8)',
  },
  
  // Text colors
  text: {
    primary: '#FFFFFF',
    secondary: '#F5F5F5',
    tertiary: '#CCCCCC',
    muted: '#AAAAAA',
    disabled: '#666666',
    placeholder: '#666666',
  },
  
  // Brand colors
  brand: {
    primary: '#C70039',
    primaryLight: '#FF5733',
    secondary: '#FFC300',
    accent: '#FFC300',
  },
  
  // Semantic colors
  semantic: {
    success: '#4CAF50',
    warning: '#FFC300',
    error: '#FF4444',
    info: '#2196F3',
  },
  
  // Interactive states
  interactive: {
    active: '#FFC300',
    inactive: '#888888',
    hover: '#FF5733',
    pressed: '#A00028',
  },
  
  // Border colors
  border: {
    light: '#333333',
    medium: '#555555',
    dark: '#1C1C1C',
  },
};

/**
 * Border Radius System
 */
export const borderRadius = {
  xs: moderateScale(4),
  sm: moderateScale(8),
  md: moderateScale(12),
  lg: moderateScale(16),
  xl: moderateScale(20),
  xxl: moderateScale(24),
  round: moderateScale(999), // Fully rounded
};

/**
 * Shadow System
 */
export const shadows = {
  small: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 2,
  },
  medium: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 4,
  },
  large: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 8,
  },
  colored: (color) => ({
    shadowColor: color,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 6,
  }),
};

/**
 * Typography System
 */
export const typography = {
  // Font weights
  weights: {
    regular: '400',
    medium: '500',
    semibold: '600',
    bold: '700',
    extrabold: '800',
    black: '900',
  },
  
  // Line heights (relative to font size)
  lineHeights: {
    tight: 1.2,
    normal: 1.5,
    relaxed: 1.75,
    loose: 2,
  },
  
  // Letter spacing
  letterSpacing: {
    tight: -0.5,
    normal: 0,
    wide: 1,
    wider: 2,
    widest: 3,
  },
};

/**
 * Layout helpers
 */
export const layout = {
  // Container widths
  containerPadding: spacing.xl,
  maxWidth: wp(90), // 90% of screen width
  
  // Common heights
  buttonHeight: verticalScale(48),
  buttonHeightLarge: verticalScale(56),
  inputHeight: verticalScale(48),
  tabBarHeight: verticalScale(70),
  headerHeight: verticalScale(60),
  
  // Touch targets (minimum 44-48dp)
  minTouchTarget: moderateScale(44),
  recommendedTouchTarget: moderateScale(48),
};

/**
 * Text size multipliers for accessibility
 * @param {string} size - 'small' | 'medium' | 'large'
 * @returns {number} Multiplier value
 */
export const getTextSizeMultiplier = (size = 'medium') => {
  const multipliers = {
    small: 0.9,
    medium: 1.0,
    large: 1.15,
  };
  return multipliers[size] || 1.0;
};

/**
 * Complete theme object
 */
export const theme = {
  colors,
  spacing,
  fontSize,
  borderRadius,
  shadows,
  typography,
  layout,
};

export default theme;
