import React, { useMemo, useState, useEffect, useCallback } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import AppText from '../components/AppText';
import ResponsiveButton from '../components/ResponsiveButton';
import { useTheme } from '../hooks/useTheme';
import { spacing, borderRadius, typography } from '../utils/theme';
import { moderateScale } from '../utils/responsive';
import {
  getOnboardingProgress,
  setOnboardingCompleted,
} from '../utils/onboarding';
import { requestLocationPermission } from '../utils/permissions';

/*
  OnboardingScreen - FIRST-RUN SETUP FOR SAFETY
  
  Guides users through essential setup:
  1. Add at least 2 emergency contacts
  2. Enable location permission
  3. Enable notifications (optional)
  4. Enable Shake to Activate (recommended)
  
  DESIGN:
  - Large checklist items with clear status
  - "Go" buttons navigate to relevant screens
  - "Enable" buttons request permissions
  - Skip button allows deferral
  - Finish button requires minimum setup (contacts + location)
*/

export default function OnboardingScreen({ navigation, onComplete }) {
  const { theme } = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const [progress, setProgress] = useState({
    hasContacts: false,
    contactsCount: 0,
    hasLocation: false,
    hasShake: false,
    canFinish: false,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [isEnablingLocation, setIsEnablingLocation] = useState(false);
  const requiredTotal = 2;
  const requiredDone =
    (progress.hasContacts ? 1 : 0) + (progress.hasLocation ? 1 : 0);
  const progressLabel =
    requiredDone >= requiredTotal
      ? `${requiredTotal} of ${requiredTotal} completed`
      : `Step ${requiredDone + 1} of ${requiredTotal}`;

  // Load progress on mount and when screen gains focus
  useEffect(() => {
    loadProgress();
  }, []);

  useEffect(() => {
    const unsubscribe = navigation?.addListener('focus', () => {
      loadProgress();
    });
    return unsubscribe;
  }, [navigation]);

  const loadProgress = async () => {
    setIsLoading(true);
    try {
      const data = await getOnboardingProgress();
      setProgress(data);
    } catch (error) {
      console.error('Error loading onboarding progress:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleEnableLocation = async () => {
    setIsEnablingLocation(true);
    try {
      const granted = await requestLocationPermission();
      if (granted) {
        await loadProgress(); // Refresh status
      }
    } catch (error) {
      console.error('Error enabling location:', error);
    } finally {
      setIsEnablingLocation(false);
    }
  };

  const handleGoToContacts = () => {
  navigation?.navigate('Main', { screen: 'Contacts', params: { returnToOnboarding: true } });
};

const handleGoToSettings = () => {
  navigation?.navigate('Main', { screen: 'Settings' });
};


  const handleSkip = () => {
  Alert.alert(
    'Skip Setup?',
    'You can complete setup later from Settings. Emergency features work best when fully configured.',
    [
      { text: 'Continue Setup', style: 'cancel' },
      {
        text: 'Skip for Now',
        onPress: async () => {
          await setOnboardingCompleted();
          onComplete?.();
          navigation?.reset({
            index: 0,
            routes: [{ name: 'Main' }],
          });
        },
      },
    ]
  );
};


  const handleFinish = async () => {
    if (!progress.canFinish) {
      Alert.alert(
        'Setup Incomplete',
        'Please add at least 2 emergency contacts and enable location access before finishing.',
        [{ text: 'OK' }]
      );
      return;
    }

    await setOnboardingCompleted();
    onComplete?.();
    navigation?.reset({
      index: 0,
      routes: [{ name: 'Main' }],
    });
  };

  if (isLoading) {
    return (
      <SafeAreaView style={[styles.container, styles.centerContent]}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <MaterialIcons
            name="verified-user"
            size={moderateScale(64)}
            color={theme.colors.secondary}
            style={styles.headerIcon}
          />
          <AppText variant="display" style={styles.title}>
            Welcome to{'\n'}CE Guard Force
          </AppText>
          <AppText variant="body" style={styles.subtitle}>
            Let's set up your safety.
          </AppText>
        </View>

        {/* Checklist */}
        <View style={styles.checklist}>
          <AppText variant="body" style={styles.progressTextTop}>
            {progressLabel}
          </AppText>
          <AppText variant="heading" style={styles.checklistTitle}>
            Quick Setup
          </AppText>

          {/* Item 1: Emergency Contacts */}
          <ChecklistItem
            icon="contacts"
            title="Add Contacts"
            description={
              progress.hasContacts
                ? 'Contacts added ✓'
                : 'Add 2 contacts'
            }
            isComplete={progress.hasContacts}
            theme={theme}
            actionLabel="Add contacts"
            onAction={handleGoToContacts}
          />

          {/* Item 2: Location Permission */}
          <ChecklistItem
            icon="location-on"
            title="Enable Location"
            description={
              progress.hasLocation
                ? 'Location enabled ✓'
                : 'Turn on location'
            }
            isComplete={progress.hasLocation}
            theme={theme}
            actionLabel="Enable"
            onAction={handleEnableLocation}
            isLoading={isEnablingLocation}
          />

          {/* Item 3: Notifications (optional) */}
          <ChecklistItem
            icon="notifications"
            title="Notifications"
            description="Receive alerts"
            isComplete={false}
            theme={theme}
          />

          {/* Item 4: Shake to Activate */}
          <ChecklistItem
            icon="vibration"
            title="Shake for SOS"
            description={
              progress.hasShake
                ? 'Shake for SOS ✓'
                : 'Shake phone for SOS'
            }
            isComplete={progress.hasShake}
            theme={theme}
            actionLabel="Set up"
            onAction={handleGoToSettings}
          />
        </View>

        {/* Progress Summary */}
        <View style={styles.progressSummary}>
          <AppText variant="body" style={styles.progressText}>
            {progress.canFinish
              ? 'Minimum setup complete.'
              : 'Finish the 2 steps above.'}
          </AppText>
        </View>

        {/* Action Buttons */}
        <View style={styles.actions}>
          <ResponsiveButton
            title="Skip for Now"
            onPress={handleSkip}
            variant="secondary"
            size="large"
            fullWidth
            style={styles.skipButton}
          />

          <ResponsiveButton
            title={progress.canFinish ? 'Finish Setup' : 'Finish (Incomplete)'}
            onPress={handleFinish}
            variant="primary"
            size="large"
            fullWidth
            disabled={!progress.canFinish}
            style={styles.finishButton}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

/* Checklist Item Component */
function ChecklistItem({
  icon,
  title,
  description,
  isComplete,
  theme,
  actionLabel,
  onAction,
  isLoading,
}) {
  const styles = useMemo(() => createChecklistItemStyles(theme), [theme]);
  const shouldShowAction = Boolean(onAction) && !isComplete;
  const isActionable = Boolean(onAction) && !isComplete && !isLoading;

  return (
    <TouchableOpacity
      style={styles.item}
      onPress={isActionable ? onAction : undefined}
      disabled={!isActionable}
      activeOpacity={0.85}
      accessibilityRole={isActionable ? 'button' : 'text'}
      accessibilityLabel={title}
    >
      {/* Icon + Status */}
      <View style={styles.iconContainer}>
        <View
          style={[
            styles.iconCircle,
            isComplete && styles.iconCircleComplete,
          ]}
        >
          <MaterialIcons
            name={isComplete ? 'check-circle' : icon}
            size={moderateScale(32)}
            color={isComplete ? theme.colors.secondary : theme.colors.textMuted}
          />
        </View>
      </View>

      {/* Content */}
      <View style={styles.content}>
        <View style={styles.titleRow}>
          <AppText variant="heading" style={styles.itemTitle}>
            {title}
          </AppText>
        </View>
        <AppText variant="body" style={styles.itemDescription}>
          {description}
        </AppText>

        {/* Action Button */}
        {shouldShowAction && (
          <TouchableOpacity
            style={[
              styles.actionButton,
              isComplete && styles.actionButtonComplete,
            ]}
            onPress={onAction}
            disabled={isLoading || isComplete}
            accessibilityRole="button"
            accessibilityLabel={actionLabel}
          >
            {isLoading ? (
              <ActivityIndicator size="small" color={theme.colors.onPrimary} />
            ) : (
              <AppText
                variant="body"
                style={[
                  styles.actionButtonText,
                  isComplete && styles.actionButtonTextComplete,
                ]}
              >
                {actionLabel}
              </AppText>
            )}
          </TouchableOpacity>
        )}
      </View>
    </TouchableOpacity>
  );
}

const createStyles = (theme) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.colors.background,
    },
    centerContent: {
      justifyContent: 'center',
      alignItems: 'center',
    },
    scrollContent: {
      paddingHorizontal: spacing.xl,
      paddingBottom: spacing.xxxl,
    },
    header: {
      alignItems: 'center',
      paddingTop: spacing.xl,
      paddingBottom: spacing.xl,
    },
    headerIcon: {
      marginBottom: spacing.md,
    },
    title: {
      color: theme.colors.textPrimary,
      fontWeight: typography.weights.extrabold,
      textAlign: 'center',
      marginBottom: spacing.md,
    },
    subtitle: {
      color: theme.colors.textSecondary,
      textAlign: 'center',
      lineHeight: moderateScale(24),
      fontWeight: typography.weights.medium,
    },
    checklist: {
      marginBottom: spacing.xxl,
    },
    progressTextTop: {
      color: theme.colors.textMuted,
      textAlign: 'center',
      fontWeight: typography.weights.semibold,
      marginBottom: spacing.sm,
    },
    checklistTitle: {
      color: theme.colors.textPrimary,
      fontWeight: typography.weights.bold,
      marginBottom: spacing.xl,
      textAlign: 'center',
    },
    progressSummary: {
      backgroundColor: theme.colors.surface,
      borderRadius: borderRadius.lg,
      padding: spacing.lg,
      marginBottom: spacing.xl,
      borderWidth: 1,
      borderColor: theme.colors.border,
    },
    progressText: {
      color: theme.colors.textSecondary,
      textAlign: 'center',
      fontWeight: typography.weights.semibold,
    },
    actions: {
      gap: spacing.md,
    },
    skipButton: {
      marginBottom: spacing.sm,
    },
    finishButton: {},
  });

const createChecklistItemStyles = (theme) =>
  StyleSheet.create({
    item: {
      flexDirection: 'row',
      backgroundColor: theme.colors.surface,
      borderRadius: borderRadius.lg,
      padding: spacing.lg,
      marginBottom: spacing.lg,
      borderWidth: 1,
      borderColor: theme.colors.border,
      minHeight: moderateScale(88),
    },
    iconContainer: {
      marginRight: spacing.md,
      justifyContent: 'flex-start',
      paddingTop: spacing.xs,
    },
    iconCircle: {
      width: moderateScale(48),
      height: moderateScale(48),
      borderRadius: borderRadius.round,
      backgroundColor: theme.colors.inputBackground,
      justifyContent: 'center',
      alignItems: 'center',
    },
    iconCircleComplete: {
      backgroundColor: theme.colors.secondary + '20',
    },
    content: {
      flex: 1,
    },
    titleRow: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: spacing.xs,
    },
    itemTitle: {
      color: theme.colors.textPrimary,
      fontWeight: typography.weights.bold,
      flex: 1,
    },
    itemDescription: {
      color: theme.colors.textSecondary,
      lineHeight: moderateScale(22),
      fontWeight: typography.weights.medium,
      marginBottom: spacing.sm,
    },
    actionButton: {
      backgroundColor: theme.colors.primary,
      borderRadius: borderRadius.md,
      paddingVertical: spacing.sm,
      paddingHorizontal: spacing.lg,
      alignSelf: 'flex-start',
      minWidth: moderateScale(100),
      alignItems: 'center',
    },
    actionButtonComplete: {
      backgroundColor: theme.colors.inputBackground,
    },
    actionButtonText: {
      color: theme.colors.onPrimary,
      fontWeight: typography.weights.bold,
    },
    actionButtonTextComplete: {
      color: theme.colors.textMuted,
    },
  });
