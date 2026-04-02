import * as Location from 'expo-location';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { subscribeToNetworkStatus } from './networkService';

// Request location permissions
const requestLocationPermission = async () => {
  try {
    const { status } = await Location.requestForegroundPermissionsAsync();

    if (status !== 'granted') {
      throw new Error('Location permission not granted');
    }

    return true;
  } catch (error) {
    console.error('Permission request error:', error);
    throw error;
  }
};


/*
  Location Service - GPS TRACKING FOR EMERGENCY RESPONSE
  
  DESIGNED FOR SOUTH AFRICAN RURAL AREAS:
  - Handles low/no signal gracefully
  - Stores last known position for offline use
  - Real-time tracking during emergencies
  - Reverse geocoding for human-readable addresses
*/

const LOCATION_STORAGE_KEY = '@ce_guard_last_location';

const getIsOnline = () =>
  new Promise((resolve) => {
    let settled = false;
    let unsubscribe = null;

    unsubscribe = subscribeToNetworkStatus((isOnline) => {
      if (settled) {
        return;
      }
      settled = true;
      resolve(isOnline);
      if (unsubscribe) {
        unsubscribe();
      }
    });

    setTimeout(() => {
      if (settled) {
        return;
      }
      settled = true;
      resolve(true);
      if (unsubscribe) {
        unsubscribe();
      }
    }, 500);
  });

// Get current position (one-time)
export const getCurrentLocation = async () => {
  try {
    await requestLocationPermission();
    const location = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.High,
      timeout: 15000, // 15s timeout for rural areas with weak GPS
      maximumAge: 10000, // Accept cached position up to 10s old
    });

    // Store for offline fallback
    await storeLastLocation(location);

    return {
      latitude: location.coords.latitude,
      longitude: location.coords.longitude,
      accuracy: location.coords.accuracy,
      timestamp: location.timestamp,
    };
  } catch (error) {
    console.error('Error getting current location:', error);
    
    // Fallback to last known location
    const lastKnown = await getLastKnownLocation();
    if (lastKnown) {
      console.log('Using last known location (offline/GPS unavailable)');
      return lastKnown;
    }
    
    throw new Error('Unable to get location. Please check GPS and permissions.');
  }
};

// Watch position for real-time tracking during emergency
let locationWatcher = null;

export const startLocationTracking = async (onLocationUpdate, intervalMs = 30000) => {
  try {
    await requestLocationPermission();
    // Stop existing watcher if any
    if (locationWatcher) {
      await stopLocationTracking();
    }

    locationWatcher = await Location.watchPositionAsync(
      {
        accuracy: Location.Accuracy.High,
        timeInterval: intervalMs, // Update every 30s (configurable)
        distanceInterval: 10, // Or when moved 10+ meters
      },
      (location) => {
        const position = {
          latitude: location.coords.latitude,
          longitude: location.coords.longitude,
          accuracy: location.coords.accuracy,
          timestamp: location.timestamp,
        };

        // Store for offline recovery
        storeLastLocation(location);

        // Callback with new position
        if (onLocationUpdate) {
          onLocationUpdate(position);
        }
      }
    );

    console.log('Location tracking started');
    return true;
  } catch (error) {
    console.error('Error starting location tracking:', error);
    return false;
  }
};

export const stopLocationTracking = async () => {
  if (locationWatcher) {
    locationWatcher.remove();
    locationWatcher = null;
    console.log('Location tracking stopped');
  }
};

// Reverse geocode: Convert lat/lng to human-readable address
export const getAddressFromCoordinates = async (latitude, longitude) => {
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
    return null;
  }

  const isOnline = await getIsOnline();
  if (!isOnline) {
    return null;
  }

  try {
    const addresses = await Location.reverseGeocodeAsync({
      latitude,
      longitude,
    });

    if (addresses && addresses.length > 0) {
      const address = addresses[0];
      // Format for South African context
      const formatted = `${address.name || ''} ${address.street || ''}, ${address.city || address.district || ''}, ${address.region || ''}, ${address.postalCode || ''}`.trim();
      return formatted || null;
    }

    return null;
  } catch {
    return null;
  }
};

// Generate Google Maps link for sharing
export const getGoogleMapsLink = (latitude, longitude) => {
  return `https://www.google.com/maps?q=${latitude},${longitude}`;
};

// Store last known location for offline use
const storeLastLocation = async (location) => {
  try {
    const data = {
      latitude: location.coords.latitude,
      longitude: location.coords.longitude,
      accuracy: location.coords.accuracy,
      timestamp: location.timestamp,
    };
    await AsyncStorage.setItem(LOCATION_STORAGE_KEY, JSON.stringify(data));
  } catch (error) {
    console.error('Error storing last location:', error);
  }
};

// Retrieve last known location from storage
export const getLastKnownLocation = async () => {
  try {
    const data = await AsyncStorage.getItem(LOCATION_STORAGE_KEY);
    if (data) {
      const parsed = JSON.parse(data);
      // Check if not too old (< 1 hour)
      const age = Date.now() - parsed.timestamp;
      if (age < 3600000) {
        return parsed;
      }
    }
    return null;
  } catch (error) {
    console.error('Error getting last known location:', error);
    return null;
  }
};
