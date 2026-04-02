/**
 * SOSStatusBadge — Displays the current SOS status as a colored pill/badge
 * with an icon and descriptive text.
 *
 * @module SOSStatusBadge
 *
 * @description
 * A reusable, memoized badge component that maps SOS lifecycle statuses to
 * distinct visual presentations (color, icon, label). Designed for at-a-glance
 * recognition during high-stress emergency situations.
 *
 * Supported statuses:
 *  - ACTIVE         → red pill, exclamation-triangle icon, "SOS ACTIVE"
 *  - DISPATCHED     → orange pill, dispatch icon, "Dispatched"
 *  - RESPONDER_EN_ROUTE → blue pill, walking-person icon, "Responder En Route"
 *  - RESOLVED       → green pill, check icon, "You're Safe"
 *  - CANCELLED      → gray pill, close icon, "Cancelled"
 *
 * Edge cases:
 *  - Unknown / undefined / null status renders a neutral gray "Unknown" badge
 *    so the UI never crashes during an emergency.
 *  - The component is wrapped in React.memo to avoid unnecessary re-renders
 *    when parent state changes but the badge props remain identical.
 *
 * @example
 * <SOSStatusBadge status="ACTIVE" />
 * <SOSStatusBadge status="RESOLVED" size="small" showIcon={false} />
 *
 * @typedef {'ACTIVE' | 'DISPATCHED' | 'RESPONDER_EN_ROUTE' | 'RESOLVED' | 'CANCELLED'} SOSStatus
 * @typedef {'small' | 'medium' | 'large'} BadgeSize
 *
 * @typedef {Object} SOSStatusBadgeProps
 * @property {SOSStatus | string} status - Current SOS lifecycle status.
 * @property {BadgeSize}          [size='medium']   - Visual size preset.
 * @property {boolean}            [showIcon=true]    - Whether to render the status icon.
 */

import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { MaterialIcons, MaterialCommunityIcons } from '@expo/vector-icons';
import AppText from './AppText';
import { spacing, borderRadius, shadows, fontSize, typography } from '../utils/theme';
import { moderateScale } from '../utils/responsive';

// ─── Status → visual config mapping ────────────────────────────────────────────

/**
 * @typedef {Object} StatusConfig
 * @property {string} backgroundColor
 * @property {string} textColor
 * @property {string} label
 * @property {string} iconName
 * @property {'MaterialIcons' | 'MaterialCommunityIcons'} iconFamily
 */

/** @type {Record<string, StatusConfig>} */
const STATUS_MAP = {
  ACTIVE: {
    backgroundColor: '#DC2626',
    textColor: '#FFFFFF',
    label: 'SOS ACTIVE',
    iconName: 'warning',
    iconFamily: 'MaterialIcons',
  },
  DISPATCHED: {
    backgroundColor: '#EA580C',
    textColor: '#FFFFFF',
    label: 'Dispatched',
    iconName: 'send',
    iconFamily: 'MaterialIcons',
  },
  RESPONDER_EN_ROUTE: {
    backgroundColor: '#2563EB',
    textColor: '#FFFFFF',
    label: 'Responder En Route',
    iconName: 'walk',
    iconFamily: 'MaterialCommunityIcons',
  },
  RESOLVED: {
    backgroundColor: '#16A34A',
    textColor: '#FFFFFF',
    label: "You're Safe",
    iconName: 'check-circle',
    iconFamily: 'MaterialIcons',
  },
  CANCELLED: {
    backgroundColor: '#6B7280',
    textColor: '#FFFFFF',
    label: 'Cancelled',
    iconName: 'cancel',
    iconFamily: 'MaterialIcons',
  },
};

/** Fallback for unknown / null / undefined statuses */
const UNKNOWN_CONFIG = {
  backgroundColor: '#6B7280',
  textColor: '#FFFFFF',
  label: 'Unknown',
  iconName: 'help-outline',
  iconFamily: 'MaterialIcons',
};

// ─── Size presets ───────────────────────────────────────────────────────────────

/** @type {Record<BadgeSize, { paddingH: number, paddingV: number, iconSize: number, fontSize: number }>} */
const SIZE_PRESETS = {
  small: {
    paddingH: spacing.sm,
    paddingV: moderateScale(3),
    iconSize: moderateScale(14),
    fontSize: moderateScale(11),
  },
  medium: {
    paddingH: spacing.md,
    paddingV: moderateScale(5),
    iconSize: moderateScale(18),
    fontSize: moderateScale(13),
  },
  large: {
    paddingH: spacing.base,
    paddingV: spacing.sm,
    iconSize: moderateScale(22),
    fontSize: moderateScale(16),
  },
};

// ─── Icon renderer ──────────────────────────────────────────────────────────────

/** Renders the correct icon family component for a given config. */
function StatusIcon({ config, size, color }) {
  if (config.iconFamily === 'MaterialCommunityIcons') {
    return (
      <MaterialCommunityIcons
        name={config.iconName}
        size={size}
        color={color}
        accessibilityElementsHidden
      />
    );
  }
  return (
    <MaterialIcons
      name={config.iconName}
      size={size}
      color={color}
      accessibilityElementsHidden
    />
  );
}

// ─── Component ──────────────────────────────────────────────────────────────────

/**
 * Colored pill badge that communicates the current SOS status at a glance.
 *
 * @param {SOSStatusBadgeProps} props
 * @returns {React.ReactElement}
 */
function SOSStatusBadge({ status, size = 'medium', showIcon = true }) {
  const config = STATUS_MAP[status] ?? UNKNOWN_CONFIG;
  const preset = SIZE_PRESETS[size] ?? SIZE_PRESETS.medium;
  const prevStatusRef = useRef(status);

  // ── Entrance + transition animation ───────────────────────────────
  const scaleAnim = useRef(new Animated.Value(0.85)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Animate in on mount / status change
    scaleAnim.setValue(0.85);
    opacityAnim.setValue(0.3);

    const anim = Animated.parallel([
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 6,
        tension: 120,
        useNativeDriver: true,
      }),
      Animated.timing(opacityAnim, {
        toValue: 1,
        duration: 250,
        useNativeDriver: true,
      }),
    ]);
    anim.start();

    prevStatusRef.current = status;

    return () => anim.stop();
  }, [status, scaleAnim, opacityAnim]);

  /** Memoize dynamic style object to avoid allocation on every render. */
  const pillStyle = useMemo(
    () => ({
      backgroundColor: config.backgroundColor,
      paddingHorizontal: preset.paddingH,
      paddingVertical: preset.paddingV,
    }),
    [config.backgroundColor, preset.paddingH, preset.paddingV],
  );

  return (
    <Animated.View
      style={[
        styles.pill,
        pillStyle,
        shadows.small,
        { opacity: opacityAnim, transform: [{ scale: scaleAnim }] },
      ]}
      accessibilityRole="text"
      accessibilityLabel={`SOS status: ${config.label}`}
    >
      {showIcon && (
        <StatusIcon
          config={config}
          size={preset.iconSize}
          color={config.textColor}
        />
      )}
      <AppText
        style={[
          styles.label,
          {
            color: config.textColor,
            fontSize: preset.fontSize,
            marginLeft: showIcon ? moderateScale(6) : 0,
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
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    borderRadius: borderRadius.round,
  },
  label: {
    fontWeight: typography.weights.bold,
    letterSpacing: 0.3,
  },
});

// Memoize to prevent re-renders when parent state changes but props are stable.
export const MemoizedSOSStatusBadge = React.memo(SOSStatusBadge);
export default React.memo(SOSStatusBadge);
