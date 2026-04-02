import React, { useCallback, useMemo, useState } from 'react';
import { View, StyleSheet, FlatList, RefreshControl, Alert, TouchableOpacity, Modal } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { MaterialIcons } from '@expo/vector-icons';
import ScreenContainer from '../components/ScreenContainer';
import AppText from '../components/AppText';
import AppHeader from '../components/AppHeader';
import InlineLoader from '../components/InlineLoader';
import EmptyState from '../components/EmptyState';
import { spacing, borderRadius, typography, layout } from '../utils/theme';
import { moderateScale } from '../utils/responsive';
import { useTheme } from '../hooks/useTheme';
import { clearActivityLog, getActivityLog, EVENT_TYPES } from '../services/activityLogService';

const GROUP_ORDER = ['Today', 'Yesterday', 'Earlier'];

const formatTime = (timestamp) => {
  try {
    const date = new Date(timestamp);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch (error) {
    return '';
  }
};

const getGroupLabel = (timestamp) => {
  if (!timestamp) return 'Earlier';
  const eventDate = new Date(timestamp);
  const now = new Date();

  const eventDay = new Date(eventDate.getFullYear(), eventDate.getMonth(), eventDate.getDate());
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diffMs = today - eventDay;
  const diffDays = diffMs / (1000 * 60 * 60 * 24);

  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  return 'Earlier';
};

const EVENT_METADATA = (theme) => ({
  [EVENT_TYPES.SOS_TRIGGERED]: {
    title: 'SOS Triggered',
    icon: 'notification-important',
    color: theme.colors.textSecondary,
  },
  [EVENT_TYPES.SOS_CANCELLED]: {
    title: 'SOS Cancelled',
    icon: 'block',
    color: theme.colors.textMuted,
  },
  [EVENT_TYPES.CONTACT_ADDED]: {
    title: 'Emergency Contact Added',
    icon: 'person-add',
    color: theme.colors.textSecondary,
  },
  [EVENT_TYPES.CONTACT_REMOVED]: {
    title: 'Emergency Contact Removed',
    icon: 'person-remove',
    color: theme.colors.textMuted,
  },
  [EVENT_TYPES.SHAKE_DETECTED]: {
    title: 'Shake Detected',
    icon: 'vibration',
    color: theme.colors.textSecondary,
  },
  [EVENT_TYPES.LOCATION_PERMISSION_ENABLED]: {
    title: 'Location Permission Enabled',
    icon: 'my-location',
    color: theme.colors.textSecondary,
  },
  [EVENT_TYPES.LOCATION_PERMISSION_DENIED]: {
    title: 'Location Permission Denied',
    icon: 'location-off',
    color: theme.colors.textMuted,
  },
});

export default function ActivityScreen() {
  const navigation = useNavigation();
  const { theme } = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const [events, setEvents] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedEvent, setSelectedEvent] = useState(null);

  const metadata = useMemo(() => EVENT_METADATA(theme), [theme]);

  const loadEvents = useCallback(async (options = {}) => {
    const { showSpinner = false } = options;
    try {
      if (showSpinner) {
        setIsLoading(true);
      }
      setRefreshing(true);
      const data = await getActivityLog();
      setEvents(data);
    } catch (error) {
      console.error('Failed to load activity log:', error);
    } finally {
      setRefreshing(false);
      setIsLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadEvents({ showSpinner: true });
    }, [loadEvents])
  );

  const activeSosId = useMemo(() => {
    const latestEmergency = events.find(
      (event) => event.type === EVENT_TYPES.SOS_TRIGGERED || event.type === EVENT_TYPES.SOS_CANCELLED
    );
    if (latestEmergency?.type === EVENT_TYPES.SOS_TRIGGERED) {
      return latestEmergency.id;
    }
    return null;
  }, [events]);

  const groupedData = useMemo(() => {
    if (!events.length) return [];

    const groups = {
      Today: [],
      Yesterday: [],
      Earlier: [],
    };

    events.forEach((event) => {
      const label = getGroupLabel(event.timestamp);
      groups[label].push(event);
    });

    return GROUP_ORDER.reduce((acc, label) => {
      const items = groups[label];
      if (items.length === 0) {
        return acc;
      }

      acc.push({ type: 'header', title: label, key: `header-${label}` });
      items.forEach((event) => {
        acc.push({ type: 'event', event, key: event.id });
      });
      return acc;
    }, []);
  }, [events]);

  const handleClearPress = () => {
    Alert.alert(
      'Clear Activity',
      'Are you sure you want to delete all activity events?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear',
          style: 'destructive',
          onPress: async () => {
            const success = await clearActivityLog();
            if (success) {
              setEvents([]);
            }
          },
        },
      ]
    );
  };

  const handleEventPress = (event) => {
    setSelectedEvent(event);
  };

  const detailContent = useMemo(() => {
    if (!selectedEvent) return null;
    const detail = metadata[selectedEvent.type] || { title: 'Update' };
    const time = formatTime(selectedEvent.timestamp);
    const lines = [];

    if (selectedEvent.details?.name) {
      lines.push(`Contact: ${selectedEvent.details.name}`);
    }
    if (Array.isArray(selectedEvent.details?.contacts) && selectedEvent.details.contacts.length > 0) {
      lines.push(`Contacts notified: ${selectedEvent.details.contacts.join(', ')}`);
    }
    if (selectedEvent.details?.source) {
      lines.push(`Source: ${selectedEvent.details.source}`);
    }

    if (lines.length === 0) {
      lines.push('No additional details');
    }

    return {
      title: detail.title,
      time,
      description: lines.join('\n'),
    };
  }, [metadata, selectedEvent]);

  const renderItem = ({ item, index }) => {
    if (item.type === 'header') {
      return (
        <AppText variant="subheading" style={styles.sectionHeader} accessibilityRole="header">
          {item.title}
        </AppText>
      );
    }

    const event = item.event;
    const detail = metadata[event.type] || {
      title: 'Update',
      icon: 'event-note',
      color: theme.colors.textSecondary,
    };
    const isActiveSos = event.type === EVENT_TYPES.SOS_TRIGGERED && event.id === activeSosId;
    const iconColor = isActiveSos ? theme.colors.danger : detail.color;
    const showDivider = groupedData[index + 1]?.type === 'event';

    return (
      <TouchableOpacity
        style={styles.eventRow}
        onPress={() => handleEventPress(event)}
        accessibilityRole="button"
        accessibilityLabel={detail.title}
        accessibilityHint="Opens event details"
      >
        <View style={styles.iconWrapper}> 
          <MaterialIcons
            name={detail.icon}
            size={moderateScale(22)}
            color={iconColor}
          />
        </View>
        <View style={styles.eventContent}>
          <AppText variant="subheading" style={styles.eventTitle}>
            {detail.title}
          </AppText>
          <AppText variant="body" style={styles.eventTime}>
            {formatTime(event.timestamp)}
          </AppText>
          {event.details?.name ? (
            <AppText variant="body" style={styles.eventDetail}>
              {event.details.name}
            </AppText>
          ) : null}
        </View>
        {showDivider ? <View style={styles.rowDivider} /> : null}
      </TouchableOpacity>
    );
  };

  const listEmptyComponent = (
    <View style={styles.emptyState}>
      <EmptyState
        icon="history"
        title="No recent activity"
        message="Your safety history will appear here"
      />
    </View>
  );

  return (
    <ScreenContainer withPadding={false}>
      <AppHeader
        title="Activity"
        showBack
        onBack={() => navigation.goBack()}
        rightContent={(
          <TouchableOpacity
            onPress={handleClearPress}
            style={styles.clearButton}
            accessibilityRole="button"
            accessibilityLabel="Clear activity"
            accessibilityHint="Deletes all activity after confirmation"
          >
            <MaterialIcons name="delete-outline" size={moderateScale(24)} color={theme.colors.textSecondary} />
          </TouchableOpacity>
        )}
      />

      <FlatList
        data={groupedData}
        keyExtractor={(item) => item.key}
        renderItem={renderItem}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl
            tintColor={theme.colors.textSecondary}
            refreshing={refreshing}
            onRefresh={() => loadEvents()}
          />
        }
        ListEmptyComponent={isLoading ? <InlineLoader /> : listEmptyComponent}
      />

      <Modal
        visible={Boolean(selectedEvent)}
        transparent
        animationType="fade"
        onRequestClose={() => setSelectedEvent(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <AppText variant="screenTitle" style={styles.modalTitle}>
              {detailContent?.title}
            </AppText>
            <AppText variant="body" style={styles.modalTime}>
              {detailContent?.time}
            </AppText>
            <AppText variant="body" style={styles.modalDescription}>
              {detailContent?.description}
            </AppText>
            <TouchableOpacity
              onPress={() => setSelectedEvent(null)}
              accessibilityRole="button"
              accessibilityLabel="Close activity details"
              style={styles.modalCloseButton}
            >
              <AppText variant="button" style={styles.modalCloseText}>
                Close
              </AppText>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </ScreenContainer>
  );
}

