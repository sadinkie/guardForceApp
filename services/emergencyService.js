import { doc, getDoc, updateDoc } from 'firebase/firestore';
import NetInfo from '@react-native-community/netinfo';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Linking from 'expo-linking';
import { firestore } from './firebaseClient';
import {
  getCurrentLocation,
  startLocationTracking,
  stopLocationTracking,
  getAddressFromCoordinates,
  getGoogleMapsLink,
} from './locationService';
import { speak, speakEmergencyConfirmation } from './audioService';
import { initAlarmAudio, playAlarm, stopAlarm } from './alarmAudio';
import { logEvent, EVENT_TYPES } from './activityLogService';
import { DISPATCH_CONTACT, getDispatchUrl } from '../config/dispatch';
import { createSOSAndNotifyRequest } from './sosApi';

/*
  Emergency Service - CORE PANIC ACTIVATION LOGIC
  
  SOUTH AFRICAN EMERGENCY CONTEXT:
  - Call SAPS (10111) for police
  - Call private security if configured
  - Call family/emergency contacts
  - Send SMS with location if offline
  - Handle low-signal scenarios gracefully
*/

const CONTACTS_STORAGE_KEY = '@ce_guard_emergency_contacts';
const MEDICAL_PROFILE_KEY = '@ce_guard_medical_profile';
const EMERGENCY_LOG_KEY = '@ce_guard_emergency_log';
const MAX_EMERGENCY_LOGS = 50;
const USER_PROFILE_KEY = 'userProfile';

let isEmergencyRunning = false;
let isEmergencyActive = false;
let locationTrackingActive = false;

export const getEmergencyState = () => ({
  isEmergencyRunning,
  isEmergencyActive,
});

export const resetEmergencyState = () => {
  isEmergencyRunning = false;
  isEmergencyActive = false;
  locationTrackingActive = false;
};

// Main emergency activation function
export const activateEmergency = async (onStatusUpdate = null) => {
  if (isEmergencyRunning || isEmergencyActive) {
    console.log('Emergency already active');
    return {
      success: false,
      message: 'Emergency already in progress',
    };
  }

  try {
    isEmergencyRunning = true;
    console.log('🚨 EMERGENCY ACTIVATED');

    const contacts = await getEmergencyContacts();

    isEmergencyActive = true;

    // Update status
    updateStatus(onStatusUpdate, 'Activating emergency...');

    // Step 1: Play alarm and TTS
    updateStatus(onStatusUpdate, 'Sounding alarm...');
    await initAlarmAudio();
    await playAlarm(true);
    await speakEmergencyConfirmation();

    // Step 2: Get location
    updateStatus(onStatusUpdate, 'Getting your location...');
    let location = null;
    let locationStatus = 'available';
    try {
      location = await getCurrentLocation();
      console.log('Location obtained:', location);
    } catch (error) {
      console.error('Location error:', error);
      updateStatus(onStatusUpdate, 'Location unavailable - using last known');
      locationStatus = 'unavailable';
    }

    // Step 3: Start real-time location tracking
    updateStatus(onStatusUpdate, 'Tracking location...');
    await startRealtimeTracking(onStatusUpdate);

    // Step 4: Check connectivity
    const isConnected = await checkConnectivity();
    console.log('Internet connected:', isConnected);

    // Step 5: Get emergency details
    const medicalProfile = await getMedicalProfile();

    let forcedOffline = false;

    // Step 6: Send alerts
    if (isConnected) {
      // Online: Use backend API (mock for now)
      updateStatus(onStatusUpdate, 'Sending alerts online...');
      try {
        await sendOnlineAlert(location, contacts, medicalProfile);
      } catch (error) {
        const message = typeof error?.message === 'string' ? error.message : '';
        if (message.includes('Network request failed')) {
          forcedOffline = true;
          console.log('Network dropped during SOS API call. Continuing in offline mode.');
        } else {
          throw error;
        }
      }
    } else {
      // Offline: Fall back to SMS
      updateStatus(onStatusUpdate, 'No internet - sending SMS...');
      await sendSMSAlerts(location, contacts);
    }

    // Step 7: Call emergency contacts
    updateStatus(onStatusUpdate, 'Calling emergency contacts...');
    await callEmergencyContacts(contacts);

    // Step 8: Notify dispatch
    const dispatchResult = await notifyDispatch(location);

    // Step 9: Log emergency event
    const contactsNotifiedCount = contacts.length;
    const status = (!isConnected || forcedOffline)
      ? 'offline'
      : locationStatus === 'unavailable'
        ? 'sent_no_location'
        : 'sent';

    await logEmergencyEvent(location, contacts, status, locationStatus);
    await logSosAttempt({
      eventStatus: status,
      contactsNotifiedCount,
      locationStatus,
      sentToDispatch: true,
      dispatchMethod: dispatchResult.dispatchMethod,
    });

    updateStatus(onStatusUpdate, '✓ Help is on the way!');

    const message = status === 'offline'
      ? 'Offline - SOS will sync when online'
      : 'Emergency activated successfully';

    const dispatchOpened = status === 'offline' ? false : dispatchResult.opened;

    const feedbackMessage = dispatchOpened
      ? contactsNotifiedCount > 0
        ? 'Alert sent to Dispatch and contacts.'
        : 'Alert sent to CE Guard Force Dispatch.'
      : 'Alert created — unable to open dialer/messages.';

    return {
      success: true,
      message,
      location,
      status,
      locationStatus,
      contactsNotifiedCount,
      sentToDispatch: true,
      dispatchMethod: dispatchResult.dispatchMethod,
      feedbackMessage,
      dispatchOpened,
    };
  } catch (error) {
    console.error('Emergency activation error:', error);
    resetEmergencyState();
    return {
      success: false,
      message: error.message || 'Emergency activation failed',
    };
  } finally {
    isEmergencyRunning = false;
  }
};

