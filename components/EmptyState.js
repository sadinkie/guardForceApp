import React, { useMemo } from 'react';
import { View, StyleSheet } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useTheme } from '../hooks/useTheme';
import AppText from './AppText';
import ResponsiveButton from './ResponsiveButton';
import { spacing, typography } from '../utils/theme';
import { moderateScale } from '../utils/responsive';

export default function EmptyState({ icon, title, message, actionLabel, onAction }) {
  const { theme } = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const shouldShowAction = Boolean(actionLabel && onAction);

  return (
    <View style={styles.container}>
      <MaterialIcons
        name={icon}
        size={moderateScale(72)}
        color={theme.colors.textMuted}
        accessibilityElementsHidden
        importantForAccessibility="no"
      />
      <AppText variant="screenTitle" style={styles.title}>
        {title}
      </AppText>
      <AppText variant="body" style={styles.message}>
        {message}
      </AppText>
      {shouldShowAction ? (
        <ResponsiveButton
          title={actionLabel}
          onPress={onAction}
          variant="primary"
          size="large"
          style={styles.actionButton}
          accessibilityLabel={actionLabel}
        />
      ) : null}
    </View>
  );
}

const createStyles = (theme) =>
  StyleSheet.create({
    container: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: spacing.xl,
      paddingVertical: spacing.xxl,
      backgroundColor: theme.colors.background,
      gap: spacing.md,
    },
    title: {
      color: theme.colors.textPrimary,
      fontWeight: typography.weights.black,
      textAlign: 'center',
    },
    message: {
      color: theme.colors.textSecondary,
      textAlign: 'center',
    },
    actionButton: {
      marginTop: spacing.sm,
      alignSelf: 'stretch',
    },
  });
