import React, { useMemo, useState } from 'react';
import { View, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import ScreenContainer from '../components/ScreenContainer';
import Card from '../components/Card';
import ResponsiveButton from '../components/ResponsiveButton';
import AppText from '../components/AppText';
import { spacing, borderRadius } from '../utils/theme';
import { useTheme } from '../hooks/useTheme';

/*
  ProfileScreen - USER PROFILE MANAGEMENT
  
  SENIOR-FRIENDLY DESIGN:
  - Dark background for consistency
  - Large text with dynamic sizing from AppText
  - Simple profile card layout
  - Large input fields (min 60dp touch targets)
  - Clear button labels and icons
*/

export default function ProfileScreen() {
  const { theme } = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);

  const [profile] = useState({
    name: 'Mary Johnson',
    email: 'mary.johnson@email.com',
    phone: '+27 82 123 4567',
    emergencyName: 'John Johnson',
    emergencyPhone: '+27 82 987 6543',
  });

  const handleEdit = (field) => {
    alert(`Edit ${field} (mock)`);
  };

  const handleSave = () => {
    alert('Profile saved (mock)');
  };

  return (
    <ScreenContainer>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Header */}
        <View style={styles.header}>
          <AppText variant="screenTitle" style={{ color: theme.colors.text.primary }}>
            My Profile
          </AppText>
        </View>

        {/* Profile Card */}
        <Card style={styles.profileCard}>
          <View style={styles.section}>
            <AppText variant="heading" style={{ color: theme.colors.text.primary, marginBottom: spacing.sm }}>
              Personal Information
            </AppText>

            {/* Name */}
            <View style={styles.fieldContainer}>
              <AppText variant="label" style={{ color: theme.colors.text.secondary, marginBottom: spacing.xs }}>
                Full Name
              </AppText>
              <View style={styles.fieldRow}>
                <AppText variant="body" style={[styles.fieldValue, { color: theme.colors.text.primary }]} numberOfLines={1} ellipsizeMode="tail">
                  {profile.name}
                </AppText>
                <TouchableOpacity
                  onPress={() => handleEdit('name')}
                  accessibilityRole="button"
                  accessibilityLabel="Edit name"
                >
                  <MaterialIcons name="edit" size={24} color={theme.colors.secondary} />
                </TouchableOpacity>
              </View>
            </View>

            {/* Email */}
            <View style={styles.fieldContainer}>
              <AppText variant="label" style={{ color: theme.colors.text.secondary, marginBottom: spacing.xs }}>
                Email
              </AppText>
              <View style={styles.fieldRow}>
                <AppText variant="body" style={[styles.fieldValue, { color: theme.colors.text.primary }]} numberOfLines={1} ellipsizeMode="tail">
                  {profile.email}
                </AppText>
                <TouchableOpacity
                  onPress={() => handleEdit('email')}
                  accessibilityRole="button"
                  accessibilityLabel="Edit email"
                >
                  <MaterialIcons name="edit" size={24} color={theme.colors.secondary} />
                </TouchableOpacity>
              </View>
            </View>

            {/* Phone */}
            <View style={styles.fieldContainer}>
              <AppText variant="label" style={{ color: theme.colors.text.secondary, marginBottom: spacing.xs }}>
                Phone Number
              </AppText>
              <View style={styles.fieldRow}>
                <AppText variant="body" style={[styles.fieldValue, { color: theme.colors.text.primary }]} numberOfLines={1} ellipsizeMode="tail">
                  {profile.phone}
                </AppText>
                <TouchableOpacity
                  onPress={() => handleEdit('phone')}
                  accessibilityRole="button"
                  accessibilityLabel="Edit phone"
                >
                  <MaterialIcons name="edit" size={24} color={theme.colors.secondary} />
                </TouchableOpacity>
              </View>
            </View>
          </View>

          {/* Divider */}
          <View style={[styles.divider, { backgroundColor: theme.colors.border }]} />

          {/* Emergency Contact Section */}
          <View style={styles.section}>
            <AppText variant="heading" style={{ color: theme.colors.text.primary, marginBottom: spacing.sm }}>
              Primary Emergency Contact
            </AppText>

            {/* Emergency Contact Name */}
            <View style={styles.fieldContainer}>
              <AppText variant="label" style={{ color: theme.colors.text.secondary, marginBottom: spacing.xs }}>
                Contact Name
              </AppText>
              <View style={styles.fieldRow}>
                <AppText variant="body" style={[styles.fieldValue, { color: theme.colors.text.primary }]} numberOfLines={1} ellipsizeMode="tail">
                  {profile.emergencyName}
                </AppText>
                <TouchableOpacity
                  onPress={() => handleEdit('emergency name')}
                  accessibilityRole="button"
                  accessibilityLabel="Edit emergency contact name"
                >
                  <MaterialIcons name="edit" size={24} color={theme.colors.secondary} />
                </TouchableOpacity>
              </View>
            </View>

            {/* Emergency Contact Phone */}
            <View style={styles.fieldContainer}>
              <AppText variant="label" style={{ color: theme.colors.text.secondary, marginBottom: spacing.xs }}>
                Contact Phone
              </AppText>
              <View style={styles.fieldRow}>
                <AppText variant="body" style={[styles.fieldValue, { color: theme.colors.text.primary }]} numberOfLines={1} ellipsizeMode="tail">
                  {profile.emergencyPhone}
                </AppText>
                <TouchableOpacity
                  onPress={() => handleEdit('emergency phone')}
                  accessibilityRole="button"
                  accessibilityLabel="Edit emergency contact phone"
                >
                  <MaterialIcons name="edit" size={24} color={theme.colors.secondary} />
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Card>

        {/* Save Button */}
        <ResponsiveButton
          title="Save Changes"
          onPress={handleSave}
          variant="primary"
          size="large"
          fullWidth
          icon={<MaterialIcons name="check" size={24} color={theme.colors.onPrimary} />}
          accessibilityLabel="Save profile changes"
        />

        {/* Info Card */}
        <Card style={styles.infoCard} variant="outlined">
          <MaterialIcons name="info" size={20} color={theme.colors.secondary} />
          <AppText variant="body" style={[styles.infoText, { color: theme.colors.text.secondary }]}>
            Your profile information helps us contact you in case of emergency.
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
    header: {
      marginBottom: spacing.lg,
    },
    profileCard: {
      marginBottom: spacing.lg,
      padding: spacing.lg,
    },
    section: {
      marginBottom: spacing.lg,
    },
    fieldContainer: {
      marginBottom: spacing.lg,
    },
    fieldRow: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingVertical: spacing.sm,
      paddingHorizontal: spacing.sm,
      backgroundColor: theme.colors.input.background,
      borderRadius: borderRadius.base,
      minHeight: 60,
      minWidth: 0,
    },
    fieldValue: {
      flex: 1,
      flexShrink: 1,
      minWidth: 0,
    },
    divider: {
      height: 1,
      marginVertical: spacing.lg,
    },
    infoCard: {
      marginTop: spacing.lg,
      flexDirection: 'row',
      alignItems: 'flex-start',
      padding: spacing.lg,
      gap: spacing.base,
    },
    infoText: {
      flex: 1,
    },
  });