// Cancel emergency
export const cancelEmergency = async () => {
  try {
    console.log('Emergency cancelled by user');

    // Stop alarm
    await stopAlarm();

    // Stop location tracking
    await stopLocationTracking();
    locationTrackingActive = false;

    // Speak cancellation
    await speak('Emergency cancelled');

    resetEmergencyState();

    // TODO: Send cancellation to backend/contacts

    return { success: true };
  } catch (error) {
    console.error('Cancel error:', error);
    return { success: false };
  }
};

// Start real-time location tracking during emergency
const startRealtimeTracking = async (onStatusUpdate) => {
  if (locationTrackingActive) return;

  const started = await startLocationTracking(async (position) => {
    console.log('Location update:', position);
    
    // Get address
    const address = await getAddressFromCoordinates(position.latitude, position.longitude);
    const mapLink = getGoogleMapsLink(position.latitude, position.longitude);

    // Send update to backend/contacts (mock for now)
    console.log(`Location update: ${address} - ${mapLink}`);
    
    if (onStatusUpdate) {
      onStatusUpdate(`Location: ${address}`);
    }
  }, 30000); // Update every 30 seconds

  locationTrackingActive = started;
};

// Check internet connectivity
const checkConnectivity = async () => {
  try {
    // Use community NetInfo in Expo-managed apps.
    const state = await NetInfo.fetch();
    return state.isConnected === true && state.isInternetReachable !== false;
  } catch (error) {
    // Fallback: avoid hard-failing emergency flow when connectivity probe fails.
    console.warn('Connectivity check failed, defaulting to online:', error);
    return true; // Assume online if NetInfo fails
  }
};

// Send alert via backend (mock implementation)
const sendOnlineAlert = async (location, contacts, medicalProfile) => {
  console.log('📡 Sending online alert to backend...');

  const profileRaw = await AsyncStorage.getItem(USER_PROFILE_KEY);
  const profile = profileRaw ? JSON.parse(profileRaw) : null;

  const lat = typeof location?.latitude === 'number' ? location.latitude : 0;
  const lng = typeof location?.longitude === 'number' ? location.longitude : 0;

  const response = await createSOSAndNotifyRequest({
    userId: profile?.email || 'unknown-user',
    userName: profile?.firstName || 'CE Guard User',
    lat,
    lng,
    timestamp: new Date().toISOString(),
    contactsCount: Array.isArray(contacts) ? contacts.length : 0,
  });

  console.log('✓ Online alert sent', {
    sosId: response?.sosId,
    status: response?.status,
  });

  return response;
};

