import AsyncStorage from '@react-native-async-storage/async-storage';

const ACTIVITY_LOG_KEY = 'activityLog';
const MAX_EVENTS = 100;

export const EVENT_TYPES = {
  SOS: 'SOS',
  SOS_TRIGGERED: 'sos_triggered',
  SOS_CANCELLED: 'sos_cancelled',
  CONTACT_ADDED: 'contact_added',
  CONTACT_REMOVED: 'contact_removed',
  SHAKE_DETECTED: 'shake_detected',
  LOCATION_PERMISSION_ENABLED: 'location_permission_enabled',
  LOCATION_PERMISSION_DENIED: 'location_permission_denied',
};

const generateEventId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

const isValidEvent = (value) => {
  if (!value || typeof value !== 'object') {
    return false;
  }

  return (
    typeof value.id === 'string'
    && typeof value.type === 'string'
    && typeof value.timestamp === 'string'
  );
};

const parseStoredEvents = (raw) => {
  if (!raw) {
    return [];
  }

  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }

    return parsed.filter(isValidEvent);
  } catch (error) {
    console.error('[ActivityLog] Failed to parse events:', error);
    return [];
  }
};

export const logEvent = async (type, details = {}) => {
  if (!type) {
    console.warn('[ActivityLog] Event type is required');
    return null;
  }

  const event = {
    id: generateEventId(),
    type,
    timestamp: new Date().toISOString(),
    details,
  };

  try {
    const stored = await AsyncStorage.getItem(ACTIVITY_LOG_KEY);
    const events = parseStoredEvents(stored);
    const updated = [event, ...events].slice(0, MAX_EVENTS);
    await AsyncStorage.setItem(ACTIVITY_LOG_KEY, JSON.stringify(updated));
    return event;
  } catch (error) {
    console.error('[ActivityLog] Failed to log event:', error);
    return null;
  }
};

export const getActivityLog = async () => {
  try {
    const stored = await AsyncStorage.getItem(ACTIVITY_LOG_KEY);
    return parseStoredEvents(stored);
  } catch (error) {
    console.error('[ActivityLog] Failed to load events:', error);
    return [];
  }
};

export const clearActivityLog = async () => {
  try {
    await AsyncStorage.setItem(ACTIVITY_LOG_KEY, JSON.stringify([]));
    return true;
  } catch (error) {
    console.error('[ActivityLog] Failed to clear events:', error);
    return false;
  }
};
