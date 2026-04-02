import React, { useMemo, useEffect, useState, useCallback } from 'react';
import { View, StyleSheet, Switch, SectionList, TouchableOpacity, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useNavigation } from '@react-navigation/native';
import ScreenContainer from '../components/ScreenContainer';
import { spacing, borderRadius, typography, layout } from '../utils/theme';
import { moderateScale } from '../utils/responsive';
import { useTheme } from '../hooks/useTheme';
import { useTextSize } from '../hooks/useTextSize';
import { useShakeContext } from '../features/shake/ShakeProvider';
import { resetOnboarding } from '../utils/onboarding';
import AppText from '../components/AppText';
import StatusBannerHost from '../components/StatusBannerHost';
import { useAuth } from '../auth/AuthProvider';
import * as Location from 'expo-location';
import * as Notifications from 'expo-notifications';

/*
  SettingsScreen - MINIMAL SETTINGS FOR ELDERLY USERS
  
  DESIGN PRIORITIES:
  - Dark background for consistency
  - Large switches (60+ dp touch targets)
  - Big labels (20-24pt)
  - Only essential settings — no overwhelming options
  - High contrast labels for readability
*/

export default function SettingsScreen() {
  const { theme, isDark, toggleTheme } = useTheme();
  const { textSizeKey, setTextSize } = useTextSize();
  const { isEnabled: shakeEnabled, setShakeEnabled, isLoading: shakeLoading } = useShakeContext();
  const { signOut, user } = useAuth();
  const navigation = useNavigation();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const [vibrationEnabled, setVibrationEnabled] = useState(true);
  const [batterySaverEnabled, setBatterySaverEnabled] = useState(false);
  const [permissionSummary, setPermissionSummary] = useState({
    location: null,
    notifications: null,
  });

  const handleTextSizeChange = useCallback((size) => {
    setTextSize(size);
  }, [setTextSize]);

  const handleShakeToggle = useCallback(async (newValue) => {
    await setShakeEnabled(newValue);
  }, [setShakeEnabled]);

  const handleVibrationToggle = useCallback(async (newValue) => {
    setVibrationEnabled(newValue);
    if (newValue) {
      try {
        await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
      } catch (error) {
        console.warn('Vibration test unavailable:', error);
      }
    }
  }, []);

  const handleBatterySaverToggle = useCallback((newValue) => {
    setBatterySaverEnabled(newValue);
    console.log('[Settings] Battery Saver toggle (stub):', newValue ? 'ON' : 'OFF');
  }, []);

  const loadPermissionSummary = useCallback(async () => {
    try {
      const [locationStatus, notificationStatus] = await Promise.all([
        Location.getForegroundPermissionsAsync().catch(() => null),
        Notifications.getPermissionsAsync().catch(() => null),
      ]);

      setPermissionSummary({
        location: locationStatus ? locationStatus.status === 'granted' : null,
        notifications: notificationStatus ? notificationStatus.granted === true : null,
      });
    } catch (error) {
      console.error('Error loading permission summary:', error);
    }
  }, []);

  useEffect(() => {
    loadPermissionSummary();
  }, [loadPermissionSummary]);

  const handleReviewOnboarding = useCallback(() => {
    Alert.alert(
      'Review Setup',
      'This will take you through the setup checklist again. You can update your emergency contacts, permissions, and preferences.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Review Setup',
          onPress: async () => {
            await resetOnboarding();
            // App will automatically navigate to onboarding after reset
            Alert.alert(
              'Setup Reset',
              'Please restart the app to review the setup checklist.',
              [{ text: 'OK' }]
            );
          },
        },
      ]
    );
  }, []);

  const handleOpenActivity = useCallback(() => {
    navigation.navigate('Activity');
  }, [navigation]);

  const handleSignOut = useCallback(() => {
    Alert.alert(
      'Log Out',
      'Are you sure you want to log out?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Log Out',
          style: 'destructive',
          onPress: async () => {
            await signOut();
          },
        },
      ]
    );
  }, [signOut]);

  const sectionData = useMemo(() => {
    const safetyItems = [
      {
        key: 'shake',
        type: 'toggle',
        label: 'Shake to Activate',
        subtitle: 'Trigger emergency SOS by shaking',
        value: shakeEnabled,
        onToggle: handleShakeToggle,
        disabled: shakeLoading,
      },
      {
        key: 'vibration',
        type: 'toggle',
        label: 'Vibration',
        subtitle: 'Haptic feedback for alerts',
        value: vibrationEnabled,
        onToggle: handleVibrationToggle,
      },
      {
        key: 'batterySaver',
        type: 'toggle',
        label: 'Battery Saver',
        subtitle: 'Reduce background activity (stub)',
        value: batterySaverEnabled,
        onToggle: handleBatterySaverToggle,
      },
    ];

    if (permissionSummary.location !== null) {
      safetyItems.push({
        key: 'location',
        type: 'value',
        label: 'Location',
        value: permissionSummary.location ? 'On' : 'Off',
      });
    }

    if (permissionSummary.notifications !== null) {
      safetyItems.push({
        key: 'notifications',
        type: 'value',
        label: 'Notifications',
        value: permissionSummary.notifications ? 'On' : 'Off',
      });
    }

    safetyItems.push(
      {
        key: 'reviewSetup',
        type: 'action',
        label: 'Review Setup',
        onPress: handleReviewOnboarding,
      },
      {
        key: 'activityLog',
        type: 'action',
        label: 'Activity Log',
        onPress: handleOpenActivity,
      }
    );

    return [
      {
        key: 'appearance',
        title: 'Appearance',
        icon: 'color-palette-outline',
        data: [
          {
            key: 'darkMode',
            type: 'toggle',
            label: 'Dark Mode',
            value: isDark,
            onToggle: toggleTheme,
          },
          {
            key: 'textSize',
            type: 'textSize',
            label: 'Text Size',
          },
        ],
      },
      {
        key: 'safety',
        title: 'Safety',
        icon: 'shield-checkmark-outline',
        data: safetyItems,
      },
      {
        key: 'account',
        title: 'Account',
        icon: 'person-circle-outline',
        data: [
          {
            key: 'email',
            type: 'value',
            label: 'Email',
            value: user?.email || 'Not signed in',
          },
          {
            key: 'logout',
            type: 'logout',
            label: 'Log out',
            onPress: handleSignOut,
          },
        ],
      },
      {
        key: 'about',
        title: 'About',
        icon: 'information-circle-outline',
        data: [
          {
            key: 'app',
            type: 'value',
            label: 'App',
            value: 'CE Guard Force',
          },
          {
            key: 'version',
            type: 'value',
            label: 'Version',
            value: '1.0',
          },
        ],
      },
    ];
  }, [
    isDark,
    toggleTheme,
    shakeEnabled,
    shakeLoading,
    vibrationEnabled,
    batterySaverEnabled,
    permissionSummary,
    user,
    handleShakeToggle,
    handleVibrationToggle,
    handleBatterySaverToggle,
    handleReviewOnboarding,
    handleOpenActivity,
    handleSignOut,
  ]);

  const renderSectionHeader = ({ section }) => (
    <View style={styles.sectionHeader}>
      <Ionicons
        name={section.icon}
        size={moderateScale(18)}
        color={theme.colors.secondary}
        style={styles.sectionIcon}
      />
      <AppText variant="subheading" style={styles.sectionTitle}>
        {section.title}
      </AppText>
    </View>
  );

  const renderItem = ({ item, index, section }) => {
    const isFirst = index === 0;
    const isLast = index === section.data.length - 1;
    const rowCardStyle = [
      isFirst && styles.firstItem,
      isLast && styles.lastItem,
      !isLast && styles.rowDivider,
    ];

    if (item.type === 'toggle') {
      return (
        <View style={[styles.rowItem, rowCardStyle]}>
          <TouchableOpacity
            style={styles.rowPressArea}
            onPress={() => item.onToggle(!item.value)}
            accessibilityRole="switch"
            accessibilityLabel={item.label}
            accessibilityState={{ checked: !!item.value, disabled: !!item.disabled }}
            disabled={item.disabled}
            activeOpacity={0.7}
          >
            <View style={styles.rowTextWrap}>
              <AppText variant="heading" style={styles.label}>{item.label}</AppText>
              {item.subtitle ? (
                <AppText variant="body" style={styles.subtitle}>{item.subtitle}</AppText>
              ) : null}
            </View>
          </TouchableOpacity>
          <Switch
            value={item.value}
            onValueChange={item.onToggle}
            disabled={item.disabled}
            accessibilityLabel={item.label}
            trackColor={{ false: theme.colors.border, true: theme.colors.secondary }}
            thumbColor={item.value ? theme.colors.onSecondary : theme.colors.textMuted}
            style={styles.switchControl}
          />
        </View>
      );
    }

    if (item.type === 'textSize') {
      return (
        <View style={[styles.rowItemColumn, rowCardStyle]}>
          <AppText variant="heading" style={styles.label}>Text Size</AppText>
          <View style={styles.sizeOptions}>
            <TouchableOpacity
              style={[styles.sizeBtn, textSizeKey === 'small' && styles.sizeSelected]}
              onPress={() => handleTextSizeChange('small')}
              accessibilityRole="button"
              accessibilityLabel="Small text size"
              accessibilityState={{ selected: textSizeKey === 'small' }}
            >
              <AppText variant="label" style={[
                styles.sizeBtnText,
                textSizeKey === 'small' && styles.sizeBtnTextSelected,
              ]}>
                A
              </AppText>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.sizeBtn, textSizeKey === 'medium' && styles.sizeSelected]}
              onPress={() => handleTextSizeChange('medium')}
              accessibilityRole="button"
              accessibilityLabel="Medium text size"
              accessibilityState={{ selected: textSizeKey === 'medium' }}
            >
              <AppText variant="heading" style={[
                styles.sizeBtnText,
                textSizeKey === 'medium' && styles.sizeBtnTextSelected,
              ]}>
                A
              </AppText>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.sizeBtn, textSizeKey === 'large' && styles.sizeSelected]}
              onPress={() => handleTextSizeChange('large')}
              accessibilityRole="button"
              accessibilityLabel="Large text size"
              accessibilityState={{ selected: textSizeKey === 'large' }}
            >
              <AppText variant="screenTitle" style={[
                styles.sizeBtnText,
                textSizeKey === 'large' && styles.sizeBtnTextSelected,
              ]}>
                A
              </AppText>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.sizeBtn, textSizeKey === 'xlarge' && styles.sizeSelected]}
              onPress={() => handleTextSizeChange('xlarge')}
              accessibilityRole="button"
              accessibilityLabel="Extra large text size"
              accessibilityState={{ selected: textSizeKey === 'xlarge' }}
            >
              <AppText variant="display" style={[
                styles.sizeBtnText,
                textSizeKey === 'xlarge' && styles.sizeBtnTextSelected,
              ]}>
                A
              </AppText>
            </TouchableOpacity>
          </View>
        </View>
      );
    }

    if (item.type === 'value') {
      return (
        <View style={[styles.rowItem, rowCardStyle]}>
          <AppText variant="heading" style={styles.label}>{item.label}</AppText>
          <AppText variant="body" style={styles.valueText} numberOfLines={1} ellipsizeMode="tail">
            {item.value}
          </AppText>
        </View>
      );
    }

    if (item.type === 'logout') {
      return (
        <TouchableOpacity
          style={[styles.rowItem, rowCardStyle]}
          onPress={item.onPress}
          accessibilityRole="button"
          accessibilityLabel="Log out"
        >
          <AppText variant="heading" style={styles.logoutText}>{item.label}</AppText>
        </TouchableOpacity>
      );
    }

    return (
      <TouchableOpacity
        style={[styles.rowItem, rowCardStyle]}
        onPress={item.onPress}
        accessibilityRole="button"
        accessibilityLabel={item.label}
      >
        <AppText variant="heading" style={styles.label}>{item.label}</AppText>
        <Ionicons
          name="chevron-forward-outline"
          size={moderateScale(18)}
          color={theme.colors.textMuted}
        />
      </TouchableOpacity>
    );
  };

  return (
    <ScreenContainer>
      <SectionList
        sections={sectionData}
        keyExtractor={(item) => item.key}
        renderSectionHeader={renderSectionHeader}
        renderItem={renderItem}
        stickySectionHeadersEnabled={false}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        ListHeaderComponent={(
          <>
            <StatusBannerHost style={styles.bannerSpacing} />
            <AppText variant="screenTitle" style={styles.title} accessibilityRole="header">
              Settings
            </AppText>
          </>
        )}
        SectionSeparatorComponent={() => <View style={styles.sectionGap} />}
        initialNumToRender={16}
        maxToRenderPerBatch={20}
        windowSize={7}
      />
    </ScreenContainer>
  );
}

