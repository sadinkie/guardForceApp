import React, { useMemo } from 'react';
import { View, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { spacing } from '../utils/theme';
import { useTheme } from '../hooks/useTheme';

/**
 * ScreenContainer - Responsive wrapper for all screens
 * 
 * Provides:
 * - SafeArea protection (notch, status bar, home indicator)
 * - Consistent padding
 * - Flexible layout options
 * - Dark background by default
 * 
 * @param {Object} props
 * @param {ReactNode} props.children - Screen content
 * @param {Object} props.style - Additional styles
 * @param {string} props.backgroundColor - Custom background color
 * @param {boolean} props.withPadding - Add horizontal padding (default: true)
 * @param {string} props.edges - SafeArea edges to respect (default: ['top', 'bottom', 'left', 'right'])
 */
export default function ScreenContainer({ 
  children, 
  style, 
  backgroundColor,
  withPadding = true,
  edges = ['top', 'bottom', 'left', 'right']
}) {
  const { theme } = useTheme();
  const styles = useMemo(() => createStyles(), []);
  const resolvedBackground = backgroundColor || theme.colors.background;

  return (
    <SafeAreaView 
      style={[
        styles.container, 
        { backgroundColor: resolvedBackground },
        style
      ]}
      edges={edges}
    >
      <View style={[
        styles.content,
        withPadding && styles.contentPadding
      ]}>
        {children}
      </View>
    </SafeAreaView>
  );
}

const createStyles = () => StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
  },
  contentPadding: {
    paddingHorizontal: spacing.xl,
  },
});
