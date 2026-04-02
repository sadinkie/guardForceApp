import React, { useMemo } from 'react';
import { View, StyleSheet } from 'react-native';
import { spacing, borderRadius, shadows } from '../utils/theme';
import { useTheme } from '../hooks/useTheme';

/**
 * Card - Responsive card container component
 * 
 * Features:
 * - Consistent card styling
 * - Scalable padding
 * - Shadow/elevation
 * - Flexible content
 * 
 * @param {Object} props
 * @param {ReactNode} props.children - Card content
 * @param {Object} props.style - Additional styles
 * @param {string} props.variant - 'default' | 'outlined' | 'elevated'
 * @param {string} props.padding - 'none' | 'small' | 'medium' | 'large'
 */
export default function Card({
  children,
  style,
  variant = 'default',
  padding = 'medium',
}) {
  const { theme } = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);

  const getVariantStyles = () => {
    switch (variant) {
      case 'outlined':
        return styles.outlined;
      case 'elevated':
        return styles.elevated;
      default:
        return styles.default;
    }
  };

  const getPaddingStyles = () => {
    switch (padding) {
      case 'none':
        return {};
      case 'small':
        return styles.paddingSmall;
      case 'medium':
        return styles.paddingMedium;
      case 'large':
        return styles.paddingLarge;
      default:
        return styles.paddingMedium;
    }
  };

  return (
    <View style={[
      styles.card,
      getVariantStyles(),
      getPaddingStyles(),
      style,
    ]}>
      {children}
    </View>
  );
}

const createStyles = (theme) => StyleSheet.create({
  card: {
    borderRadius: borderRadius.lg,
    backgroundColor: theme.colors.surface,
  },
  
  // Variants
  default: {
    ...shadows.small,
    shadowColor: theme.colors.shadow,
  },
  outlined: {
    borderWidth: 2,
    borderColor: theme.colors.border,
  },
  elevated: {
    ...shadows.large,
    shadowColor: theme.colors.shadow,
  },
  
  // Padding
  paddingSmall: {
    padding: spacing.md,
  },
  paddingMedium: {
    padding: spacing.lg,
  },
  paddingLarge: {
    padding: spacing.xl,
  },
});
