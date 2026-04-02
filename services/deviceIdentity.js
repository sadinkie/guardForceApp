import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Application from 'expo-application';
import { Platform } from 'react-native';

const DEVICE_ID_KEY = 'ce_guard_device_id';

function generateFallbackUuid() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (char) => {
    const random = Math.floor(Math.random() * 16);
    const value = char === 'x' ? random : (random & 0x3) | 0x8;
    return value.toString(16);
  });
}

function isValidId(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

export async function getOrCreateDeviceId() {
  try {
    const existing = await AsyncStorage.getItem(DEVICE_ID_KEY);
    if (isValidId(existing)) {
      return existing;
    }

    let newId;

    if (Platform.OS === 'android' && isValidId(Application.androidId)) {
      newId = Application.androidId;
    } else if (typeof globalThis.crypto?.randomUUID === 'function') {
      newId = globalThis.crypto.randomUUID();
    } else {
      newId = generateFallbackUuid();
    }

    await AsyncStorage.setItem(DEVICE_ID_KEY, newId);
    return newId;
  } catch (error) {
    console.error(error);
    throw error;
  }
}

export async function getGuestUserId() {
  const deviceId = await getOrCreateDeviceId();
  return `guest:${deviceId}`;
}
