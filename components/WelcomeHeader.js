import React, { useMemo } from 'react';
import { View, StyleSheet } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import AppText from './AppText';
import { useTheme } from '../hooks/useTheme';
import { useTextSize } from '../hooks/useTextSize';
import { spacing, borderRadius, typography } from '../utils/theme';
import { moderateScale } from '../utils/responsive';

/*
  WelcomeHeader Component
  
  Premium welcome section with:
  - Card-style container with gradient background
  - Hierarchical typography (greeting, name, subtext)
  - Icon illustration
  - Soft shadows and rounded corners
  - Fully responsive & theme-aware
  - Respects text size preferences
*/

export const WelcomeHeader = ({ name = '', greeting = 'Welcome back,' }) => {
  const { theme } = useTheme();
  const { textSizeKey } = useTextSize();
  const styles = useMemo(() => createStyles(theme, textSizeKey), [theme, textSizeKey]);

  return (
    <View style={styles.container}>
      {/* Premium card with themed background */}
      <View style={styles.card}>
        {/* Decorative circles (subtle background elements) */}
        <View style={[styles.decorativeCircle, styles.circleLarge]} />
        <View style={[styles.decorativeCircle, styles.circleSmall]} />

        {/* Content: Left side (text) */}
        <View style={styles.contentWrapper}>
          <View style={styles.textContent}>
            {/* Greeting line */}
            <AppText
              variant="body"
              style={styles.greetingText}
              accessibilityLabel={greeting}
            >
              {greeting}
            </AppText>

            {/* Name line - strong emphasis */}
            {name ? (
              <AppText
                variant="screenTitle"
                style={styles.nameText}
                accessibilityLabel={`Name: ${name}`}
              >
                {name}
              </AppText>
            ) : null}

            {/* Supportive subtext */}
            <AppText
              variant="body"
              style={styles.subtextLine}
              accessibilityLabel="Stay alert and safe"
            >
              Stay alert. Stay safe.
            </AppText>
          </View>
        </View>

        {/* Right side: Icon illustration */}
        <View style={styles.iconContainer}>
          <View style={styles.iconBackground}>
            <MaterialIcons
              name="shield"
              size={moderateScale(48)}
              color={theme.colors.secondary}
            />
          </View>
        </View>
      </View>
    </View>
  );
};

const createStyles = (theme, textSizeKey) => {
  // Adjust spacing based on text size preference
  const getTextSizeMultiplier = () => {
    switch (textSizeKey) {
      case 'small':
        return 0.85;
      case 'large':
        return 1.15;
      case 'xlarge':
        return 1.3;
      case 'medium':
      default:
        return 1;
    }
  };

  const multiplier = getTextSizeMultiplier();

  return StyleSheet.create({
    container: {
      paddingHorizontal: spacing.md,
      marginTop: spacing.sm,
      marginBottom: spacing.xl,
    },
    card: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      borderRadius: borderRadius.lg,
      overflow: 'hidden',
      paddingVertical: spacing.lg * multiplier,
      paddingHorizontal: spacing.lg,
      minHeight: moderateScale(120 * multiplier),
      backgroundColor: theme.colors.surface,
      borderWidth: 1,
      borderColor: theme.colors.primary + '20', // Subtle primary color border

      // Shadow/Elevation
      elevation: 6,
      shadowColor: theme.colors.shadow,
      shadowOffset: { width: 0, height: 3 },
      shadowOpacity: 0.18,
      shadowRadius: 4.65,
    },
    decorativeCircle: {
      position: 'absolute',
      backgroundColor: theme.colors.secondary,
      opacity: 0.08,
      borderRadius: 999,
    },
    circleLarge: {
      width: moderateScale(180),
      height: moderateScale(180),
      top: -moderateScale(60),
      right: -moderateScale(40),
    },
    circleSmall: {
      width: moderateScale(90),
      height: moderateScale(90),
      bottom: -moderateScale(30),
      left: -moderateScale(20),
    },
    contentWrapper: {
      flex: 1,
      justifyContent: 'center',
      zIndex: 2,
    },
    textContent: {
      gap: spacing.xs,
    },
    greetingText: {
      color: theme.colors.textMuted,
      fontWeight: typography.weights.medium,
      fontSize: moderateScale(14 * multiplier),
      letterSpacing: 0.3,
    },
    nameText: {
      color: theme.colors.textPrimary,
      fontWeight: typography.weights.extrabold,
      fontSize: moderateScale(28 * multiplier),
      lineHeight: moderateScale(36 * multiplier),
    },
    subtextLine: {
      color: theme.colors.textSecondary,
      fontWeight: typography.weights.semibold,
      fontSize: moderateScale(14 * multiplier),
      marginTop: spacing.xs,
    },
    iconContainer: {
      justifyContent: 'center',
      alignItems: 'center',
      marginLeft: spacing.md,
      zIndex: 2,
    },
    iconBackground: {
      width: moderateScale(80),
      height: moderateScale(80),
      borderRadius: borderRadius.round,
      backgroundColor: theme.colors.primary + '25', // Primary with 15% opacity
      justifyContent: 'center',
      alignItems: 'center',
    },
  });
};
