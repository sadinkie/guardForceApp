import React, { useEffect, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import * as Location from 'expo-location';
import ScreenContainer from '../components/ScreenContainer';
import AppText from '../components/AppText';
import { useTheme } from '../hooks/useTheme';
import { borderRadius, fontSize, spacing, typography } from '../utils/theme';
import { subscribeToNetworkStatus } from '../services/networkService';

const formatDateTime = (value) => {
  try {
    if (typeof value?.toDate === 'function') {
      const date = value.toDate();
      return date instanceof Date && !Number.isNaN(date.getTime()) ? date.toLocaleString() : 'Unknown time';
    }

    if (value instanceof Date) {
      return !Number.isNaN(value.getTime()) ? value.toLocaleString() : 'Unknown time';
    }

    return 'Unknown time';
  } catch {
    return 'Unknown time';
  }
};

const getBadgeColors = (theme, status) => {
  const normalized = String(status || '').toLowerCase();

  if (normalized === 'resolved') {
    return {
      backgroundColor: theme.colors.surface,
      textColor: theme.colors.semantic.success,
    };
  }

  if (normalized === 'cancelled' || normalized === 'canceled') {
    return {
      backgroundColor: theme.colors.inputBackground,
      textColor: theme.colors.textSecondary,
    };
  }

  return {
    backgroundColor: theme.colors.primaryLight,
    textColor: theme.colors.onPrimary,
  };
};

const getFriendlyStatusLabel = (status) => {
  const normalized = String(status || '').toUpperCase();

  if (normalized === 'CREATED') return 'Created';
  if (normalized === 'NOTIFICATIONS_SENT' || normalized === 'SENT') return 'Alert sent';
  if (normalized === 'CANCELLED') return 'Cancelled';
  if (normalized === 'RESOLVED') return 'Resolved';
  if (normalized === 'FAILED') return 'Failed';

  return 'Created';
};

const getDeliverySummary = (deliverySummary) => {
  const trustedCount = Number.isFinite(deliverySummary?.trustedCount) ? deliverySummary.trustedCount : 0;
  const dispatchCount = Number.isFinite(deliverySummary?.dispatchCount) ? deliverySummary.dispatchCount : 0;
  const patrollerCount = Number.isFinite(deliverySummary?.patrollerCount) ? deliverySummary.patrollerCount : 0;
  const totalCount = Number.isFinite(deliverySummary?.totalCount)
    ? deliverySummary.totalCount
    : trustedCount + dispatchCount + patrollerCount;

  return { trustedCount, dispatchCount, patrollerCount, totalCount };
};

const getLocationInfo = (location) => {
  if (!location || typeof location !== 'object') {
    return { shared: false, latitude: null, longitude: null };
  }

  const latitude = location.lat ?? location.latitude;
  const longitude = location.lng ?? location.longitude;
  const shared = Number.isFinite(latitude) && Number.isFinite(longitude);

  return { shared, latitude: shared ? latitude : null, longitude: shared ? longitude : null };
};

export default function SOSHistoryDetailScreen({ route }) {
  const { theme } = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const [resolvedAddress, setResolvedAddress] = useState(null);
  const [addressError, setAddressError] = useState(null);
  const [isOffline, setIsOffline] = useState(false);

  const item = route?.params?.item || null;
  const sosId = route?.params?.sosId || item?.id || item?.sosId || 'Unknown';
  const badge = getBadgeColors(theme, item?.status);
  const friendlyStatus = getFriendlyStatusLabel(item?.status);
  const summary = getDeliverySummary(item?.deliverySummary);
  const location = getLocationInfo(item?.location);
  const smsErrors = Array.isArray(item?.smsLastErrors) ? item.smsLastErrors : [];

  useEffect(() => {
    const unsub = subscribeToNetworkStatus((isOnline) => setIsOffline(!isOnline));
    return () => {
      if (unsub) {
        unsub();
      }
    };
  }, []);

  useEffect(() => {
    let isMounted = true;

    const loadAddress = async () => {
      if (!location.shared) {
        if (isMounted) {
          setResolvedAddress(null);
          setAddressError(null);
        }
        return;
      }

      if (isOffline) {
        if (isMounted) {
          setResolvedAddress(null);
          setAddressError('offline');
        }
        return;
      }

      try {
        setAddressError(null);
        const results = await Location.reverseGeocodeAsync({
          latitude: location.latitude,
          longitude: location.longitude,
        });

        const first = Array.isArray(results) ? results[0] : null;

        if (!first) {
          if (isMounted) {
            setResolvedAddress(null);
          }
          return;
        }

        const primary = [first.name, first.street]
          .filter((part) => typeof part === 'string' && part.trim().length > 0)
          .join(' ')
          .trim();

        const city = typeof first.city === 'string' && first.city.trim().length > 0 ? first.city.trim() : null;
        const region = typeof first.region === 'string' && first.region.trim().length > 0 ? first.region.trim() : null;
        const country = typeof first.country === 'string' && first.country.trim().length > 0 ? first.country.trim() : null;

        const preferred = [primary || null, city, region].filter(Boolean).join(', ').trim();
        const fallback = [city, region, country].filter(Boolean).join(', ').trim();
        const formatted = preferred || fallback || null;

        if (isMounted) {
          setResolvedAddress(formatted);
        }
      } catch (error) {
        if (isMounted) {
          setResolvedAddress(null);
          setAddressError('unavailable');
        }
      }
    };

    loadAddress();

    return () => {
      isMounted = false;
    };
  }, [sosId, location.shared, location.latitude, location.longitude, isOffline]);

  return (
    <ScreenContainer>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.card}>
          <View style={styles.statusSection}>
            <AppText style={styles.sectionTitle}>Status</AppText>
            <View style={styles.topRow}>
              <View style={[styles.badge, { backgroundColor: badge.backgroundColor }]}>
                <AppText style={[styles.badgeText, { color: badge.textColor }]}>
                  {item?.status || 'UNKNOWN'}
                </AppText>
              </View>
              <AppText style={styles.statusValue}>{friendlyStatus}</AppText>
            </View>
          </View>

          <View style={styles.section}>
            <AppText style={styles.sectionTitle}>SOS Details</AppText>
            <AppText style={styles.label}>Created</AppText>
            <AppText style={styles.value}>{formatDateTime(item?.createdAt)}</AppText>
            <AppText style={styles.label}>SOS ID</AppText>
            <AppText style={styles.value}>{sosId}</AppText>
            <AppText style={styles.label}>User</AppText>
            <AppText style={styles.value}>{item?.userId || 'Unknown'}</AppText>
            <AppText style={styles.label}>Auth Mode</AppText>
            <AppText style={styles.value}>{item?.authMode || 'Unknown'}</AppText>
            {item?.lastUpdatedAt ? (
              <>
                <AppText style={styles.label}>Last updated</AppText>
                <AppText style={styles.value}>{formatDateTime(item?.lastUpdatedAt)}</AppText>
              </>
            ) : null}
          </View>

          <View style={styles.section}>
            <AppText style={styles.sectionTitle}>Notifications</AppText>
            <View style={styles.kvRow}>
              <AppText style={styles.kvLabel}>Contacts</AppText>
              <AppText style={styles.value}>{summary.trustedCount}</AppText>
            </View>
            <View style={styles.kvRow}>
              <AppText style={styles.kvLabel}>Dispatch</AppText>
              <AppText style={styles.value}>{summary.dispatchCount}</AppText>
            </View>
            <View style={styles.kvRow}>
              <AppText style={styles.kvLabel}>Patrollers</AppText>
              <AppText style={styles.value}>{summary.patrollerCount}</AppText>
            </View>
            <View style={styles.kvRow}>
              <AppText style={styles.kvLabel}>Total</AppText>
              <AppText style={styles.value}>{summary.totalCount}</AppText>
            </View>
          </View>

          <View style={styles.section}>
            <AppText style={styles.sectionTitle}>Location</AppText>
            <AppText style={styles.value}>{location.shared ? 'Location shared' : 'Location not available'}</AppText>
            {location.shared ? (
              <>
                {resolvedAddress ? (
                  <AppText style={styles.addressText}>{resolvedAddress}</AppText>
                ) : (
                  <AppText style={styles.addressText}>
                    {isOffline ? 'Address unavailable (offline)' : 'Address unavailable'}
                  </AppText>
                )}
                <AppText style={styles.value}>Lat: {location.latitude} • Lng: {location.longitude}</AppText>
              </>
            ) : null}
          </View>

          {(typeof item?.smsSent === 'boolean' || Number.isFinite(item?.smsSuccessCount) || item?.smsSentAt || smsErrors.length > 0) ? (
            <View style={styles.section}>
              <AppText style={styles.sectionTitle}>SMS</AppText>
              {typeof item?.smsSent === 'boolean' ? (
                <View style={styles.kvRow}>
                  <AppText style={styles.kvLabel}>Sent</AppText>
                  <AppText style={styles.value}>{item.smsSent ? 'Yes' : 'No'}</AppText>
                </View>
              ) : null}
              {Number.isFinite(item?.smsSuccessCount) ? (
                <View style={styles.kvRow}>
                  <AppText style={styles.kvLabel}>Success count</AppText>
                  <AppText style={styles.value}>{item.smsSuccessCount}</AppText>
                </View>
              ) : null}
              {item?.smsSentAt ? (
                <>
                  <AppText style={styles.label}>Sent at</AppText>
                  <AppText style={styles.value}>{formatDateTime(item.smsSentAt)}</AppText>
                </>
              ) : null}
              {smsErrors.length > 0 ? (
                <>
                  <AppText style={styles.label}>Errors</AppText>
                  {smsErrors.map((error, index) => (
                    <AppText key={`${sosId}-sms-error-${index}`} style={styles.value}>• {String(error)}</AppText>
                  ))}
                </>
              ) : null}
            </View>
          ) : null}
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}

const createStyles = (theme) =>
  StyleSheet.create({
    content: {
      padding: spacing.md,
    },
    card: {
      borderWidth: 1,
      borderColor: theme.colors.border,
      borderRadius: borderRadius.md,
      backgroundColor: theme.colors.card,
      padding: spacing.md,
    },
    statusSection: {
      gap: spacing.xs,
    },
    topRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: spacing.sm,
    },
    badge: {
      alignSelf: 'flex-start',
      borderRadius: 999,
      paddingHorizontal: spacing.sm,
      paddingVertical: spacing.xs,
    },
    badgeText: {
      fontSize: fontSize.xs,
      fontWeight: typography.weights.bold,
    },
    section: {
      gap: spacing.xs,
      marginTop: spacing.lg,
    },
    sectionTitle: {
      color: theme.colors.textPrimary,
      fontSize: fontSize.base,
      fontWeight: typography.weights.bold,
      marginBottom: spacing.xs,
    },
    label: {
      color: theme.colors.textSecondary,
      fontSize: fontSize.xs,
      fontWeight: typography.weights.bold,
    },
    value: {
      color: theme.colors.textPrimary,
      fontSize: fontSize.sm,
    },
    statusValue: {
      color: theme.colors.textPrimary,
      fontSize: fontSize.base,
      fontWeight: typography.weights.bold,
    },
    kvRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: spacing.sm,
    },
    kvLabel: {
      color: theme.colors.textSecondary,
      fontSize: fontSize.xs,
    },
    addressText: {
      color: theme.colors.textSecondary,
      fontSize: fontSize.xs,
    },
  });
