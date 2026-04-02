import React, { createContext, useContext, useEffect, useMemo, useState, useCallback } from 'react';
import NetInfo, { useNetInfo } from '@react-native-community/netinfo';
import * as Location from 'expo-location';
import { requestLocationPermission } from '../utils/permissions';
import * as Notifications from 'expo-notifications';

let notificationsSupportLogged = false;


const StatusBannerContext = createContext(null);

export const StatusBannerProvider = ({ children }) => {
  const netInfo = useNetInfo();
  const [state, setState] = useState({
    offline: false,
    locationDenied: false,
    notificationsDenied: false,
    notificationsUnsupported: false,
    checkingPermissions: false,
  });

  const logNotificationsUnsupportedOnce = () => {
    if (!notificationsSupportLogged) {
      console.log('[StatusBanner] Notifications permission unsupported in this environment');
      notificationsSupportLogged = true;
    }
  };

  const safeGetNotificationPermissions = async () => {
    try {
      if (!Notifications?.getPermissionsAsync) {
        logNotificationsUnsupportedOnce();
        return null;
      }
      return await Notifications.getPermissionsAsync();
    } catch (e) {
      logNotificationsUnsupportedOnce();
      return null;
    }
  };

  const safeRequestNotificationPermissions = async () => {
    try {
      if (!Notifications?.requestPermissionsAsync) {
        logNotificationsUnsupportedOnce();
        return null;
      }
      return await Notifications.requestPermissionsAsync();
    } catch (e) {
      logNotificationsUnsupportedOnce();
      return null;
    }
  };

  const refreshPermissions = useCallback(async () => {
    setState((prev) => ({ ...prev, checkingPermissions: true }));
    try {
      const [locationStatus, notificationStatus] = await Promise.all([
        Location.getForegroundPermissionsAsync(),
        safeGetNotificationPermissions(),
      ]);

      setState((prev) => ({
        ...prev,
        locationDenied: locationStatus ? locationStatus.status !== 'granted' : true,
        notificationsDenied: notificationStatus ? notificationStatus.granted !== true : true,
        notificationsUnsupported: notificationStatus === null,
        checkingPermissions: false,
      }));
    } catch (error) {
      console.error('[StatusBanner] Permission refresh failed:', error);
      setState((prev) => ({ ...prev, checkingPermissions: false }));
    }
  }, []);

  useEffect(() => {
    refreshPermissions();
  }, [refreshPermissions]);

  useEffect(() => {
    setState((prev) => ({ ...prev, offline: netInfo.isConnected === false }));
  }, [netInfo.isConnected]);

  const handleRetryConnection = useCallback(async () => {
    try {
      await NetInfo.fetch();
    } catch (error) {
      console.error('[StatusBanner] Retry connection failed:', error);
    } finally {
      refreshPermissions();
    }
  }, [refreshPermissions]);

  const handleEnableLocation = useCallback(async () => {
    try {
      await requestLocationPermission();
    } finally {
      refreshPermissions();
    }
  }, [refreshPermissions]);

  const handleEnableNotifications = useCallback(async () => {
    try {
      await safeRequestNotificationPermissions();
    } catch (error) {
      console.error('[StatusBanner] Notification permission request failed:', error);
    } finally {
      refreshPermissions();
    }
  }, [refreshPermissions]);

  const banners = useMemo(() => {
    const items = [];

    if (state.offline) {
      items.push({
        id: 'offline',
        title: "You're offline",
        message: 'Some features may not work.',
        actionLabel: 'Retry',
        onAction: handleRetryConnection,
        tone: 'warning',
      });
    }

    if (state.locationDenied) {
      items.push({
        id: 'location',
        title: 'Location is OFF',
        message: 'Enable for SOS accuracy.',
        actionLabel: 'Enable',
        onAction: handleEnableLocation,
        tone: 'danger',
      });
    }

    if (state.notificationsDenied) {
      items.push({
        id: 'notifications',
        title: 'Notifications OFF',
        message: state.notificationsUnsupported
          ? 'Enable to receive alerts. (Expo Go limited)'
          : 'Enable to receive alerts.',
        actionLabel: 'Enable',
        onAction: handleEnableNotifications,
        tone: 'info',
      });
    }

    return items;
  }, [state.offline, state.locationDenied, state.notificationsDenied, handleRetryConnection, handleEnableLocation, handleEnableNotifications]);

  const value = useMemo(() => ({
    banners,
    refresh: refreshPermissions,
    checking: state.checkingPermissions,
  }), [banners, refreshPermissions, state.checkingPermissions]);

  return (
    <StatusBannerContext.Provider value={value}>
      {children}
    </StatusBannerContext.Provider>
  );
};

export const useStatusBanners = () => {
  const context = useContext(StatusBannerContext);
  if (!context) {
    throw new Error('useStatusBanners must be used within StatusBannerProvider');
  }
  return context;
};
