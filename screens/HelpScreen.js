import React, { useMemo } from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import ScreenContainer from '../components/ScreenContainer';
import Card from '../components/Card';
import AppText from '../components/AppText';
import { spacing, borderRadius } from '../utils/theme';
import { useTheme } from '../hooks/useTheme';

/*
  HelpScreen - EMERGENCY INSTRUCTIONS & INFO
  
  SENIOR-FRIENDLY DESIGN:
  - Dark background for consistency
  - Large instructional text (20-24pt)
  - Simple step-by-step format
  - High contrast icons and text
*/

export default function HelpScreen() {
  const { theme } = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);

  return (
    <ScreenContainer>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Header */}
        <AppText variant="screenTitle" style={[{ color: theme.colors.text.primary, textAlign: 'center', marginBottom: spacing.xl }]}>
          How to Use CE Guard Force
        </AppText>

        {/* Instructions */}
        <View style={styles.section}>
          <View style={styles.stepContainer}>
            <View style={styles.stepNumber}>
              <AppText variant="heading" style={{ color: theme.colors.onPrimary }}>
                1
              </AppText>
            </View>
            <View style={styles.stepContent}>
              <AppText variant="heading" style={[{ color: theme.colors.text.primary, marginBottom: spacing.xs }]}>
                In an Emergency
              </AppText>
              <AppText variant="body" style={{ color: theme.colors.text.secondary }}>
                Press and hold the large red PANIC button on the home screen
              </AppText>
            </View>
          </View>

          <View style={styles.stepContainer}>
            <View style={styles.stepNumber}>
              <AppText variant="heading" style={{ color: theme.colors.onPrimary }}>
                2
              </AppText>
            </View>
            <View style={styles.stepContent}>
              <AppText variant="heading" style={[{ color: theme.colors.text.primary, marginBottom: spacing.xs }]}>
                Hold for 3 Seconds
              </AppText>
              <AppText variant="body" style={{ color: theme.colors.text.secondary }}>
                Keep holding while you see the countdown (3... 2... 1...)
              </AppText>
            </View>
          </View>

          <View style={styles.stepContainer}>
            <View style={styles.stepNumber}>
              <AppText variant="heading" style={{ color: theme.colors.onPrimary }}>
                3
              </AppText>
            </View>
            <View style={styles.stepContent}>
              <AppText variant="heading" style={[{ color: theme.colors.text.primary, marginBottom: spacing.xs }]}>
                Help is Sent
              </AppText>
              <AppText variant="body" style={{ color: theme.colors.text.secondary }}>
                Your emergency contacts will be notified immediately
              </AppText>
            </View>
          </View>

          <View style={styles.stepContainer}>
            <View style={styles.stepNumber}>
              <AppText variant="heading" style={{ color: theme.colors.onPrimary }}>
                4
              </AppText>
            </View>
            <View style={styles.stepContent}>
              <AppText variant="heading" style={[{ color: theme.colors.text.primary, marginBottom: spacing.xs }]}>
                Cancel if Needed
              </AppText>
              <AppText variant="body" style={{ color: theme.colors.text.secondary }}>
                Release the button at any time to cancel, or press CANCEL on the confirmation screen
              </AppText>
            </View>
          </View>
        </View>

        {/* Tips section */}
        <Card style={styles.tipsSection} variant="elevated">
          <MaterialIcons name="info" size={32} color={theme.colors.secondary} />
          <AppText variant="subheading" style={[{ color: theme.colors.secondary, marginTop: spacing.sm, marginBottom: spacing.md }]}>
            Important Tips
          </AppText>
          <AppText variant="body" style={[styles.tipsText, { color: theme.colors.text.secondary }]}>
            • Keep your phone charged{'\n'}
            • Add trusted emergency contacts{'\n'}
            • Test the app periodically{'\n'}
            • The 3-second hold prevents accidental activation
          </AppText>
        </Card>

        {/* Contact info */}
        <Card style={styles.contactSection} variant="default">
          <AppText variant="heading" style={[{ color: theme.colors.text.primary, marginBottom: spacing.sm }]}>
            Need Help?
          </AppText>
          <AppText variant="body" style={{ color: theme.colors.text.secondary }}>
            For technical support or questions, please contact:{'\n'}
            support@ceguardforce.com
          </AppText>
        </Card>
      </ScrollView>
    </ScreenContainer>
  );
}

const createStyles = (theme) =>
  StyleSheet.create({
    scrollContent: {
      padding: spacing.base,
      paddingBottom: spacing.huge,
    },
    section: {
      gap: spacing.lg,
    },
    stepContainer: {
      flexDirection: 'row',
      alignItems: 'flex-start',
    },
    stepNumber: {
      width: spacing.huge,
      height: spacing.huge,
      borderRadius: spacing.huge / 2,
      backgroundColor: theme.colors.primary,
      alignItems: 'center',
      justifyContent: 'center',
      marginRight: spacing.base,
    },
    stepContent: {
      flex: 1,
    },
    tipsSection: {
      marginTop: spacing.xxl,
      borderRadius: borderRadius.lg,
      alignItems: 'center',
      padding: spacing.lg,
    },
    tipsText: {
      lineHeight: 24,
    },
    contactSection: {
      marginTop: spacing.lg,
      borderRadius: borderRadius.lg,
      padding: spacing.lg,
    },
  });
