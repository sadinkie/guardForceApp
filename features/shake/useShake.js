import { useEffect, useRef, useCallback } from 'react';
import { Accelerometer } from 'expo-sensors';
import { AppState } from 'react-native';
import {
  detectShake,
  isCooldownComplete,
  resetPeakBuffer,
  SHAKE_CONFIG,
} from './shakeDetector';

/**
 * Hook for shake detection
 * 
 * Manages accelerometer subscription and shake event detection.
 * Automatically pauses when app is backgrounded.
 * 
 * @param {Function} onShakeDetected - Callback when shake is detected
 * @param {Boolean} enabled - Whether to actively listen for shakes
 * @returns {Object} - { isListening, error, isShaking }
 */
export const useShake = (onShakeDetected, enabled = true) => {
  const peakBufferRef = useRef([]);
  const lastTriggerTimeRef = useRef(null);
  const subscriptionRef = useRef(null);
  const appStateRef = useRef(AppState.currentState);
  const isShakingRef = useRef(false);

  // Set up accelerometer update interval
  useEffect(() => {
    if (enabled) {
      Accelerometer.setUpdateInterval(SHAKE_CONFIG.ACCELEROMETER_UPDATE_INTERVAL);
    }
  }, [enabled]);

  // Handle AppState changes (pause when backgrounded)
  useEffect(() => {
    const subscription = AppState.addEventListener('change', handleAppStateChange);
    return () => {
      subscription.remove();
    };
  }, []);

  const handleAppStateChange = useCallback((nextAppState) => {
    if (SHAKE_CONFIG.DEBUG) {
      console.log(`[Shake] App state: ${appStateRef.current} -> ${nextAppState}`);
    }

    if (
      appStateRef.current.match(/inactive|background/) &&
      nextAppState === 'active'
    ) {
      if (SHAKE_CONFIG.DEBUG) {
        console.log('[Shake] App foregrounded - resuming shake detection');
      }
      // App has come to foreground
    } else if (nextAppState.match(/inactive|background/)) {
      if (SHAKE_CONFIG.DEBUG) {
        console.log('[Shake] App backgrounded - pausing shake detection');
      }
      // App has gone to background - shake detection will pause
      // (subscription stays but we won't trigger events)
    }

    appStateRef.current = nextAppState;
  }, []);

  // Subscribe to accelerometer updates
  useEffect(() => {
    if (!enabled || appStateRef.current !== 'active') {
      if (subscriptionRef.current) {
        subscriptionRef.current.remove();
        subscriptionRef.current = null;
      }
      return;
    }

    if (SHAKE_CONFIG.DEBUG) {
      console.log('[Shake] Starting accelerometer listener');
    }

    subscriptionRef.current = Accelerometer.addListener((data) => {
      const result = detectShake(data, peakBufferRef.current);
      peakBufferRef.current = result.newBuffer;

      // If shake detected and cooldown complete, trigger callback
      if (
        result.isShake &&
        isCooldownComplete(lastTriggerTimeRef.current) &&
        !isShakingRef.current
      ) {
        isShakingRef.current = true;
        lastTriggerTimeRef.current = Date.now();
        peakBufferRef.current = resetPeakBuffer();

        if (SHAKE_CONFIG.DEBUG) {
          console.log('[Shake] Triggering onShakeDetected callback');
        }

        // Call the callback
        if (onShakeDetected) {
          try {
            onShakeDetected();
          } catch (error) {
            console.error('[Shake] Error in onShakeDetected callback:', error);
          }
        }

        // Reset the shake flag after a short delay
        setTimeout(() => {
          isShakingRef.current = false;
        }, 100);
      }
    });

    return () => {
      if (subscriptionRef.current) {
        subscriptionRef.current.remove();
        subscriptionRef.current = null;
      }
    };
  }, [enabled, onShakeDetected]);

  return {
    isListening: subscriptionRef.current !== null,
    peakCount: peakBufferRef.current.length,
    lastTriggerTime: lastTriggerTimeRef.current,
  };
};
