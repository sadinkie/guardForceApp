import { functions } from './firebaseClient';
import { getAuth } from 'firebase/auth';
import * as Application from 'expo-application';
import { getOrCreateDeviceId, getGuestUserId } from './deviceIdentity';
import AsyncStorage from '@react-native-async-storage/async-storage';
console.log("EXPO_PUBLIC_DEV_HOST =", process.env.EXPO_PUBLIC_DEV_HOST);

const ACTIVE_SOS_KEY = 'activeSos';

const FUNCTIONS_REGION = process.env.EXPO_PUBLIC_FIREBASE_FUNCTIONS_REGION || 'africa-south1';
const PROJECT_ID =
  process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID ||
  functions.app?.options?.projectId ||
  'ce-guard-force-cda48';

const getFunctionBaseUrl = () => {
  if (__DEV__) {
    const devHost = process.env.EXPO_PUBLIC_DEV_HOST;

    if (!devHost) {
      throw new Error(
        'Missing EXPO_PUBLIC_DEV_HOST. Set it to your PC LAN IP (example: 192.168.1.50).',
      );
    }

    return `http://${devHost}:5001/${PROJECT_ID}/${FUNCTIONS_REGION}`;
  }

  return `https://${FUNCTIONS_REGION}-${PROJECT_ID}.cloudfunctions.net`;
};

const getFunctionUrl = (name) => `${getFunctionBaseUrl()}/${name}`;

export const createSOSAndNotifyRequest = async ({
  userId,
  userName,
  lat,
  lng,
  timestamp,
  contactsCount,
}) => {
  const url = getFunctionUrl('createSOSAndNotify');
  const auth = getAuth(functions.app);
  const user = auth.currentUser;

  let token = null;
  let deviceId = await getOrCreateDeviceId();
  let effectiveUserId = userId;

  if (user) {
    token = await user.getIdToken();
    effectiveUserId = user.uid;
  } else {
    effectiveUserId = await getGuestUserId();
  }

  const payload = {
    userId: effectiveUserId,
    userName,
    lat,
    lng,
    timestamp,
    contactsCount,
    deviceId,
  };

  console.log('[SOS] createSOSAndNotify start', {
    userId,
    timestamp,
    contactsCount,
    url,
  });

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(payload),
  });

  const text = await response.text();
  let data;

  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = { success: false, error: text || 'Invalid server response' };
  }

  if (!response.ok || data?.success === false) {
    const message = data?.error || `Request failed (${response.status})`;
    console.error('[SOS] createSOSAndNotify error', { status: response.status, message });
    throw new Error(message);
  }

  console.log('[SOS] createSOSAndNotify success', {
    sosId: data?.sosId,
    status: data?.status,
    sentToDispatchCount: data?.sentToDispatchCount,
    sentToPatrollersCount: data?.sentToPatrollersCount,
  });

  // Persist active SOS for resume/restore
  try {
    if (data?.sosId) {
      await AsyncStorage.setItem(
        ACTIVE_SOS_KEY,
        JSON.stringify({ sosId: data.sosId, userId: effectiveUserId, createdAt: Date.now() })
      );
    }
  } catch (e) {
    console.error('Failed to persist activeSos', e);
  }

  return data;
};

export const cancelSOSAndNotify = async ({ baseUrl = null, sosId, userId, reason = 'cancelled_by_user' }) => {
  const effectiveBaseUrl = baseUrl || getFunctionBaseUrl();
  const url = `${effectiveBaseUrl}/cancelSOSAndNotify`;

  const payload = { sosId, userId, reason };

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  const text = await response.text();
  let data;
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = { success: false, error: text || 'Invalid server response' };
  }

  if (!response.ok || data?.success === false) {
    throw new Error(data?.error || 'Request failed');
  }

  // clear persisted active SOS
  try {
    if (data?.success === true) {
      await AsyncStorage.removeItem(ACTIVE_SOS_KEY);
    }
  } catch (e) {
    console.error('Failed to clear activeSos after cancel', e);
  }

  return data;
};

export const resolveSOS = async ({ baseUrl = null, sosId, userId, note = "I'm safe" }) => {
  const effectiveBaseUrl = baseUrl || getFunctionBaseUrl();
  const url = `${effectiveBaseUrl}/resolveSOS`;

  const payload = { sosId, userId, note };

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  const text = await response.text();
  let data;
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = { success: false, error: text || 'Invalid server response' };
  }

  if (!response.ok || data?.success === false) {
    throw new Error(data?.error || 'Request failed');
  }

  // clear persisted active SOS
  try {
    if (data?.success === true) {
      await AsyncStorage.removeItem(ACTIVE_SOS_KEY);
    }
  } catch (e) {
    console.error('Failed to clear activeSos after resolve', e);
  }

  return data;
};
