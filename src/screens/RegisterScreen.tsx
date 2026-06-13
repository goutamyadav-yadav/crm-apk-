import { useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { KeyboardScrollView } from '../components/ui/KeyboardScrollView';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { PhoneField } from '../components/register/PhoneField';
import { planOptionLabel } from '../components/register/plan-label';
import { PromoCodeCheckout } from '../components/register/PromoCodeCheckout';
import {
  RegisterStep,
  StepIndicator,
} from '../components/register/StepIndicator';
import { TextField } from '../components/ui/TextField';
import {
  MAX_FULL_NAME_LENGTH,
  normalizeFullNameInput,
  normalizePhoneForStorage,
  validateCompanyName,
  validateEmail,
  validateFullName,
  validatePhoneField,
} from '../lib/form-validation';
import {
  fetchLandingPlans,
  formatPlanPrice,
  planDurationLabel,
  type LandingPlan,
} from '../lib/landing-plans';
import { DEFAULT_PHONE_COUNTRY } from '../lib/phone-countries';
import type {
  PromoValidateResult,
  PublicSignupResponse,
  SignupRazorpayOrderResponse,
  VerifySignupOtpResponse,
} from '../lib/types';
import type { RootStackParamList } from '../navigation/types';
import { apiJson, ApiError } from '../services/api';
import {
  openRazorpayCheckout,
  RazorpayPaymentError,
} from '../services/razorpay';
import { colors } from '../theme/colors';

type Props = NativeStackScreenProps<RootStackParamList, 'Register'>;
type Step = RegisterStep;

function AlertBox({ message }: { message: string }) {
  return (
    <View style={styles.alert}>
      <Text style={styles.alertText}>{message}</Text>
    </View>
  );
}

export function RegisterScreen({ navigation, route }: Props) {
  const insets = useSafeAreaInsets();
  const planSlug = route.params?.planSlug?.trim() ?? '';
  const refFromUrl = route.params?.ref?.trim().toUpperCase() ?? '';

  const [plans, setPlans] = useState<LandingPlan[]>([]);
  const [plansLoading, setPlansLoading] = useState(true);
  const [planId, setPlanId] = useState('');
  const [planPickerOpen, setPlanPickerOpen] = useState(false);
  const [fullName, setFullName] = useState('');
  const [phoneCountry, setPhoneCountry] = useState(DEFAULT_PHONE_COUNTRY.dial);
  const [phoneNational, setPhoneNational] = useState('');
  const [email, setEmail] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [startTrial, setStartTrial] = useState(true);
  const [otp, setOtp] = useState('');
  const [emailVerificationToken, setEmailVerificationToken] = useState('');
  const [otpSent, setOtpSent] = useState(false);

  const [step, setStep] = useState<Step>('verify');
  const [signup, setSignup] = useState<PublicSignupResponse | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [paymentErr, setPaymentErr] = useState<string | null>(null);
  const [signupPromo, setSignupPromo] = useState<PromoValidateResult | null>(
    null,
  );
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [referralCode, setReferralCode] = useState(refFromUrl);
  const [referralHint, setReferralHint] = useState<string | null>(null);

  useEffect(() => {
    void fetchLandingPlans().then((list) => {
      setPlans(list);
      setPlansLoading(false);
      if (!list.length) return;
      const match = planSlug
        ? list.find((p) => p.slug === planSlug) ?? list[0]
        : list[0];
      setPlanId(match._id);
      if (match.trialDays <= 0 || match.pricePaise === 0) {
        setStartTrial(false);
      }
    });
  }, [planSlug]);

  useEffect(() => {
    if (!refFromUrl) return;
    setReferralCode(refFromUrl);
    void (async () => {
      try {
        const q = new URLSearchParams({ code: refFromUrl });
        const res = await apiJson<{
          valid: boolean;
          referrerName?: string;
          message?: string;
        }>(`/public/referral/validate?${q}`);
        if (res.valid && res.referrerName) {
          setReferralHint(`Referred by ${res.referrerName}`);
        }
      } catch {
        /* ignore */
      }
    })();
  }, [refFromUrl]);

  const selectedPlan = useMemo(
    () => plans.find((p) => p._id === planId) ?? null,
    [plans, planId],
  );

  const canStartTrial = Boolean(
    selectedPlan && selectedPlan.trialDays > 0 && selectedPlan.pricePaise > 0,
  );
  const requiresPayment = Boolean(
    selectedPlan && selectedPlan.pricePaise > 0 && !startTrial,
  );

  function clearFieldError(key: string) {
    if (fieldErrors[key]) {
      setFieldErrors((f) => {
        const next = { ...f };
        delete next[key];
        return next;
      });
    }
  }

  async function sendOtp() {
    const emailErr = validateEmail(email);
    if (emailErr) {
      setFieldErrors({ email: emailErr });
      setErr(null);
      return;
    }
    setFieldErrors({});
    setBusy(true);
    setErr(null);
    try {
      await apiJson('/public/signup/send-otp', {
        method: 'POST',
        body: JSON.stringify({ email: email.trim() }),
      });
      setOtpSent(true);
    } catch (e) {
      setErr(
        e instanceof ApiError ? e.message : 'Could not send verification code',
      );
    } finally {
      setBusy(false);
    }
  }

  async function verifyOtp() {
    setBusy(true);
    setErr(null);
    try {
      const res = await apiJson<VerifySignupOtpResponse>(
        '/public/signup/verify-otp',
        {
          method: 'POST',
          body: JSON.stringify({ email: email.trim(), otp: otp.trim() }),
        },
      );
      setEmailVerificationToken(res.emailVerificationToken);
      setStep('register');
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : 'Verification failed');
    } finally {
      setBusy(false);
    }
  }

  async function submitRegistration() {
    if (!selectedPlan || !emailVerificationToken) {
      setErr('Please verify your email first.');
      return;
    }

    const errors: Record<string, string> = {};
    const nameErr = validateFullName(fullName);
    const phoneErr = validatePhoneField({
      countryDial: phoneCountry,
      nationalNumber: phoneNational,
    });
    const emailErr = validateEmail(email);
    const companyErr = validateCompanyName(companyName);
    if (nameErr) errors.fullName = nameErr;
    if (phoneErr) errors.phone = phoneErr;
    if (emailErr) errors.email = emailErr;
    if (companyErr) errors.companyName = companyErr;
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setErr(null);
      return;
    }
    setFieldErrors({});

    setBusy(true);
    setErr(null);
    setPaymentErr(null);
    try {
      const created = await apiJson<PublicSignupResponse>('/public/signup', {
        method: 'POST',
        body: JSON.stringify({
          fullName: fullName.trim().replace(/\s+/g, ' '),
          email: email.trim(),
          phone: normalizePhoneForStorage({
            countryDial: phoneCountry,
            nationalNumber: phoneNational,
          }),
          companyName: companyName.trim() || undefined,
          planId: selectedPlan._id,
          startTrial: canStartTrial ? startTrial : false,
          emailVerificationToken,
          referralCode: referralCode.trim() || undefined,
        }),
      });
      setSignup(created);
      if (created.activated) {
        setStep('done');
      } else if (created.requiresPayment) {
        setStep('payment');
      } else {
        setStep('done');
      }
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : 'Registration failed');
    } finally {
      setBusy(false);
    }
  }

  async function reportPaymentFailed(signupId: string, reason: string) {
    try {
      const updated = await apiJson<PublicSignupResponse>(
        `/public/signup/${signupId}/razorpay/failed`,
        { method: 'POST', body: JSON.stringify({ reason }) },
      );
      setSignup(updated);
    } catch {
      /* keep local error visible */
    }
  }

  async function payWithRazorpay() {
    if (!signup || !selectedPlan) return;
    setBusy(true);
    setPaymentErr(null);
    try {
      const order = await apiJson<SignupRazorpayOrderResponse>(
        `/public/signup/${signup._id}/razorpay/order`,
        {
          method: 'POST',
          body: JSON.stringify(
            signupPromo?.valid && signupPromo.code
              ? { promoCode: signupPromo.code }
              : {},
          ),
        },
      );

      const payment = await openRazorpayCheckout({
        keyId: order.keyId,
        orderId: order.orderId,
        amountPaise: order.amountPaise,
        currency: order.currency,
        name: 'IntefAI CRM',
        description: `${selectedPlan.name} — ${planDurationLabel(selectedPlan.durationDays)}`,
        prefill: {
          name: fullName.trim(),
          email: email.trim(),
          contact: normalizePhoneForStorage({
            countryDial: phoneCountry,
            nationalNumber: phoneNational,
          }),
        },
      });

      const updated = await apiJson<PublicSignupResponse>(
        `/public/signup/${signup._id}/razorpay/verify`,
        { method: 'POST', body: JSON.stringify(payment) },
      );
      setSignup(updated);
      setStep('done');
    } catch (e) {
      const reason =
        e instanceof RazorpayPaymentError
          ? e.message
          : e instanceof ApiError
            ? e.message
            : 'Payment could not be completed.';
      setPaymentErr(reason);
      await reportPaymentFailed(signup._id, reason);
    } finally {
      setBusy(false);
    }
  }

  function renderDone() {
    if (!signup) return null;
    return (
      <View style={[styles.card, styles.doneCard]}>
        <View style={styles.doneIcon}>
          <Text style={styles.doneIconText}>✓</Text>
        </View>
        <Text style={styles.doneTitle}>
          {signup.activated ? 'Account activated' : 'Almost there'}
        </Text>
        <Text style={styles.doneMessage}>{signup.message}</Text>
        {signup.activated ? (
          <Text style={styles.doneEmailNote}>
            Login details sent to{' '}
            <Text style={styles.doneEmailBold}>{signup.email}</Text>
          </Text>
        ) : null}
        {signup.paymentStatus === 'PAID' ? (
          <Text style={styles.donePaid}>
            Payment received — {formatPlanPrice(signup.amountPaise)}
          </Text>
        ) : null}
        <Pressable
          style={styles.submit}
          onPress={() => navigation.replace('Login')}
        >
          <Text style={styles.submitText}>Go to sign in</Text>
        </Pressable>
      </View>
    );
  }

  function renderPayment() {
    if (!signup || !selectedPlan) return null;
    const amountDue =
      signupPromo?.valid && signupPromo.payablePaise != null
        ? signupPromo.payablePaise
        : selectedPlan.pricePaise;

    return (
      <View style={styles.stepWrap}>
        <StepIndicator step="payment" />
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Text style={styles.eyebrow}>Step 3 of 3</Text>
            <Text style={styles.title}>Complete payment</Text>
            <Text style={styles.subtitle}>
              Pay securely with Razorpay. Your account activates instantly after
              payment.
            </Text>
          </View>

          <View style={styles.summary}>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Plan</Text>
              <Text style={styles.summaryValue}>{selectedPlan.name}</Text>
            </View>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Company</Text>
              <Text style={styles.summaryValue}>{signup.companyName}</Text>
            </View>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Email</Text>
              <Text style={styles.summaryValue}>{signup.email}</Text>
            </View>
            <View style={[styles.summaryRow, styles.summaryTotal]}>
              <Text style={styles.summaryTotalLabel}>Amount due</Text>
              <Text style={styles.summaryAmount}>
                {formatPlanPrice(amountDue, selectedPlan.currency)}
              </Text>
            </View>
            {signupPromo?.valid && signupPromo.discountPaise ? (
              <Text style={styles.promoSave}>
                Promo {signupPromo.code} — you save{' '}
                {formatPlanPrice(signupPromo.discountPaise, selectedPlan.currency)}
              </Text>
            ) : null}
          </View>

          <PromoCodeCheckout
            planId={selectedPlan._id}
            grossAmountPaise={selectedPlan.pricePaise}
            applied={signupPromo}
            onApplied={setSignupPromo}
            disabled={busy}
          />

          {(signup.paymentStatus === 'FAILED' || paymentErr) && (
            <AlertBox
              message={
                paymentErr ??
                signup.paymentFailureReason ??
                'Payment failed. Please try again.'
              }
            />
          )}

          <Pressable
            style={[styles.submit, styles.submitLg, busy && styles.submitDisabled]}
            onPress={() => void payWithRazorpay()}
            disabled={busy}
          >
            {busy ? (
              <ActivityIndicator color={colors.white} />
            ) : (
              <Text style={styles.submitText}>Pay with Razorpay</Text>
            )}
          </Pressable>

          <Pressable
            onPress={() => setStep('register')}
            disabled={busy}
            style={styles.linkBtn}
          >
            <Text style={styles.linkBtnText}>← Edit registration details</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  function renderRegister() {
    return (
      <View style={styles.stepWrap}>
        <StepIndicator step="register" />
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Text style={styles.eyebrow}>
              Step 2 of {requiresPayment ? 3 : 2}
            </Text>
            <Text style={styles.title}>Register your workspace</Text>
            <Text style={styles.subtitle}>
              Email verified as{' '}
              <Text style={styles.subtitleBold}>{email}</Text>
            </Text>
          </View>

          {err ? <AlertBox message={err} /> : null}

          <Text style={styles.fieldLabel}>Plan</Text>
          <Pressable
            style={styles.planSelect}
            onPress={() => setPlanPickerOpen(true)}
            disabled={!plans.length}
          >
            <Text style={styles.planSelectText} numberOfLines={2}>
              {selectedPlan ? planOptionLabel(selectedPlan) : 'Select a plan'}
            </Text>
          </Pressable>

          {canStartTrial ? (
            <Pressable
              style={styles.checkRow}
              onPress={() => setStartTrial((v) => !v)}
            >
              <View style={[styles.checkbox, startTrial && styles.checkboxOn]}>
                {startTrial ? <Text style={styles.checkMark}>✓</Text> : null}
              </View>
              <Text style={styles.checkLabel}>
                Start with a free trial (skip payment now)
              </Text>
            </Pressable>
          ) : null}

          <TextField
            label="Full name"
            required
            value={fullName}
            onChangeText={(v) => {
              setFullName(normalizeFullNameInput(v));
              clearFieldError('fullName');
            }}
            placeholder="Jane Doe"
            error={fieldErrors.fullName}
            autoCapitalize="words"
          />
          <Text style={styles.hint}>
            {fullName.length}/{MAX_FULL_NAME_LENGTH} characters · letters only
          </Text>

          <PhoneField
            label="Contact number"
            required
            countryDial={phoneCountry}
            nationalNumber={phoneNational}
            onCountryDialChange={(d) => {
              setPhoneCountry(d);
              clearFieldError('phone');
            }}
            onNationalNumberChange={(n) => {
              setPhoneNational(n);
              clearFieldError('phone');
            }}
            error={fieldErrors.phone}
          />

          <Text style={styles.fieldLabel}>
            Work email <Text style={styles.star}>*</Text>
          </Text>
          <View style={styles.readOnlyInput}>
            <Text style={styles.readOnlyText}>{email}</Text>
          </View>

          <Text style={styles.fieldLabel}>
            Referral code{' '}
            <Text style={styles.optionalInLabel}>(optional)</Text>
          </Text>
          <TextField
            label=""
            value={referralCode}
            onChangeText={(v) =>
              setReferralCode(v.toUpperCase().replace(/\s/g, ''))
            }
            placeholder="e.g. A1B2C3D4"
            autoCapitalize="characters"
          />
          {referralHint ? (
            <Text style={styles.referralHint}>{referralHint}</Text>
          ) : null}

          <Text style={styles.fieldLabel}>
            Company / team name{' '}
            <Text style={styles.optionalInLabel}>(optional)</Text>
          </Text>
          <TextField
            label=""
            value={companyName}
            onChangeText={(v) => {
              setCompanyName(v);
              clearFieldError('companyName');
            }}
            placeholder="Acme Sales Pvt Ltd"
            error={fieldErrors.companyName}
          />

          <Pressable
            style={[
              styles.submit,
              styles.submitLg,
              (busy || !plans.length) && styles.submitDisabled,
            ]}
            onPress={() => void submitRegistration()}
            disabled={busy || !plans.length}
          >
            {busy ? (
              <ActivityIndicator color={colors.white} />
            ) : (
              <Text style={styles.submitText}>
                {requiresPayment ? 'Continue to payment →' : 'Create account'}
              </Text>
            )}
          </Pressable>

          <Pressable onPress={() => setStep('verify')} style={styles.linkBtn}>
            <Text style={styles.linkBtnText}>← Change email</Text>
          </Pressable>
        </View>

        <Modal visible={planPickerOpen} transparent animationType="slide">
          <Pressable
            style={styles.modalBg}
            onPress={() => setPlanPickerOpen(false)}
          >
            <View style={styles.modalSheet}>
              <Text style={styles.modalTitle}>Select plan</Text>
              <ScrollView>
                {plans.map((p) => (
                  <Pressable
                    key={p._id}
                    style={[
                      styles.modalPlanRow,
                      planId === p._id && styles.modalPlanRowActive,
                    ]}
                    onPress={() => {
                      setPlanId(p._id);
                      if (p.trialDays <= 0 || p.pricePaise === 0) {
                        setStartTrial(false);
                      }
                      setPlanPickerOpen(false);
                    }}
                  >
                    <Text style={styles.modalPlanText}>{planOptionLabel(p)}</Text>
                  </Pressable>
                ))}
              </ScrollView>
            </View>
          </Pressable>
        </Modal>
      </View>
    );
  }

  function renderVerify() {
    return (
      <View style={styles.stepWrap}>
        <StepIndicator step="verify" />
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Text style={styles.eyebrow}>Step 1 — Verify email</Text>
            <Text style={styles.title}>Confirm your email</Text>
            <Text style={styles.subtitle}>
              We will send a 6-digit code to verify your address before
              registration.
            </Text>
          </View>

          {err ? <AlertBox message={err} /> : null}

          <TextField
            label="Work email"
            required
            value={email}
            onChangeText={(v) => {
              setEmail(v);
              setOtpSent(false);
              setOtp('');
              clearFieldError('email');
            }}
            placeholder="you@company.com"
            keyboardType="email-address"
            autoCapitalize="none"
            editable={!otpSent}
            error={fieldErrors.email}
          />

          {!otpSent ? (
            <Pressable
              style={[styles.submit, styles.submitLg, busy && styles.submitDisabled]}
              onPress={() => void sendOtp()}
              disabled={busy}
            >
              {busy ? (
                <ActivityIndicator color={colors.white} />
              ) : (
                <Text style={styles.submitText}>Send verification code</Text>
              )}
            </Pressable>
          ) : (
            <>
              <Text style={styles.fieldLabel}>Verification code</Text>
              <TextField
                label=""
                value={otp}
                onChangeText={(v) =>
                  setOtp(v.replace(/\D/g, '').slice(0, 6))
                }
                placeholder="000000"
                keyboardType="number-pad"
                maxLength={6}
                style={styles.otpInput}
              />
              <Pressable
                style={[
                  styles.submit,
                  styles.submitLg,
                  (busy || otp.length < 6) && styles.submitDisabled,
                ]}
                onPress={() => void verifyOtp()}
                disabled={busy || otp.length < 6}
              >
                {busy ? (
                  <ActivityIndicator color={colors.white} />
                ) : (
                  <Text style={styles.submitText}>Verify & continue →</Text>
                )}
              </Pressable>
              <Pressable
                onPress={() => void sendOtp()}
                disabled={busy}
                style={styles.linkBtn}
              >
                <Text style={styles.linkBtnText}>Resend code</Text>
              </Pressable>
            </>
          )}

          <Text style={styles.footer}>
            Already have an account?{' '}
            <Text
              style={styles.footerLink}
              onPress={() => navigation.navigate('Login')}
            >
              Sign in
            </Text>
          </Text>
        </View>
      </View>
    );
  }

  let body: ReactNode;
  if (plansLoading) {
    body = (
      <ActivityIndicator color={colors.accent} style={styles.loader} />
    );
  } else if (step === 'done' && signup) {
    body = renderDone();
  } else if (step === 'payment' && signup) {
    body = renderPayment();
  } else if (step === 'register') {
    body = renderRegister();
  } else {
    body = renderVerify();
  }

  return (
    <View style={[styles.page, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Pressable
          onPress={() => navigation.navigate('Login')}
          hitSlop={8}
        >
          <Text style={styles.backLink}>← Back to sign in</Text>
        </Pressable>
      </View>
      <KeyboardScrollView contentContainerStyle={styles.scrollContent}>
        {body}
      </KeyboardScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.background },
  header: { paddingHorizontal: 20, paddingVertical: 14 },
  backLink: { fontSize: 14, fontWeight: '600', color: colors.accent },
  scrollContent: {
    justifyContent: 'flex-start',
    paddingTop: 8,
  },
  loader: { marginTop: 40 },
  stepWrap: { width: '100%', maxWidth: 520, alignSelf: 'center' },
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
  doneCard: { alignItems: 'center' },
  cardHeader: { alignItems: 'center', marginBottom: 20 },
  eyebrow: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 2,
    color: colors.accent,
    textTransform: 'uppercase',
  },
  title: {
    marginTop: 8,
    fontSize: 22,
    fontWeight: '600',
    color: colors.foreground,
    textAlign: 'center',
  },
  subtitle: {
    marginTop: 8,
    fontSize: 14,
    color: colors.muted,
    textAlign: 'center',
    lineHeight: 20,
  },
  subtitleBold: { fontWeight: '600', color: colors.foreground },
  alert: {
    backgroundColor: 'rgba(196, 92, 92, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(196, 92, 92, 0.2)',
    borderRadius: 10,
    padding: 10,
    marginBottom: 12,
  },
  alertText: { fontSize: 13, color: colors.danger },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '500',
    color: colors.muted,
    marginBottom: 6,
    marginTop: 8,
  },
  star: { color: colors.danger },
  planSelect: {
    borderWidth: 1,
    borderColor: colors.cardBorder,
    borderRadius: 10,
    backgroundColor: colors.inputFill,
    paddingHorizontal: 12,
    paddingVertical: 12,
    marginBottom: 12,
  },
  planSelectText: { fontSize: 14, color: colors.foreground },
  checkRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, marginBottom: 12 },
  checkbox: {
    width: 18,
    height: 18,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  checkboxOn: { backgroundColor: colors.accent, borderColor: colors.accent },
  checkMark: { color: colors.white, fontSize: 12, fontWeight: '700' },
  checkLabel: { flex: 1, fontSize: 14, color: colors.foreground },
  hint: { fontSize: 12, color: colors.muted, marginTop: -4, marginBottom: 8 },
  optionalInLabel: { fontWeight: '400', color: colors.muted },
  readOnlyInput: {
    borderWidth: 1,
    borderColor: colors.cardBorder,
    borderRadius: 10,
    backgroundColor: 'rgba(92, 114, 110, 0.12)',
    paddingHorizontal: 12,
    paddingVertical: 11,
    marginBottom: 12,
  },
  readOnlyText: { fontSize: 14, color: colors.foreground },
  referralHint: { fontSize: 12, color: '#047857', marginTop: -4, marginBottom: 8 },
  otpInput: { textAlign: 'center', letterSpacing: 6, fontSize: 18 },
  submit: {
    marginTop: 16,
    backgroundColor: colors.accent,
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  submitLg: { paddingVertical: 14 },
  submitDisabled: { opacity: 0.6 },
  submitText: { color: colors.white, fontSize: 14, fontWeight: '600' },
  linkBtn: { marginTop: 14, alignItems: 'center' },
  linkBtnText: { fontSize: 14, color: colors.muted },
  footer: {
    marginTop: 24,
    fontSize: 12,
    color: colors.muted,
    textAlign: 'center',
  },
  footerLink: { color: colors.accent, fontWeight: '600' },
  summary: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    backgroundColor: 'rgba(243, 248, 247, 0.6)',
    padding: 16,
    marginBottom: 16,
    gap: 8,
  },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  summaryLabel: { fontSize: 14, color: colors.muted },
  summaryValue: { fontSize: 14, fontWeight: '500', color: colors.foreground },
  summaryTotal: {
    borderTopWidth: 1,
    borderTopColor: colors.cardBorder,
    paddingTop: 8,
    marginTop: 4,
  },
  summaryTotalLabel: { fontSize: 16, fontWeight: '600', color: colors.foreground },
  summaryAmount: { fontSize: 16, fontWeight: '700', color: colors.accent },
  promoSave: { fontSize: 12, color: '#047857' },
  doneIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  doneIconText: { fontSize: 22, color: '#047857' },
  doneTitle: { marginTop: 16, fontSize: 20, fontWeight: '600', color: colors.foreground },
  doneMessage: {
    marginTop: 8,
    fontSize: 14,
    color: colors.muted,
    textAlign: 'center',
    lineHeight: 20,
  },
  doneEmailNote: {
    marginTop: 8,
    fontSize: 14,
    color: '#047857',
    fontWeight: '500',
    textAlign: 'center',
  },
  doneEmailBold: { color: colors.foreground },
  donePaid: { marginTop: 8, fontSize: 14, color: colors.muted },
  modalBg: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: colors.card,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    padding: 20,
    maxHeight: '60%',
  },
  modalTitle: { fontSize: 18, fontWeight: '600', marginBottom: 12 },
  modalPlanRow: {
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.cardBorder,
  },
  modalPlanRowActive: { backgroundColor: 'rgba(45, 157, 140, 0.08)' },
  modalPlanText: { fontSize: 14, color: colors.foreground },
});
