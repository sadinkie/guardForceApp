import React, { useMemo } from 'react';
import { TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';
import { spacing, borderRadius, shadows, typography, layout } from '../utils/theme';
import { useTheme } from '../hooks/useTheme';
import { useTextSize } from '../hooks/useTextSize';
import AppText from './AppText';

/**
 * ResponsiveButton - Fully responsive button component
 * 
 * Features:
 * - Minimum touch target (48dp)
 * - Scalable text
 * - Multiple variants
 * - Loading state
 * - Accessibility support
 * 
 * @param {Object} props
 * @param {string} props.title - Button text
 * @param {Function} props.onPress - Press handler
 * @param {string} props.variant - 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger'
 * @param {string} props.size - 'small' | 'medium' | 'large'
 * @param {boolean} props.fullWidth - Stretch to full width
 * @param {boolean} props.disabled - Disabled state
 * @param {boolean} props.loading - Show loading indicator
 * @param {Object} props.style - Additional styles
 * @param {Object} props.textStyle - Additional text styles
 * @param {string} props.accessibilityLabel - Accessibility label
 * @param {string} props.accessibilityHint - Accessibility hint
 */
export default function ResponsiveButton({
  title,
  onPress,
  variant = 'primary',
  size = 'medium',
  fullWidth = false,
  disabled = false,
  loading = false,
  style,
  textStyle,
  icon,
  accessibilityLabel,
  accessibilityHint,
}) {
  const { theme } = useTheme();
  const { typography: textStyles } = useTextSize();
  const styles = useMemo(() => createStyles(theme), [theme]);

  const getVariantStyles = () => {
    switch (variant) {
      case 'primary':
        return {
          button: styles.primaryButton,
          text: styles.primaryText,
        };
      case 'secondary':
        return {
          button: styles.secondaryButton,
          text: styles.secondaryText,
        };
      case 'outline':
        return {
          button: styles.outlineButton,
          text: styles.outlineText,
        };
      case 'ghost':
        return {
          button: styles.ghostButton,
          text: styles.ghostText,
        };
      case 'danger':
        return {
          button: styles.dangerButton,
          text: styles.dangerText,
        };
      default:
        return {
          button: styles.primaryButton,
          text: styles.primaryText,
        };
    }
  };

  const getSizeStyles = () => {
    switch (size) {
      case 'small':
        return {
          button: styles.smallButton,
          scale: 0.9,
        };
      case 'medium':
        return {
          button: styles.mediumButton,
          scale: 1,
        };
      case 'large':
        return {
          button: styles.largeButton,
          scale: 1.1,
        };
      default:
        return {
          button: styles.mediumButton,
          scale: 1,
        };
    }
  };

  const variantStyles = getVariantStyles();
  const sizeStyles = getSizeStyles();
  const resolvedTextSize = Math.round(textStyles.button * sizeStyles.scale);

  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled || loading}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel || title}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: disabled || loading }}
      style={[
        styles.button,
        variantStyles.button,
        sizeStyles.button,
        fullWidth && styles.fullWidth,
        (disabled || loading) && styles.disabled,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator 
          color={variant === 'outline' || variant === 'ghost' ? theme.colors.primary : theme.colors.onPrimary} 
        />
      ) : (
        <>
          {icon && icon}
          <AppText
            variant="button"
            style={[
              styles.text,
              variantStyles.text,
              { fontSize: resolvedTextSize },
              textStyle,
            ]}
            allowFontScaling
          >
            {title}
          </AppText>
        </>
      )}
    </TouchableOpacity>
  );
}

const createStyles = (theme) => StyleSheet.create({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: borderRadius.md,
    minHeight: layout.recommendedTouchTarget,
    paddingHorizontal: spacing.lg,
    gap: spacing.sm,
  },
  text: {
    fontWeight: typography.weights.bold,
    textAlign: 'center',
  },
  
  // Variants
  primaryButton: {
    backgroundColor: theme.colors.primary,
    ...shadows.colored(theme.colors.primary),
  },
  primaryText: {
    color: theme.colors.onPrimary,
  },
  
  secondaryButton: {
    backgroundColor: theme.colors.secondary,
    ...shadows.colored(theme.colors.secondary),
  },
  secondaryText: {
    color: theme.colors.onSecondary,
  },
  
  outlineButton: {
    backgroundColor: 'transparent',
    borderWidth: 2,
    borderColor: theme.colors.primary,
  },
  outlineText: {
    color: theme.colors.primary,
  },
  
  ghostButton: {
    backgroundColor: 'transparent',
  },
  ghostText: {
    color: theme.colors.textPrimary,
  },
  
  dangerButton: {
    backgroundColor: theme.colors.danger,
    ...shadows.colored(theme.colors.danger),
  },
  dangerText: {
    color: theme.colors.onDanger,
  },
  
  // Sizes
  smallButton: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.base,
  },
  mediumButton: {
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
  },
  
  largeButton: {
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.xxl,
  },
  
  // States
  fullWidth: {
    width: '100%',
  },
  disabled: {
    opacity: 0.5,
  },
});
