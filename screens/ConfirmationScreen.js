import React, { useEffect, useMemo, useRef, useState } from 'react';
import { View, StyleSheet, Animated, ScrollView } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { MaterialIcons } from '@expo/vector-icons';
import ScreenContainer from '../components/ScreenContainer';
import ResponsiveButton from '../components/ResponsiveButton';
import AppText from '../components/AppText';
import { spacing, borderRadius, shadows } from '../utils/theme';
import { useTheme } from '../hooks/useTheme';

/*
  ConfirmationScreen - POST-PANIC ACTIVATION SCREEN
  
  ELDERLY-FRIENDLY DESIGN:
  - HUGE "HELP SENT!" text (48-52pt) in bright #FFC300 for immediate recognition
  - Dark background maintains consistency and reduces eye strain
  - Large mock progress message
  - Prominent CANCEL button (60dp+ touch target) for accidental activation recovery
  - Simple 10-second window to cancel
*/

export default function ConfirmationScreen() {
  const navigation = useNavigation();
  const { theme } = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const [countdown, setCountdown] = useState(10);
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Fade in animation
    Animated.timing(fadeAnim, { 
      toValue: 1, 
      duration: 400, 
      useNativeDriver: true 
    }).start();

    // Mock countdown
    const timer = setInterval(() => {
      setCountdown(c => (c > 0 ? c - 1 : 0));
    }, 1000);
    
    return () => clearInterval(timer);
  }, []);

  return (
    <ScreenContainer>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <Animated.View style={[styles.content, { opacity: fadeAnim }]}>
          {/* Large success icon */}
          <MaterialIcons name="check-circle" size={100} color={theme.colors.secondary} />

          {/* Huge "HELP SENT!" text */}
          <AppText variant="display" style={[{ color: theme.colors.secondary, letterSpacing: 2, marginTop: spacing.xl }]}>
            HELP SENT!
          </AppText>

          {/* Secondary message */}
          <AppText variant="heading" style={[{ color: theme.colors.text.secondary, textAlign: 'center', marginTop: spacing.base }]}>
            Contacting your emergency contacts...
          </AppText>

          {/* Mock countdown */}
          <AppText variant="subheading" style={[{ color: theme.colors.text.muted, marginTop: spacing.xl }]}>
            Estimated arrival: {countdown}s
          </AppText>

          {/* Large CANCEL button for accident recovery */}
          <ResponsiveButton
            title="CANCEL"
            onPress={() => navigation.navigate('Home')}
            variant="danger"
            size="large"
            fullWidth={false}
            accessibilityLabel="Cancel emergency alert"
            accessibilityHint="Press to cancel the emergency alert if sent by accident"
            style={styles.cancelButton}
          />

          {/* Small helper text */}
          <AppText variant="helper" style={[{ color: theme.colors.text.muted, fontStyle: 'italic', marginTop: spacing.base }]}>
            You have {countdown} seconds to cancel
          </AppText>
        </Animated.View>
      </ScrollView>
    </ScreenContainer>
  );
}

const createStyles = (theme) => StyleSheet.create({
  scrollContent: {
    flexGrow: 1,
  },
  content: {
    alignItems: 'center',
    width: '100%',
    paddingVertical: spacing.huge,
  },
  cancelButton: {
    marginTop: spacing.xxxl,
    minWidth: 240,
    borderRadius: borderRadius.lg,
    ...shadows.colored(theme.colors.danger),
  },
});
