import React, { useMemo, useEffect, useState, useRef, useCallback } from 'react';
import { Animated, Dimensions, View, StyleSheet, ScrollView, Alert, Pressable } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import ScreenContainer from '../components/ScreenContainer';
import AppText from '../components/AppText';
import StatusBannerHost from '../components/StatusBannerHost';
import SOSFlowModal from '../components/SOSFlowModal';
import SOSStatusBadge from '../components/SOSStatusBadge';
import SyncStatusIndicator from '../components/SyncStatusIndicator';
import ResponsiveButton from '../components/ResponsiveButton';
import { requestLocationPermission } from '../utils/permissions';
import { spacing, borderRadius, typography } from '../utils/theme';
import { moderateScale } from '../utils/responsive';
import { useTheme } from '../hooks/useTheme';
import { logEvent, EVENT_TYPES } from '../services/activityLogService';
import { useAuth } from '../auth/AuthProvider';
import { getActiveSos, clearActiveSos } from '../services/activeSosStorage';
import { subscribeToSosEvent } from '../services/sosRealtime';
import { cancelSOSAndNotify, resolveSOS } from '../services/sosApi';
import { cancelEmergency } from '../services/emergencyService';
import { getAddressFromCoordinates } from '../services/locationService';
import { subscribeToNetworkStatus } from '../services/networkService';

let GradientComponent = View;
try {
  GradientComponent = require('expo-linear-gradient').LinearGradient;
} catch {
  GradientComponent = View;
}


const { width: windowWidth } = Dimensions.get('window');

const HOLD_DURATION_MS = 1200;
const COOLDOWN_SECONDS = 10;
const TERMINAL_STATUSES = new Set(['RESOLVED', 'CANCELLED', 'FAILED']);

