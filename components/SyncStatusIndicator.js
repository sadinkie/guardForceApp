/**
 * SyncStatusIndicator — A thin banner/pill that communicates the data-sync
 * health to the user so they know whether displayed SOS information is fresh
 * or potentially stale.
 *
 * @module SyncStatusIndicator
 *
 * @description
 * Combines network reachability (via networkService) with the persisted last-sync
 * timestamp (via syncTracker / AsyncStorage) to derive one of four visual states:
 *
 *  1. **SYNCED**  — online & recently synced → green pill, auto-hides after a few seconds.
 *  2. **SYNCING** — online but no recent sync yet → spinning loader + "Syncing…".
 *  3. **OFFLINE** — device has no connectivity → yellow pill + "Offline — last synced X min ago".
 *  4. **STALE**   — offline for > 5 min → bolder orange/red warning.
 *
 * The component reads `lastSyncTime` from AsyncStorage on mount (offline-first),
 * then updates it whenever the parent calls `recordSync()` through the syncTracker
 * service. A 1-minute interval re-evaluates the "X min ago" label.
 *
 * All subscriptions (NetInfo, interval) are cleaned up on unmount.
 *
 * @typedef {'SYNCED' | 'SYNCING' | 'OFFLINE' | 'STALE'} SyncState
 *
 * @typedef {Object} SyncStatusIndicatorProps
 * @property {number|null} [lastSyncTime]  - Epoch ms of last successful Firestore read/write.
 *                                            If omitted the component reads from AsyncStorage.
 * @property {boolean}     [alwaysShow=false] - Keep the pill visible even when SYNCED.
 * @property {Object}      [style]         - Additional container style overrides.
 *
 * @example
 * <SyncStatusIndicator />
 * <SyncStatusIndicator lastSyncTime={sosData?.lastSyncTime} alwaysShow />
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Animated, StyleSheet, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useTheme } from '../hooks/useTheme';
import AppText from './AppText';
import { subscribeToNetworkStatus } from '../services/networkService';
import { getLastSyncTime } from '../services/syncTracker';
import { spacing, borderRadius, shadows, typography } from '../utils/theme';
import { moderateScale } from '../utils/responsive';

// ─── Constants ──────────────────────────────────────────────────────────────────

/** How many ms without sync before we consider data "stale" (5 minutes). */
const STALE_THRESHOLD_MS = 5 * 60 * 1000;

/** How long the "Synced" pill stays visible before fading out (seconds). */
const SYNCED_DISPLAY_SECONDS = 4;

/** Interval at which "X min ago" recalculates (ms). */
const TICK_INTERVAL_MS = 30_000;

// ─── Helpers ────────────────────────────────────────────────────────────────────

/**
 * Produce a human-friendly "X min ago" or "X hr ago" string.
 * @param {number|null} epochMs
 * @returns {string}
 */
function timeAgo(epochMs) {
  if (!epochMs) return 'unknown';
  const diffMs = Date.now() - epochMs;
  if (diffMs < 0) return 'just now';

  const seconds = Math.floor(diffMs / 1000);
  if (seconds < 60) return 'just now';

  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} min ago`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hr ago`;

  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

/**
 * Derive the visual sync-state from connectivity + last sync timestamp.
 * @param {boolean} isOnline
 * @param {number|null} lastSync
 * @returns {SyncState}
 */
function deriveSyncState(isOnline, lastSync) {
  if (!isOnline) {
    if (!lastSync || Date.now() - lastSync > STALE_THRESHOLD_MS) return 'STALE';
    return 'OFFLINE';
  }
  // Online
  if (!lastSync) return 'SYNCING';
  if (Date.now() - lastSync > STALE_THRESHOLD_MS) return 'SYNCING';
  return 'SYNCED';
}

// ─── Visual config per state ────────────────────────────────────────────────────

/**
 * @typedef {Object} StateConfig
 * @property {string} bg   - Background colour
 * @property {string} fg   - Foreground / text colour
 * @property {string} icon - MaterialIcons name
 * @property {string} label
 * @property {boolean} showSpinner
 */

/** @param {number|null} lastSync */
const STATE_CONFIG_BUILDERS = {
  /** @returns {StateConfig} */
  SYNCED: () => ({
    bg: '#16A34A',
    fg: '#FFFFFF',
    icon: 'cloud-done',
    label: 'Synced',
    showSpinner: false,
  }),
  /** @returns {StateConfig} */
  SYNCING: () => ({
    bg: '#2563EB',
    fg: '#FFFFFF',
    icon: 'cloud-upload',
    label: 'Syncing…',
    showSpinner: true,
  }),
  /** @returns {StateConfig} */
  OFFLINE: (lastSync) => ({
    bg: '#EAB308',
    fg: '#1C1C1C',
    icon: 'cloud-off',
    label: `Offline — last synced ${timeAgo(lastSync)}`,
    showSpinner: false,
  }),
  /** @returns {StateConfig} */
  STALE: (lastSync) => ({
    bg: '#DC2626',
    fg: '#FFFFFF',
    icon: 'warning',
    label: `Offline — last synced ${timeAgo(lastSync)}`,
    showSpinner: false,
  }),
};

