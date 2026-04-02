import * as Location from 'expo-location';
import { Alert, Platform, Linking } from 'react-native';
import { logEvent, EVENT_TYPES } from '../services/activityLogService';

/*
  Permissions Utility - ELDERLY-FRIENDLY PERMISSION REQUESTS
  
  Handles all app permissions with clear, large-text explanations.
  Critical for South African users who may be unfamiliar with permission dialogs.
*/

// Request location permission with elderly-friendly explanation
export const requestLocationPermission = async () => {
  try {
    const { status: existingStatus } = await Location.getForegroundPermissionsAsync();
    const { status: foregroundStatus } = await Location.requestForegroundPermissionsAsync();
    
    if (foregroundStatus !== 'granted') {
      if (existingStatus !== foregroundStatus) {
        await logEvent(EVENT_TYPES.LOCATION_PERMISSION_DENIED);
      }
      Alert.alert(
        'Location Access Needed',
        'CE Guard Force needs your location to send help to your exact position in an emergency. This keeps you safe.',
        [
          { text: 'Open Settings', onPress: () => Linking.openSettings() },
          { text: 'Cancel', style: 'cancel' }
        ]
      );
      return false;
    }

    if (existingStatus !== 'granted') {
      await logEvent(EVENT_TYPES.LOCATION_PERMISSION_ENABLED);
    }

    // Request background location for continuous tracking during emergency
    const { status: backgroundStatus } = await Location.requestBackgroundPermissionsAsync();
    
    if (backgroundStatus !== 'granted') {
      console.warn('Background location not granted - will only track when app is open');
    }

    return true;
  } catch (error) {
    console.error('Location permission error:', error);
    await logEvent(EVENT_TYPES.LOCATION_PERMISSION_DENIED, { error: error?.message });
    return false;
  }
};

// Check if location permission is already granted
export const checkLocationPermission = async () => {
  try {
    const { status } = await Location.getForegroundPermissionsAsync();
    return status === 'granted';
  } catch (error) {
    console.error('Location check error:', error);
    return false;
  }
};

// Request all critical permissions at once (for onboarding)
export const requestAllPermissions = async () => {
  const results = {
    location: false,
  };

  // Location
  results.location = await requestLocationPermission();

  return results;
};

// Show permission rationale with large text for elderly users
export const showPermissionRationale = (permissionType) => {
  const rationales = {
    location: {
      title: '📍 Location Permission',
      message: 'We need to know where you are to send help quickly. This only works when you press the panic button.',
    },
    phone: {
      title: '📞 Phone Permission',
      message: 'We need to call your emergency contacts automatically when you need help.',
    },
    sms: {
      title: '💬 SMS Permission',  
      message: 'We send your location to family via text message if internet is not available.',
    },
  };

  const rationale = rationales[permissionType];
  if (!rationale) return;

  Alert.alert(rationale.title, rationale.message, [{ text: 'I Understand', style: 'default' }]);
};
