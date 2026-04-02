import React, { useMemo, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import ScreenContainer from '../components/ScreenContainer';
import AppHeader from '../components/AppHeader';
import AppText from '../components/AppText';
import ResponsiveInput from '../components/ResponsiveInput';
import PasswordField from '../components/PasswordField';
import ResponsiveButton from '../components/ResponsiveButton';
import { spacing, borderRadius } from '../utils/theme';
import { useTheme } from '../hooks/useTheme';
import { useTextSize } from '../hooks/useTextSize';
import { useAuth } from '../auth/AuthProvider';

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function SignupScreen({ navigation }) {
  const { theme } = useTheme();
  const { typography: textStyles } = useTextSize();
  const { signUp, signIn } = useAuth();
  const styles = useMemo(() => createStyles(theme), [theme]);

  const [form, setForm] = useState({ firstName: '', email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [loading, setLoading] = useState(false);

  const firstNameRef = useRef(null);
  const emailRef = useRef(null);
  const passwordRef = useRef(null);

  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => ({ ...prev, [field]: '' }));
    setFormError('');
  };

  const validate = () => {
    const nextErrors = {};
    const trimmedName = form.firstName.trim();
    const trimmedEmail = form.email.trim();

    if (!trimmedName) {
      nextErrors.firstName = 'Enter your first name.';
    } else if (trimmedName.length < 2) {
      nextErrors.firstName = 'First name must be at least 2 letters.';
    }

    if (!trimmedEmail) {
      nextErrors.email = 'Enter your email.';
    } else if (!emailRegex.test(trimmedEmail)) {
      nextErrors.email = 'Enter a valid email address.';
    }

    if (!form.password) {
      nextErrors.password = 'Create a password.';
    } else if (form.password.length < 8) {
      nextErrors.password = 'Password must be at least 8 characters.';
    }

    return nextErrors;
  };

  const focusFirstError = (validationErrors) => {
    const order = ['firstName', 'email', 'password'];
    const firstField = order.find((key) => validationErrors[key]);
    if (firstField === 'firstName') {
      firstNameRef.current?.focus();
    } else if (firstField === 'email') {
      emailRef.current?.focus();
    } else if (firstField === 'password') {
      passwordRef.current?.focus();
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
      const firstName = form.firstName.trim();
      const email = form.email.trim();

      await signUp({
        firstName,
        email,
        password: form.password,
      });
      await signIn({ firstName, email });
    } catch (error) {
      const fallback = 'Something went wrong. Please try again.';
      setFormError(error?.message || fallback);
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
          <AppHeader
            title="Create account"
            showBack
            onBack={() => navigation.goBack()}
            titleNumberOfLines={2}
          />

          <View style={styles.headerBlock}>
            <AppText variant="body" style={styles.subtitle}>
              Create your account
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
              label="First name"
              value={form.firstName}
              onChangeText={(text) => handleChange('firstName', text)}
              placeholder="e.g., Mary"
              autoCapitalize="words"
              textContentType="givenName"
              returnKeyType="next"
              onSubmitEditing={() => emailRef.current?.focus()}
              inputRef={firstNameRef}
              error={errors.firstName}
              required
              style={styles.inputField}
              inputWrapperStyle={styles.inputWrapper}
              inputStyle={{ fontSize: textStyles.input + 2 }}
            />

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
              onSubmitEditing={() => passwordRef.current?.focus()}
              inputRef={emailRef}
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
              placeholder="Create password"
              autoCapitalize="none"
              autoCorrect={false}
              textContentType="password"
              autoComplete="password"
              returnKeyType="done"
              onSubmitEditing={handleSubmit}
              inputRef={passwordRef}
              error={errors.password}
              required
              style={styles.passwordField}
              inputWrapperStyle={styles.inputWrapper}
              inputStyle={{ fontSize: textStyles.input + 2 }}
            />

            <ResponsiveButton
              title="Create account"
              onPress={handleSubmit}
              fullWidth
              size="large"
              style={styles.primaryButton}
              loading={loading}
              disabled={loading}
              accessibilityHint="Create your account"
            />

            <View style={styles.secondaryLinkRow}>
              <AppText variant="body" style={styles.secondaryText}>
                Already have an account?
              </AppText>
              <Pressable
                onPress={() => navigation.navigate('Login')}
                accessibilityRole="button"
                accessibilityLabel="Sign in"
                hitSlop={16}
              >
                <AppText variant="body" style={styles.linkBold}>
                  Sign in
                </AppText>
              </Pressable>
            </View>
          </View>
        </ScrollView>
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
      flexGrow: 1,
      paddingHorizontal: spacing.xl,
      paddingBottom: spacing.huge,
      paddingTop: spacing.sm,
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
      marginBottom: spacing.lg,
    },
    inputWrapper: {
      minHeight: 58,
      borderColor: theme.colors.border,
      backgroundColor: theme.colors.surface,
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
  });