// ─── Component ──────────────────────────────────────────────────────────────────

function SyncStatusIndicator({ lastSyncTime: lastSyncProp = null, alwaysShow = false, style }) {
  const { theme } = useTheme();

  // ── State ──────────────────────────────────────────────────────────────
  const [isOnline, setIsOnline] = useState(true);
  const [lastSync, setLastSync] = useState(lastSyncProp);
  const [tick, setTick] = useState(0); // forces "X min ago" refresh
  const [visible, setVisible] = useState(false);

  // Animated opacity for auto-hide when SYNCED
  const opacity = useRef(new Animated.Value(0)).current;
  const hideTimer = useRef(null);

  // ── Bootstrap: read persisted timestamp (offline-first) ────────────────
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const stored = await getLastSyncTime();
      if (!cancelled && stored && !lastSyncProp) {
        setLastSync(stored);
      }
    })();
    return () => { cancelled = true; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Honour prop updates ────────────────────────────────────────────────
  useEffect(() => {
    if (lastSyncProp) setLastSync(lastSyncProp);
  }, [lastSyncProp]);

  // ── Subscribe to network changes ──────────────────────────────────────
  useEffect(() => {
    const unsubscribe = subscribeToNetworkStatus((online) => {
      setIsOnline(online);
    });
    return () => {
      if (typeof unsubscribe === 'function') unsubscribe();
    };
  }, []);

  // ── Periodic tick for "X min ago" label ───────────────────────────────
  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), TICK_INTERVAL_MS);
    return () => clearInterval(id);
  }, []);

  // ── Derive state ──────────────────────────────────────────────────────
  const syncState = useMemo(
    () => deriveSyncState(isOnline, lastSync),
    [isOnline, lastSync, tick], // tick dependency re-evaluates threshold
  );

  const config = useMemo(
    () => STATE_CONFIG_BUILDERS[syncState](lastSync),
    [syncState, lastSync, tick],
  );

  // ── Visibility & animation ────────────────────────────────────────────
  useEffect(() => {
    if (hideTimer.current) clearTimeout(hideTimer.current);

    if (syncState === 'SYNCED' && !alwaysShow) {
      // Show briefly, then fade out
      setVisible(true);
      Animated.timing(opacity, { toValue: 1, duration: 200, useNativeDriver: true }).start();

      hideTimer.current = setTimeout(() => {
        Animated.timing(opacity, { toValue: 0, duration: 400, useNativeDriver: true }).start(
          () => setVisible(false),
        );
      }, SYNCED_DISPLAY_SECONDS * 1000);
    } else if (syncState === 'SYNCED' && alwaysShow) {
      setVisible(true);
      Animated.timing(opacity, { toValue: 1, duration: 200, useNativeDriver: true }).start();
    } else {
      // SYNCING / OFFLINE / STALE — always visible
      setVisible(true);
      Animated.timing(opacity, { toValue: 1, duration: 200, useNativeDriver: true }).start();
    }

    return () => {
      if (hideTimer.current) clearTimeout(hideTimer.current);
    };
  }, [syncState, alwaysShow, opacity]);

  // ── Render nothing when hidden ────────────────────────────────────────
  if (!visible) return null;

  const isStale = syncState === 'STALE';

  return (
    <Animated.View
      pointerEvents="none"
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      accessibilityLabel={config.label}
      style={[
        styles.container,
        shadows.small,
        { backgroundColor: config.bg, opacity },
        style,
      ]}
    >
      {config.showSpinner ? (
        <ActivityIndicator
          size="small"
          color={config.fg}
          style={styles.spinner}
        />
      ) : (
        <MaterialIcons
          name={config.icon}
          size={moderateScale(isStale ? 18 : 16)}
          color={config.fg}
          style={styles.icon}
        />
      )}

      <AppText
        style={[
          styles.label,
          {
            color: config.fg,
            fontWeight: isStale
              ? typography.weights.extrabold
              : typography.weights.semibold,
            fontSize: moderateScale(isStale ? 13 : 12),
          },
        ]}
        numberOfLines={1}
      >
        {config.label}
      </AppText>
    </Animated.View>
  );
}

// ─── Styles ─────────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: moderateScale(5),
    borderRadius: borderRadius.round,
    marginVertical: spacing.xs,
  },
  icon: {
    marginRight: moderateScale(6),
  },
  spinner: {
    marginRight: moderateScale(6),
  },
  label: {
    letterSpacing: 0.2,
  },
});

export default React.memo(SyncStatusIndicator);
