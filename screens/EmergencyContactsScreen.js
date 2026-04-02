import React, { useMemo, useState, useEffect } from 'react';
import { 
  View, 
  StyleSheet, 
  Alert,
  Linking,
  ActivityIndicator,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { MaterialIcons } from '@expo/vector-icons';
import ScreenContainer from '../components/ScreenContainer';
import ResponsiveButton from '../components/ResponsiveButton';
import ContactItem from '../components/ContactItem';
import ContactForm from '../components/ContactForm';
import AppText from '../components/AppText';
import StatusBannerHost from '../components/StatusBannerHost';
import EmptyState from '../components/EmptyState';
import { spacing, typography } from '../utils/theme';
import { moderateScale } from '../utils/responsive';
import { useTheme } from '../hooks/useTheme';
import { logEvent, EVENT_TYPES } from '../services/activityLogService';
import { useToast } from '../components/toast/useToast';
import { firestore } from '../services/firebaseClient';
import { getAuth } from 'firebase/auth';
import { getGuestUserId } from '../services/deviceIdentity';
import {
  addDoc,
  collection,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';

/*
  EmergencyContactsScreen - EMERGENCY CONTACTS MANAGEMENT
  
  FEATURES:
  - Empty state when no contacts exist
  - Add new contacts via modal form
  - Delete contacts with confirmation
  - Persist contacts using AsyncStorage
  - Load contacts on mount
  
  SENIOR-FRIENDLY DESIGN:
  - Dark background for consistency (#1C1C1C)
  - Large contact cards (min 80dp touch targets)
  - Big text (20-24pt for names/phones)
  - Simple list interface
  - Large Add button with clear icon
  - SOUTH AFRICAN NUMBERS: Supports +27 and 0 prefixes
*/

const CONTACTS_STORAGE_KEY = '@ce_guard_emergency_contacts';
const E164_PATTERN = /^\+[1-9]\d{7,14}$/;
const MAX_PINNED_CONTACTS = 2;

const parseContacts = (raw) => {
  if (!raw) {
    return [];
  }

  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }

    return parsed
      .filter((contact) => contact && typeof contact === 'object')
      .map((contact) => ({
        ...contact,
        isEmergency: contact?.isEmergency === true,
      }));
  } catch (error) {
    console.error('Error parsing contacts:', error);
    return [];
  }
};

