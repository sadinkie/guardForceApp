import React, { useMemo, useRef, useEffect, useState } from 'react';
import { View, StyleSheet, Animated, Pressable, AccessibilityInfo, useWindowDimensions, Alert } from 'react-native';
import * as Haptics from 'expo-haptics';
import { spacing, shadows, typography } from '../utils/theme';
import { moderateScale, wp } from '../utils/responsive';
import { useTheme } from '../hooks/useTheme';
import AppText from './AppText';
import { useAuth } from '../auth/AuthProvider';
import { getCurrentLocation } from '../services/locationService';
import { createSOSAndNotifyRequest } from '../services/sosApi';

/*
  PanicButton - EMERGENCY PANIC BUTTON FOR ELDERLY USERS
  
  SENIOR-FRIENDLY DESIGN DECISIONS:
  - VERY LARGE SIZE: 70-85% of screen width for easy targeting (reduced dexterity)
  - HIGH CONTRAST: Deep red (#C70039) on dark background, white text for visibility
  - LARGE TEXT: 52-60pt "PANIC" text for readability (vision impairment)
  - 3-SECOND HOLD: Prevents accidental activation while being quick in emergency
  - VISUAL COUNTDOWN: Large numbers (3...2...1) so user knows progress
  - HAPTIC FEEDBACK: Vibration every second during hold for tactile confirmation
  - COLOR SHIFT: Changes to #FF5733 during hold for clear visual feedback
  - "RELEASE TO CANCEL": Large clear text to prevent accidents
  - BREATHING ANIMATION: Subtle pulsing (1.0-1.08 scale) draws attention without distraction
  - ACCESSIBLE LABELS: Screen reader announces hold progress and cancellation
*/

