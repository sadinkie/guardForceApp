import React, { useMemo } from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import AppText from './AppText';
import { useTheme } from '../hooks/useTheme';
import { spacing, typography, borderRadius } from '../utils/theme';
import { moderateScale } from '../utils/responsive';

/**
 * AppHeader - Consistent header with optional back button
 */
export default function AppHeader({
  title,
  showBack = false,
  onBack,
  rightContent,
  titleNumberOfLines = 1,
  titleStyle,
}) {
  const { theme } = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);

  const handleBack = () => {
    if (showBack && onBack) {
      onBack();
    }
  };

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.safeArea}>
      <View style={styles.container}>
        <View style={styles.sideWrapper}>
          {showBack && (
            <TouchableOpacity
              onPress={handleBack}
              style={styles.backButton}
              accessibilityRole="button"
              accessibilityLabel="Go back"
              accessibilityHint="Returns to the previous screen"
            >
              <MaterialIcons name="arrow-back" size={moderateScale(28)} color={theme.colors.textPrimary} />
            </TouchableOpacity>
          )}
        </View>

        <AppText
          variant="screenTitle"
          style={[styles.title, titleStyle]}
          numberOfLines={titleNumberOfLines}
          accessibilityRole="header"
        >
          {title}
        </AppText>

        <View style={styles.sideWrapper}>{rightContent}</View>
      </View>
    </SafeAreaView>
  );
}

const createStyles = (theme) =>
  StyleSheet.create({
    safeArea: {
      backgroundColor: theme.colors.background,
    },
    container: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: spacing.xl,
      paddingBottom: spacing.sm,
    },
    sideWrapper: {
      width: moderateScale(64),
      height: moderateScale(48),
      alignItems: 'flex-start',
      justifyContent: 'center',
    },
    backButton: {
      width: moderateScale(48),
      height: moderateScale(48),
      borderRadius: borderRadius.round,
      alignItems: 'center',
      justifyContent: 'center',
    },
    title: {
      color: theme.colors.textPrimary,
      fontWeight: typography.weights.extrabold,
      flex: 1,
      textAlign: 'center',
    },
  });
