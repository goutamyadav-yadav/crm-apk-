import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { FilterSelect } from '../ui/FilterSelect';
import { TextField } from '../ui/TextField';
import { PhoneField } from '../register/PhoneField';
import {
  MAX_FULL_NAME_LENGTH,
  normalizeFullNameInput,
  normalizePhoneForStorage,
  validateEmail,
  validateFullName,
  validatePhoneField,
} from '../../lib/form-validation';
import { DEFAULT_PHONE_COUNTRY } from '../../lib/phone-countries';
import type { PlatformPlan, VerifySignupOtpResponse } from '../../lib/platform-types';
import { apiJson, ApiError } from '../../services/api';
import { colors } from '../../theme/colors';

const PAYMENT_METHODS = [
  { value: 'MANUAL_UPI', label: 'UPI' },
  { value: 'MANUAL_BANK', label: 'Bank transfer' },
  { value: 'MANUAL_CASH', label: 'Cash' },
  { value: 'COMPLIMENTARY', label: 'Complimentary' },
] as const;

type Step = 'verify' | 'details' | 'payment';

function formatPrice(paise: number) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(paise / 100);
}

type Props = {
  plans: PlatformPlan[];
  onRegistered: () => void;
};

export function PlatformRegisterPanel({ plans, onRegistered }: Props) {
  const [step, setStep] = useState<Step>('verify');
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [emailVerificationToken, setEmailVerificationToken] = useState('');

  const [planId, setPlanId] = useState('');
  const [fullName, setFullName] = useState('');
  const [phoneCountry, setPhoneCountry] = useState(DEFAULT_PHONE_COUNTRY.dial);
  const [phoneNational, setPhoneNational] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [startTrial, setStartTrial] = useState(true);
  const [paymentMethod, setPaymentMethod] = useState('MANUAL_UPI');
  const [paymentReference, setPaymentReference] = useState('');
  const [internalNotes, setInternalNotes] = useState('');

  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!plans.length) return;
    if (!planId) setPlanId(plans[0]._id);
  }, [plans, planId]);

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

  const planOptions = plans.map((p) => ({
    value: p._id,
    label: `${p.name} — ${formatPrice(p.pricePaise)}`,
  }));

  async function sendOtp() {
    const emailErr = validateEmail(email);
    if (emailErr) {
      setFieldErrors({ email: emailErr });
      return;
    }
    setFieldErrors({});
    setBusy(true);
    setErr(null);
    try {
      await apiJson('/platform/signup-requests/admin/send-otp', {
        method: 'POST',
        body: JSON.stringify({ email: email.trim() }),
      });
      setOtpSent(true);
      setOk('Verification code sent.');
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : 'Could not send code');
    } finally {
      setBusy(false);
    }
  }

  async function verifyOtp() {
    setBusy(true);
    setErr(null);
    try {
      const res = await apiJson<VerifySignupOtpResponse>(
        '/platform/signup-requests/admin/verify-otp',
        {
          method: 'POST',
          body: JSON.stringify({ email: email.trim(), otp: otp.trim() }),
        },
      );
      setEmailVerificationToken(res.emailVerificationToken);
      setStep('details');
      setOk('Email verified. Complete customer details.');
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : 'Verification failed');
    } finally {
      setBusy(false);
    }
  }

  async function submitRegistration() {
    if (!selectedPlan || !emailVerificationToken) {
      setErr('Verify email first.');
      return;
    }

    const errors: Record<string, string> = {};
    const nameErr = validateFullName(fullName);
    const phoneErr = validatePhoneField({
      countryDial: phoneCountry,
      nationalNumber: phoneNational,
    });
    if (nameErr) errors.fullName = nameErr;
    if (phoneErr) errors.phone = phoneErr;
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }
    setFieldErrors({});

    if (requiresPayment && !paymentMethod) {
      setErr('Select how payment was received.');
      return;
    }

    setBusy(true);
    setErr(null);
    try {
      await apiJson('/platform/signup-requests/admin', {
        method: 'POST',
        body: JSON.stringify({
          fullName: fullName.trim(),
          email: email.trim(),
          emailVerificationToken,
          phone: normalizePhoneForStorage({
            countryDial: phoneCountry,
            nationalNumber: phoneNational,
          }),
          companyName: companyName.trim() || undefined,
          planId: selectedPlan._id,
          startTrial: canStartTrial ? startTrial : false,
          paymentMethod: requiresPayment ? paymentMethod : undefined,
          paymentReference: requiresPayment
            ? paymentReference.trim() || undefined
            : undefined,
          paymentReceivedAt: requiresPayment
            ? new Date().toISOString()
            : undefined,
          internalNotes: internalNotes.trim() || undefined,
        }),
      });
      setOk(
        'Registration saved. Use Actions → Activate account to create the CRM workspace.',
      );
      setStep('verify');
      setEmail('');
      setOtp('');
      setOtpSent(false);
      setEmailVerificationToken('');
      setFullName('');
      setPhoneNational('');
      setCompanyName('');
      onRegistered();
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : 'Registration failed');
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={styles.panel}>
      <Text style={styles.title}>Register customer (admin)</Text>
      <Text style={styles.desc}>
        Same flow as the public signup: verify email, enter details, record
        payment manually. Activation is done from the table below.
      </Text>

      {err ? (
        <View style={styles.alertErr}>
          <Text style={styles.alertErrText}>{err}</Text>
        </View>
      ) : null}
      {ok ? (
        <View style={styles.alertOk}>
          <Text style={styles.alertOkText}>{ok}</Text>
        </View>
      ) : null}

      {step === 'verify' ? (
        <View style={styles.form}>
          <TextField
            label="Customer email"
            value={email}
            onChangeText={setEmail}
            placeholder="owner@company.com"
            keyboardType="email-address"
            autoCapitalize="none"
            error={fieldErrors.email}
          />
          <Text style={styles.fieldLabel}>Verification code</Text>
          <View style={styles.otpRow}>
            <TextInput
              style={[styles.otpInput, !otpSent && styles.inputDisabled]}
              value={otp}
              onChangeText={setOtp}
              placeholder="6-digit code"
              placeholderTextColor="#9ca3af"
              keyboardType="number-pad"
              editable={otpSent}
            />
            <Pressable
              style={[styles.secondaryBtn, busy && styles.btnDisabled]}
              disabled={busy}
              onPress={() => void sendOtp()}
            >
              <Text style={styles.secondaryBtnText}>
                {otpSent ? 'Resend' : 'Send code'}
              </Text>
            </Pressable>
          </View>
          <Pressable
            style={[styles.primaryBtn, (busy || !otpSent) && styles.btnDisabled]}
            disabled={busy || !otpSent}
            onPress={() => void verifyOtp()}
          >
            {busy ? (
              <ActivityIndicator color={colors.white} />
            ) : (
              <Text style={styles.primaryBtnText}>Verify email & continue</Text>
            )}
          </Pressable>
        </View>
      ) : null}

      {step === 'details' ? (
        <View style={styles.form}>
          <FilterSelect
            label="Plan"
            value={planId}
            allLabel="Select plan"
            options={planOptions}
            fullWidth
            onChange={(v) => {
              if (!v) return;
              setPlanId(v);
              const p = plans.find((x) => x._id === v);
              if (p && (p.trialDays <= 0 || p.pricePaise === 0)) {
                setStartTrial(false);
              }
            }}
          />
          <TextField
            label="Full name"
            required
            value={fullName}
            onChangeText={(v) => setFullName(normalizeFullNameInput(v))}
            maxLength={MAX_FULL_NAME_LENGTH}
            error={fieldErrors.fullName}
          />
          <PhoneField
            required
            countryDial={phoneCountry}
            nationalNumber={phoneNational}
            onCountryDialChange={setPhoneCountry}
            onNationalNumberChange={setPhoneNational}
            error={fieldErrors.phone}
          />
          <TextField
            label="Company name (optional)"
            value={companyName}
            onChangeText={setCompanyName}
            placeholder="Acme Sales Pvt Ltd"
          />
          {canStartTrial ? (
            <View style={styles.trialRow}>
              <Switch
                value={startTrial}
                onValueChange={setStartTrial}
                trackColor={{ false: colors.cardBorder, true: colors.accentSoft }}
                thumbColor={startTrial ? colors.accent : colors.white}
              />
              <Text style={styles.trialText}>
                Start with free trial ({selectedPlan?.trialDays} days) — skip
                payment
              </Text>
            </View>
          ) : null}
          <View style={styles.btnRow}>
            <Pressable
              style={styles.secondaryBtn}
              onPress={() => {
                setStep('verify');
                setErr(null);
              }}
            >
              <Text style={styles.secondaryBtnText}>Back</Text>
            </Pressable>
            <Pressable
              style={[styles.primaryBtn, styles.btnFlex, busy && styles.btnDisabled]}
              disabled={busy}
              onPress={() => {
                if (requiresPayment) setStep('payment');
                else void submitRegistration();
              }}
            >
              <Text style={styles.primaryBtnText}>
                {requiresPayment ? 'Continue to payment' : 'Save registration'}
              </Text>
            </Pressable>
          </View>
        </View>
      ) : null}

      {step === 'payment' ? (
        <View style={styles.form}>
          <FilterSelect
            label="Payment method"
            value={paymentMethod}
            allLabel="Select method"
            options={[...PAYMENT_METHODS]}
            fullWidth
            onChange={(v) => {
              if (v) setPaymentMethod(v);
            }}
          />
          <TextField
            label="Reference (optional)"
            value={paymentReference}
            onChangeText={setPaymentReference}
            placeholder="UTR / transaction id"
          />
          <TextField
            label="Internal notes (optional)"
            value={internalNotes}
            onChangeText={setInternalNotes}
            multiline
          />
          <View style={styles.btnRow}>
            <Pressable style={styles.secondaryBtn} onPress={() => setStep('details')}>
              <Text style={styles.secondaryBtnText}>Back</Text>
            </Pressable>
            <Pressable
              style={[styles.primaryBtn, styles.btnFlex, busy && styles.btnDisabled]}
              disabled={busy}
              onPress={() => void submitRegistration()}
            >
              {busy ? (
                <ActivityIndicator color={colors.white} />
              ) : (
                <Text style={styles.primaryBtnText}>Save registration</Text>
              )}
            </Pressable>
          </View>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    backgroundColor: colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    padding: 16,
    marginTop: 20,
  },
  title: { fontSize: 17, fontWeight: '600', color: colors.foreground },
  desc: { marginTop: 6, fontSize: 13, lineHeight: 20, color: colors.muted },
  alertErr: {
    marginTop: 12,
    backgroundColor: 'rgba(196, 92, 92, 0.1)',
    borderRadius: 10,
    padding: 10,
  },
  alertErrText: { fontSize: 13, color: colors.danger },
  alertOk: {
    marginTop: 12,
    backgroundColor: 'rgba(45, 157, 140, 0.1)',
    borderRadius: 10,
    padding: 10,
  },
  alertOkText: { fontSize: 13, color: colors.accent },
  form: { marginTop: 16, gap: 12 },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '500',
    color: colors.muted,
    marginBottom: -4,
  },
  otpRow: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  otpInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    backgroundColor: colors.inputFill,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontSize: 14,
    color: colors.foreground,
  },
  inputDisabled: { opacity: 0.55 },
  primaryBtn: {
    backgroundColor: colors.accent,
    borderRadius: 10,
    paddingVertical: 13,
    paddingHorizontal: 16,
    alignItems: 'center',
  },
  primaryBtnText: { color: colors.white, fontSize: 14, fontWeight: '600' },
  secondaryBtn: {
    borderWidth: 1,
    borderColor: colors.cardBorder,
    backgroundColor: colors.card,
    borderRadius: 10,
    paddingVertical: 11,
    paddingHorizontal: 14,
    alignItems: 'center',
  },
  secondaryBtnText: { fontSize: 14, fontWeight: '600', color: colors.foreground },
  btnDisabled: { opacity: 0.55 },
  btnRow: { flexDirection: 'row', gap: 10, marginTop: 4 },
  btnFlex: { flex: 1 },
  trialRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  trialText: { flex: 1, fontSize: 13, color: colors.foreground, lineHeight: 18 },
});
