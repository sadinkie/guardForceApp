import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, StyleSheet, TouchableOpacity } from 'react-native';
import AppText from './AppText';
import { useTheme } from '../hooks/useTheme';
import { spacing, borderRadius, typography } from '../utils/theme';

const hexToRgba = (hex, alpha = 1) => {
  if (!hex) {
    return `rgba(0, 0, 0, ${alpha})`;
  }
  let normalized = hex.replace('#', '');
  if (normalized.length === 3) {
    normalized = normalized
      .split('')
      .map((char) => char + char)
      .join('');
  }
  const bigint = parseInt(normalized, 16);
  const r = (bigint >> 16) & 255;
  const g = (bigint >> 8) & 255;
  const b = bigint & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
};

const useToneStyles = (tone, theme) => {
  return useMemo(() => {
    switch (tone) {
      case 'danger':
        return {
          container: {
            backgroundColor: hexToRgba(theme.colors.danger, 0.2),
            borderColor: hexToRgba(theme.colors.danger, 0.5),
          },
          text: theme.colors.textPrimary,
          subtext: theme.colors.textSecondary,
          buttonBackground: hexToRgba(theme.colors.danger, 0.2),
          buttonText: theme.colors.danger,
        };
      case 'info':
        return {
          container: {
            backgroundColor: hexToRgba(theme.colors.secondary, 0.2),
            borderColor: hexToRgba(theme.colors.secondary, 0.6),
          },
          text: theme.colors.textPrimary,
          subtext: theme.colors.textSecondary,
          buttonBackground: hexToRgba(theme.colors.secondary, 0.25),
          buttonText: theme.colors.textPrimary,
        };
      default:
        return {
          container: {
            backgroundColor: hexToRgba(theme.colors.primaryLight, 0.2),
            borderColor: hexToRgba(theme.colors.primaryLight, 0.5),
          },
          text: theme.colors.textPrimary,
          subtext: theme.colors.textSecondary,
          buttonBackground: hexToRgba(theme.colors.primaryLight, 0.3),
          buttonText: theme.colors.textPrimary,
        };
    }
  }, [tone, theme.colors]);
};

export default function StatusBanner({ title, message, actionLabel, onAction, tone = 'warning' }) {
  const { theme } = useTheme();
  const toneStyles = useToneStyles(tone, theme);
  const translateY = useRef(new Animated.Value(-20)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(translateY, {
        toValue: 0,
        damping: 18,
        stiffness: 180,
        useNativeDriver: true,
      }),
      Animated.timing(opacity, {
        toValue: 1,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start();
  }, [translateY, opacity]);

  return (
    <Animated.View
      style={[
        styles.banner,
        toneStyles.container,
        { transform: [{ translateY }], opacity },
      ]}
      accessibilityRole="alert"
    >
      <Animated.View style={styles.textContainer}>
        <AppText variant="heading" style={[styles.title, { color: toneStyles.text }]}>
          {title}
        </AppText>
        {message ? (
          <AppText variant="body" style={[styles.message, { color: toneStyles.subtext }]}>
            {message}
          </AppText>
        ) : null}
      </Animated.View>

      {actionLabel && onAction ? (
        <TouchableOpacity
          onPress={onAction}
          style={[styles.actionButton, { backgroundColor: toneStyles.buttonBackground }]}
          accessibilityRole="button"
          accessibilityLabel={actionLabel}
        >
          <AppText variant="button" style={[styles.actionText, { color: toneStyles.buttonText }]}>
            {actionLabel}
          </AppText>
        </TouchableOpacity>
      ) : null}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    marginBottom: spacing.sm,
  },
  textContainer: {
    flex: 1,
    marginRight: spacing.md,
  },
  title: {
    fontWeight: typography.weights.bold,
  },
  message: {
    marginTop: spacing.xs,
    fontWeight: typography.weights.medium,
  },
  actionButton: {
    borderRadius: borderRadius.md,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.md,
  },
  actionText: {
    fontWeight: typography.weights.bold,
  },
});
