import React, { useState } from 'react';
import { StyleSheet, TouchableOpacity } from 'react-native';
import ResponsiveInput from './ResponsiveInput';
import AppText from './AppText';
import { useTheme } from '../hooks/useTheme';
import { spacing, typography } from '../utils/theme';

export default function PasswordField({ rightAccessory, ...props }) {
  const [isSecure, setIsSecure] = useState(true);
  const { theme } = useTheme();

  const renderToggle = () => (
    <TouchableOpacity
      onPress={() => setIsSecure((prev) => !prev)}
      accessibilityRole="button"
      accessibilityLabel={isSecure ? 'Show password' : 'Hide password'}
      activeOpacity={0.7}
      style={styles.toggleButton}
    >
      <AppText variant="button" style={[styles.toggleText, { color: theme.colors.secondary }]}>
        {isSecure ? 'Show' : 'Hide'}
      </AppText>
    </TouchableOpacity>
  );

  return (
    <ResponsiveInput
      {...props}
      secureTextEntry={isSecure}
      rightAccessory={rightAccessory || renderToggle()}
    />
  );
}

const styles = StyleSheet.create({
  toggleButton: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.sm,
  },
  toggleText: {
    fontWeight: typography.weights.bold,
  },
});
