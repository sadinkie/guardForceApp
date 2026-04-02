import AsyncStorage from '@react-native-async-storage/async-storage';

const ACTIVE_SOS_KEY = 'activeSos';

export const setActiveSos = async (obj) => {
  try {
    await AsyncStorage.setItem(ACTIVE_SOS_KEY, JSON.stringify(obj));
    return true;
  } catch (e) {
    console.error('setActiveSos error', e);
    return false;
  }
};

export const getActiveSos = async () => {
  try {
    const raw = await AsyncStorage.getItem(ACTIVE_SOS_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (e) {
    console.error('getActiveSos error', e);
    return null;
  }
};

export const clearActiveSos = async () => {
  try {
    await AsyncStorage.removeItem(ACTIVE_SOS_KEY);
    return true;
  } catch (e) {
    console.error('clearActiveSos error', e);
    return false;
  }
};

export default {
  setActiveSos,
  getActiveSos,
  clearActiveSos,
};
