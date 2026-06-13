import { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { KeyboardScrollView } from '../components/ui/KeyboardScrollView';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { PasswordField } from '../components/ui/PasswordField';
import { TextField } from '../components/ui/TextField';
import {
  validateForgotPasswordEmailForm,
  validateForgotPasswordResetForm,
} from '../lib/form-validation';
import type { RootStackParamList } from '../navigation/types';
import { apiJson, ApiError } from '../services/api';
import { colors } from '../theme/colors';

type Props = NativeStackScreenProps<RootStackParamList, 'ForgotPassword'>;
type Step = 'email' | 'reset' | 'done';

export function ForgotPasswordScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const [step, setStep] = useState<Step>('email');
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  function clearFieldError(key: string) {
    if (fieldErrors[key]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  }

  async function sendOtp() {
    setError(null);
    setMessage(null);
    const errors = validateForgotPasswordEmailForm(email);
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }
    setFieldErrors({});
    setBusy(true);
    try {
      const res = await apiJson<{ message: string }>(
        '/auth/forgot-password/send-otp',
        {
          method: 'POST',
          body: JSON.stringify({ email: email.trim() }),
        },
      );
      setMessage(res.message);
      setStep('reset');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Request failed');
    } finally {
      setBusy(false);
    }
  }

  async function resetPassword() {
    setError(null);
    setMessage(null);
    const errors = validateForgotPasswordResetForm({
      otp,
      password,
      confirmPassword,
    });
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }
    setFieldErrors({});
    setBusy(true);
    try {
      const res = await apiJson<{ message: string }>(
        '/auth/forgot-password/reset',
        {
          method: 'POST',
          body: JSON.stringify({
            email: email.trim(),
            otp: otp.trim(),
            password,
          }),
        },
      );
      setMessage(res.message);
      setStep('done');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Reset failed');
    } finally {
      setBusy(false);
    }
  }

  function goBackToEmail() {
    setStep('email');
    setFieldErrors({});
    setError(null);
    setOtp('');
    setPassword('');
    setConfirmPassword('');
  }

  const subtitle =
    step === 'email'
      ? 'Enter your work email. We will send a 6-digit verification code.'
      : step === 'reset'
        ? `Enter the code sent to ${email} and choose a new password.`
        : 'You can sign in with your new password.';

  return (
    <View style={[styles.page, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Pressable onPress={() => navigation.navigate('Login')} hitSlop={8}>
          <Text style={styles.backLink}>← Back to sign in</Text>
        </Pressable>
      </View>
      <KeyboardScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.card}>
            <Text style={styles.title}>Forgot password</Text>
            <Text style={styles.subtitle}>{subtitle}</Text>

            {step === 'done' ? (
              <View style={styles.doneBlock}>
                {message ? (
                  <View style={styles.success}>
                    <Text style={styles.successText}>{message}</Text>
                  </View>
                ) : null}
                <Pressable
                  style={styles.submit}
                  onPress={() => navigation.replace('Login')}
                >
                  <Text style={styles.submitText}>Go to sign in</Text>
                </Pressable>
              </View>
            ) : step === 'reset' ? (
              <View style={styles.form}>
                {error ? (
                  <View style={styles.alert}>
                    <Text style={styles.alertText}>{error}</Text>
                  </View>
                ) : null}
                <TextField
                  label="Verification code"
                  required
                  value={otp}
                  onChangeText={(v) => {
                    setOtp(v.replace(/\D/g, '').slice(0, 6));
                    clearFieldError('otp');
                  }}
                  placeholder="000000"
                  keyboardType="number-pad"
                  maxLength={6}
                  error={fieldErrors.otp}
                  style={styles.otpInput}
                />
                <PasswordField
                  label="New password"
                  required
                  value={password}
                  onChangeText={(v) => {
                    setPassword(v);
                    clearFieldError('password');
                  }}
                  placeholder="At least 6 characters"
                  error={fieldErrors.password}
                />
                <PasswordField
                  label="Confirm password"
                  required
                  value={confirmPassword}
                  onChangeText={(v) => {
                    setConfirmPassword(v);
                    clearFieldError('confirmPassword');
                  }}
                  placeholder="Re-enter your password"
                  error={fieldErrors.confirmPassword}
                />
                <Pressable
                  style={[styles.submit, busy && styles.submitDisabled]}
                  onPress={() => void resetPassword()}
                  disabled={busy}
                >
                  {busy ? (
                    <ActivityIndicator color={colors.white} />
                  ) : (
                    <Text style={styles.submitText}>Reset password</Text>
                  )}
                </Pressable>
                <Pressable onPress={goBackToEmail} disabled={busy}>
                  <Text style={styles.changeEmail}>← Change email</Text>
                </Pressable>
              </View>
            ) : (
              <View style={styles.form}>
                {error ? (
                  <View style={styles.alert}>
                    <Text style={styles.alertText}>{error}</Text>
                  </View>
                ) : null}
                {message ? (
                  <View style={styles.success}>
                    <Text style={styles.successText}>{message}</Text>
                  </View>
                ) : null}
                <TextField
                  label="Work email"
                  required
                  value={email}
                  onChangeText={(v) => {
                    setEmail(v);
                    clearFieldError('email');
                  }}
                  placeholder="you@company.com"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  error={fieldErrors.email}
                />
                <Pressable
                  style={[styles.submit, busy && styles.submitDisabled]}
                  onPress={() => void sendOtp()}
                  disabled={busy}
                >
                  {busy ? (
                    <ActivityIndicator color={colors.white} />
                  ) : (
                    <Text style={styles.submitText}>Send verification code</Text>
                  )}
                </Pressable>
              </View>
            )}

            {step !== 'done' ? (
              <Pressable
                style={styles.footerBtn}
                onPress={() => navigation.navigate('Login')}
              >
                <Text style={styles.footerLink}>Back to sign in</Text>
              </Pressable>
            ) : null}
        </View>
      </KeyboardScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.background },
  header: { paddingHorizontal: 20, paddingVertical: 14 },
  backLink: { fontSize: 14, fontWeight: '600', color: colors.accent },
  scrollContent: { paddingTop: 24 },
  card: {
    backgroundColor: colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    padding: 24,
    shadowColor: '#1a3d38',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.08,
    shadowRadius: 24,
    elevation: 4,
  },
  title: { fontSize: 20, fontWeight: '600', color: colors.foreground },
  subtitle: { marginTop: 8, fontSize: 14, color: colors.muted, lineHeight: 20 },
  form: { marginTop: 20 },
  doneBlock: { marginTop: 20 },
  alert: {
    backgroundColor: 'rgba(196, 92, 92, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(196, 92, 92, 0.2)',
    borderRadius: 10,
    padding: 10,
    marginBottom: 12,
  },
  alertText: { fontSize: 13, color: colors.danger },
  success: {
    backgroundColor: 'rgba(45, 157, 140, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(45, 157, 140, 0.25)',
    borderRadius: 10,
    padding: 10,
    marginBottom: 12,
  },
  successText: { fontSize: 13, color: colors.accent },
  otpInput: { textAlign: 'center', letterSpacing: 4, fontSize: 18 },
  submit: {
    marginTop: 16,
    backgroundColor: colors.accent,
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
  },
  submitDisabled: { opacity: 0.6 },
  submitText: { color: colors.white, fontSize: 14, fontWeight: '600' },
  changeEmail: {
    marginTop: 14,
    textAlign: 'center',
    fontSize: 14,
    color: colors.muted,
  },
  footerBtn: { marginTop: 24, alignItems: 'center' },
  footerLink: { fontSize: 14, fontWeight: '500', color: colors.accent },
});
