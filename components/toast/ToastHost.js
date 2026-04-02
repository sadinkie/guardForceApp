import React, { useContext, useMemo } from 'react';
import { View, StyleSheet } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { ToastContext } from './ToastProvider';
import { useTheme } from '../../hooks/useTheme';
import AppText from '../AppText';
import { borderRadius, layout, shadows, spacing, typography } from '../../utils/theme';
import { moderateScale } from '../../utils/responsive';

const ICON_MAP = {
  success: 'check-circle',
  error: 'error',
  warning: 'warning',
  info: 'info',
};

export default function ToastHost() {
  const { theme, isDark } = useTheme();
  const toastContext = useContext(ToastContext);
  const toasts = toastContext?.toasts || [];
  const styles = useMemo(() => createStyles(theme, isDark), [theme, isDark]);

  if (!toasts.length) {
    return null;
  }

  return (
    <View pointerEvents="box-none" style={styles.container}>
      {toasts.map((toast) => {
        const accentColor = theme.colors.semantic?.[toast.type] || theme.colors.primary;
        const iconName = ICON_MAP[toast.type] || ICON_MAP.info;
        const iconColor = toast.type === 'warning' ? theme.colors.onSecondary : theme.colors.onPrimary;

        return (
          <View
            key={toast.id}
            pointerEvents="none"
            style={[
              styles.toast,
              { backgroundColor: styles.toastBackground.backgroundColor, borderColor: accentColor },
            ]}
          >
            <View style={[styles.iconWrap, { backgroundColor: accentColor }]}>
              <MaterialIcons name={iconName} size={moderateScale(24)} color={iconColor} />
            </View>
            <View style={styles.textWrap}>
              <AppText variant="heading" style={[styles.title, { color: theme.colors.textPrimary }]}>
                {toast.title}
              </AppText>
              {toast.message ? (
                <AppText variant="body" style={[styles.message, { color: theme.colors.textSecondary }]}>
                  {toast.message}
                </AppText>
              ) : null}
            </View>
          </View>
        );
      })}
    </View>
  );
}

const createStyles = (theme, isDark) =>
  StyleSheet.create({
    container: {
      position: 'absolute',
      left: spacing.xl,
      right: spacing.xl,
      bottom: layout.tabBarHeight + spacing.lg,
      gap: spacing.sm,
    },
    toast: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: spacing.lg,
      paddingVertical: spacing.md,
      borderRadius: borderRadius.lg,
      borderWidth: 1,
      ...shadows.medium,
    },
    toastBackground: {
      backgroundColor: isDark ? theme.colors.surface : theme.colors.background,
    },
    iconWrap: {
      width: moderateScale(40),
      height: moderateScale(40),
      borderRadius: borderRadius.md,
      alignItems: 'center',
      justifyContent: 'center',
      marginRight: spacing.md,
    },
    textWrap: {
      flex: 1,
    },
    title: {
      fontWeight: typography.weights.black,
    },
    message: {
      marginTop: spacing.xs,
      fontWeight: typography.weights.medium,
    },
  });
