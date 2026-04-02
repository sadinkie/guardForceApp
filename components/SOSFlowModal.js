import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Animated, AppState, Modal, StyleSheet, View, ActivityIndicator } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { MaterialIcons } from '@expo/vector-icons';
import { doc, getDoc } from 'firebase/firestore';
import { useTheme } from '../hooks/useTheme';
import AppText from './AppText';
import ResponsiveButton from './ResponsiveButton';
import { spacing, borderRadius, typography, layout } from '../utils/theme';
import { moderateScale } from '../utils/responsive';
import { activateEmergency, cancelEmergency, resolveEmergency } from '../services/emergencyService';
import { cancelSOSAndNotify, resolveSOS } from '../services/sosApi';
import { useToast } from './toast/useToast';
import ResponderEta from './ResponderEta';
import { subscribeToSosEvent } from '../services/sosRealtime';
import { subscribeToNetworkStatus } from '../services/networkService';
import { firestore } from '../services/firebaseClient';

const COUNTDOWN_START = 3;
const ACTIVE_SOS_KEY = 'activeSos';
const PENDING_SOS_ACTIONS_KEY = 'pendingSosActions';
const TERMINAL_SOS_STATUSES = new Set(['RESOLVED', 'CANCELLED', 'FAILED']);

async function getStoredActiveSOS() {
  try {
    const raw = await AsyncStorage.getItem(ACTIVE_SOS_KEY);
    if (!raw) {
      return null;
    }

    let parsed;
    try {
      parsed = JSON.parse(raw);
    } catch (error) {
      await AsyncStorage.removeItem(ACTIVE_SOS_KEY);
      return null;
    }

    if (!parsed || typeof parsed !== 'object' || !parsed.sosId) {
      return null;
    }

    if (TERMINAL_SOS_STATUSES.has(parsed.status)) {
      await AsyncStorage.removeItem(ACTIVE_SOS_KEY);
      return null;
    }

    return parsed;
  } catch (error) {
    console.error('Failed to read activeSos', error);
    return null;
  }
}