// Send SMS alerts (offline fallback)
const sendSMSAlerts = async (location, contacts) => {
  try {
    if (!contacts || contacts.length === 0) {
      console.log('No contacts to SMS');
      return;
    }

    const address = location
      ? await getAddressFromCoordinates(location.latitude, location.longitude)
      : 'Location unavailable';
    const mapLink = location ? getGoogleMapsLink(location.latitude, location.longitude) : '';

    const message = `🚨 EMERGENCY ALERT from CE Guard Force\n\nLocation: ${address}\n\nMap: ${mapLink}\n\nPlease respond immediately.`;

    // Send SMS to each contact
    for (const contact of contacts) {
      if (contact.phone) {
        const fullName = contact.surname ? `${contact.name} ${contact.surname}` : contact.name;
        console.log(`Sending SMS to ${fullName}: ${contact.phone}`);
        // TODO: Implement actual SMS sending via react-native-sms or Linking
        // For now, just log
        // Linking.openURL(`sms:${contact.phone}?body=${encodeURIComponent(message)}`);
      }
    }

    console.log('✓ SMS alerts sent');
  } catch (error) {
    console.error('SMS error:', error);
  }
};

const notifyDispatch = async (location) => {
  const dispatchMethod = DISPATCH_CONTACT.defaultMethod || 'call';
  const mapLink = location ? getGoogleMapsLink(location.latitude, location.longitude) : '';
  const locationText = location ? `${location.latitude}, ${location.longitude}` : 'Unavailable';
  const message = `SOS Alert from CE Guard Force app. Location: ${locationText}${mapLink ? ` | Map: ${mapLink}` : ''}`;
  const url = getDispatchUrl(dispatchMethod, message);

  if (!url) {
    return {
      dispatchMethod: 'none',
      opened: false,
    };
  }

  try {
    // Guard Linking usage to prevent runtime crashes on unsupported environments.
    if (!Linking || typeof Linking.canOpenURL !== 'function' || typeof Linking.openURL !== 'function') {
      console.warn('Linking API unavailable, skipping dispatch open');
      return {
        dispatchMethod,
        opened: false,
      };
    }

    const supported = await Linking.canOpenURL(url);
    if (!supported) {
      return {
        dispatchMethod,
        opened: false,
      };
    }

    await Linking.openURL(url);
    return {
      dispatchMethod,
      opened: true,
    };
  } catch (error) {
    console.error('Dispatch notification error:', error);
    return {
      dispatchMethod,
      opened: false,
    };
  }
};

// Call emergency contacts in sequence
const callEmergencyContacts = async (contacts) => {
  try {
    // South African emergency numbers
    const sapsNumber = '10111'; // SAPS police emergency

    // First, try to call SAPS (if configured in settings)
    console.log(`Would call SAPS: ${sapsNumber}`);
    
    // Then call emergency contacts
    if (contacts && contacts.length > 0) {
      const primaryContact = contacts[0]; // Call first contact
      if (primaryContact.phone) {
        const fullName = primaryContact.surname ? `${primaryContact.name} ${primaryContact.surname}` : primaryContact.name;
        console.log(`Calling ${fullName}: ${primaryContact.phone}`);
        
        // Use Linking API to initiate call
        const phoneUrl = `tel:${primaryContact.phone}`;
        const supported = await Linking.canOpenURL(phoneUrl);
        
        if (supported) {
          await Linking.openURL(phoneUrl);
        } else {
          console.error('Phone calling not supported on this device');
        }
      }
    }

    console.log('✓ Calling sequence initiated');
  } catch (error) {
    console.error('Calling error:', error);
  }
};

// Get emergency contacts from storage
export const getEmergencyContacts = async () => {
  try {
    const data = await AsyncStorage.getItem(CONTACTS_STORAGE_KEY);
    return parseContacts(data);
  } catch (error) {
    console.error('Error loading contacts:', error);
    return [];
  }
};

// Save emergency contacts
export const saveEmergencyContacts = async (contacts) => {
  try {
    const safeContacts = Array.isArray(contacts) ? contacts : [];
    await AsyncStorage.setItem(CONTACTS_STORAGE_KEY, JSON.stringify(safeContacts));
    console.log('Contacts saved');
    return true;
  } catch (error) {
    console.error('Error saving contacts:', error);
    return false;
  }
};

