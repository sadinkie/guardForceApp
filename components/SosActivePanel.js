import React, { useMemo, useEffect, useRef } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../hooks/useTheme';
import AppText from './AppText';
import ResponsiveButton from './ResponsiveButton';
import { spacing, borderRadius, shadows, typography } from '../utils/theme';
import { moderateScale } from '../utils/responsive';

const PANEL_HIDDEN_OFFSET = moderateScale(260);

export default function SosActivePanel({ visible, onStop, isPlaying }) {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const translateY = useRef(new Animated.Value(visible ? 0 : PANEL_HIDDEN_OFFSET)).current;
  const opacity = useRef(new Animated.Value(visible ? 1 : 0)).current;

  // Smoothly slide the panel whenever its visibility changes.
  useEffect(() => {
    Animated.parallel([
      Animated.spring(translateY, {
        toValue: visible ? 0 : PANEL_HIDDEN_OFFSET,
        damping: 22,
        stiffness: 220,
        useNativeDriver: true,
      }),
      Animated.timing(opacity, {
        toValue: visible ? 1 : 0,
        duration: 180,
        useNativeDriver: true,
      }),
    ]).start();
  }, [visible, translateY, opacity]);

  const bottomInset = Math.max(insets.bottom, spacing.lg);

  return (
    <Animated.View
      pointerEvents={visible ? 'auto' : 'none'}
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      style={[
        styles.container,
        {
          paddingBottom: bottomInset,
          transform: [{ translateY }],
          opacity,
        },
      ]}
    >
      <View style={[
        styles.panel,
        {
          backgroundColor: theme.colors.surface,
          borderColor: theme.colors.border,
          shadowColor: theme.colors.shadow,
        },
      ]}
      >
        <View style={styles.headerRow}>
          <View
            style={[styles.iconBadge, { backgroundColor: theme.colors.danger }]}
            accessible={false}
          >
            <AppText variant="heading" style={[styles.iconText, { color: theme.colors.onDanger }]}>
              !
            </AppText>
          </View>

          <View style={styles.titleGroup}>
            <AppText
              variant="screenTitle"
              style={[styles.title, { color: theme.colors.textPrimary }]}
            >
              SOS Activated
            </AppText>
            <AppText
              variant="body"
              style={[styles.subtitle, { color: theme.colors.textSecondary }]}
            >
              {isPlaying ? 'Alarm sounding' : 'Connecting siren'}
            </AppText>
          </View>
        </View>

        <AppText
          variant="body"
          style={[styles.status, { color: theme.colors.textSecondary }]}
        >
          Stay calm. Your emergency contacts are receiving updates.
        </AppText>

        <ResponsiveButton
          title="Stop Siren"
          onPress={onStop}
          variant="danger"
          size="large"
          fullWidth
          accessibilityLabel="Stop SOS siren"
          accessibilityHint="Double tap to silence the alarm"
          style={styles.stopButton}
        />
      </View>
    </Animated.View>
  );
}

const createStyles = (theme) =>
  StyleSheet.create({
    container: {
      position: 'absolute',
      left: 0,
      right: 0,
      bottom: 0,
      paddingHorizontal: spacing.xl,
    },
    panel: {
      borderTopLeftRadius: borderRadius.xxl,
      borderTopRightRadius: borderRadius.xxl,
      borderBottomLeftRadius: 0,
      borderBottomRightRadius: 0,
      paddingHorizontal: spacing.xl,
      paddingTop: spacing.xl,
      paddingBottom: spacing.lg,
      borderWidth: 1,
      ...shadows.large,
    },
    headerRow: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    iconBadge: {
      width: moderateScale(56),
      height: moderateScale(56),
      borderRadius: borderRadius.lg,
      alignItems: 'center',
      justifyContent: 'center',
      marginRight: spacing.md,
    },
    iconText: {
      fontWeight: typography.weights.black,
    },
    titleGroup: {
      flex: 1,
    },
    title: {
      fontWeight: typography.weights.black,
    },
    subtitle: {
      marginTop: spacing.xs,
      fontWeight: typography.weights.semibold,
    },
    status: {
      fontWeight: typography.weights.medium,
      marginTop: spacing.xs,
    },
    stopButton: {
      marginTop: spacing.sm,
    },
  });
