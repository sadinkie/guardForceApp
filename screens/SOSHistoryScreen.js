import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import ScreenContainer from '../components/ScreenContainer';
import AppText from '../components/AppText';
import { useTheme } from '../hooks/useTheme';
import { getUserSosHistory } from '../services/sosHistoryService';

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

  if (normalized === 'CREATED') {
    return 'Created';
  }

  if (normalized === 'NOTIFICATIONS_SENT' || normalized === 'SENT') {
    return 'Alert sent';
  }

  if (normalized === 'CANCELLED') {
    return 'Cancelled';
  }

  if (normalized === 'RESOLVED') {
    return 'Resolved';
  }

  if (normalized === 'FAILED') {
    return 'Failed';
  }

  return 'Created';
};

const getDeliverySummaryCounts = (deliverySummary) => {
  const trustedCount = Number.isFinite(deliverySummary?.trustedCount)
    ? deliverySummary.trustedCount
    : 0;
  const dispatchCount = Number.isFinite(deliverySummary?.dispatchCount)
    ? deliverySummary.dispatchCount
    : 0;
  const patrollerCount = Number.isFinite(deliverySummary?.patrollerCount)
    ? deliverySummary.patrollerCount
    : 0;

  return {
    trustedCount,
    dispatchCount,
    patrollerCount,
  };
};

const hasSharedLocation = (location) => {
  if (!location || typeof location !== 'object') {
    return false;
  }

  const latitude = location.lat ?? location.latitude;
  const longitude = location.lng ?? location.longitude;

  return Number.isFinite(latitude) && Number.isFinite(longitude);
};

export default function SOSHistoryScreen() {
  const navigation = useNavigation();
  const { theme } = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const [history, setHistory] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    const loadHistory = async () => {
      try {
        setIsLoading(true);
        const items = await getUserSosHistory();

        if (isMounted) {
          setHistory(items || []);
          setIsLoading(false);
        }
      } catch (error) {
        console.log('Failed to load SOS history:', error);
        if (isMounted) {
          setHistory([]);
          setIsLoading(false);
        }
      }
    };

    loadHistory();

    return () => {
      isMounted = false;
    };
  }, []);

  const renderItem = ({ item }) => {
    const badge = getBadgeColors(theme, item?.status);
    const friendlyStatus = getFriendlyStatusLabel(item?.status);
    const { trustedCount, dispatchCount, patrollerCount } = getDeliverySummaryCounts(item?.deliverySummary);
    const locationText = hasSharedLocation(item?.location) ? 'Location: Shared' : 'Location: Not shared';

    return (
      <Pressable
        onPress={() => navigation.navigate('SOSHistoryDetail', { item, sosId: item?.id })}
        style={styles.item}
        accessibilityRole="button"
        accessibilityLabel={`SOS ${item?.id || ''}`}
        accessibilityHint="Opens SOS details"
      >
        <View style={styles.topRow}>
          <View style={[styles.badge, { backgroundColor: badge.backgroundColor }]}>
            <AppText style={[styles.badgeText, { color: badge.textColor }]}>
              {item?.status || 'UNKNOWN'}
            </AppText>
          </View>
          <AppText style={styles.createdAt}>{formatDateTime(item.createdAt)}</AppText>
        </View>

        <AppText style={styles.statusLabel}>{friendlyStatus}</AppText>
        <AppText style={styles.metaText}>
          Notified: {trustedCount} contacts • {dispatchCount} dispatch • {patrollerCount} patrollers
        </AppText>
        <AppText style={styles.metaText}>{locationText}</AppText>
        <AppText style={styles.sosId}>ID: {item.id}</AppText>
      </Pressable>
    );
  };

  if (isLoading) {
    return (
      <ScreenContainer>
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
        </View>
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer>
      <FlatList
        data={history}
        keyExtractor={(item) => String(item.id)}
        renderItem={renderItem}
        contentContainerStyle={history.length === 0 ? styles.centered : styles.listContent}
        ListEmptyComponent={<AppText style={styles.emptyText}>No SOS history yet</AppText>}
      />
    </ScreenContainer>
  );
}

const createStyles = (theme) =>
  StyleSheet.create({
    centered: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: 16,
    },
    listContent: {
      padding: 16,
    },
    item: {
      borderWidth: 1,
      borderColor: theme.colors.border,
      borderRadius: 10,
      padding: 12,
      backgroundColor: theme.colors.card,
      marginBottom: 12,
    },
    topRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 8,
      gap: 8,
    },
    badge: {
      alignSelf: 'flex-start',
      borderRadius: 999,
      paddingHorizontal: 10,
      paddingVertical: 4,
    },
    badgeText: {
      fontSize: 12,
      fontWeight: '700',
    },
    createdAt: {
      color: theme.colors.textPrimary,
      fontSize: 13,
    },
    statusLabel: {
      color: theme.colors.textPrimary,
      fontSize: 16,
      fontWeight: '700',
      marginBottom: 4,
    },
    metaText: {
      color: theme.colors.textSecondary,
      marginBottom: 2,
    },
    sosId: {
      color: theme.colors.textSecondary,
      fontSize: 12,
      marginTop: 6,
    },
    emptyText: {
      color: theme.colors.textSecondary,
      textAlign: 'center',
    },
  });