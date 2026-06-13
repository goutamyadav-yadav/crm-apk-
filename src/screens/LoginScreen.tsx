import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { KeyboardScrollView } from '../components/ui/KeyboardScrollView';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { PasswordField } from '../components/ui/PasswordField';
import { TextField } from '../components/ui/TextField';
import { useAuth } from '../context/AuthContext';
import {
  loginResultToRoute,
  resolveSessionRedirect,
} from '../lib/nav-access';
import { validateLoginForm } from '../lib/form-validation';
import { ApiError } from '../services/api';
import type { RootStackParamList } from '../navigation/types';
import { colors } from '../theme/colors';

type Props = NativeStackScreenProps<RootStackParamList, 'Login'>;

function navigateAfterAuth(
  navigation: Props['navigation'],
  redirect: ReturnType<typeof resolveSessionRedirect>,
) {
  if (redirect.screen === 'Workspace') {
    navigation.replace('Workspace', {
      initialScreen: redirect.workspaceInitial,
    });
    return;
  }
  navigation.replace('Platform');
}

export function LoginScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();
  const { login, loading: authLoading, user, isPlatformOwner, effectiveNav } =
    useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (authLoading || !user) return;
    navigateAfterAuth(
      navigation,
      resolveSessionRedirect(isPlatformOwner, effectiveNav),
    );
  }, [authLoading, user, isPlatformOwner, effectiveNav, navigation]);

  async function onSubmit() {
    setError(null);
    const errors = validateLoginForm({ email, password });
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }
    setFieldErrors({});
    setBusy(true);
    try {
      const result = await login(email.trim(), password);
      navigateAfterAuth(navigation, loginResultToRoute(result));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Sign-in failed');
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={[styles.page, { paddingBottom: insets.bottom }]}>
      <KeyboardScrollView
        centerContent
        keyboardVerticalOffset={insets.top}
        contentContainerStyle={[
          styles.scrollContent,
          { minHeight: windowHeight - insets.bottom },
        ]}
      >
        <View style={styles.cardWrap}>
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <Text style={styles.eyebrow}>INTEFAI IT SOLUTIONS</Text>
              <Text style={styles.title}>Welcome back</Text>
              <Text style={styles.subtitle}>
                Sign in to your CRM workspace. Calm, focused lead management.
              </Text>
            </View>

            {error ? (
              <View style={styles.alert}>
                <Text style={styles.alertText}>{error}</Text>
              </View>
            ) : null}

            <TextField
              label="Email"
              required
              value={email}
              onChangeText={(v) => {
                setEmail(v);
                if (fieldErrors.email) {
                  setFieldErrors((p) => {
                    const n = { ...p };
                    delete n.email;
                    return n;
                  });
                }
              }}
              placeholder="you@company.com"
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              error={fieldErrors.email}
            />

            <View style={styles.passwordBlock}>
              <View style={styles.passwordLabelRow}>
                <Text style={styles.passwordLabel}>
                  Password <Text style={styles.star}>*</Text>
                </Text>
                <Pressable
                  onPress={() => navigation.navigate('ForgotPassword')}
                >
                  <Text style={styles.forgotLink}>Forgot password?</Text>
                </Pressable>
              </View>
              <PasswordField
                label=""
                required
                value={password}
                onChangeText={(v) => {
                  setPassword(v);
                  if (fieldErrors.password) {
                    setFieldErrors((p) => {
                      const n = { ...p };
                      delete n.password;
                      return n;
                    });
                  }
                }}
                error={fieldErrors.password}
              />
            </View>

            <Pressable
              style={[styles.submit, busy && styles.submitDisabled]}
              onPress={() => void onSubmit()}
              disabled={busy}
            >
              {busy ? (
                <ActivityIndicator color={colors.white} />
              ) : (
                <Text style={styles.submitText}>Sign in</Text>
              )}
            </Pressable>

            <Text style={styles.footer}>
              New customer?{' '}
              <Text
                style={styles.footerLink}
                onPress={() => navigation.navigate('Register')}
              >
                Register for a plan
              </Text>
            </Text>
          </View>
        </View>
      </KeyboardScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.background },
  scrollContent: {
    paddingVertical: 24,
  },
  cardWrap: {
    width: '100%',
    maxWidth: 440,
    alignSelf: 'center',
  },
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
  cardHeader: { alignItems: 'center', marginBottom: 24 },
  eyebrow: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 2,
    color: colors.accent,
  },
  title: {
    marginTop: 8,
    fontSize: 22,
    fontWeight: '600',
    color: colors.foreground,
  },
  subtitle: {
    marginTop: 8,
    fontSize: 14,
    color: colors.muted,
    textAlign: 'center',
    lineHeight: 20,
  },
  alert: {
    backgroundColor: 'rgba(196, 92, 92, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(196, 92, 92, 0.2)',
    borderRadius: 10,
    padding: 10,
    marginBottom: 12,
  },
  alertText: { fontSize: 13, color: colors.danger },
  passwordBlock: { marginTop: 12 },
  passwordLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  passwordLabel: { fontSize: 12, fontWeight: '500', color: colors.muted },
  star: { color: colors.danger },
  forgotLink: { fontSize: 12, fontWeight: '500', color: colors.accent },
  submit: {
    marginTop: 20,
    backgroundColor: colors.accent,
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
  },
  submitDisabled: { opacity: 0.6 },
  submitText: { color: colors.white, fontSize: 14, fontWeight: '600' },
  footer: {
    marginTop: 24,
    fontSize: 12,
    color: colors.muted,
    textAlign: 'center',
  },
  footerLink: { color: colors.accent, fontWeight: '600' },
});
