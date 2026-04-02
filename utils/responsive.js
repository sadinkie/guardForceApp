import { Dimensions, PixelRatio } from 'react-native';

// Get window dimensions
const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

// Base dimensions (iPhone 11 Pro as reference)
const BASE_WIDTH = 375;
const BASE_HEIGHT = 812;

/**
 * Responsive width based on screen size
 * @param {number} widthPercent - Percentage of screen width (0-100)
 * @returns {number} Calculated width
 */
export const wp = (widthPercent) => {
  const elemWidth = typeof widthPercent === 'number' ? widthPercent : parseFloat(widthPercent);
  return PixelRatio.roundToNearestPixel((SCREEN_WIDTH * elemWidth) / 100);
};

/**
 * Responsive height based on screen size
 * @param {number} heightPercent - Percentage of screen height (0-100)
 * @returns {number} Calculated height
 */
export const hp = (heightPercent) => {
  const elemHeight = typeof heightPercent === 'number' ? heightPercent : parseFloat(heightPercent);
  return PixelRatio.roundToNearestPixel((SCREEN_HEIGHT * elemHeight) / 100);
};

/**
 * Responsive font size
 * @param {number} size - Font size based on BASE_WIDTH
 * @returns {number} Scaled font size
 */
export const scale = (size) => {
  const ratio = SCREEN_WIDTH / BASE_WIDTH;
  const newSize = size * ratio;
  return Math.round(PixelRatio.roundToNearestPixel(newSize));
};

/**
 * Moderate scale - less aggressive scaling for better readability
 * @param {number} size - Base size
 * @param {number} factor - Scaling factor (default: 0.5)
 * @returns {number} Moderately scaled size
 */
export const moderateScale = (size, factor = 0.5) => {
  return Math.round(size + (scale(size) - size) * factor);
};

/**
 * Vertical scale based on screen height
 * @param {number} size - Size based on BASE_HEIGHT
 * @returns {number} Vertically scaled size
 */
export const verticalScale = (size) => {
  const ratio = SCREEN_HEIGHT / BASE_HEIGHT;
  const newSize = size * ratio;
  return Math.round(PixelRatio.roundToNearestPixel(newSize));
};

/**
 * Device type detection
 */
export const isSmallDevice = SCREEN_WIDTH < 375;
export const isMediumDevice = SCREEN_WIDTH >= 375 && SCREEN_WIDTH < 414;
export const isLargeDevice = SCREEN_WIDTH >= 414;
export const isTablet = SCREEN_WIDTH >= 768;

/**
 * Get responsive dimensions
 */
export const getResponsiveDimensions = () => ({
  width: SCREEN_WIDTH,
  height: SCREEN_HEIGHT,
  isSmall: isSmallDevice,
  isMedium: isMediumDevice,
  isLarge: isLargeDevice,
  isTablet: isTablet,
});