export default function EmergencyContactsScreen({ navigation, route }) {
  const { theme } = useTheme();
  const { showToast } = useToast();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const [contacts, setContacts] = useState([]);
  const [isFormVisible, setIsFormVisible] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);
  const returnToOnboarding = route?.params?.returnToOnboarding === true;
  const pinnedContacts = contacts.filter((contact) => contact?.isEmergency === true);
  const otherContacts = contacts.filter((contact) => contact?.isEmergency !== true);

  // Load contacts from AsyncStorage on mount
  useEffect(() => {
    loadContacts();
  }, []);

  useEffect(() => {
    if (route?.params?.openAddContact) {
      setIsFormVisible(true);
      navigation?.setParams?.({ openAddContact: false });
    }
  }, [navigation, route?.params?.openAddContact]);

  const loadContacts = async () => {
    try {
      setIsLoading(true);
      const data = await AsyncStorage.getItem(CONTACTS_STORAGE_KEY);
      const parsedContacts = parseContacts(data);
      setContacts(parsedContacts);
    } catch (error) {
      console.error('Error loading contacts:', error);
      Alert.alert('Error', 'Failed to load contacts. Please try again.');
      setContacts([]);
    } finally {
      setIsLoading(false);
    }
  };

  const saveContacts = async (updatedContacts) => {
    try {
      const safeContacts = Array.isArray(updatedContacts) ? updatedContacts : [];
      await AsyncStorage.setItem(CONTACTS_STORAGE_KEY, JSON.stringify(safeContacts));
      setContacts(safeContacts);
      return true;
    } catch (error) {
      console.error('Error saving contacts:', error);
      Alert.alert('Error', 'Failed to save contacts. Please try again.');
      return false;
    }
  };

  const resolveCurrentUserId = async () => {
    const auth = getAuth(firestore.app);
    const firebaseUser = auth.currentUser;

    if (firebaseUser?.uid) {
      return firebaseUser.uid;
    }

    return getGuestUserId();
  };

  const saveTrustedContactToFirestore = async ({ userId, name, surname, phoneE164, isEmergency }) => {
    const docRef = await addDoc(collection(firestore, 'users', userId, 'trusted_contacts'), {
      name,
      surname,
      phoneE164,
      isEmergency: isEmergency === true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    return docRef.id;
  };

  const syncContactEmergencyState = async ({ userId, contact, isEmergency }) => {
    const normalizedPhone = (contact?.phoneE164 || contact?.phone || '').trim();

    if (contact?.firestoreId) {
      await updateDoc(doc(firestore, 'users', userId, 'trusted_contacts', String(contact.firestoreId)), {
        isEmergency,
        updatedAt: serverTimestamp(),
      });
      return String(contact.firestoreId);
    }

    if (normalizedPhone) {
      const byPhoneQuery = query(
        collection(firestore, 'users', userId, 'trusted_contacts'),
        where('phoneE164', '==', normalizedPhone),
        limit(1)
      );

      const byPhoneSnapshot = await getDocs(byPhoneQuery);
      if (!byPhoneSnapshot.empty) {
        const existingDoc = byPhoneSnapshot.docs[0];
        await updateDoc(existingDoc.ref, {
          isEmergency,
          updatedAt: serverTimestamp(),
        });
        return existingDoc.id;
      }
    }

    const newDocRef = doc(collection(firestore, 'users', userId, 'trusted_contacts'));
    await setDoc(newDocRef, {
      name: (contact?.name || '').trim(),
      surname: (contact?.surname || '').trim(),
      phoneE164: normalizedPhone,
      isEmergency,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    }, { merge: true });

    return newDocRef.id;
  };

  const handleAddContact = async (newContact) => {
    const phoneE164 = (newContact?.phoneE164 || newContact?.phone || '').trim();
    if (!E164_PATTERN.test(phoneE164)) {
      showToast({
        type: 'error',
        title: 'Invalid phone number',
        message: 'Use international format, for example +27821234567',
      });
      return;
    }

    const normalizedContact = {
      ...newContact,
      surname: (newContact?.surname || '').trim(),
      phone: phoneE164,
      phoneE164,
      isEmergency: newContact?.isEmergency === true,
    };

    let firestoreId = null;
    let userId = null;
    try {
      userId = await resolveCurrentUserId();
      try {
        firestoreId = await saveTrustedContactToFirestore({
          userId,
          name: normalizedContact.name,
          surname: normalizedContact.surname || '',
          phoneE164,
          isEmergency: false,
        });
      } catch (error) {
        console.error('Error syncing trusted contact to Firestore:', error);
        showToast({
          type: 'error',
          title: 'Saved locally, sync failed',
          message: 'Contact was saved on this device only.',
        });
      }
    } catch (error) {
      console.error('Error resolving user id for contact sync:', error);
    }

    const updatedContacts = [...contacts, {
      ...normalizedContact,
      firestoreId,
    }];
    const saved = await saveContacts(updatedContacts);
    if (!saved) {
      return;
    }

    setIsFormVisible(false);

    const fullName = [normalizedContact.name, normalizedContact.surname].filter(Boolean).join(' ').trim();
    await logEvent(EVENT_TYPES.CONTACT_ADDED, { name: fullName });

    if (returnToOnboarding && updatedContacts.length >= 2) {
      showToast({
        type: 'success',
        title: 'Contacts saved',
      });

      navigation?.setParams({ returnToOnboarding: false });
      const rootNav = navigation?.getParent?.()?.getParent?.()
        ?? navigation?.getParent?.()
        ?? navigation;
      rootNav?.navigate('Onboarding');
    }
  };

  const handleToggleEmergency = async (contact) => {
    const nextIsEmergency = !(contact?.isEmergency === true);

    if (nextIsEmergency && pinnedContacts.length >= MAX_PINNED_CONTACTS) {
      showToast({
        type: 'warning',
        title: 'Emergency list is full',
        message: 'You can pin up to 2 emergency contacts.',
      });
      return;
    }

    const previousContacts = contacts;
    const updatedContacts = previousContacts.map((item) => {
      if (item.id !== contact.id) {
        return item;
      }

      return {
        ...item,
        isEmergency: nextIsEmergency,
      };
    });

    const savedLocally = await saveContacts(updatedContacts);
    if (!savedLocally) {
      return;
    }

    try {
      const userId = await resolveCurrentUserId();
      const firestoreId = await syncContactEmergencyState({ userId, contact, isEmergency: nextIsEmergency });

      if (firestoreId && !contact?.firestoreId) {
        const withFirestoreIds = updatedContacts.map((item) => {
          if (item.id !== contact.id) {
            return item;
          }

          return {
            ...item,
            firestoreId,
          };
        });

        await saveContacts(withFirestoreIds);
      }
    } catch (error) {
      console.error('Error syncing emergency pin to Firestore:', error);
      await saveContacts(previousContacts);
      showToast({
        type: 'error',
        title: 'Could not update emergency pin',
        message: 'Please try again.',
      });
    }
  };

  // ── Reorder within pinned or unpinned section ───────────────────────
  const handleReorder = async (sectionItems, isPin, id, dir) => {
    const idx = sectionItems.findIndex((c) => c.id === id);
    if (idx < 0) return;
    const target = idx + dir;
    if (target < 0 || target >= sectionItems.length) return;
    const reordered = [...sectionItems];
    [reordered[idx], reordered[target]] = [reordered[target], reordered[idx]];
    const updatedAll = isPin
      ? [...reordered, ...otherContacts]
      : [...pinnedContacts, ...reordered];
    await saveContacts(updatedAll);
  };

  // ── Sync all local contacts up to Firestore ───────────────────────────
  const handleSyncContacts = async () => {
    if (isSyncing || contacts.length === 0) return;
    setIsSyncing(true);
    try {
      const userId = await resolveCurrentUserId();
      const results = await Promise.allSettled(
        contacts.map(async (c) => {
          const firestoreId = await syncContactEmergencyState({
            userId,
            contact: c,
            isEmergency: c.isEmergency === true,
          });
          return { id: c.id, firestoreId };
        })
      );
      const patched = contacts.map((c) => {
        const res = results.find(
          (r) => r.status === 'fulfilled' && r.value?.id === c.id
        );
        return res ? { ...c, firestoreId: res.value.firestoreId } : c;
      });
      await saveContacts(patched);
      showToast({ type: 'success', title: 'Contacts synced' });
    } catch (err) {
      console.error('[Sync] Failed:', err);
      showToast({
        type: 'error',
        title: 'Sync failed',
        message: 'Please try again.',
      });
    } finally {
      setIsSyncing(false);
    }
  };

  const handleDeleteContact = (contactId) => {
    const contactToDelete = contacts.find(c => c.id === contactId);
    if (!contactToDelete) {
      return;
    }
    const fullName = [contactToDelete.name, contactToDelete.surname].filter(Boolean).join(' ').trim();

    const updatedContacts = contacts.filter(c => c.id !== contactId);
    saveContacts(updatedContacts).then((saved) => {
      if (saved) {
        logEvent(EVENT_TYPES.CONTACT_REMOVED, { name: fullName });
        showToast({
          type: 'success',
          title: 'Contact removed',
        });
      }
    });
  };

  const getContactName = (contact) => (
    [contact.name, contact.surname].filter(Boolean).join(' ').trim()
  );

  const confirmCallContact = (contact) => {
    const fullName = getContactName(contact);
    Alert.alert(
      `Call ${fullName}?`,
      'This will open your phone app.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Call',
          onPress: () => handleCallContact(contact),
        },
      ]
    );
  };

  const handleCallContact = async (contact) => {
    if (!contact?.phone) {
      Alert.alert('No phone number', 'This contact does not have a phone number.');
      return;
    }

    try {
      const phoneUrl = `tel:${contact.phone}`;
      const supported = await Linking.canOpenURL(phoneUrl);
      if (supported) {
        await Linking.openURL(phoneUrl);
      } else {
        Alert.alert('Calling not supported', 'This device cannot place phone calls.');
      }
    } catch (error) {
      console.error('Error calling contact:', error);
      Alert.alert('Call failed', 'Unable to start a call. Please try again.');
    }
  };

  // Loading State
  if (isLoading) {
    return (
      <ScreenContainer>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={theme.colors.secondary} />
          <AppText variant="body" style={styles.loadingText}>Loading contacts...</AppText>
        </View>
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer withPadding={false}>
      <View style={styles.content}>
        <View style={styles.bannerWrapper}>
          <StatusBannerHost />
        </View>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerRow}>
            <View style={styles.headerText}>
              <AppText variant="screenTitle" style={styles.title} accessibilityRole="header">
                Emergency Contacts
              </AppText>
              <AppText variant="body" style={styles.subtitle}>
                {contacts.length} saved {contacts.length === 1 ? 'contact' : 'contacts'}
              </AppText>
            </View>
            {contacts.length > 0 && (
              <TouchableOpacity
                onPress={handleSyncContacts}
                disabled={isSyncing}
                accessibilityRole="button"
                accessibilityLabel="Sync contacts to device"
                style={styles.syncButton}
              >
                {isSyncing ? (
                  <ActivityIndicator size="small" color={theme.colors.secondary} />
                ) : (
                  <MaterialIcons name="sync" size={moderateScale(24)} color={theme.colors.secondary} />
                )}
                <AppText variant="caption" style={styles.syncLabel}>
                  {isSyncing ? 'Syncing…' : 'Sync'}
                </AppText>
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* Contact List or Empty State */}
        {contacts.length === 0 ? (
          <View style={styles.emptyStateWrapper}>
            <EmptyState
              icon="person-add"
              title="No contacts yet"
              message="Add someone you trust"
              actionLabel="Add contact"
              onAction={() => setIsFormVisible(true)}
            />
          </View>
        ) : (
          <ScrollView
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
          >
            <AppText variant="heading" style={styles.sectionTitle}>
              Emergency Contacts
            </AppText>
            <AppText variant="caption" style={styles.sectionHelper}>
              Pin up to {MAX_PINNED_CONTACTS} trusted contacts for priority SOS alerts.
            </AppText>

            {pinnedContacts.length > 0 ? (
              pinnedContacts.map((item, index) => (
                <View
                  key={String(item.id ?? item.firestoreId ?? item.phoneE164 ?? `pinned-${index}`)}
                  style={styles.contactRow}
                >
                  <ContactItem
                    contact={item}
                    onDelete={handleDeleteContact}
                    onCall={confirmCallContact}
                    onToggleEmergency={handleToggleEmergency}
                    onMoveUp={() => handleReorder(pinnedContacts, true, item.id, -1)}
                    onMoveDown={() => handleReorder(pinnedContacts, true, item.id, 1)}
                    canMoveUp={index > 0}
                    canMoveDown={index < pinnedContacts.length - 1}
                  />
                </View>
              ))
            ) : (
              <AppText variant="body" style={styles.emptySectionText}>
                No pinned emergency contacts yet.
              </AppText>
            )}

            <AppText variant="heading" style={styles.sectionTitle}>
              All Contacts
            </AppText>

            {otherContacts.map((item, index) => (
              <View
                key={String(item.id ?? item.firestoreId ?? item.phoneE164 ?? `other-${index}`)}
                style={styles.contactRow}
              >
                <ContactItem
                  contact={item}
                  onDelete={handleDeleteContact}
                  onCall={confirmCallContact}
                  onToggleEmergency={handleToggleEmergency}
                  onMoveUp={() => handleReorder(otherContacts, false, item.id, -1)}
                  onMoveDown={() => handleReorder(otherContacts, false, item.id, 1)}
                  canMoveUp={index > 0}
                  canMoveDown={index < otherContacts.length - 1}
                />
              </View>
            ))}
          </ScrollView>
        )}
      </View>

      {contacts.length > 0 ? (
        <View style={styles.buttonContainer}>
          <ResponsiveButton
            title="Add Contact"
            onPress={() => setIsFormVisible(true)}
            variant="primary"
            size="large"
            fullWidth
            style={styles.addButton}
            accessibilityLabel="Add new emergency contact"
          />
        </View>
      ) : null}

      {/* Contact Form Modal */}
      <ContactForm 
        visible={isFormVisible}
        onClose={() => setIsFormVisible(false)}
        onSave={handleAddContact}
      />
    </ScreenContainer>
  );
}

