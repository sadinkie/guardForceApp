import React, { useMemo, useState, useCallback, useEffect, useRef } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity, KeyboardAvoidingView, Platform, ActivityIndicator, Alert, Animated } from 'react-native';
import { useAudioRecorder, AudioModule, RecordingPresets } from 'expo-audio';
import { useNavigation } from '@react-navigation/native';
import { MaterialIcons } from '@expo/vector-icons';
import ScreenContainer from '../components/ScreenContainer';
import AppText from '../components/AppText';
import ResponsiveInput from '../components/ResponsiveInput';
import ResponsiveButton from '../components/ResponsiveButton';
import AppHeader from '../components/AppHeader';
import { spacing, borderRadius, typography, layout } from '../utils/theme';
import { useTheme } from '../hooks/useTheme';
import { getCurrentLocation, getAddressFromCoordinates } from '../services/locationService';
import { saveIncident } from '../services/incidentService';
import { logEvent } from '../services/activityLogService';
import { moderateScale } from '../utils/responsive';
import { useToast } from '../components/toast/useToast';


const INCIDENT_TYPES = [
  { label: 'Suspicious Person', icon: 'person' },
  { label: 'Break-in', icon: 'lock' },
  { label: 'Noise', icon: 'volume-up' },
  { label: 'Medical', icon: 'favorite' },
  { label: 'Fire', icon: 'local-fire-department' },
  { label: 'Other', icon: 'more-horiz' },
];

/**
 * AI_TRANSCRIBE_STUB
 * Replace the body of this function with a real speech-to-text call,
 * e.g. OpenAI Whisper, Google Cloud STT, or AWS Transcribe.
 * Receives the local audio file URI and the currently selected incident type.
 */
async function aiTranscribeStub(audioUri, selectedType) {
  // Simulate network round-trip latency
  await new Promise((resolve) => setTimeout(resolve, 900));
  // TODO: POST audioUri to your transcription endpoint and return text
  const typeHint = selectedType ? `${selectedType} – ` : '';
  return `${typeHint}[Voice note recorded. Replace this stub with AI transcription.]`;
}

