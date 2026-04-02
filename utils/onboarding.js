import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from 'expo-location';

const ONBOARDING_KEY = '@ce_guard_onboarding_completed';
const CONTACTS_STORAGE_KEY = '@ce_guard_emergency_contacts';

/**
 * Check if user has completed onboarding
 * @returns {Promise<boolean>}
 */
export const isOnboardingCompleted = async () => {
  try {
    const value = await AsyncStorage.getItem(ONBOARDING_KEY);
    return value === 'true';
  } catch (error) {
    console.error('Error checking onboarding status:', error);
    return false;
  }
};

/**
 * Mark onboarding as completed
 * @returns {Promise<void>}
 */
export const setOnboardingCompleted = async () => {
  try {
    await AsyncStorage.setItem(ONBOARDING_KEY, 'true');
  } catch (error) {
    console.error('Error setting onboarding status:', error);
  }
};

/**
 * Reset onboarding status (for testing or user request)
 * @returns {Promise<void>}
 */
export const resetOnboarding = async () => {
  try {
    await AsyncStorage.removeItem(ONBOARDING_KEY);
  } catch (error) {
    console.error('Error resetting onboarding:', error);
  }
};

/**
 * Get emergency contacts count
 * @returns {Promise<number>}
 */
export const getContactsCount = async () => {
  try {
    const data = await AsyncStorage.getItem(CONTACTS_STORAGE_KEY);
    if (!data) return 0;
    const contacts = JSON.parse(data);
    return Array.isArray(contacts) ? contacts.length : 0;
  } catch (error) {
    console.error('Error getting contacts count:', error);
    return 0;
  }
};

/**
 * Check if location permission is granted
 * @returns {Promise<boolean>}
 */
export const checkLocationPermission = async () => {
  try {
    const { status } = await Location.getForegroundPermissionsAsync();
    return status === 'granted';
  } catch (error) {
    console.error('Error checking location permission:', error);
    return false;
  }
};

/**
 * Check if shake to activate is enabled
 * @returns {Promise<boolean>}
 */
export const checkShakeEnabled = async () => {
  try {
    const value = await AsyncStorage.getItem('shakeToActivateEnabled');
    return value === 'true';
  } catch (error) {
    console.error('Error checking shake status:', error);
    return false;
  }
};

/**
 * Get comprehensive onboarding progress
 * @returns {Promise<Object>}
 */
export const getOnboardingProgress = async () => {
  try {
    const [contactsCount, locationGranted, shakeEnabled] = await Promise.all([
      getContactsCount(),
      checkLocationPermission(),
      checkShakeEnabled(),
    ]);

    return {
      hasContacts: contactsCount >= 2,
      contactsCount,
      hasLocation: locationGranted,
      hasShake: shakeEnabled,
      // Minimum requirements: contacts + location
      canFinish: contactsCount >= 2 && locationGranted,
    };
  } catch (error) {
    console.error('Error getting onboarding progress:', error);
    return {
      hasContacts: false,
      contactsCount: 0,
      hasLocation: false,
      hasShake: false,
      canFinish: false,
    };
  }
};
