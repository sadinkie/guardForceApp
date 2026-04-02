import React, { useMemo, useState } from 'react';
import { View, TextInput, StyleSheet } from 'react-native';
import { spacing, borderRadius, typography, layout } from '../utils/theme';
import { useTheme } from '../hooks/useTheme';
import { useTextSize } from '../hooks/useTextSize';
import AppText from './AppText';

/**
 * ResponsiveInput - Fully responsive text input component
 * 
 * Features:
 * - Scalable input height
 * - Proper label and error handling
 * - Multiple input types
 * - Accessibility support
 * - Consistent styling
 * 
 * @param {Object} props
 * @param {string} props.label - Input label
 * @param {string} props.value - Input value
 * @param {Function} props.onChangeText - Change handler
 * @param {string} props.placeholder - Placeholder text
 * @param {string} props.error - Error message
 * @param {boolean} props.required - Show required indicator
 * @param {string} props.keyboardType - Keyboard type
 * @param {boolean} props.multiline - Multiline input
 * @param {number} props.numberOfLines - Number of lines for multiline
 * @param {string} props.autoCapitalize - Auto capitalize option
 * @param {boolean} props.secureTextEntry - Secure text entry (passwords)
 * @param {string} props.accessibilityLabel - Accessibility label
 * @param {Object} props.style - Additional container styles
 * @param {Object} props.inputStyle - Additional input styles
 * @param {Object} props.inputWrapperStyle - Additional styles for the input wrapper
 * @param {ReactNode} props.rightAccessory - Optional trailing element (e.g., toggle)
 * @param {React.RefObject} props.inputRef - Ref forwarded to the TextInput
 * @param {string} props.helpText - Helper text displayed when there is no error
 */
export default function ResponsiveInput({
  label,
  value,
  onChangeText,
  placeholder,
  error,
  required = false,
  keyboardType = 'default',
  multiline = false,
  numberOfLines = 1,
  autoCapitalize = 'sentences',
  secureTextEntry = false,
  accessibilityLabel,
  style,
  inputStyle,
  inputWrapperStyle,
  helpText,
  rightAccessory,
  inputRef,
  ...rest
}) {
  const [isFocused, setIsFocused] = useState(false);
  const { theme } = useTheme();
  const { typography: textStyles } = useTextSize();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const accessoryNode = typeof rightAccessory === 'function' ? rightAccessory() : rightAccessory;

  return (
    <View style={[styles.container, style]}>
      {label && (
        <AppText variant="label" style={styles.label} accessibilityRole="text">
          {label}
          {required && <AppText variant="label" style={styles.required}> *</AppText>}
        </AppText>
      )}
      
      <View
        style={[
          styles.inputWrapper,
          multiline && styles.multilineWrapper,
          multiline && { minHeight: layout.inputHeight * numberOfLines },
          isFocused && styles.inputFocused,
          error && styles.inputError,
          inputWrapperStyle,
        ]}
      >
        <TextInput
          ref={inputRef}
          style={[
            styles.textInput,
            multiline && styles.multilineInput,
            { fontSize: textStyles.input },
            inputStyle,
          ]}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={theme.colors.placeholderText}
          keyboardType={keyboardType}
          multiline={multiline}
          numberOfLines={numberOfLines}
          autoCapitalize={autoCapitalize}
          secureTextEntry={secureTextEntry}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          accessibilityLabel={accessibilityLabel || label}
          allowFontScaling
          {...rest}
        />
        {accessoryNode ? (
          <View style={styles.accessoryContainer}>{accessoryNode}</View>
        ) : null}
      </View>
      
      {error && (
        <AppText variant="caption" style={styles.errorText} accessibilityRole="alert">
          {error}
        </AppText>
      )}
      
      {helpText && !error && (
        <AppText variant="caption" style={styles.helpText}>
          {helpText}
        </AppText>
      )}
    </View>
  );
}

const createStyles = (theme) => StyleSheet.create({
  container: {
    marginBottom: 0,
  },
  label: {
    fontWeight: typography.weights.bold,
    color: theme.colors.secondary,
    marginBottom: spacing.xs,
  },
  required: {
    color: theme.colors.danger,
  },
  inputWrapper: {
    backgroundColor: theme.colors.inputBackground,
    borderRadius: borderRadius.md,
    borderWidth: 2,
    borderColor: theme.colors.inputBackground,
    minHeight: layout.inputHeight,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.base,
  },
  textInput: {
    flex: 1,
    color: theme.colors.textPrimary,
    paddingVertical: spacing.sm,
    paddingRight: spacing.sm,
  },
  multilineWrapper: {
    alignItems: 'flex-start',
    paddingTop: spacing.sm,
  },
  multilineInput: {
    textAlignVertical: 'top',
    paddingTop: 0,
  },
  inputFocused: {
    borderColor: theme.colors.secondary,
  },
  inputError: {
    borderColor: theme.colors.danger,
  },
  accessoryContainer: {
    marginLeft: spacing.sm,
  },
  errorText: {
    color: theme.colors.danger,
    marginTop: spacing.xs,
    fontWeight: typography.weights.semibold,
  },
  helpText: {
    color: theme.colors.textMuted,
    marginTop: spacing.xs,
    fontStyle: 'italic',
  },
});
