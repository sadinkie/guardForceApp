import React, { useMemo, useState } from 'react';
import { 
  View, 
  StyleSheet, 
  Modal, 
  KeyboardAvoidingView, 
  Platform,
  ScrollView,
  Alert,
  TouchableOpacity
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import ResponsiveInput from './ResponsiveInput';
import ResponsiveButton from './ResponsiveButton';
import { spacing, borderRadius, typography, layout } from '../utils/theme';
import { moderateScale, hp } from '../utils/responsive';
import { useTheme } from '../hooks/useTheme';
import AppText from './AppText';
import { useToast } from './toast/useToast';

/*
  ContactForm - ADD/EDIT CONTACT MODAL
  
  PROPS:
  - visible: Boolean to show/hide modal
  - onClose: Function to call when closing modal
  - onSave: Function to call with contact data { name, surname, role, phone }
  
  FORM FIELDS:
  - Name (required)
  - Surname (required)
  - Role/Relationship (required)
  - Phone Number (required, numeric keyboard, validated)
  
  SENIOR-FRIENDLY DESIGN:
  - Large input fields with clear labels
  - High contrast text
  - Clear validation messages
  - Large, obvious Save/Cancel buttons
*/

export default function ContactForm({ visible, onClose, onSave }) {
  const { theme } = useTheme();
  const { showToast } = useToast();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const [name, setName] = useState('');
  const [surname, setSurname] = useState('');
  const [role, setRole] = useState('');
  const [relationshipPreset, setRelationshipPreset] = useState('');
  const [phone, setPhone] = useState('');
  const [errors, setErrors] = useState({});
  const [isSaving, setIsSaving] = useState(false);

  const relationshipOptions = [
    'Wife',
    'Husband',
    'Mother',
    'Father',
    'Son',
    'Daughter',
    'Brother',
    'Sister',
    'Neighbor',
    'Doctor',
    'Security',
    'Other',
  ];

  const E164_PATTERN = /^\+[1-9]\d{7,14}$/;

  const normalizeToE164 = (phoneNumber) => {
    const cleanPhone = (phoneNumber || '').replace(/[\s-]/g, '').trim();

    if (/^0\d{9}$/.test(cleanPhone)) {
      return `+27${cleanPhone.slice(1)}`;
    }

    if (/^27\d{9}$/.test(cleanPhone)) {
      return `+${cleanPhone}`;
    }

    return cleanPhone;
  };

  const isValidE164 = (phoneNumber) => E164_PATTERN.test(phoneNumber);

  const validateForm = () => {
    const newErrors = {};
    const phoneE164 = normalizeToE164(phone);

    // Name validation
    if (!name.trim()) {
      newErrors.name = 'First name is required';
    }

    // Role validation
    if (!role.trim()) {
      newErrors.role = 'Relationship is required';
    }

    // Phone validation
    if (!phoneE164.trim()) {
      newErrors.phone = 'Phone is required';
    } else if (!isValidE164(phoneE164)) {
      newErrors.phone = 'Phone must be in international format, for example +27821234567';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const isFormValid = Boolean(
    name.trim() && role.trim() && isValidE164(normalizeToE164(phone))
  );

  const handleSave = async () => {
    if (!validateForm() || isSaving) {
      return;
    }

    try {
      setIsSaving(true);
      const phoneE164 = normalizeToE164(phone);

      if (!isValidE164(phoneE164)) {
        setErrors({
          ...errors,
          phone: 'Phone must be in international format, for example +27821234567',
        });
        return;
      }

      const contact = {
        id: Date.now(), // Simple unique ID
        name: name.trim(),
        surname: surname.trim() || '',
        role: role.trim(),
        phone: phoneE164,
        phoneE164,
        isEmergency: false,
      };
      
      await onSave(contact);
      showToast({
        type: 'success',
        title: 'Contact saved',
      });
      handleClose();
    } catch (error) {
      console.error('Error saving contact:', error);
      showToast({
        type: 'error',
        title: 'Something went wrong',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleClose = () => {
    // Reset form
    setName('');
    setSurname('');
    setRole('');
    setRelationshipPreset('');
    setPhone('');
    setErrors({});
    setIsSaving(false);
    onClose();
  };

  const handleCancel = () => {
    if (name || surname || role || phone) {
      Alert.alert(
        'Discard Changes?',
        'Are you sure you want to cancel? Your changes will be lost.',
        [
          { text: 'Keep Editing', style: 'cancel' },
          { text: 'Discard', style: 'destructive', onPress: handleClose }
        ]
      );
    } else {
      handleClose();
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={handleCancel}
    >
      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={spacing.lg}
        style={styles.modalContainer}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            {/* Header */}
            <View style={styles.header}>
              <AppText variant="screenTitle" style={styles.title}>Add Emergency Contact</AppText>
              <TouchableOpacity 
                onPress={handleCancel}
                style={styles.closeButton}
                accessibilityLabel="Close form"
                accessibilityRole="button"
              >
                <MaterialIcons name="close" size={moderateScale(26)} color={theme.colors.textPrimary} />
              </TouchableOpacity>
            </View>
            <AppText variant="caption" style={styles.requiredNote}>* Required fields</AppText>

            <View style={styles.formBody}>
              <ScrollView
                style={styles.formScroll}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={styles.scrollContent}
              >
                {/* Name Input */}
                <ResponsiveInput
                  label="First name"
                  value={name}
                  onChangeText={(text) => {
                    setName(text);
                    if (errors.name) setErrors({ ...errors, name: null });
                  }}
                  placeholder="Enter first name"
                  error={errors.name}
                  required
                  autoCapitalize="words"
                  accessibilityLabel="Name input field"
                />

                {/* Surname Input */}
                <ResponsiveInput
                  label="Last name"
                  value={surname}
                  onChangeText={(text) => {
                    setSurname(text);
                    if (errors.surname) setErrors({ ...errors, surname: null });
                  }}
                  placeholder="Enter last name"
                  error={errors.surname}
                  autoCapitalize="words"
                  accessibilityLabel="Surname input field"
                />

                {/* Role Input */}
                <View style={styles.relationshipSection}>
                  <AppText variant="label" style={styles.relationshipLabel}>
                    Relationship
                  </AppText>
                  <View style={styles.relationshipChips}>
                    {relationshipOptions.map((option) => {
                      const selected = relationshipPreset === option;
                      return (
                        <TouchableOpacity
                          key={option}
                          onPress={() => {
                            setRelationshipPreset(option);
                            if (option === 'Other') {
                              setRole('');
                            } else {
                              setRole(option);
                            }
                            if (errors.role) setErrors({ ...errors, role: null });
                          }}
                          accessibilityRole="button"
                          accessibilityState={{ selected }}
                          style={[
                            styles.relationshipChip,
                            selected && styles.relationshipChipSelected,
                          ]}
                        >
                          {selected ? (
                            <MaterialIcons
                              name="check"
                              size={moderateScale(16)}
                              color={theme.colors.onPrimary}
                            />
                          ) : null}
                          <AppText
                            variant="label"
                            style={[
                              styles.relationshipChipText,
                              selected && styles.relationshipChipTextSelected,
                            ]}
                            numberOfLines={1}
                            ellipsizeMode="tail"
                          >
                            {option}
                          </AppText>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                  {relationshipPreset === 'Other' && (
                    <ResponsiveInput
                      label={null}
                      value={role}
                      onChangeText={(text) => {
                        setRole(text);
                        if (errors.role) setErrors({ ...errors, role: null });
                      }}
                      placeholder="Type relationship"
                      error={errors.role}
                      autoCapitalize="words"
                      accessibilityLabel="Relationship input field"
                      style={styles.relationshipInput}
                    />
                  )}
                  {errors.role ? (
                    <AppText variant="caption" style={styles.inlineErrorText}>
                      {errors.role}
                    </AppText>
                  ) : null}
                </View>

                {/* Phone Input */}
                <ResponsiveInput
                  label="Phone"
                  value={phone}
                  onChangeText={(text) => {
                    setPhone(text);
                    if (errors.phone) setErrors({ ...errors, phone: null });
                  }}
                  placeholder="+27821234567"
                  error={errors.phone}
                  required
                  keyboardType="phone-pad"
                  accessibilityLabel="Phone number input field"
                />
                {errors.phone === 'Phone must be in international format, for example +27821234567' ? (
                  <AppText variant="caption" style={styles.phoneHelpText}>
                    Format: +27821234567
                  </AppText>
                ) : null}
              </ScrollView>
              <View style={styles.footer}>
                <ResponsiveButton
                  title="Save contact"
                  onPress={handleSave}
                  variant="primary"
                  size="large"
                  fullWidth
                  disabled={!isFormValid || isSaving}
                  loading={isSaving}
                  style={styles.saveButton}
                  icon={<MaterialIcons name="check" size={moderateScale(22)} color={theme.colors.onPrimary} />}
                  accessibilityLabel="Save contact"
                />

                <ResponsiveButton
                  title="Cancel"
                  onPress={handleCancel}
                  variant="ghost"
                  size="medium"
                  style={styles.cancelButton}
                  accessibilityLabel="Cancel adding contact"
                />
              </View>
            </View>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const createStyles = (theme) => StyleSheet.create({
  modalContainer: {
    flex: 1,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: theme.colors.overlayDark,
    justifyContent: 'flex-end',
  },
  modalContent: {
    flex: 1,
    backgroundColor: theme.colors.background,
    borderTopLeftRadius: borderRadius.xxl,
    borderTopRightRadius: borderRadius.xxl,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xl,
    paddingBottom: 0,
    maxHeight: hp(90),
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  title: {
    fontWeight: typography.weights.extrabold,
    color: theme.colors.textPrimary,
  },
  closeButton: {
    padding: spacing.sm,
  },
  requiredNote: {
    color: theme.colors.textMuted,
    marginBottom: spacing.base,
  },
  formBody: {
    flex: 1,
  },
  formScroll: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: spacing.xxxl,
    gap: spacing.sm,
  },
  cancelButton: {
    alignSelf: 'center',
  },
  saveButton: {
    minHeight: moderateScale(60),
  },
  footer: {
    backgroundColor: theme.colors.background,
    paddingTop: spacing.md,
    paddingBottom: spacing.lg,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    gap: spacing.sm,
  },
  relationshipSection: {
    marginBottom: spacing.lg,
  },
  relationshipLabel: {
    fontWeight: typography.weights.bold,
    color: theme.colors.secondary,
    marginBottom: spacing.sm,
  },
  relationshipChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  relationshipChip: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: borderRadius.round,
    backgroundColor: theme.colors.inputBackground,
    borderWidth: 1,
    borderColor: theme.colors.border,
    minHeight: layout.recommendedTouchTarget,
    minWidth: layout.recommendedTouchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    justifyContent: 'center',
  },
  relationshipChipSelected: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  relationshipChipText: {
    color: theme.colors.textPrimary,
    fontWeight: typography.weights.semibold,
    flexShrink: 1,
  },
  relationshipChipTextSelected: {
    color: theme.colors.onPrimary,
  },
  relationshipInput: {
    marginTop: spacing.md,
  },
  inlineErrorText: {
    marginTop: spacing.xs,
    color: theme.colors.danger,
    fontWeight: typography.weights.semibold,
  },
  phoneHelpText: {
    marginTop: spacing.xs,
    color: theme.colors.textMuted,
  },
});