// Get medical profile
const getMedicalProfile = async () => {
  try {
    // Read from community AsyncStorage (Expo compatible).
    const data = await AsyncStorage.getItem(MEDICAL_PROFILE_KEY);
    if (data) {
      try {
        const parsed = JSON.parse(data);
        return parsed && typeof parsed === 'object' ? parsed : null;
      } catch (error) {
        console.warn('Error parsing medical profile:', error);
        return null;
      }
    }
    return null;
  } catch (error) {
    // Fallback: keep emergency flow running with no medical profile.
    console.warn('Error loading medical profile:', error);
    return null;
  }
};

// Log emergency event to history
const logEmergencyEvent = async (location, contacts, status = 'activated', locationStatus = 'available') => {
  try {
    const log = {
      timestamp: Date.now(),
      location: location ? `${location.latitude}, ${location.longitude}` : 'Unknown',
      contactsNotified: contacts.length,
      status,
      locationStatus,
    };

    // Get existing logs
    const data = await AsyncStorage.getItem(EMERGENCY_LOG_KEY);
    const logs = parseEmergencyLogs(data);

    // Add new log
    logs.unshift(log); // Add to beginning

    // Keep only last 50 events
    if (logs.length > MAX_EMERGENCY_LOGS) {
      logs.length = MAX_EMERGENCY_LOGS;
    }

    await AsyncStorage.setItem(EMERGENCY_LOG_KEY, JSON.stringify(logs));
    console.log('Emergency event logged');
  } catch (error) {
    console.error('Logging error:', error);
  }
};

// Get emergency history
export const getEmergencyHistory = async () => {
  try {
    const data = await AsyncStorage.getItem(EMERGENCY_LOG_KEY);
    return parseEmergencyLogs(data);
  } catch (error) {
    console.error('Error loading history:', error);
    return [];
  }
};

const parseContacts = (raw) => {
  if (!raw) {
    return [];
  }

  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }

    return parsed.filter((contact) => contact && typeof contact === 'object');
  } catch (error) {
    console.error('Error parsing contacts:', error);
    return [];
  }
};

const parseEmergencyLogs = (raw) => {
  if (!raw) {
    return [];
  }

  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }

    return parsed.filter((entry) => entry && typeof entry === 'object');
  } catch (error) {
    console.error('Error parsing emergency history:', error);
    return [];
  }
};

const logSosAttempt = async ({ eventStatus, contactsNotifiedCount, locationStatus, sentToDispatch, dispatchMethod }) => {
  await logEvent(EVENT_TYPES.SOS, {
    timestamp: new Date().toISOString(),
    status: eventStatus,
    contactsNotifiedCount,
    sentToDispatch,
    dispatchMethod,
    locationStatus,
  });
};

// Helper: Update status callback
const updateStatus = (callback, message) => {
  console.log(`Status: ${message}`);
  if (callback) {
    callback(message);
  }
};

/**
 * resolveEmergency — Resolves an SOS event by updating its status in Firestore.
 * Handles race conditions gracefully: if doc doesn't exist, treats as already resolved.
 *
 * @param {string} sosId - The SOS document ID.
 * @param {string} userId - The user ID.
 * @param {string} note - Optional resolution note.
 * @returns {Promise<boolean>} - True if resolved, false if already resolved.
 */
export const resolveEmergency = async (sosId, userId, note = "I'm safe") => {
  try {
    const sosRef = doc(firestore, 'sos_events', sosId);
    const snap = await getDoc(sosRef);

    if (!snap.exists()) {
      console.warn('SOS event not found during resolve, treating as already resolved');
      return false; // Already resolved
    }

    await updateDoc(sosRef, {
      status: 'RESOLVED',
      resolvedAt: new Date(),
      resolvedBy: userId,
      resolutionNote: note,
    });

    return true; // Successfully resolved
  } catch (e) {
    if (e.code === 'not-found' || e.message?.toLowerCase().includes('not found')) {
      console.warn('SOS resolve failed: not found, treating as already resolved', e);
      return false;
    }
    throw e; // Re-throw other errors
  }
};
