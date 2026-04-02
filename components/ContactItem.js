import React, { useMemo } from 'react';
import { View, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import Card from './Card';
import { spacing, borderRadius, typography, layout } from '../utils/theme';
import { moderateScale } from '../utils/responsive';
import { useTheme } from '../hooks/useTheme';
import AppText from './AppText';

const PINNED_AMBER = '#F59E0B';

/*
  ContactItem - INDIVIDUAL CONTACT CARD
  
  PROPS:
  - contact: { id, name, surname, role, phone }
  - onDelete: Function to call when delete is confirmed
  - onCall: Function to call when contact is tapped
  
  SENIOR-FRIENDLY DESIGN:
  - Large touch targets (80dp minimum)
  - High contrast text on dark background
  - Long-press options with confirmation
  - Large, readable text (20-24pt)
*/

export default function ContactItem({
  contact,
  onDelete,
  onCall,
  onToggleEmergency,
  onMoveUp,
  onMoveDown,
  canMoveUp = false,
  canMoveDown = false,
}) {
  const { theme } = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const fullName = [contact.name, contact.surname].filter(Boolean).join(' ').trim();
  const isEmergency = contact?.isEmergency === true;

  const handleOpenMenu = () => {
    Alert.alert(
      'Delete contact?',
      `Delete ${fullName}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => onDelete(contact.id),
        },
      ]
    );
  };

  const handleCall = () => {
    onCall(contact);
  };

  const handleToggleEmergency = () => {
    if (typeof onToggleEmergency === 'function') {
      onToggleEmergency(contact);
    }
  };

  const showReorderBtns = typeof onMoveUp === 'function' || typeof onMoveDown === 'function';

  return (
    <TouchableOpacity
      onPress={handleCall}
      onLongPress={handleOpenMenu}
      activeOpacity={0.9}
      accessibilityRole="button"
      accessibilityLabel={`Call ${fullName}`}
      accessibilityHint="Tap to confirm a call. Long press for options."
    >
      <Card
        padding="medium"
        variant={isEmergency ? 'elevated' : 'default'}
        style={[styles.contactCard, isEmergency && styles.pinnedCard]}
      >
        {isEmergency && (
          <View style={styles.pinnedStripe} />
        )}
        <View style={styles.cardContent}>
          <View style={[styles.iconContainer, isEmergency && styles.pinnedIconContainer]}>
            <MaterialIcons
              name="person"
              size={moderateScale(28)}
              color={isEmergency ? PINNED_AMBER : theme.colors.secondary}
            />
          </View>

          <View style={styles.contactInfo}>
            <AppText variant="heading" style={styles.contactName} numberOfLines={1} ellipsizeMode="tail">
              {fullName}
            </AppText>
            {!!contact.role && (
              <AppText variant="body" style={styles.contactRole} numberOfLines={1} ellipsizeMode="tail">
                {contact.role}
              </AppText>
            )}
            <AppText variant="subheading" style={styles.contactPhone} numberOfLines={1} ellipsizeMode="tail">
              {contact.phone}
            </AppText>
          </View>

          {showReorderBtns && (
            <View style={styles.reorderBtns}>
              <TouchableOpacity
                onPress={onMoveUp}
                disabled={!canMoveUp}
                hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                accessibilityRole="button"
                accessibilityLabel="Move contact up"
              >
                <MaterialIcons
                  name="keyboard-arrow-up"
                  size={moderateScale(20)}
                  color={canMoveUp ? theme.colors.textSecondary : theme.colors.border}
                />
              </TouchableOpacity>
              <TouchableOpacity
                onPress={onMoveDown}
                disabled={!canMoveDown}
                hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                accessibilityRole="button"
                accessibilityLabel="Move contact down"
              >
                <MaterialIcons
                  name="keyboard-arrow-down"
                  size={moderateScale(20)}
                  color={canMoveDown ? theme.colors.textSecondary : theme.colors.border}
                />
              </TouchableOpacity>
            </View>
          )}

          <TouchableOpacity
            onPress={handleToggleEmergency}
            style={styles.pinButton}
            accessibilityRole="button"
            accessibilityLabel={isEmergency ? 'Remove from emergency contacts' : 'Pin as emergency contact'}
          >
            <MaterialIcons
              name={isEmergency ? 'star' : 'star-border'}
              size={moderateScale(26)}
              color={isEmergency ? PINNED_AMBER : theme.colors.textSecondary}
            />
          </TouchableOpacity>
        </View>
      </Card>
    </TouchableOpacity>
  );
}

const createStyles = (theme) => StyleSheet.create({
  contactCard: {
    minHeight: layout.recommendedTouchTarget,
    overflow: 'hidden',
  },
  pinnedCard: {
    borderWidth: 1,
    borderColor: PINNED_AMBER + '55',
  },
  pinnedStripe: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 4,
    borderTopLeftRadius: borderRadius.lg,
    borderBottomLeftRadius: borderRadius.lg,
    backgroundColor: PINNED_AMBER,
  },
  pinnedIconContainer: {
    backgroundColor: PINNED_AMBER + '22',
  },
  reorderBtns: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs / 2,
    marginRight: spacing.xs,
  },
  cardContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconContainer: {
    width: moderateScale(56),
    height: moderateScale(56),
    borderRadius: borderRadius.round,
    backgroundColor: theme.colors.inputBackground,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.base,
  },
  contactInfo: {
    flex: 1,
    minWidth: 0,
  },
  contactName: {
    fontWeight: typography.weights.bold,
    color: theme.colors.textPrimary,
    marginBottom: spacing.xs,
    flexShrink: 1,
  },
  contactRole: {
    color: theme.colors.textSecondary,
    fontWeight: typography.weights.medium,
    marginBottom: spacing.xs,
    flexShrink: 1,
  },
  contactPhone: {
    color: theme.colors.textPrimary,
    fontWeight: typography.weights.semibold,
    flexShrink: 1,
  },
  pinButton: {
    marginLeft: spacing.sm,
    minWidth: layout.recommendedTouchTarget,
    minHeight: layout.recommendedTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