async function loadPendingActions() {
  try {
    const raw = await AsyncStorage.getItem(PENDING_SOS_ACTIONS_KEY);
    if (!raw) {
      return [];
    }

    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function savePendingActions(actions) {
  try {
    const safeActions = Array.isArray(actions) ? actions : [];
    await AsyncStorage.setItem(PENDING_SOS_ACTIONS_KEY, JSON.stringify(safeActions));
  } catch {
    // keep silent
  }
}

export default function SOSFlowModal({
  visible,
  onClose,
  onCancel,
  onActivated,
  onStopped,
}) {
  const { theme } = useTheme();
  const { showToast } = useToast();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const [stage, setStage] = useState('countdown');
  const [countdown, setCountdown] = useState(COUNTDOWN_START);
  const [locationAvailable, setLocationAvailable] = useState(false);
  const [alarmPlaying, setAlarmPlaying] = useState(false);
  const [isStopping, setIsStopping] = useState(false);
  const [activeSos, setActiveSos] = useState(null);
  const [sosStatus, setSosStatus] = useState('SENT');
  const [isCancelling, setIsCancelling] = useState(false);
  const [isResolving, setIsResolving] = useState(false);
  const [isOffline, setIsOffline] = useState(false);
  const [isPolling, setIsPolling] = useState(false);
  const [isReturnCheckinVisible, setIsReturnCheckinVisible] = useState(false);
  const [realtimeError, setRealtimeError] = useState(null);
  const timerRef = useRef(null);
  const activationTimerRef = useRef(null);
  const activationRef = useRef(false);
  const unsubRef = useRef(null);
  const isMountedRef = useRef(false);
  const terminalHandledRef = useRef(false);
  const appStateRef = useRef(AppState.currentState);
  const returnPromptLockRef = useRef(false);
  const pollIntervalRef = useRef(null);

  // ── Animation refs ────────────────────────────────────────────────
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const pulseLoopRef = useRef(null);
  const resolveFlashOpacity = useRef(new Animated.Value(0)).current;
  const resolveTextScale = useRef(new Animated.Value(0.3)).current;
  const resolveTextOpacity = useRef(new Animated.Value(0)).current;
  const [showResolveOverlay, setShowResolveOverlay] = useState(false);

  // ── Pulse animation for ACTIVE state ──────────────────────────────
  useEffect(() => {
    if (stage === 'active' && sosStatus === 'SENT') {
      const loop = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 0.82,
            duration: 900,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 900,
            useNativeDriver: true,
          }),
        ]),
      );
      pulseLoopRef.current = loop;
      loop.start();
    } else {
      if (pulseLoopRef.current) {
        pulseLoopRef.current.stop();
        pulseLoopRef.current = null;
      }
      pulseAnim.setValue(1);
    }

    return () => {
      if (pulseLoopRef.current) {
        pulseLoopRef.current.stop();
        pulseLoopRef.current = null;
      }
    };
  }, [stage, sosStatus, pulseAnim]);

  /** Play a green flash + "You're Safe!" scale-up celebration. */
  const playResolveAnimation = useCallback(() => {
    // Reset values
    resolveFlashOpacity.setValue(0);
    resolveTextScale.setValue(0.3);
    resolveTextOpacity.setValue(0);
    setShowResolveOverlay(true);

    Animated.parallel([
      // Green flash
      Animated.sequence([
        Animated.timing(resolveFlashOpacity, {
          toValue: 0.45,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.timing(resolveFlashOpacity, {
          toValue: 0,
          duration: 800,
          useNativeDriver: true,
        }),
      ]),
      // Text pop-in
      Animated.sequence([
        Animated.delay(100),
        Animated.parallel([
          Animated.spring(resolveTextScale, {
            toValue: 1,
            friction: 5,
            tension: 80,
            useNativeDriver: true,
          }),
          Animated.timing(resolveTextOpacity, {
            toValue: 1,
            duration: 250,
            useNativeDriver: true,
          }),
        ]),
      ]),
      // Then fade text out
      Animated.sequence([
        Animated.delay(1400),
        Animated.timing(resolveTextOpacity, {
          toValue: 0,
          duration: 400,
          useNativeDriver: true,
        }),
      ]),
    ]).start(() => {
      if (isMountedRef.current) {
        setShowResolveOverlay(false);
      }
    });
  }, [resolveFlashOpacity, resolveTextScale, resolveTextOpacity]);

  const enqueuePendingAction = useCallback(async (action) => {
    if (!action?.type || !action?.sosId) {
      return;
    }

    const actions = await loadPendingActions();
    const filtered = actions.filter(
      (entry) => !(entry?.type === action.type && entry?.sosId === action.sosId)
    );
    filtered.push(action);
    await savePendingActions(filtered);
  }, []);

  const flushPendingActions = useCallback(async () => {
    const actions = await loadPendingActions();
    if (!actions.length) {
      return;
    }

    const remaining = [];

    for (const action of actions) {
      if (!action?.type || !action?.sosId || !action?.userId) {
        continue;
      }

      try {
        if (action?.type === 'RESOLVE') {
          await resolveSOS({
            sosId: action.sosId,
            userId: action.userId,
            note: action.note || "I'm safe",
          });
        } else if (action?.type === 'CANCEL') {
          await cancelSOSAndNotify({
            sosId: action.sosId,
            userId: action.userId,
          });
        } else {
          remaining.push(action);
        }
      } catch (error) {
        const message = typeof error?.message === 'string' ? error.message : '';
        if (message.includes('Network request failed')) {
          remaining.push(action);
        } else {
          remaining.push(action);
        }
      }
    }

    await savePendingActions(remaining);
  }, []);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    flushPendingActions();

    const unsub = subscribeToNetworkStatus((isOnline) => {
      setIsOffline(!isOnline);
      if (isOnline) {
        flushPendingActions();
      }
    });

    return () => {
      if (unsub) {
        unsub();
      }
    };
  }, [flushPendingActions]);

  const clearCountdownTimer = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (activationTimerRef.current) {
      clearTimeout(activationTimerRef.current);
      activationTimerRef.current = null;
    }
  }, []);

  const clearCountdownInterval = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const stopPolling = useCallback(() => {
    if (pollIntervalRef.current) {
      clearInterval(pollIntervalRef.current);
      pollIntervalRef.current = null;
    }
    setIsPolling(false);
  }, []);

  const pollOnce = useCallback(async (sosId) => {
    if (!sosId) return;

    try {
      const snapshot = await getDoc(doc(firestore, 'sos_events', sosId));
      if (!snapshot.exists()) return;

      const docData = snapshot.data() || {};
      const nextStatus = docData.status;

      if (nextStatus && isMountedRef.current) {
        setSosStatus(nextStatus);
      }

      if (nextStatus === 'RESOLVED' || nextStatus === 'CANCELLED') {
        if (terminalHandledRef.current) return;
        terminalHandledRef.current = true;
        await AsyncStorage.removeItem(ACTIVE_SOS_KEY);
        if (!isMountedRef.current) return;
        setActiveSos(null);
        stopPolling();
        if (isMountedRef.current && onClose) {
          onClose();
        }
      }
    } catch {
      // best-effort polling; keep silent
    }
  }, [onClose, stopPolling]);

  const startPolling = useCallback((sosId) => {
    if (!sosId || pollIntervalRef.current) {
      return;
    }

    setIsPolling(true);
    pollOnce(sosId);

    pollIntervalRef.current = setInterval(() => {
      pollOnce(sosId);
    }, 15000);
  }, [pollOnce]);

  const resetState = useCallback(() => {
    clearCountdownTimer();
    stopPolling();
    activationRef.current = false;
    setStage('countdown');
    setCountdown(COUNTDOWN_START);
    setLocationAvailable(false);
    setAlarmPlaying(false);
    setIsStopping(false);
    setActiveSos(null);
    terminalHandledRef.current = false;
    setSosStatus('SENT');
    setIsCancelling(false);
    setIsResolving(false);
    setRealtimeError(null);
  }, [clearCountdownTimer, stopPolling]);

  const handleActivation = useCallback(async () => {
    const existingSos = await getStoredActiveSOS();
    if (existingSos) {
      setActiveSos(existingSos);
      setStage('active');
      setSosStatus(existingSos.status || 'SENT');
      showToast({
        type: 'info',
        title: 'SOS already active',
      });
      return;
    }

    if (activationRef.current) {
      return;
    }

    activationRef.current = true;
    setStage('activating');

    try {
      const result = await activateEmergency();
      if (!result?.success) {
        if (result?.message === 'Emergency already in progress') {
          showToast({
            type: 'info',
            title: 'Emergency already in progress',
          });
          if (onClose) {
            onClose();
          }
          resetState();
          return;
        }
        throw new Error(result?.message || 'Emergency activation failed');
      }

      setLocationAvailable(Boolean(result.location));
      setAlarmPlaying(true);
      setStage('active');
      setSosStatus('SENT');

      const stored = await getStoredActiveSOS();
      if (stored) {
        setActiveSos(stored);
      }

      if (result?.status === 'offline') {
        showToast({
          type: 'warning',
          title: 'Offline — limited functionality',
        });
      }

      if (result?.locationStatus === 'unavailable') {
        showToast({
          type: 'warning',
          title: 'Location is off — sending without location.',
        });
      }

      showToast(
        result?.dispatchOpened === false
          ? {
              type: 'warning',
              title: 'Alert created — unable to open dialer/messages.',
            }
          : {
              type: 'success',
              title: result?.feedbackMessage || 'Alert sent to CE Guard Force Dispatch.',
            }
      );
      if (onActivated) {
        onActivated(result);
      }
    } catch (error) {
      const message = typeof error?.message === 'string' ? error.message : '';
      if (message.includes('Network request failed')) {
        showToast({
          type: 'warning',
          title: 'Offline — limited functionality',
        });
        setStage('active');
        setSosStatus('SENT');
        return;
      }

      console.error('SOS activation error:', error);
      showToast({
        type: 'error',
        title: 'Something went wrong',
      });
      if (onClose) {
        onClose();
      }
      resetState();
    }
  }, [onActivated, onClose, resetState, showToast]);

  useEffect(() => {
    let cancelled = false;

    const initializeVisibleState = async () => {
      if (!visible) {
        resetState();
        return;
      }

      const existingSos = await getStoredActiveSOS();
      if (cancelled) return;

      if (existingSos) {
        clearCountdownTimer();
        setActiveSos(existingSos);
        setStage('active');
        setSosStatus(existingSos.status || 'SENT');
        return;
      }

      if (activeSos) {
        clearCountdownTimer();
        setStage('active');
        return;
      }

      resetState();
      timerRef.current = setInterval(() => {
        setCountdown((prev) => {
          if (prev <= 2) {
            clearCountdownInterval();
            return 1;
          }
          return prev - 1;
        });
      }, 1000);
      activationTimerRef.current = setTimeout(() => {
        handleActivation();
      }, COUNTDOWN_START * 1000);
    };

    initializeVisibleState();

    return () => {
      cancelled = true;
      clearCountdownTimer();
    };
  }, [visible, activeSos, resetState, clearCountdownTimer, clearCountdownInterval, handleActivation]);

  useEffect(() => {
    if (activeSos) {
      clearCountdownTimer();
    }
  }, [activeSos, clearCountdownTimer]);

  const handleCancel = () => {
    if (stage !== 'countdown') return;
    clearCountdownTimer();
    if (onCancel) {
      onCancel();
    }
    if (onClose) {
      onClose();
    }
    resetState();
  };

  const handleStopConfirm = () => {
    Alert.alert(
      'Stop SOS?',
      'This will stop the emergency alert and alarm.',
      [
        { text: 'Keep SOS', style: 'cancel' },
        {
          text: 'Stop SOS',
          style: 'destructive',
          onPress: handleStop,
        },
      ]
    );
  };

  const handleStop = async () => {
    if (isStopping) return;

    setIsStopping(true);
    try {
      // Local cleanup
      const result = await cancelEmergency();
      if (!result?.success) {
        throw new Error('Unable to stop SOS (local)');
      }

      if (onStopped) onStopped();
      if (onClose) onClose();
      resetState();
    } catch (error) {
      console.error('SOS stop error:', error);
      showToast({
        type: 'error',
        title: 'Something went wrong',
      });
    } finally {
      setIsStopping(false);
    }
  };

  const handleCancelSos = async () => {
    if (!activeSos || isCancelling) return;
    setIsCancelling(true);
    try {
      await cancelSOSAndNotify({ sosId: activeSos.sosId, userId: activeSos.userId });
      setSosStatus('CANCELLED');

      // perform local cleanup
      await AsyncStorage.removeItem(ACTIVE_SOS_KEY);
      await cancelEmergency();
      setActiveSos(null);
      if (onClose) {
        onClose();
      }
      resetState();
      showToast({ type: 'success', title: 'SOS cancelled' });
    } catch (e) {
      const message = typeof e?.message === 'string' ? e.message : '';
      if (message.includes('Network request failed')) {
        await enqueuePendingAction({
          type: 'CANCEL',
          sosId: activeSos.sosId,
          userId: activeSos.userId,
          createdAt: Date.now(),
        });

        await AsyncStorage.removeItem(ACTIVE_SOS_KEY);
        await cancelEmergency();
        setActiveSos(null);
        if (onClose) {
          onClose();
        }
        resetState();
        showToast({ type: 'warning', title: "Offline — we'll cancel when you're back online." });
        return;
      }

      console.error('Cancel SOS error', e);
      showToast({ type: 'error', title: 'Unable to cancel SOS' });
    } finally {
      setIsCancelling(false);
    }
  };

  const handleResolveSos = async () => {
    if (!activeSos || isResolving) return;
    setIsResolving(true);
    try {
      // Check if SOS document still exists (race condition protection)
      const snap = await getDoc(doc(firestore, 'sos_events', activeSos.sosId));
      console.log('Resolving sosId:', activeSos.sosId, 'exists?', snap.exists()); // Debug log

      if (!snap.exists()) {
        // Treat as already resolved (idempotent)
        console.warn('SOS event not found, treating as already resolved');
        Alert.alert('Already Safe', 'This SOS was already resolved.');
        setSosStatus('RESOLVED');

        // Clear local state
        await AsyncStorage.removeItem(ACTIVE_SOS_KEY);
        await cancelEmergency();
        setActiveSos(null);
        if (onClose) {
          onClose();
        }
        resetState();
        showToast({ type: 'success', title: "Thanks — you're marked as safe" });
        return;
      }

      try {
        const resolved = await resolveEmergency(activeSos.sosId, activeSos.userId, "I'm safe");
        if (!resolved) {
          // Already resolved
          Alert.alert('Already Safe', 'This SOS was already resolved.');
          setSosStatus('RESOLVED');
          // Clear local state
          await AsyncStorage.removeItem(ACTIVE_SOS_KEY);
          await cancelEmergency();
          setActiveSos(null);
          if (onClose) {
            onClose();
          }
          resetState();
          showToast({ type: 'success', title: "Thanks — you're marked as safe" });
          return;
        }
      } catch (resolveError) {
        const resolveMessage = typeof resolveError?.message === 'string' ? resolveError.message : '';
        if (resolveMessage.includes('Network request failed') || resolveMessage.includes('offline')) {
          // Offline: enqueue pending action
          await enqueuePendingAction({
            type: 'RESOLVE',
            sosId: activeSos.sosId,
            userId: activeSos.userId,
            note: "I'm safe",
            createdAt: Date.now(),
          });
          await AsyncStorage.removeItem(ACTIVE_SOS_KEY);
          await cancelEmergency();
          setActiveSos(null);
          if (onClose) {
            onClose();
          }
          resetState();
          showToast({ type: 'warning', title: "You're offline — we'll mark you safe when you're back online." });
          return;
        }
        // Other errors: re-throw to outer catch
        throw resolveError;
      }
      setSosStatus('RESOLVED');

      // Play celebration animation, then clean up after it finishes
      playResolveAnimation();

      // perform local cleanup after a short delay so the user sees the animation
      await new Promise((r) => setTimeout(r, 1800));
      await AsyncStorage.removeItem(ACTIVE_SOS_KEY);
      await cancelEmergency();
      setActiveSos(null);
      if (onClose) {
        onClose();
      }
      resetState();
      showToast({ type: 'success', title: "Thanks — you're marked as safe" });
    } catch (e) {
      const message = typeof e?.message === 'string' ? e.message : '';
      if (message.includes('Network request failed')) {
        await enqueuePendingAction({
          type: 'RESOLVE',
          sosId: activeSos.sosId,
          userId: activeSos.userId,
          note: "I'm safe",
          createdAt: Date.now(),
        });

        await AsyncStorage.removeItem(ACTIVE_SOS_KEY);
        await cancelEmergency();
        setActiveSos(null);
        if (onClose) {
          onClose();
        }
        resetState();
        showToast({ type: 'warning', title: "You're offline — we'll mark you safe when you're back online." });
        return;
      }

      // Handle specific 'not-found' errors (though we check existence first, backend might still throw)
      if (e.code === 'not-found' || message.toLowerCase().includes('not found')) {
        console.warn('SOS resolve failed: not found, treating as already resolved', e);
        Alert.alert('Already Safe', 'This SOS was already resolved.');
        setSosStatus('RESOLVED');
        await AsyncStorage.removeItem(ACTIVE_SOS_KEY);
        await cancelEmergency();
        setActiveSos(null);
        if (onClose) {
          onClose();
        }
        resetState();
        showToast({ type: 'success', title: "Thanks — you're marked as safe" });
        return;
      }

      console.warn('Resolve SOS error', e); // Changed to warn instead of error
      showToast({ type: 'error', title: 'Unable to resolve SOS' });
    } finally {
      setIsResolving(false);
    }
  };

  const handleRequestClose = () => {
    if (stage === 'countdown') {
      handleCancel();
      return;
    }

    if (stage === 'active') {
      handleStopConfirm();
    }
  };

  const closeReturnCheckin = useCallback(() => {
    setIsReturnCheckinVisible(false);
    returnPromptLockRef.current = false;
  }, []);

  const handleReturnResolve = useCallback(async () => {
    closeReturnCheckin();
    await handleResolveSos();
  }, [closeReturnCheckin, handleResolveSos]);

  const handleReturnCancel = useCallback(async () => {
    closeReturnCheckin();
    await handleCancelSos();
  }, [closeReturnCheckin, handleCancelSos]);

  const canShowReturnCheckin =
    visible &&
    Boolean(activeSos) &&
    stage === 'active' &&
    sosStatus === 'SENT' &&
    !isCancelling &&
    !isResolving;

  useEffect(() => {
    if (!canShowReturnCheckin && isReturnCheckinVisible) {
      setIsReturnCheckinVisible(false);
      returnPromptLockRef.current = false;
    }
  }, [canShowReturnCheckin, isReturnCheckinVisible]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextAppState) => {
      const prevAppState = appStateRef.current;
      const returnedToActive =
        (prevAppState === 'background' || prevAppState === 'inactive') &&
        nextAppState === 'active';

      if (nextAppState === 'background' || nextAppState === 'inactive') {
        returnPromptLockRef.current = false;
      }

      if (
        returnedToActive &&
        visible &&
        activeSos &&
        stage === 'active' &&
        sosStatus === 'SENT' &&
        !isCancelling &&
        !isResolving &&
        !returnPromptLockRef.current
      ) {
        returnPromptLockRef.current = true;
        setIsReturnCheckinVisible(true);
      }

      appStateRef.current = nextAppState;
    });

    return () => {
      subscription.remove();
    };
  }, [
    visible,
    activeSos,
    stage,
    sosStatus,
    isCancelling,
    isResolving,
  ]);

  const renderCountdown = () => (
    <View style={styles.centerBlock}>
      <AppText variant="screenTitle" style={styles.title}>
        Activating SOS
      </AppText>
      <AppText variant="display" style={styles.countdown}>
        {Math.max(countdown, 0)}
      </AppText>
      <AppText variant="body" style={styles.subtitle}>
        Stay calm. Help is on the way.
      </AppText>
      <ResponsiveButton
        title="Cancel"
        onPress={handleCancel}
        variant="outline"
        size="large"
        fullWidth
        style={styles.primaryAction}
        accessibilityLabel="Cancel SOS activation"
      />
    </View>
  );

  const renderActivating = () => (
    <View style={styles.centerBlock}>
      <AppText variant="screenTitle" style={styles.title}>
        Activating SOS
      </AppText>
      <ActivityIndicator size="large" color={theme.colors.primary} style={styles.spinner} />
      <AppText variant="body" style={styles.subtitle}>
        Sending your emergency alert...
      </AppText>
    </View>
  );

  const checklist = [
    { label: 'Contacts notified', active: true, show: true },
    { label: 'Sharing location', active: locationAvailable, show: locationAvailable },
    { label: 'Alarm playing', active: alarmPlaying, show: alarmPlaying },
  ].filter((item) => item.show);

  const renderActive = () => (
    <Animated.View style={[styles.centerBlock, { opacity: pulseAnim, transform: [{ scale: pulseAnim }] }]}>
      <AppText variant="screenTitle" style={styles.title}>
        Active SOS
      </AppText>
      {activeSos && (
        <AppText variant="body" style={[styles.subtitle, { marginTop: 8 }]}>ID: {activeSos.sosId}</AppText>
      )}
      <AppText variant="body" style={styles.subtitle}>
        Status: {sosStatus}
      </AppText>

      {/* Phase 8 TODO: replace stub with real ETA from useResponderEta(sosId) + distance calc */}
      <ResponderEta status={sosStatus} sosId={activeSos?.sosId} />

      {isOffline ? (
        <AppText variant="body" style={styles.offlineHint}>
          Offline — SOS updates may be delayed.
        </AppText>
      ) : null}
      {realtimeError ? (
        <AppText variant="body" style={styles.syncHint}>
          Realtime sync issue — using fallback updates.
        </AppText>
      ) : null}
      {isPolling ? (
        <AppText variant="body" style={styles.syncHint}>
          Updating in background...
        </AppText>
      ) : null}
      <View style={styles.checklist}>
        {checklist.map((item) => (
          <View key={item.label} style={styles.checkRow}>
            <MaterialIcons
              name={item.active ? 'check-circle' : 'radio-button-unchecked'}
              size={moderateScale(24)}
              color={item.active ? theme.colors.semantic.success : theme.colors.textMuted}
            />
            <AppText
              variant="body"
              style={[styles.checkLabel, !item.active && styles.checkLabelMuted]}
            >
              {item.label}
            </AppText>
          </View>
        ))}
      </View>
      <ResponsiveButton
        title={isCancelling ? 'Cancelling...' : "Cancel SOS"}
        onPress={handleCancelSos}
        variant="outline"
        size="large"
        fullWidth
        disabled={isCancelling || isResolving || !activeSos || sosStatus !== 'SENT'}
        style={styles.primaryAction}
        accessibilityLabel="Cancel SOS"
      />

      <ResponsiveButton
        title={isResolving ? "Marking Safe..." : "I'm Safe"}
        onPress={handleResolveSos}
        variant="primary"
        size="large"
        fullWidth
        disabled={isResolving || isCancelling || !activeSos || sosStatus !== 'SENT'}
        style={[styles.primaryAction, { marginTop: 8 }]}
        accessibilityLabel="I'm Safe"
      />
      {(isCancelling || isResolving) && (
        <ActivityIndicator size="small" color={theme.colors.primary} style={styles.spinner} />
      )}
    </Animated.View>
  );

  useEffect(() => {
    if (unsubRef.current) {
      unsubRef.current();
      unsubRef.current = null;
    }

    const sosId = activeSos?.sosId;
    terminalHandledRef.current = false;
    if (!sosId) {
      stopPolling();
      return () => {
        if (unsubRef.current) {
          unsubRef.current();
          unsubRef.current = null;
        }
        stopPolling();
      };
    }

    setRealtimeError(null);
    unsubRef.current = subscribeToSosEvent(sosId, {
      onData: async (docData) => {
        if (!isMountedRef.current) return;

        const nextStatus = docData?.status;
        setRealtimeError(null);
        stopPolling();
        if (nextStatus) {
          if (!isMountedRef.current) return;
          setSosStatus(nextStatus);
        }

        if (nextStatus === 'RESOLVED' || nextStatus === 'CANCELLED') {
          if (terminalHandledRef.current) return;
          terminalHandledRef.current = true;
          await AsyncStorage.removeItem(ACTIVE_SOS_KEY);
          if (!isMountedRef.current) return;
          setActiveSos(null);
          if (isMountedRef.current && onClose) {
            onClose();
          }
        }
      },
      onError: (err) => {
        const message = err?.message || 'Realtime sync error';
        if (!isMountedRef.current) return;
        setRealtimeError(message);
        console.log('SOS realtime sync error', err);
        startPolling(sosId);
      },
    });

    return () => {
      if (unsubRef.current) {
        unsubRef.current();
        unsubRef.current = null;
      }
      stopPolling();
    };
  }, [activeSos?.sosId, startPolling, stopPolling]);

  useEffect(() => {
    const sosId = activeSos?.sosId;

    if (!visible || !sosId) {
      stopPolling();
      return;
    }

    if (isOffline) {
      startPolling(sosId);
    }
  }, [activeSos?.sosId, isOffline, visible, startPolling, stopPolling]);

  useEffect(() => {
    return () => {
      stopPolling();
    };
  }, [stopPolling]);

  useEffect(() => {
    // Resume active SOS on modal mount
    (async () => {
      try {
        const stored = await getStoredActiveSOS();
        if (stored) {
          clearCountdownTimer();
          activationRef.current = true;
          setActiveSos(stored);
          setStage('active');
          setSosStatus(stored.status || 'SENT');
        }
      } catch (e) {
        /* ignore */
      }
    })();
  }, [clearCountdownTimer]);

  return (
    <Modal
      visible={visible}
      animationType="fade"
      presentationStyle="fullScreen"
      onRequestClose={handleRequestClose}
    >
      <View style={styles.container}>
        <View
          style={styles.mainContentLayer}
          pointerEvents={isReturnCheckinVisible && canShowReturnCheckin ? 'none' : 'auto'}
        >
          {stage === 'countdown' && renderCountdown()}
          {stage === 'activating' && renderActivating()}
          {stage === 'active' && renderActive()}
        </View>

        {/* ── Resolve celebration overlay ─────────────────────────── */}
        {showResolveOverlay && (
          <View style={styles.resolveOverlayWrap} pointerEvents="none">
            <Animated.View
              style={[
                styles.resolveFlash,
                { opacity: resolveFlashOpacity },
              ]}
            />
            <Animated.View
              style={[
                styles.resolveTextWrap,
                {
                  opacity: resolveTextOpacity,
                  transform: [{ scale: resolveTextScale }],
                },
              ]}
            >
              <MaterialIcons name="check-circle" size={moderateScale(54)} color="#16A34A" />
              <AppText variant="screenTitle" style={styles.resolveLabel}>
                You're Safe!
              </AppText>
            </Animated.View>
          </View>
        )}

        {isReturnCheckinVisible && canShowReturnCheckin && (
          <View style={styles.returnCheckinOverlay} pointerEvents="auto">
            <View style={styles.returnCheckinBackdrop} />
            <View style={styles.returnCheckinCard}>
              <AppText variant="screenTitle" style={styles.returnCheckinTitle}>
                Did you reach help?
              </AppText>
              <AppText variant="body" style={styles.returnCheckinSubtitle}>
                Choose what to do with the active SOS.
              </AppText>

              <ResponsiveButton
                title="I'm Safe"
                onPress={handleReturnResolve}
                variant="primary"
                size="large"
                fullWidth
                disabled={isResolving || isCancelling}
                style={styles.returnCheckinAction}
                accessibilityLabel="Mark SOS as resolved"
              />
              <ResponsiveButton
                title="Cancel SOS"
                onPress={handleReturnCancel}
                variant="outline"
                size="large"
                fullWidth
                disabled={isResolving || isCancelling}
                style={styles.returnCheckinAction}
                accessibilityLabel="Cancel active SOS"
              />
              <ResponsiveButton
                title="Keep SOS Active"
                onPress={closeReturnCheckin}
                variant="outline"
                size="large"
                fullWidth
                disabled={isResolving || isCancelling}
                style={styles.returnCheckinAction}
                accessibilityLabel="Keep active SOS"
              />

              {(isCancelling || isResolving) && (
                <ActivityIndicator size="small" color={theme.colors.primary} style={styles.spinner} />
              )}
            </View>
          </View>
        )}
      </View>
    </Modal>
  );
}

