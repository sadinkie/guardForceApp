import React from 'react';
import { View, StyleSheet } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import AppText from './AppText';
import { useTheme } from '../hooks/useTheme';
import useResponderEta from '../hooks/useResponderEta';
import { moderateScale } from '../utils/responsive';
import { spacing } from '../utils/theme';

/**
 * ResponderEta — Shows a lightweight ETA pill when status is RESPONDER_EN_ROUTE.
 *
 * Renders nothing for any other status.
 *
 * ── Phase 8 TODO ────────────────────────────────────────────────────
 * Wire useResponderEta to real distance calculation so the ETA updates
 * in real-time as the responder approaches.
 * ────────────────────────────────────────────────────────────────────
 *
 * @param {{ status: string, sosId?: string }} props
 */
export default function ResponderEta({ status, sosId }) {
  const { theme } = useTheme();
  const { etaLabel } = useResponderEta(sosId);

  if (status !== 'RESPONDER_EN_ROUTE') return null;

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.surface }]}>
      <MaterialIcons
        name="schedule"
        size={moderateScale(16)}
        color="#2563EB"
      />
      <AppText
        variant="caption"
        style={styles.label}
      >
        {etaLabel}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: 12,
    marginTop: spacing.xs,
  },
  label: {
    color: '#2563EB',
    fontSize: moderateScale(13),
    fontWeight: '600',
  },
});
