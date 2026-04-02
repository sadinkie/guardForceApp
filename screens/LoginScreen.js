import React, { useMemo, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import ScreenContainer from '../components/ScreenContainer';
import AppHeader from '../components/AppHeader';
import AppText from '../components/AppText';
import ResponsiveInput from '../components/ResponsiveInput';
import PasswordField from '../components/PasswordField';
import ResponsiveButton from '../components/ResponsiveButton';
import { useTheme } from '../hooks/useTheme';
import { useTextSize } from '../hooks/useTextSize';
import { useAuth } from '../auth/AuthProvider';
import { spacing, borderRadius } from '../utils/theme';

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function LoginScreen({ navigation }) {
  const { theme } = useTheme();
  const { typography: textStyles } = useTextSize();
  const { signIn } = useAuth();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [loading, setLoading] = useState(false);
  const [forgotVisible, setForgotVisible] = useState(false);

  const emailInputRef = useRef(null);
  const passwordInputRef = useRef(null);

  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => ({ ...prev, [field]: '' }));
    setFormError('');
  };

  const validate = () => {
    const nextErrors = {};
    const trimmedEmail = form.email.trim();

    if (!trimmedEmail) {
      nextErrors.email = 'Enter your email so we know it is you.';
    } else if (!emailRegex.test(trimmedEmail)) {
      nextErrors.email = 'Use a valid email like name@example.com.';
    }

    if (!form.password) {
      nextErrors.password = 'Enter your password.';
    } else if (form.password.length < 8) {
      nextErrors.password = 'Password must be at least 8 characters.';
    }

    return nextErrors;
  };

  const focusFirstError = (validationErrors) => {
    const order = ['email', 'password'];
    const firstField = order.find((key) => validationErrors[key]);
    if (firstField === 'email') {
      emailInputRef.current?.focus();
    }
    if (firstField === 'password') {
      passwordInputRef.current?.focus();
    }
  };

  const handleSubmit = async () => {
    const validationErrors = validate();
    if (Object.keys(validationErrors).length) {
      setErrors(validationErrors);
      focusFirstError(validationErrors);
      return;
    }

    setLoading(true);
    try {
      await signIn({ email: form.email.trim(), password: form.password });
    } catch (error) {
      const fallback = 'Unable to sign in right now. Please try again.';
      setFormError(error?.message || fallback);
      passwordInputRef.current?.focus();
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScreenContainer withPadding={false}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={spacing.lg}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          <AppHeader title="Sign in" />

          <View style={styles.headerBlock}>
            <AppText variant="body" style={styles.subtitle}>
              Sign in to continue
            </AppText>
          </View>

          <View style={styles.formStack}>
            {formError ? (
              <View style={styles.formErrorBox}>
                <AppText variant="body" style={styles.formErrorText}>
                  {formError}
                </AppText>
              </View>
            ) : null}

            <ResponsiveInput
              label="Email"
              value={form.email}
              onChangeText={(text) => handleChange('email', text)}
              placeholder="name@example.com"
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              textContentType="emailAddress"
              autoComplete="email"
              returnKeyType="next"
              onSubmitEditing={() => passwordInputRef.current?.focus()}
              inputRef={emailInputRef}
              error={errors.email}
              required
              style={styles.inputField}
              inputWrapperStyle={styles.inputWrapper}
              inputStyle={{ fontSize: textStyles.input + 2 }}
            />

            <PasswordField
              label="Password"
              value={form.password}
              onChangeText={(text) => handleChange('password', text)}
              placeholder="Enter password"
              autoCapitalize="none"
              autoCorrect={false}
              textContentType="password"
              autoComplete="password"
              returnKeyType="done"
              onSubmitEditing={handleSubmit}
              inputRef={passwordInputRef}
              error={errors.password}
              required
              style={styles.passwordField}
              inputWrapperStyle={styles.inputWrapper}
              inputStyle={{ fontSize: textStyles.input + 2 }}
            />

            <View style={styles.linksRow}>
              <Pressable
                onPress={() => setForgotVisible(true)}
                accessibilityRole="button"
                accessibilityLabel="Forgot password"
                hitSlop={16}
              >
                <AppText
                  variant="body"
                  style={[styles.linkText, { fontSize: textStyles.body + 1 }]}
                >
                  Forgot password?
                </AppText>
              </Pressable>
            </View>

            <ResponsiveButton
              title="Sign in"
              onPress={handleSubmit}
              fullWidth
              size="large"
              style={styles.primaryButton}
              loading={loading}
              disabled={loading}
              accessibilityHint="Sign in and open the app"
            />

            <View style={styles.secondaryLinkRow}>
              <AppText variant="body" style={styles.secondaryText}>
                Need an account?
              </AppText>
              <Pressable
                onPress={() => navigation.navigate('Signup')}
                accessibilityRole="button"
                accessibilityLabel="Create account"
                hitSlop={16}
              >
                <AppText variant="body" style={styles.linkBold}>
                  Create account
                </AppText>
              </Pressable>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <Modal
        visible={forgotVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setForgotVisible(false)}
      >
        <Pressable style={styles.modalOverlay} onPress={() => setForgotVisible(false)}>
          <Pressable
            style={styles.modalCard}
            onPress={(event) => event.stopPropagation()}
          >
            <AppText variant="heading" style={styles.modalTitle}>
              Coming soon
            </AppText>
            <AppText variant="body" style={styles.modalMessage}>
              Password resets are on the way. For now, reach our helpline if you need assistance.
            </AppText>
            <ResponsiveButton
              title="Got it"
              onPress={() => setForgotVisible(false)}
              fullWidth
            />
          </Pressable>
        </Pressable>
      </Modal>
    </ScreenContainer>
  );
}