export default function PanicButton({ onActivated = () => {}, size = null }) {
  const { theme } = useTheme();
  const { user } = useAuth();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const { width } = useWindowDimensions();
  
  // Size: 75% of screen width, responsive to device size
  const buttonSize = size || Math.min(Math.max(wp(75), moderateScale(260)), moderateScale(380));
  
  const pulse = useRef(new Animated.Value(0)).current;
  const progress = useRef(new Animated.Value(0)).current;
  const countdownIntervalRef = useRef(null);
  const [isHolding, setIsHolding] = useState(false);
  const [countdown, setCountdown] = useState(3);
  const [isSending, setIsSending] = useState(false);
  
  // Breathing/pulsing animation for attention (slow, subtle)
  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 1500, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0, duration: 1500, useNativeDriver: true })
      ])
    ).start();
  }, [pulse]);

  const startHold = () => {
    if (isSending) {
      return;
    }

    setIsHolding(true);
    setCountdown(3);
    
    // Accessibility announcement
    AccessibilityInfo.announceForAccessibility('Hold to confirm panic. Keep holding for three seconds.');
    
    // Initial haptic feedback
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    // Animate progress from 0 to 1 in 3 seconds
    progress.setValue(0);
    Animated.timing(progress, { 
      toValue: 1, 
      duration: 3000, 
      useNativeDriver: false 
    }).start(({ finished }) => {
      if (finished) {
        // Final strong haptic
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        handleSOSRequest();
      }
    });

    // Countdown timer with haptic feedback each second
    let count = 3;
    countdownIntervalRef.current = setInterval(() => {
      count -= 1;
      setCountdown(count);
      if (count > 0) {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
      }
      if (count <= 0) {
        clearInterval(countdownIntervalRef.current);
        countdownIntervalRef.current = null;
      }
    }, 1000);
  };

  const handleSOSRequest = async () => {
    if (isSending) {
      return;
    }

    setIsSending(true);
    setIsHolding(false);

    try {
      let location = null;

      try {
        location = await getCurrentLocation();
      } catch (locationError) {
        console.warn('[SOS] PanicButton location unavailable, using 0,0', locationError);
      }

      const payload = {
        userId: user?.email || 'unknown-user',
        userName: user?.firstName || 'CE Guard User',
        lat: typeof location?.latitude === 'number' ? location.latitude : 0,
        lng: typeof location?.longitude === 'number' ? location.longitude : 0,
        timestamp: new Date().toISOString(),
        contactsCount: 0,
      };

      console.log('[SOS] PanicButton activation started', {
        userId: payload.userId,
        timestamp: payload.timestamp,
      });

      const response = await createSOSAndNotifyRequest(payload);
      console.log('[SOS] PanicButton activation response', response);

      onActivated(response);
      Alert.alert('SOS Sent', 'Your emergency alert was sent successfully.');
    } catch (error) {
      console.error('[SOS] PanicButton activation failed', error);
      Alert.alert('SOS Failed', error?.message || 'Unable to send SOS right now.');
    } finally {
      setIsSending(false);
    }
  };

  const cancelHold = () => {
    if (isSending) {
      return;
    }

    // Cancel the progress animation
    Animated.timing(progress).stop();
    progress.setValue(0);
    setIsHolding(false);
    setCountdown(3);
    if (countdownIntervalRef.current) {
      clearInterval(countdownIntervalRef.current);
      countdownIntervalRef.current = null;
    }
    
    // Light haptic + accessibility announcement
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    AccessibilityInfo.announceForAccessibility('Panic canceled');
  };

  // Interpolations
  const scale = pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.08] });
  const buttonColor = isHolding ? theme.colors.primaryLight : theme.colors.primary;

  return (
    <View style={styles.wrapper}>
      {/* Subtle pulsing background for attention */}
      <Animated.View 
        style={[
          styles.pulse, 
          { 
            width: buttonSize,
            height: buttonSize,
            borderRadius: buttonSize / 2,
            transform: [{ scale }] 
          }
        ]} 
        pointerEvents="none" 
      />

      <Pressable
        onPressIn={startHold}
        onPressOut={cancelHold}
        disabled={isSending}
        accessibilityRole="button"
        accessibilityLabel="Big red panic button. Press and hold for three seconds to activate emergency help."
        accessibilityHint="Hold button to send emergency alert. Release to cancel."
        style={({ pressed }) => [
          styles.button,
          { 
            width: buttonSize,
            height: buttonSize,
            borderRadius: buttonSize / 2,
            backgroundColor: buttonColor,
            transform: [{ scale: pressed ? 0.98 : 1 }] 
          }
        ]}
      >
        {isHolding ? (
          <View style={styles.holdingContent}>
            <AppText variant="display" style={styles.countdownText}>{countdown}</AppText>
            <AppText variant="subheading" style={styles.releaseText}>Release to Cancel</AppText>
          </View>
        ) : isSending ? (
          <View style={styles.holdingContent}>
            <AppText variant="subheading" style={styles.releaseText}>Sending SOS...</AppText>
          </View>
        ) : (
          <AppText variant="display" style={styles.buttonText}>PANIC</AppText>
        )}
      </Pressable>

      {/* Instructional text below button */}
      {!isHolding && (
        <AppText variant="body" style={styles.instruction} accessible accessibilityLabel="Instruction">
          Hold for 3 seconds
        </AppText>
      )}
    </View>
  );
}

const createStyles = (theme) => StyleSheet.create({
  wrapper: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  pulse: {
    position: 'absolute',
    backgroundColor: theme.colors.primary,
    opacity: 0.12,
  },
  button: {
    justifyContent: 'center',
    alignItems: 'center',
    ...shadows.colored(theme.colors.primary),
  },
  buttonText: {
    color: theme.colors.onPrimary,
    fontWeight: typography.weights.extrabold,
    letterSpacing: 3,
  },
  holdingContent: {
    alignItems: 'center',
  },
  countdownText: {
    color: theme.colors.onPrimary,
    fontWeight: typography.weights.black,
  },
  releaseText: {
    color: theme.colors.onPrimary,
    fontWeight: typography.weights.bold,
    marginTop: spacing.md,
    textAlign: 'center',
  },
  instruction: {
    color: theme.colors.textPrimary,
    marginTop: spacing.lg,
    opacity: 0.9,
    fontWeight: typography.weights.semibold,
  },
});
