import React, { useMemo } from 'react';
import { View, StyleSheet, ActivityIndicator } from 'react-native';
import { useTheme } from '../hooks/useTheme';
import { spacing } from '../utils/theme';

export default function InlineLoader() {
  const { theme } = useTheme();
  const styles = useMemo(() => createStyles(), []);

  return (
    <View style={styles.container}>
      <ActivityIndicator size="small" color={theme.colors.primary} />
    </View>
  );
}

const createStyles = () =>
  StyleSheet.create({
    container: {
      alignItems: 'center',
      justifyContent: 'center',
      marginVertical: spacing.lg,
    },
  });