const createStyles = (theme) =>
  StyleSheet.create({
    flex: {
      flex: 1,
    },
    scrollContent: {
      flexGrow: 1,
      paddingHorizontal: spacing.xl,
      paddingVertical: spacing.xxl,
      backgroundColor: theme.colors.background,
    },
    headerBlock: {
      marginBottom: spacing.xl,
    },
    subtitle: {
      color: theme.colors.textSecondary,
      marginTop: spacing.xs,
    },
    formStack: {},
    formErrorBox: {
      backgroundColor: theme.colors.danger + '10',
      borderWidth: 1,
      borderColor: theme.colors.danger,
      borderRadius: borderRadius.md,
      padding: spacing.md,
      marginBottom: spacing.lg,
    },
    formErrorText: {
      color: theme.colors.danger,
      fontWeight: '600',
    },
    inputField: {
      marginBottom: spacing.xl,
    },
    passwordField: {
      marginBottom: spacing.sm,
    },
    inputWrapper: {
      minHeight: 58,
      borderColor: theme.colors.border,
      backgroundColor: theme.colors.surface,
    },
    linksRow: {
      alignItems: 'flex-start',
      marginBottom: spacing.xl,
    },
    linkText: {
      color: theme.colors.secondary,
      fontWeight: '600',
    },
    primaryButton: {
      minHeight: 60,
      borderRadius: borderRadius.lg,
    },
    secondaryLinkRow: {
      flexDirection: 'row',
      justifyContent: 'center',
      alignItems: 'center',
      gap: spacing.xs,
    },
    secondaryText: {
      color: theme.colors.textSecondary,
    },
    linkBold: {
      color: theme.colors.secondary,
      fontWeight: '700',
    },
    modalOverlay: {
      flex: 1,
      backgroundColor: theme.colors.overlay,
      justifyContent: 'center',
      alignItems: 'center',
      padding: spacing.xl,
    },
    modalCard: {
      width: '100%',
      maxWidth: 360,
      backgroundColor: theme.colors.surface,
      borderRadius: borderRadius.lg,
      padding: spacing.xl,
      borderWidth: 1,
      borderColor: theme.colors.border,
      gap: spacing.lg,
    },
    modalTitle: {
      color: theme.colors.textPrimary,
      fontWeight: '700',
    },
    modalMessage: {
      color: theme.colors.textSecondary,
    },
  });
