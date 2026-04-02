import React, { useMemo } from 'react';
import {
  Modal,
  View,
  StyleSheet,
  TouchableOpacity,
  AccessibilityInfo,
} from 'react-native';
import { useTheme } from '../hooks/useTheme';
import AppText from '../components/AppText';
import ResponsiveButton from '../components/ResponsiveButton';
import { spacing, borderRadius, typography } from '../utils/theme';
import { moderateScale } from '../utils/responsive';

/**
 * ShakeConfirmationModal
 * 
 * Displays when shake is detected, asking user to confirm
 * triggering the emergency action.
 * 
 * Props:
 *   - visible (boolean): whether modal is shown
 *   - onConfirm (function): callback when user confirms
 *   - onCancel (function): callback when user cancels
 *   - loading (boolean): whether emergency is activating
 */
export const ShakeConfirmationModal = ({
  visible,
  onConfirm,
  onCancel,
  loading = false,
}) => {
  const { theme } = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);

  const handleConfirm = () => {
    if (!loading && onConfirm) {
      onConfirm();
    }
  };

  const handleCancel = () => {
    if (!loading && onCancel) {
      onCancel();
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      accessibilityViewIsModal
      onRequestClose={handleCancel}
    >
      {/* Dimmed background */}
      <View style={styles.overlay} />

      {/* Modal content */}
      <View style={styles.container}>
        <View style={styles.card}>
          {/* Header */}
          <View style={styles.header}>
            <AppText 
              variant="screenTitle" 
              style={styles.title}
              accessibilityRole="header"
              accessibilityLabel="Shake detected"
            >
              Shake Detected
            </AppText>
          </View>

          {/* Message */}
          <View style={styles.messageContainer}>
            <AppText 
              variant="heading" 
              style={styles.message}
              accessibilityLabel="Confirm activation message"
            >
              Activate Emergency SOS?
            </AppText>
            <AppText 
              variant="body" 
              style={styles.description}
            >
              Your emergency contacts will be notified and your location shared.
            </AppText>
          </View>

          {/* Buttons */}
          <View style={styles.buttonContainer}>
            {/* Cancel Button */}
            <TouchableOpacity
              style={[styles.buttonBase, styles.cancelButton]}
              onPress={handleCancel}
              disabled={loading}
              activeOpacity={0.7}
              accessible
              accessibilityRole="button"
              accessibilityLabel="Cancel emergency activation"
              accessibilityState={{ disabled: loading }}
            >
              <AppText 
                variant="heading" 
                style={styles.cancelText}
                numberOfLines={1}
                ellipsizeMode="tail"
              >
                Cancel
              </AppText>
            </TouchableOpacity>

            {/* Activate Button */}
            <TouchableOpacity
              style={[styles.buttonBase, styles.activateButton]}
              onPress={handleConfirm}
              disabled={loading}
              activeOpacity={0.7}
              accessible
              accessibilityRole="button"
              accessibilityLabel="Activate emergency SOS"
              accessibilityState={{ disabled: loading }}
            >
              <AppText 
                variant="heading" 
                style={styles.activateText}
                numberOfLines={1}
                ellipsizeMode="tail"
              >
                {loading ? 'Activating...' : 'Activate SOS'}
              </AppText>
            </TouchableOpacity>
          </View>

          {/* Loading indicator message */}
          {loading && (
            <AppText 
              variant="body" 
              style={styles.loadingText}
            >
              Processing your emergency request...
            </AppText>
          )}
        </View>
      </View>
    </Modal>
  );
};

const createStyles = (theme) =>
  StyleSheet.create({
    overlay: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: theme.colors.overlay,
    },
    container: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      paddingHorizontal: spacing.md,
    },
    card: {
      backgroundColor: theme.colors.card,
      borderRadius: borderRadius.lg,
      paddingHorizontal: spacing.lg,
      paddingVertical: spacing.xl,
      width: '100%',
      maxWidth: moderateScale(340),
      elevation: 5,
      shadowColor: theme.colors.shadow,
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.25,
      shadowRadius: 3.84,
    },
    header: {
      marginBottom: spacing.lg,
    },
    title: {
      color: theme.colors.textPrimary,
      fontWeight: typography.weights.extrabold,
      textAlign: 'center',
    },
    messageContainer: {
      marginBottom: spacing.xl,
      alignItems: 'center',
    },
    message: {
      color: theme.colors.textPrimary,
      fontWeight: typography.weights.bold,
      textAlign: 'center',
      marginBottom: spacing.md,
      fontSize: moderateScale(18),
    },
    description: {
      color: theme.colors.textSecondary,
      textAlign: 'center',
      lineHeight: moderateScale(24),
      fontWeight: typography.weights.medium,
    },
    buttonContainer: {
      flexDirection: 'row',
      gap: spacing.md,
      marginTop: spacing.lg,
    },
    buttonBase: {
      flex: 1,
      paddingVertical: spacing.md,
      borderRadius: borderRadius.md,
      alignItems: 'center',
      justifyContent: 'center',
      minHeight: moderateScale(56),
    },
    cancelButton: {
      backgroundColor: theme.colors.inputBackground,
      borderWidth: 1,
      borderColor: theme.colors.border,
    },
    cancelText: {
      color: theme.colors.textPrimary,
      fontWeight: typography.weights.bold,
      flexShrink: 1,
    },
    activateButton: {
      backgroundColor: theme.colors.danger,
    },
    activateText: {
      color: theme.colors.onDanger,
      fontWeight: typography.weights.bold,
      flexShrink: 1,
    },
    loadingText: {
      color: theme.colors.textMuted,
      textAlign: 'center',
      marginTop: spacing.md,
      fontWeight: typography.weights.medium,
    },
  });
