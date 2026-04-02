import AsyncStorage from '@react-native-async-storage/async-storage';
import { resetEmergencyState } from './emergencyService';
import { stopLocationTracking } from './locationService';

export const clearAllAppStorage = async () => {
  try {
    const keys = await AsyncStorage.getAllKeys();
    console.log(`[Session] Clearing all storage keys: ${JSON.stringify(keys)}`);
    if (keys.length) {
      await AsyncStorage.multiRemove(keys);
    }
  } catch (error) {
    console.error('[Session] Failed to clear storage:', error);
    throw error;
  }
};

export const signOutAndReset = async () => {
  await clearAllAppStorage();

  try {
    await stopLocationTracking();
  } catch (error) {
    console.error('[Session] Failed to stop location tracking:', error);
  }

  resetEmergencyState();
};
