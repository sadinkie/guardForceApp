import React, { createContext, useCallback, useState, useEffect, useRef } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useShake } from './useShake';
import { SHAKE_CONFIG } from './shakeDetector';

export const ShakeContext = createContext();

/**
 * ShakeProvider - Global context for shake detection
 * 
 * Manages:
 * - Loading shake preference from AsyncStorage
 * - Providing shake enabled/disabled state
 * - Listening for shake events globally
 * - Exposing shake callback handler
 */
export const ShakeProvider = ({ children, onShakeDetected }) => {
  const [isEnabled, setIsEnabled] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const onShakeCallbackRef = useRef(onShakeDetected);

  // Update callback reference when it changes
  useEffect(() => {
    onShakeCallbackRef.current = onShakeDetected;
  }, [onShakeDetected]);

  // Load shake preference from AsyncStorage on mount
  useEffect(() => {
    loadShakePreference();
  }, []);

  const loadShakePreference = async () => {
    try {
      const stored = await AsyncStorage.getItem('shakeToActivateEnabled');
      const enabled = stored === 'true'; // Convert string to boolean
      setIsEnabled(enabled);

      if (SHAKE_CONFIG.DEBUG) {
        console.log('[Shake] Loaded preference from storage:', enabled);
      }
    } catch (error) {
      console.error('[Shake] Error loading preference:', error);
      setIsEnabled(false);
    } finally {
      setIsLoading(false);
    }
  };

  // Save preference to AsyncStorage whenever it changes
  const setShakeEnabled = useCallback(async (value) => {
    try {
      setIsEnabled(value);
      await AsyncStorage.setItem('shakeToActivateEnabled', String(value));

      if (SHAKE_CONFIG.DEBUG) {
        console.log('[Shake] Saved preference to storage:', value);
      }
    } catch (error) {
      console.error('[Shake] Error saving preference:', error);
    }
  }, []);

  // Use the shake hook
  const shakeStatus = useShake(
    () => {
      if (onShakeCallbackRef.current) {
        onShakeCallbackRef.current();
      }
    },
    isEnabled && !isLoading
  );

  const value = {
    isEnabled,
    setShakeEnabled,
    isLoading,
    ...shakeStatus,
  };

  return (
    <ShakeContext.Provider value={value}>
      {children}
    </ShakeContext.Provider>
  );
};

/**
 * Hook to access shake context
 * Must be used within a ShakeProvider
 */
export const useShakeContext = () => {
  const context = React.useContext(ShakeContext);
  if (!context) {
    throw new Error('useShakeContext must be used within ShakeProvider');
  }
  return context;
};