export default function HomeScreen({ navigation }) {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const { user, isAuthenticated } = useAuth();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const normalizedName = user?.firstName ? user.firstName.trim() : '';
  const displayName = normalizedName.length ? normalizedName : '';
  const greetingText = normalizedName.length ? 'Welcome back,' : 'Welcome back';

  const holdTimerRef = useRef(null);
  const pulseAnim = useRef(new Animated.Value(0)).current;
  const headerFadeAnim = useRef(new Animated.Value(0)).current;

  const [isHolding, setIsHolding] = useState(false);
  const [isSosFlowVisible, setIsSosFlowVisible] = useState(false);
  const [cooldownRemaining, setCooldownRemaining] = useState(0);

  // ── Active SOS state ──────────────────────────────────────────────────
  const [activeSosData, setActiveSosData] = useState(null);
  const [activeSosAddress, setActiveSosAddress] = useState(null);
  const [isResolving, setIsResolving] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);
  const [isConnected, setIsConnected] = useState(true);

  const activeSosStatus = activeSosData?.status;

  /** Whether a live (non-terminal) SOS is being tracked. */
  const hasActiveSos = Boolean(
    activeSosData?.sosId
      && activeSosStatus
      && !TERMINAL_STATUSES.has(activeSosStatus),
  );

  useEffect(() => {
    requestAllPermissions();
  }, []);

  useEffect(() => {
    const unsubscribe = subscribeToNetworkStatus((online) => {
      setIsConnected(online);
    });

    return () => {
      if (typeof unsubscribe === 'function') unsubscribe();
    };
  }, []);

  // ── Bootstrap: load persisted active SOS (offline-first) ──────────────
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const stored = await getActiveSos();
        if (cancelled) return;
        if (stored && stored.sosId && !TERMINAL_STATUSES.has(stored.status)) {
          setActiveSosData(stored);
          setIsSosFlowVisible(true);
        } else if (stored && TERMINAL_STATUSES.has(stored.status)) {
          // Stale terminal record — clean up
          await clearActiveSos();
        }
      } catch (e) {
        // Swallow — never crash on boot
      }
    })();
    return () => { cancelled = true; };
  }, []);

  // ── Realtime Firestore subscription for active SOS ────────────────────
  useEffect(() => {
    const sosId = activeSosData?.sosId;
    if (!sosId) return;

    const unsubscribe = subscribeToSosEvent(sosId, {
      onData: (data) => {
        setActiveSosData((prev) => ({ ...prev, ...data }));
        if (TERMINAL_STATUSES.has(data.status)) {
          clearActiveSos();
        }
      },
      onError: (err) => {
        console.warn('[HomeScreen] SOS subscription error:', err);
        // Keep showing stale data — don't wipe activeSosData
      },
    });

    return unsubscribe;
  }, [activeSosData?.sosId]);

  // ── Reverse-geocode the SOS location once ─────────────────────────────
  useEffect(() => {
    const lat = activeSosData?.lat;
    const lng = activeSosData?.lng;
    if (!lat || !lng) return;

    let cancelled = false;
    (async () => {
      try {
        const addr = await getAddressFromCoordinates(lat, lng);
        if (!cancelled) setActiveSosAddress(addr);
      } catch {
        if (!cancelled) setActiveSosAddress(null);
      }
    })();
    return () => { cancelled = true; };
  }, [activeSosData?.lat, activeSosData?.lng]);

  useEffect(() => {
    return () => {
      if (holdTimerRef.current) {
        clearTimeout(holdTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (cooldownRemaining <= 0) return;
    const timer = setInterval(() => {
      setCooldownRemaining((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldownRemaining]);

  // ── Subtle red pulse animation on the SOS button ──────────────────────
  useEffect(() => {
    if (cooldownRemaining > 0 || isSosFlowVisible) {
      pulseAnim.stopAnimation();
      Animated.timing(pulseAnim, { toValue: 0, duration: 200, useNativeDriver: true }).start();
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1, duration: 1100, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 0, duration: 900, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [cooldownRemaining, isSosFlowVisible, pulseAnim]);

  // ── Header fade-in on mount ───────────────────────────────────────────
  useEffect(() => {
    const anim = Animated.timing(headerFadeAnim, {
      toValue: 1,
      duration: 500,
      useNativeDriver: true,
    });
    anim.start();
    return () => anim.stop();
  }, []);

  // ── Auto-open SOSFlowModal whenever a live SOS becomes active ─────────
  useEffect(() => {
    if (hasActiveSos) {
      setIsSosFlowVisible(true);
    }
  }, [hasActiveSos]);

  const pulseScale = pulseAnim.interpolate({ inputRange: [0, 1], outputRange: [1, 1.22] });
  const pulseOpacity = pulseAnim.interpolate({ inputRange: [0, 0.4, 1], outputRange: [0, 0.45, 0] });

  const requestAllPermissions = async () => {
    try {
      const location = await requestLocationPermission();

      if (location) {
        console.log('✓ All permissions granted');
      } else {
        Alert.alert(
          'Permissions Needed',
          'CE Guard Force needs location, phone, and microphone access to work properly in emergencies.',
          [{ text: 'OK' }]
        );
      }
    } catch (error) {
      console.error('Permission request error:', error);
    }
  };

  const handleHoldStart = () => {
    if (cooldownRemaining > 0 || isSosFlowVisible) return;

    setIsHolding(true);
    holdTimerRef.current = setTimeout(() => {
      setIsHolding(false);
      setIsSosFlowVisible(true);
    }, HOLD_DURATION_MS);
  };

  const handleHoldEnd = () => {
    if (holdTimerRef.current) {
      clearTimeout(holdTimerRef.current);
    }
    setIsHolding(false);
  };

  const handleCancelFlow = () => {
    setIsSosFlowVisible(false);
    logEvent(EVENT_TYPES.SOS_CANCELLED, { source: 'manual' });
  };

  const handleActivated = useCallback(() => {
    setCooldownRemaining(COOLDOWN_SECONDS);
  }, []);

  const handleStopFlow = () => {
    setIsSosFlowVisible(false);
    logEvent(EVENT_TYPES.SOS_CANCELLED, { source: 'manual' });
  };

  // ── Resolve ("I'm Safe") ─────────────────────────────────────────────
  const handleResolve = useCallback(async () => {
    if (isResolving || !activeSosData?.sosId) return;
    setIsResolving(true);
    try {
      const userId = user?.uid || activeSosData?.userId;
      await resolveSOS({ sosId: activeSosData.sosId, userId });
      await cancelEmergency(); // stop alarm + tracking
      setActiveSosData((prev) => (prev ? { ...prev, status: 'RESOLVED' } : prev));
      logEvent(EVENT_TYPES.SOS_CANCELLED, { source: 'resolve', sosId: activeSosData.sosId });
    } catch (err) {
      Alert.alert('Could not resolve SOS', err?.message || 'Try again or check your connection.');
    } finally {
      setIsResolving(false);
    }
  }, [activeSosData?.sosId, activeSosData?.userId, isResolving, user?.uid]);

  // ── Cancel SOS ─────────────────────────────────────────────────────────
  const handleCancelSos = useCallback(async () => {
    if (isCancelling || !activeSosData?.sosId) return;

    Alert.alert(
      'Cancel SOS?',
      'This will stop the emergency alert and notify responders.',
      [
        { text: 'Keep Active', style: 'cancel' },
        {
          text: 'Yes, Cancel',
          style: 'destructive',
          onPress: async () => {
            setIsCancelling(true);
            try {
              const userId = user?.uid || activeSosData?.userId;
              await cancelSOSAndNotify({ sosId: activeSosData.sosId, userId });
              await cancelEmergency();
              setActiveSosData((prev) => (prev ? { ...prev, status: 'CANCELLED' } : prev));
              logEvent(EVENT_TYPES.SOS_CANCELLED, { source: 'cancel', sosId: activeSosData.sosId });
            } catch (err) {
              Alert.alert('Could not cancel SOS', err?.message || 'Try again.');
            } finally {
              setIsCancelling(false);
            }
          },
        },
      ],
    );
  }, [activeSosData?.sosId, activeSosData?.userId, isCancelling, user?.uid]);

  const isCooldownActive = cooldownRemaining > 0;
  const startedTime = activeSosData?.createdAt
    ? new Date(activeSosData.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    : null;
  const headerTopPadding = insets.top + moderateScale(18);

  const welcomeHeaderSection = (
    <Animated.View style={[styles.welcomeHeaderEdgeWrap, { opacity: headerFadeAnim }]}>
      <GradientComponent
        colors={GradientComponent !== View ? ['#1a1a1a', '#000000'] : undefined}
        start={GradientComponent !== View ? { x: 0, y: 0 } : undefined}
        end={GradientComponent !== View ? { x: 1, y: 1 } : undefined}
        style={[
          styles.welcomeHeaderBanner,
          {
            paddingTop: headerTopPadding,
          },
        ]}
      >
        <View style={styles.welcomeHeaderRow}>
          <View style={styles.welcomeHeaderTextWrap}>
            <AppText variant="body" style={styles.welcomeHeaderGreeting}>
              {greetingText}
            </AppText>
            {displayName ? (
              <AppText variant="display" style={styles.welcomeHeaderName} numberOfLines={1}>
                {displayName}
              </AppText>
            ) : null}
            <AppText variant="body" style={styles.welcomeHeaderSubtitle}>
              Stay alert. Stay safe.
            </AppText>
          </View>
          <MaterialIcons
            name="shield"
            size={moderateScale(windowWidth < 360 ? 52 : 60)}
            color="#FFD700"
            style={styles.welcomeHeaderShield}
          />
        </View>
      </GradientComponent>
    </Animated.View>
  );

  return (
    <ScreenContainer>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <StatusBannerHost style={styles.bannerSpacing} />

        {hasActiveSos ? (
          /* ─── Active SOS view ─────────────────────────────────── */
          <View style={styles.activeSosContainer}>
            {!isConnected && (
              <SyncStatusIndicator
                alwaysShow
                style={styles.syncIndicatorTiny}
              />
            )}

            <View style={styles.compactHeader}>
              {welcomeHeaderSection}
            </View>

            {activeSosStatus ? (
              <SOSStatusBadge status={activeSosStatus} size="large" />
            ) : null}

            <View style={styles.activeSosActions}>
              <ResponsiveButton
                title={isResolving ? 'Resolving…' : "I'm Safe"}
                variant="primary"
                size="large"
                fullWidth
                onPress={handleResolve}
                disabled={isResolving || isCancelling}
                loading={isResolving}
                icon={<MaterialIcons name="check-circle" size={moderateScale(20)} color="#fff" />}
                accessibilityLabel="Mark yourself as safe and resolve the SOS"
                style={styles.safeButton}
              />
              <ResponsiveButton
                title={isCancelling ? 'Cancelling…' : 'Cancel SOS'}
                variant="outline"
                size="medium"
                fullWidth
                onPress={handleCancelSos}
                disabled={isResolving || isCancelling}
                loading={isCancelling}
                accessibilityLabel="Cancel the active SOS alert"
                style={styles.cancelButton}
              />
            </View>

            <View style={styles.activeSosMeta}>
              {startedTime && (
                <AppText variant="caption" style={styles.metaText}>
                  Started at {startedTime}
                </AppText>
              )}
              {hasActiveSos ? (
                <AppText variant="caption" style={styles.metaText} numberOfLines={2}>
                  Location: {activeSosAddress || 'fetching...'}
                </AppText>
              ) : null}
            </View>

            <Pressable
              onPress={() => navigation.navigate('Settings', { screen: 'SOSHistory' })}
              accessibilityRole="button"
              accessibilityLabel="Open SOS history"
              style={({ pressed }) => [styles.historyLink, pressed && styles.historyLinkPressed]}
            >
              <MaterialIcons name="history" size={moderateScale(18)} color={theme.colors.textSecondary} />
              <AppText variant="caption" style={styles.historyLinkText}>SOS History</AppText>
            </Pressable>
          </View>
        ) : (
          /* ─── No active SOS view ──────────────────────────────── */
          <>
            <View style={styles.compactHeader}>
              {welcomeHeaderSection}
            </View>

            <View style={styles.panicArea}>
              {/* ── SOS circle with pulse ring ─────────────────────── */}
              <View style={styles.sosButtonWrap}>
                <Animated.View
                  style={[styles.pulseRing, { transform: [{ scale: pulseScale }], opacity: pulseOpacity }]}
                  pointerEvents="none"
                />
                <Pressable
                  onPressIn={handleHoldStart}
                  onPressOut={handleHoldEnd}
                  disabled={isCooldownActive || isSosFlowVisible}
                  accessibilityRole="button"
                  accessibilityLabel="Press and hold SOS button"
                  accessibilityHint="Hold for 1.2 seconds to open SOS confirmation"
                  style={({ pressed }) => [
                    styles.sosButton,
                    isHolding && styles.sosButtonHolding,
                    (isCooldownActive || isSosFlowVisible) && styles.sosButtonDisabled,
                    pressed && !isCooldownActive && !isSosFlowVisible && styles.sosButtonPressed,
                  ]}
                >
                  {isHolding ? (
                    <View style={styles.holdingContent}>
                      <AppText variant="heading" style={styles.holdingText}>Keep Holding</AppText>
                      <AppText variant="body" style={styles.holdingSubtext}>Release to cancel</AppText>
                    </View>
                  ) : (
                    <View style={styles.sosContent}>
                      <AppText variant="display" style={styles.sosText}>Press & Hold SOS</AppText>
                    </View>
                  )}
                </Pressable>
              </View>

              <AppText variant="body" style={styles.instruction} accessibilityLabel="Emergency instruction">
                Hold to call for help
              </AppText>

              {/* ── Quick Report shortcut ──────────────────────────── */}
              {isAuthenticated && (
                <Pressable
                  onPress={() => navigation.navigate('Report')}
                  accessibilityRole="button"
                  accessibilityLabel="Quick report a non-emergency incident"
                  style={({ pressed }) => [styles.quickReportBtn, pressed && styles.quickReportPressed]}
                >
                  <MaterialIcons name="note-add" size={moderateScale(15)} color={theme.colors.textSecondary} />
                  <AppText variant="caption" style={styles.quickReportText}>Quick Report</AppText>
                </Pressable>
              )}

              {isCooldownActive && (
                <AppText variant="caption" style={styles.cooldownText}>
                  Cooldown: {cooldownRemaining}s
                </AppText>
              )}

              <Pressable
                onPress={() => navigation.navigate('Settings', { screen: 'SOSHistory' })}
                accessibilityRole="button"
                accessibilityLabel="Open SOS history"
                style={({ pressed }) => [styles.reportRow, pressed && styles.reportRowPressed]}
              >
                <View style={styles.reportIconWrap}>
                  <MaterialIcons name="history" size={moderateScale(22)} color={theme.colors.textSecondary} />
                </View>
                <View style={styles.reportTextBlock}>
                  <AppText variant="subheading" style={styles.reportTitle}>SOS History</AppText>
                </View>
                <MaterialIcons name="chevron-right" size={moderateScale(24)} color={theme.colors.textMuted} />
              </Pressable>

              {!isAuthenticated && (
                <View style={styles.guestNoteWrap}>
                  <AppText variant="caption" style={styles.guestNote}>
                    Guest mode: you can still send an SOS. Sign in for full features.
                  </AppText>
                  <Pressable
                    onPress={() => navigation.navigate('Login')}
                    accessibilityRole="button"
                    accessibilityLabel="Sign in for full features"
                    style={({ pressed }) => [styles.signInLink, pressed && styles.signInLinkPressed]}
                  >
                    <AppText variant="body" style={styles.signInLinkText}>Sign in / Create account</AppText>
                  </Pressable>
                </View>
              )}
            </View>

            {isAuthenticated && (
              <Pressable
                onPress={() => navigation.navigate('Report')}
                accessibilityRole="button"
                accessibilityLabel="Report a non-emergency"
                style={({ pressed }) => [styles.reportRow, pressed && styles.reportRowPressed]}
              >
                <View style={styles.reportIconWrap}>
                  <MaterialIcons name="report" size={moderateScale(22)} color={theme.colors.textSecondary} />
                </View>
                <View style={styles.reportTextBlock}>
                  <AppText variant="subheading" style={styles.reportTitle}>Report</AppText>
                  <AppText variant="caption" style={styles.reportSubtitle}>Non-emergency</AppText>
                </View>
                <MaterialIcons name="chevron-right" size={moderateScale(24)} color={theme.colors.textMuted} />
              </Pressable>
            )}
          </>
        )}
      </ScrollView>

      <SOSFlowModal
        visible={isSosFlowVisible}
        onClose={() => setIsSosFlowVisible(false)}
        onCancel={handleCancelFlow}
        onActivated={handleActivated}
        onStopped={handleStopFlow}
      />
    </ScreenContainer>
  );
}


const createStyles = (theme) =>
  StyleSheet.create({
    scrollContent: {
      flexGrow: 1,
      paddingHorizontal: spacing.xl,
      paddingBottom: spacing.huge,
    },
    bannerSpacing: {
      marginBottom: spacing.sm,
    },
    compactHeader: {
      marginBottom: spacing.md,
    },
    welcomeHeaderEdgeWrap: {
      // Bleed to full screen width by negating the ScrollView's horizontal padding
      marginHorizontal: -spacing.xl,
    },
    welcomeHeaderBanner: {
      backgroundColor: '#111111',
      paddingHorizontal: spacing.xl,
      paddingBottom: spacing.md,
      justifyContent: 'space-between',
      borderRadius: 0,
      elevation: 0,
      shadowOpacity: 0,
    },
    welcomeHeaderRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'flex-start',
      width: '100%',
    },
    welcomeHeaderTextWrap: {
      flex: 1,
      paddingRight: spacing.md,
    },
    welcomeHeaderGreeting: {
      color: theme.colors.textMuted,
      fontWeight: typography.weights.medium,
      marginBottom: spacing.xs,
    },
    welcomeHeaderName: {
      color: theme.colors.textPrimary,
      fontWeight: typography.weights.extrabold,
      fontSize: moderateScale(windowWidth < 360 ? 32 : 36),
      lineHeight: moderateScale(windowWidth < 360 ? 38 : 42),
      marginBottom: spacing.xs,
    },
    welcomeHeaderSubtitle: {
      color: theme.colors.textMuted,
      fontWeight: typography.weights.medium,
      marginTop: spacing.xs,
    },
    welcomeHeaderShield: {
      marginTop: spacing.xs,
    },
    instruction: {
      color: theme.colors.textSecondary,
      textAlign: 'center',
      lineHeight: moderateScale(24),
      fontWeight: typography.weights.semibold,
      marginTop: spacing.lg,
    },
    panicArea: {
      justifyContent: 'center',
      alignItems: 'center',
      marginBottom: spacing.xl,
      marginTop: spacing.lg,
    },
    sosButtonWrap: {
      alignItems: 'center',
      justifyContent: 'center',
    },
    pulseRing: {
      position: 'absolute',
      width: windowWidth * 0.6,
      height: windowWidth * 0.6,
      borderRadius: windowWidth * 0.3,
      backgroundColor: theme.colors.primary,
    },
    sosButton: {
      width: windowWidth * 0.6,
      height: windowWidth * 0.6,
      borderRadius: windowWidth * 0.3,
      backgroundColor: theme.colors.primary,
      borderWidth: 2,
      borderColor: theme.colors.primaryLight,
      alignItems: 'center',
      justifyContent: 'center',
      padding: spacing.lg,
    },
    sosButtonHolding: {
      backgroundColor: theme.colors.primaryLight,
      borderColor: theme.colors.primary,
    },
    sosButtonPressed: {
      transform: [{ scale: 0.98 }],
    },
    sosButtonDisabled: {
      opacity: 0.6,
      backgroundColor: theme.colors.inputBackground,
      borderColor: theme.colors.border,
    },
    sosContent: {
      alignItems: 'center',
      justifyContent: 'center',
    },
    sosText: {
      color: theme.colors.onPrimary,
      fontWeight: typography.weights.black,
      textAlign: 'center',
    },
    holdingContent: {
      alignItems: 'center',
    },
    holdingText: {
      color: theme.colors.onPrimary,
      fontWeight: typography.weights.bold,
    },
    holdingSubtext: {
      color: theme.colors.onPrimary,
      marginTop: spacing.xs,
    },
    cooldownText: {
      color: theme.colors.textMuted,
      marginTop: spacing.sm,
    },
    quickReportBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.xs,
      marginTop: spacing.md,
      paddingVertical: spacing.sm,
      paddingHorizontal: spacing.md,
      borderRadius: borderRadius.round,
      borderWidth: 1,
      borderColor: theme.colors.border,
      backgroundColor: theme.colors.inputBackground,
    },
    quickReportPressed: {
      opacity: 0.72,
    },
    quickReportText: {
      color: theme.colors.textSecondary,
      fontWeight: typography.weights.semibold,
    },
    guestNoteWrap: {
      marginTop: spacing.lg,
      alignItems: 'center',
      gap: spacing.sm,
    },
    guestNote: {
      color: theme.colors.textSecondary,
      textAlign: 'center',
    },
    signInLink: {
      paddingVertical: spacing.xs,
      paddingHorizontal: spacing.sm,
      borderRadius: borderRadius.sm,
    },
    signInLinkPressed: {
      opacity: 0.8,
    },
    signInLinkText: {
      color: theme.colors.secondary,
      fontWeight: typography.weights.semibold,
    },
    reportRow: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingVertical: spacing.sm,
      paddingHorizontal: spacing.base,
      borderRadius: borderRadius.md,
      backgroundColor: theme.colors.background,
      borderWidth: 1,
      borderColor: theme.colors.border,
      minHeight: moderateScale(52),
    },
    reportRowPressed: {
      opacity: 0.9,
    },
    reportIconWrap: {
      width: moderateScale(32),
      height: moderateScale(32),
      borderRadius: borderRadius.round,
      backgroundColor: theme.colors.inputBackground,
      alignItems: 'center',
      justifyContent: 'center',
      marginRight: spacing.md,
    },
    reportTextBlock: {
      flex: 1,
    },
    reportTitle: {
      color: theme.colors.textPrimary,
      fontWeight: typography.weights.semibold,
    },
    reportSubtitle: {
      color: theme.colors.textMuted,
    },
    // ── Active SOS styles ────────────────────────────────────────────
    activeSosContainer: {
      width: '100%',
      alignItems: 'center',
      gap: spacing.md,
      marginBottom: spacing.lg,
    },
    syncIndicatorTiny: {
      alignSelf: 'flex-end',
      marginBottom: spacing.xs,
      transform: [{ scale: 0.84 }],
    },
    activeSosActions: {
      width: '100%',
      gap: spacing.sm,
      marginTop: spacing.sm,
    },
    safeButton: {
      backgroundColor: theme.colors.semantic?.success || '#16A34A',
    },
    cancelButton: {
      borderColor: theme.colors.danger,
    },
    activeSosMeta: {
      alignItems: 'center',
      gap: spacing.xs,
      marginTop: spacing.xs,
    },
    metaText: {
      color: theme.colors.textMuted,
      textAlign: 'center',
    },
    historyLink: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.xs,
      paddingVertical: spacing.sm,
      paddingHorizontal: spacing.md,
      marginTop: spacing.sm,
    },
    historyLinkPressed: {
      opacity: 0.7,
    },
    historyLinkText: {
      color: theme.colors.textSecondary,
    },
  });