const createStyles = (theme) =>
  StyleSheet.create({
    listContent: {
      paddingHorizontal: spacing.xl,
      paddingTop: spacing.base,
      paddingBottom: spacing.xxxl,
      flexGrow: 1,
    },
    sectionHeader: {
      color: theme.colors.textSecondary,
      fontWeight: typography.weights.semibold,
      marginTop: spacing.xl,
      marginBottom: spacing.sm,
    },
    eventRow: {
      position: 'relative',
      flexDirection: 'row',
      alignItems: 'center',
      minHeight: layout.recommendedTouchTarget,
      paddingVertical: spacing.md,
    },
    iconWrapper: {
      width: moderateScale(44),
      height: moderateScale(44),
      borderRadius: borderRadius.round,
      alignItems: 'center',
      justifyContent: 'center',
      marginRight: spacing.lg,
      backgroundColor: theme.colors.inputBackground,
    },
    eventContent: {
      flex: 1,
    },
    eventTitle: {
      color: theme.colors.textPrimary,
      fontWeight: typography.weights.semibold,
    },
    eventTime: {
      color: theme.colors.textSecondary,
      marginTop: spacing.xs,
    },
    eventDetail: {
      color: theme.colors.textMuted,
      marginTop: spacing.xs,
    },
    rowDivider: {
      position: 'absolute',
      left: moderateScale(60),
      right: 0,
      bottom: 0,
      height: 1,
      backgroundColor: theme.colors.border,
    },
    clearButton: {
      width: layout.recommendedTouchTarget,
      height: layout.recommendedTouchTarget,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: borderRadius.round,
    },
    emptyState: {
      flex: 1,
    },
    modalOverlay: {
      flex: 1,
      backgroundColor: theme.colors.overlay,
      justifyContent: 'center',
      padding: spacing.xl,
    },
    modalCard: {
      backgroundColor: theme.colors.background,
      borderRadius: borderRadius.lg,
      padding: spacing.xl,
      borderWidth: 1,
      borderColor: theme.colors.border,
    },
    modalTitle: {
      color: theme.colors.textPrimary,
      fontWeight: typography.weights.bold,
      marginBottom: spacing.xs,
    },
    modalTime: {
      color: theme.colors.textSecondary,
      marginBottom: spacing.md,
    },
    modalDescription: {
      color: theme.colors.textPrimary,
      lineHeight: moderateScale(22),
      marginBottom: spacing.lg,
    },
    modalCloseButton: {
      alignSelf: 'flex-end',
      paddingHorizontal: spacing.lg,
      paddingVertical: spacing.sm,
      borderRadius: borderRadius.round,
      backgroundColor: theme.colors.inputBackground,
      minHeight: layout.recommendedTouchTarget,
      justifyContent: 'center',
    },
    modalCloseText: {
      color: theme.colors.textPrimary,
      fontWeight: typography.weights.semibold,
    },
  });