const createStyles = (theme) => StyleSheet.create({
  content: {
    flex: 1,
  },
  bannerWrapper: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.base,
    marginBottom: spacing.sm,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: spacing.base,
  },
  loadingText: {
    color: theme.colors.textSecondary,
    fontWeight: typography.weights.semibold,
  },
  header: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.base,
    marginBottom: spacing.lg,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  headerText: {
    flex: 1,
  },
  syncButton: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    marginTop: spacing.xs,
    gap: spacing.xs / 2,
    minWidth: moderateScale(52),
    minHeight: moderateScale(44),
  },
  syncLabel: {
    color: theme.colors.secondary,
    fontWeight: typography.weights.semibold,
  },
  title: { 
    fontWeight: typography.weights.extrabold,
    color: theme.colors.textPrimary,
    marginBottom: spacing.sm,
  },
  subtitle: {
    color: theme.colors.textSecondary,
    fontWeight: typography.weights.medium,
  },
  emptyStateWrapper: {
    flex: 1,
  },
  listContent: {
    paddingHorizontal: spacing.xl,
    paddingBottom: moderateScale(140),
  },
  sectionTitle: {
    color: theme.colors.textPrimary,
    fontWeight: typography.weights.bold,
    marginBottom: spacing.xs,
  },
  sectionHelper: {
    color: theme.colors.textSecondary,
    marginBottom: spacing.base,
  },
  emptySectionText: {
    color: theme.colors.textSecondary,
    marginBottom: spacing.base,
  },
  contactRow: {
    marginBottom: spacing.lg,
  },
  buttonContainer: {
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.base,
    backgroundColor: theme.colors.background,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
  },
  addButton: {
    minHeight: moderateScale(60),
  },
});