const createStyles = (theme) => StyleSheet.create({
  scrollContent: {
    paddingTop: spacing.base,
    paddingBottom: spacing.huge,
  },
  bannerSpacing: {
    marginBottom: spacing.base,
  },
  title: { 
    fontWeight: typography.weights.extrabold,
    marginBottom: spacing.xl,
    color: theme.colors.textPrimary,
  },
  sectionGap: {
    height: spacing.xl,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  sectionIcon: {
    marginRight: spacing.sm,
  },
  sectionTitle: {
    color: theme.colors.textSecondary,
    fontWeight: typography.weights.semibold,
  },
  rowItem: {
    backgroundColor: theme.colors.surface,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: theme.colors.border,
    minHeight: layout.recommendedTouchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  rowItemColumn: {
    backgroundColor: theme.colors.surface,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: theme.colors.border,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  rowTextWrap: {
    flex: 1,
  },
  rowPressArea: {
    flex: 1,
    paddingRight: spacing.md,
  },
  subtitle: {
    marginTop: spacing.xs,
    color: theme.colors.textMuted,
    fontWeight: typography.weights.medium,
  },
  rowDivider: {
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  switchControl: {
    transform: [{ scale: moderateScale(1.2, 0.3) }],
  },
  label: { 
    color: theme.colors.textPrimary,
    fontWeight: typography.weights.bold,
  },
  valueText: {
    color: theme.colors.textSecondary,
    fontWeight: typography.weights.medium,
    flexShrink: 1,
    minWidth: 0,
    textAlign: 'right',
    marginLeft: spacing.sm,
  },
  logoutText: {
    color: theme.colors.danger,
    fontWeight: typography.weights.bold,
  },
  sizeOptions: { 
    flexDirection: 'row', 
    gap: spacing.md,
    marginTop: spacing.md,
    paddingBottom: spacing.xs,
    flexWrap: 'wrap',
  },
  sizeBtn: { 
    backgroundColor: theme.colors.inputBackground,
    width: moderateScale(48),
    height: moderateScale(48),
    borderRadius: borderRadius.round,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sizeSelected: { 
    backgroundColor: theme.colors.secondary,
  },
  sizeBtnText: {
    color: theme.colors.textMuted,
    fontWeight: typography.weights.bold,
  },
  sizeBtnTextSelected: {
    color: theme.colors.onSecondary,
  },
  firstItem: {
    borderTopWidth: 1,
    borderTopLeftRadius: borderRadius.md,
    borderTopRightRadius: borderRadius.md,
  },
  lastItem: {
    borderBottomWidth: 1,
    borderBottomLeftRadius: borderRadius.md,
    borderBottomRightRadius: borderRadius.md,
  },
});