const createStyles = (theme) =>
  StyleSheet.create({
    container: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      paddingHorizontal: spacing.xl,
      paddingBottom: spacing.xxl,
      backgroundColor: theme.colors.background,
    },
    centerBlock: {
      width: '100%',
      maxWidth: moderateScale(420),
      alignItems: 'center',
      gap: spacing.md,
    },
    mainContentLayer: {
      flex: 1,
      width: '100%',
      justifyContent: 'center',
      alignItems: 'center',
    },
    title: {
      color: theme.colors.textPrimary,
      fontWeight: typography.weights.black,
      textAlign: 'center',
    },
    countdown: {
      color: theme.colors.primary,
      fontWeight: typography.weights.black,
      marginTop: spacing.sm,
    },
    subtitle: {
      color: theme.colors.textSecondary,
      textAlign: 'center',
      lineHeight: moderateScale(24),
    },
    offlineHint: {
      color: theme.colors.semantic.warning,
      textAlign: 'center',
      marginTop: spacing.xs,
    },
    syncHint: {
      color: theme.colors.textSecondary,
      textAlign: 'center',
      marginTop: spacing.xs,
    },
    primaryAction: {
      marginTop: spacing.lg,
      minHeight: layout.buttonHeightLarge,
    },
    spinner: {
      marginTop: spacing.md,
    },
    checklist: {
      width: '100%',
      paddingVertical: spacing.md,
      gap: spacing.sm,
    },
    checkRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
      paddingVertical: spacing.xs,
    },
    checkLabel: {
      color: theme.colors.textPrimary,
      fontWeight: typography.weights.semibold,
    },
    checkLabelMuted: {
      color: theme.colors.textMuted,
    },
    returnCheckinOverlay: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      justifyContent: 'center',
      alignItems: 'center',
      paddingHorizontal: spacing.xl,
    },
    returnCheckinBackdrop: {
      ...StyleSheet.absoluteFillObject,
      backgroundColor: 'rgba(0,0,0,0.65)',
    },
    returnCheckinCard: {
      width: '100%',
      maxWidth: moderateScale(420),
      backgroundColor: theme.colors.background,
      borderRadius: borderRadius.xl,
      paddingHorizontal: spacing.lg,
      paddingVertical: spacing.lg,
      alignItems: 'center',
    },
    returnCheckinTitle: {
      color: theme.colors.textPrimary,
      fontWeight: typography.weights.black,
      textAlign: 'center',
      marginBottom: spacing.sm,
    },
    returnCheckinSubtitle: {
      color: theme.colors.textSecondary,
      textAlign: 'center',
      marginBottom: spacing.md,
      lineHeight: moderateScale(22),
    },
    returnCheckinAction: {
      marginTop: spacing.sm,
      minHeight: layout.buttonHeightLarge,
    },
    // ── Resolve celebration ──────────────────────────────────────────
    resolveOverlayWrap: {
      ...StyleSheet.absoluteFillObject,
      justifyContent: 'center',
      alignItems: 'center',
    },
    resolveFlash: {
      ...StyleSheet.absoluteFillObject,
      backgroundColor: '#16A34A',
    },
    resolveTextWrap: {
      alignItems: 'center',
      gap: spacing.md,
    },
    resolveLabel: {
      color: '#16A34A',
      fontWeight: typography.weights.black,
      textAlign: 'center',
    },
  });