export default function IncidentReportScreen() {
  const navigation = useNavigation();
  const { theme } = useTheme();
  const { showToast } = useToast();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const audioRecorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);

  const [incidentType, setIncidentType] = useState('');
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState(null);
  const [locationAddress, setLocationAddress] = useState('');
  const [locationError, setLocationError] = useState('');
  const [isLocationLoading, setIsLocationLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [voiceError, setVoiceError] = useState('');
  const [hasAttemptedSubmit, setHasAttemptedSubmit] = useState(false);

  const micPulse = useRef(new Animated.Value(1)).current;
  const isTypeSelected = Boolean(incidentType);

  const resetForm = () => {
    setIncidentType('');
    setDescription('');
    setLocation(null);
    setLocationAddress('');
    setLocationError('');
    setHasAttemptedSubmit(false);
    setVoiceError('');
  };

  const handleCaptureLocation = useCallback(async () => {
    try {
      setIsLocationLoading(true);
      setLocationError('');
      const coords = await getCurrentLocation();
      setLocation(coords);
    } catch (error) {
      setLocation(null);
      setLocationError(error.message || 'Unable to capture location.');
    } finally {
      setIsLocationLoading(false);
    }
  }, []);

  useEffect(() => {
    handleCaptureLocation();
  }, [handleCaptureLocation]);

  // ── Reverse-geocode once location arrives ───────────────────────────
  useEffect(() => {
    if (!location?.latitude || !location?.longitude) return;
    let cancelled = false;
    (async () => {
      try {
        const addr = await getAddressFromCoordinates(location.latitude, location.longitude);
        if (!cancelled) setLocationAddress(addr || '');
      } catch {
        // Non-fatal — coords already displayed
      }
    })();
    return () => { cancelled = true; };
  }, [location?.latitude, location?.longitude]);

  // ── Mic pulse while recording ──────────────────────────────────
  useEffect(() => {
    if (!isRecording) {
      micPulse.setValue(1);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(micPulse, { toValue: 1.18, duration: 500, useNativeDriver: true }),
        Animated.timing(micPulse, { toValue: 1, duration: 500, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [isRecording, micPulse]);

  // ── Voice recording toggle ────────────────────────────────────
  const handleVoiceToggle = useCallback(async () => {
    setVoiceError('');

    if (isRecording) {
      // ── Stop and transcribe ────────────────────────────
      try {
        await audioRecorder.stop();
        setIsRecording(false);
        setIsTranscribing(true);
        const uri = audioRecorder.uri;
        const transcribed = await aiTranscribeStub(uri, incidentType);
        setDescription((prev) => (prev.trim() ? `${prev.trim()}\n${transcribed}` : transcribed));
      } catch (err) {
        setVoiceError('Could not process voice note. Please type manually.');
      } finally {
        setIsTranscribing(false);
      }
      return;
    }

    // ── Start recording ─────────────────────────────────────
    try {
      const { granted } = await AudioModule.requestRecordingPermissionsAsync();
      if (!granted) {
        setVoiceError('Microphone permission denied. Enable it in Settings.');
        return;
      }
      await audioRecorder.prepareToRecordAsync();
      audioRecorder.record();
      setIsRecording(true);
    } catch (err) {
      setVoiceError('Could not start recording. Please try again.');
    }
  }, [audioRecorder, incidentType, isRecording]);

  const submitReport = useCallback(async () => {
    try {
      setIsSubmitting(true);
      const report = {
        type: incidentType,
        description: description.trim(),
        location,
       
      };

      const saved = await saveIncident(report);
      if (!saved) {
        throw new Error('Unable to save incident');
      }

      await logEvent('Incident Reported', { type: incidentType });
      showToast({
        type: 'success',
        title: 'Report submitted',
      });
      resetForm();
      navigation.goBack();
    } catch (error) {
      showToast({
        type: 'error',
        title: 'Something went wrong',
      });
    } finally {
      setIsSubmitting(false);
    }
  }, [description, incidentType, location, navigation, showToast]);

  const handleSubmit = useCallback(() => {
    setHasAttemptedSubmit(true);
    if (!isTypeSelected || isSubmitting) {
      return;
    }

    if (!location) {
      Alert.alert(
        'Submit without location?',
        'We could not detect your location. You can still submit this report.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Submit', onPress: submitReport },
        ]
      );
      return;
    }

    submitReport();
  }, [isTypeSelected, isSubmitting, location, submitReport]);

  return (
    <ScreenContainer withPadding={false}>
      <AppHeader title="Report Incident" showBack onBack={() => navigation.goBack()} />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={spacing.xl}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.section}>
            <AppText variant="subheading" style={styles.sectionLabel}>
              Incident Type
            </AppText>
            <View style={styles.chipGroup}>
              {INCIDENT_TYPES.map((type) => {
                const selected = incidentType === type.label;
                return (
                  <TouchableOpacity
                    key={type.label}
                    onPress={() => { setIncidentType(type.label); setHasAttemptedSubmit(false); }}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    style={[
                      styles.chip,
                      selected && styles.chipSelected,
                      hasAttemptedSubmit && !isTypeSelected && styles.chipError,
                    ]}
                  >
                    <MaterialIcons
                      name={type.icon}
                      size={moderateScale(20)}
                      color={selected ? theme.colors.onPrimary : theme.colors.textPrimary}
                    />
                    <AppText
                      variant="button"
                      style={[
                        styles.chipText,
                        selected && styles.chipTextSelected,
                      ]}
                    >
                      {type.label}
                    </AppText>
                  </TouchableOpacity>
                );
              })}
            </View>
            {hasAttemptedSubmit && !isTypeSelected && (
              <AppText variant="caption" style={styles.inlineError}>
                Please select an incident type to continue.
              </AppText>
            )}
          </View>

          <View style={styles.section}>
            <AppText variant="subheading" style={styles.sectionLabel}>
              Location
            </AppText>
            <View style={styles.locationRow}>
              <View style={styles.locationStatus}>
                <MaterialIcons
                  name={location ? 'location-on' : 'location-off'}
                  size={moderateScale(20)}
                  color={location ? theme.colors.secondary : theme.colors.textSecondary}
                />
                <AppText variant="body" style={[styles.locationText, location && styles.locationTextDetected]} numberOfLines={1} ellipsizeMode="tail">
                  {location
                    ? (locationAddress || 'Location detected')
                    : isLocationLoading
                      ? 'Detecting…'
                      : 'Location not available'}
                </AppText>
              </View>
              <TouchableOpacity
                onPress={handleCaptureLocation}
                disabled={isLocationLoading}
                accessibilityRole="button"
                accessibilityLabel="Refresh location"
                style={styles.refreshButton}
              >
                {isLocationLoading ? (
                  <ActivityIndicator size="small" color={theme.colors.textPrimary} />
                ) : (
                  <AppText variant="button" style={styles.refreshButtonText}>Refresh</AppText>
                )}
              </TouchableOpacity>
            </View>
            {location && (
              <AppText variant="caption" style={styles.locationDetails}>
                {location.latitude.toFixed(5)}, {location.longitude.toFixed(5)}
                {typeof location.accuracy === 'number' ? ` · ±${Math.round(location.accuracy)}m` : ''}
              </AppText>
            )}
            {locationError ? (
              <AppText variant="caption" style={styles.locationMutedText}>
                {locationError}
              </AppText>
            ) : null}
          </View>

          <View style={styles.section}>
            <View style={styles.descHeaderRow}>
              <AppText variant="subheading" style={styles.sectionLabel}>
                Description
              </AppText>
              <Animated.View style={{ transform: [{ scale: micPulse }] }}>
                <TouchableOpacity
                  onPress={handleVoiceToggle}
                  disabled={isTranscribing}
                  accessibilityRole="button"
                  accessibilityLabel={isRecording ? 'Stop recording' : 'Start voice note'}
                  style={[
                    styles.voiceBtn,
                    isRecording && styles.voiceBtnRecording,
                    isTranscribing && styles.voiceBtnTranscribing,
                  ]}
                >
                  {isTranscribing ? (
                    <ActivityIndicator size="small" color={theme.colors.onPrimary} />
                  ) : (
                    <MaterialIcons
                      name={isRecording ? 'stop' : 'mic'}
                      size={moderateScale(18)}
                      color={isRecording || isTranscribing ? theme.colors.onPrimary : theme.colors.textPrimary}
                    />
                  )}
                  <AppText
                    variant="caption"
                    style={[
                      styles.voiceBtnLabel,
                      (isRecording || isTranscribing) && styles.voiceBtnLabelActive,
                    ]}
                  >
                    {isTranscribing ? 'Transcribing…' : isRecording ? 'Stop' : 'Voice Note'}
                  </AppText>
                </TouchableOpacity>
              </Animated.View>
            </View>
            <ResponsiveInput
              value={description}
              onChangeText={setDescription}
              placeholder={'Describe what you observed…\ne.g. Loud shouting near gate'}
              multiline
              numberOfLines={4}
              inputStyle={styles.descInput}
            />
            {voiceError ? (
              <AppText variant="caption" style={styles.inlineError}>{voiceError}</AppText>
            ) : null}
          </View>
        </ScrollView>
        <View style={styles.submitFooter}>
          <ResponsiveButton
            title="Submit Report"
            onPress={handleSubmit}
            variant="primary"
            size="large"
            fullWidth
            disabled={!isTypeSelected || isSubmitting}
            loading={isSubmitting}
            accessibilityLabel="Submit incident report"
            style={styles.submitButton}
          />
        </View>
      </KeyboardAvoidingView>
    </ScreenContainer>
  );
}

const createStyles = (theme) =>
  StyleSheet.create({
    flex: {
      flex: 1,
    },
    scrollContent: {
      paddingTop: spacing.lg,
      paddingBottom: spacing.xxxl,
      paddingHorizontal: spacing.xl,
    },
    section: {
      gap: spacing.sm,
      marginBottom: spacing.lg,
    },
    sectionLabel: {
      color: theme.colors.textSecondary,
      fontWeight: typography.weights.bold,
    },
    chipGroup: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: spacing.sm,
    },
    chip: {
      width: '48%',
      minHeight: layout.recommendedTouchTarget,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: spacing.sm,
      borderRadius: borderRadius.round,
      borderWidth: 1,
      borderColor: theme.colors.border,
      paddingVertical: spacing.md,
      paddingHorizontal: spacing.base,
      backgroundColor: theme.colors.surface,
    },
    chipSelected: {
      backgroundColor: theme.colors.primary,
      borderColor: theme.colors.primary,
    },
    chipError: {
      borderColor: theme.colors.danger || '#DC2626',
      borderWidth: 1.5,
    },
    chipText: {
      color: theme.colors.textPrimary,
      fontWeight: typography.weights.bold,
    },
    chipTextSelected: {
      color: theme.colors.onPrimary,
    },
    inlineError: {
      color: theme.colors.danger || '#DC2626',
      marginTop: spacing.xs,
    },
    locationRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingVertical: spacing.sm,
    },
    locationStatus: {
      flexDirection: 'row',
      alignItems: 'center',
      flex: 1,
      minWidth: 0,
      gap: spacing.xs,
    },
    locationText: {
      color: theme.colors.textPrimary,
      fontWeight: typography.weights.semibold,
      flexShrink: 1,
    },
    locationTextDetected: {
      color: theme.colors.secondary,
    },
    locationDetails: {
      color: theme.colors.textSecondary,
      marginTop: spacing.xxs || 2,
    },
    locationMutedText: {
      marginTop: spacing.xs,
      color: theme.colors.textMuted,
    },
    refreshButton: {
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.sm,
      borderRadius: borderRadius.round,
      backgroundColor: theme.colors.inputBackground,
      minHeight: layout.recommendedTouchTarget,
      justifyContent: 'center',
    },
    refreshButtonText: {
      color: theme.colors.textPrimary,
      fontWeight: typography.weights.semibold,
    },
    // ── Description + voice ──────────────────────────────────────
    descHeaderRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: spacing.xs,
    },
    voiceBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.xs,
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.xs,
      borderRadius: borderRadius.round,
      borderWidth: 1,
      borderColor: theme.colors.border,
      backgroundColor: theme.colors.inputBackground,
      minHeight: moderateScale(36),
    },
    voiceBtnRecording: {
      backgroundColor: theme.colors.danger || '#DC2626',
      borderColor: theme.colors.danger || '#DC2626',
    },
    voiceBtnTranscribing: {
      backgroundColor: theme.colors.primary,
      borderColor: theme.colors.primary,
      opacity: 0.85,
    },
    voiceBtnLabel: {
      color: theme.colors.textPrimary,
      fontWeight: typography.weights.semibold,
    },
    voiceBtnLabelActive: {
      color: theme.colors.onPrimary,
    },
    descInput: {
      minHeight: moderateScale(100),
      textAlignVertical: 'top',
    },
    submitButton: {
      minHeight: moderateScale(60),
    },
    submitFooter: {
      paddingHorizontal: spacing.xl,
      paddingBottom: spacing.xl,
      paddingTop: spacing.sm,
      borderTopWidth: 1,
      borderTopColor: theme.colors.border,
      backgroundColor: theme.colors.background,
    },
  });
