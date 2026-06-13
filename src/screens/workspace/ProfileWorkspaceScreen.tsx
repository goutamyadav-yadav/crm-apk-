import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { PhoneField } from '../../components/register/PhoneField';
import { PasswordField } from '../../components/ui/PasswordField';
import { TextField } from '../../components/ui/TextField';
import { WorkspaceShell } from '../../components/workspace/WorkspaceShell';
import { useAuth } from '../../context/AuthContext';
import {
  normalizePhoneForStorage,
  phoneFromStored,
  validatePhoneFieldOptional,
  type PhoneFieldValue,
} from '../../lib/form-validation';
import { DEFAULT_PHONE_COUNTRY } from '../../lib/phone-countries';
import { profileRoleLabel, type UserProfile } from '../../lib/profile-types';
import type { WorkspaceStackParamList } from '../../navigation/workspace-types';
import { apiJson, ApiError } from '../../services/api';
import { colors } from '../../theme/colors';

function emptyMobile(): PhoneFieldValue {
  return {
    countryDial: DEFAULT_PHONE_COUNTRY.dial,
    nationalNumber: '',
  };
}

function InfoCell({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.infoCell}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value}</Text>
    </View>
  );
}

export function ProfileWorkspaceScreen() {
  const navigation =
    useNavigation<NativeStackNavigationProp<WorkspaceStackParamList>>();
  const {
    user,
    company,
    subscription,
    refreshUser,
    isCompanyAdmin,
    effectiveNav,
  } = useAuth();

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({
    fullName: '',
    designation: '',
    mobile: emptyMobile(),
    department: '',
    profilePhotoUrl: '',
  });
  const [mobileError, setMobileError] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [pwForm, setPwForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [pwBusy, setPwBusy] = useState(false);
  const [pwErr, setPwErr] = useState<string | null>(null);
  const [pwOk, setPwOk] = useState<string | null>(null);

  const loadProfile = useCallback(async () => {
    const data = await apiJson<UserProfile>('/users/me');
    setProfile(data);
    setForm({
      fullName: data.fullName ?? '',
      designation: data.designation ?? '',
      mobile: data.mobile ? phoneFromStored(data.mobile) : emptyMobile(),
      department: data.department ?? '',
      profilePhotoUrl: data.profilePhotoUrl ?? '',
    });
    return data;
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    void loadProfile()
      .then(() => !cancelled && setErr(null))
      .catch((e) => {
        if (!cancelled) {
          setErr(
            e instanceof ApiError ? e.message : 'Failed to load profile',
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [loadProfile]);

  async function saveProfile() {
    setErr(null);
    setOk(null);
    const mobileErr = validatePhoneFieldOptional(form.mobile);
    if (mobileErr) {
      setMobileError(mobileErr);
      return;
    }
    setMobileError(null);
    setBusy(true);
    try {
      const updated = await apiJson<UserProfile>('/users/me', {
        method: 'PATCH',
        body: JSON.stringify({
          fullName: form.fullName.trim(),
          designation: form.designation.trim() || undefined,
          mobile: form.mobile.nationalNumber.replace(/\D/g, '')
            ? normalizePhoneForStorage(form.mobile)
            : undefined,
          department: form.department.trim() || undefined,
          profilePhotoUrl: form.profilePhotoUrl.trim() || undefined,
        }),
      });
      setProfile(updated);
      await refreshUser();
      setOk('Profile updated.');
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : 'Failed to update profile');
    } finally {
      setBusy(false);
    }
  }

  async function changePassword() {
    setPwErr(null);
    setPwOk(null);
    if (pwForm.newPassword !== pwForm.confirmPassword) {
      setPwErr('New passwords do not match.');
      return;
    }
    setPwBusy(true);
    try {
      const res = await apiJson<{ message: string }>('/auth/change-password', {
        method: 'PATCH',
        body: JSON.stringify({
          currentPassword: pwForm.currentPassword,
          newPassword: pwForm.newPassword,
        }),
      });
      setPwOk(res.message);
      setPwForm({
        currentPassword: '',
        newPassword: '',
        confirmPassword: '',
      });
    } catch (e) {
      setPwErr(
        e instanceof ApiError ? e.message : 'Password update failed',
      );
    } finally {
      setPwBusy(false);
    }
  }

  const canBilling = effectiveNav.includes('billing');
  const canSupport = effectiveNav.includes('support');

  const subscriptionText =
    subscription?.plan?.name != null
      ? `${subscription.plan.name} · ${subscription.status}`
      : '—';

  return (
    <WorkspaceShell screen="Profile">
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={styles.eyebrow}>Account</Text>
        <Text style={styles.pageTitle}>My profile</Text>
        <Text style={styles.pageSub}>
          Manage your personal details and password. Use{' '}
          {canBilling ? (
            <Text
              style={styles.link}
              onPress={() => navigation.navigate('Billing')}
            >
              Billing
            </Text>
          ) : (
            <Text style={styles.inlineStrong}>Billing</Text>
          )}{' '}
          and{' '}
          {canSupport ? (
            <Text
              style={styles.link}
              onPress={() => navigation.navigate('Support')}
            >
              Support
            </Text>
          ) : (
            <Text style={styles.inlineStrong}>Support</Text>
          )}{' '}
          in the menu for subscription and help.
        </Text>

        {err ? (
          <View style={styles.errBox}>
            <Text style={styles.errText}>{err}</Text>
          </View>
        ) : null}
        {ok ? (
          <View style={styles.okBox}>
            <Text style={styles.okText}>{ok}</Text>
          </View>
        ) : null}

        {loading ? (
          <ActivityIndicator color={colors.accent} style={styles.loader} />
        ) : (
          <>
            <View style={styles.card}>
              <View style={styles.infoGrid}>
                <InfoCell label="Company" value={company?.name ?? '—'} />
                <InfoCell
                  label="Role"
                  value={
                    user ? profileRoleLabel(user.role) : '—'
                  }
                />
                <InfoCell
                  label="Email"
                  value={profile?.email ?? user?.email ?? '—'}
                />
                <InfoCell
                  label="Status"
                  value={profile?.status ?? 'ACTIVE'}
                />
                {isCompanyAdmin ? (
                  <InfoCell label="Subscription" value={subscriptionText} />
                ) : null}
              </View>
            </View>

            <View style={styles.card}>
              <Text style={styles.sectionTitle}>Personal details</Text>
              <TextField
                label="Full name"
                required
                value={form.fullName}
                onChangeText={(fullName) =>
                  setForm((f) => ({ ...f, fullName }))
                }
              />
              <TextField
                label="Designation"
                value={form.designation}
                onChangeText={(designation) =>
                  setForm((f) => ({ ...f, designation }))
                }
              />
              <PhoneField
                label="Mobile"
                countryDial={form.mobile.countryDial}
                nationalNumber={form.mobile.nationalNumber}
                onCountryDialChange={(dial) => {
                  setForm((f) => ({
                    ...f,
                    mobile: { ...f.mobile, countryDial: dial },
                  }));
                  if (mobileError) setMobileError(null);
                }}
                onNationalNumberChange={(national) => {
                  setForm((f) => ({
                    ...f,
                    mobile: { ...f.mobile, nationalNumber: national },
                  }));
                  if (mobileError) setMobileError(null);
                }}
                error={mobileError ?? undefined}
              />
              <TextField
                label="Department"
                value={form.department}
                onChangeText={(department) =>
                  setForm((f) => ({ ...f, department }))
                }
              />
              <TextField
                label="Profile photo URL"
                value={form.profilePhotoUrl}
                onChangeText={(profilePhotoUrl) =>
                  setForm((f) => ({ ...f, profilePhotoUrl }))
                }
                placeholder="https://"
                autoCapitalize="none"
                keyboardType="url"
              />
              <Pressable
                style={[styles.primaryBtn, busy && styles.btnDisabled]}
                disabled={busy}
                onPress={() => void saveProfile()}
              >
                <Text style={styles.primaryBtnText}>
                  {busy ? 'Saving…' : 'Save profile'}
                </Text>
              </Pressable>
            </View>

            <View style={styles.card}>
              <Text style={styles.sectionTitle}>Change password</Text>
              {pwErr ? (
                <View style={styles.errBox}>
                  <Text style={styles.errText}>{pwErr}</Text>
                </View>
              ) : null}
              {pwOk ? (
                <View style={styles.okBox}>
                  <Text style={styles.okText}>{pwOk}</Text>
                </View>
              ) : null}
              <PasswordField
                label="Current password"
                required
                value={pwForm.currentPassword}
                onChangeText={(currentPassword) =>
                  setPwForm((f) => ({ ...f, currentPassword }))
                }
              />
              <PasswordField
                label="New password"
                required
                value={pwForm.newPassword}
                onChangeText={(newPassword) =>
                  setPwForm((f) => ({ ...f, newPassword }))
                }
              />
              <PasswordField
                label="Confirm new password"
                required
                value={pwForm.confirmPassword}
                onChangeText={(confirmPassword) =>
                  setPwForm((f) => ({ ...f, confirmPassword }))
                }
              />
              <Pressable
                style={[styles.outlineBtn, pwBusy && styles.btnDisabled]}
                disabled={pwBusy}
                onPress={() => void changePassword()}
              >
                <Text style={styles.outlineBtnText}>
                  {pwBusy ? 'Updating…' : 'Update password'}
                </Text>
              </Pressable>
            </View>
          </>
        )}
      </ScrollView>
    </WorkspaceShell>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingHorizontal: 16, paddingBottom: 28 },
  eyebrow: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.accent,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  pageTitle: { fontSize: 22, fontWeight: '700', color: colors.foreground },
  pageSub: {
    marginTop: 4,
    marginBottom: 14,
    fontSize: 13,
    color: colors.muted,
    lineHeight: 20,
  },
  inlineStrong: { fontWeight: '600', color: colors.foreground },
  link: { fontWeight: '600', color: colors.accent },
  loader: { marginVertical: 24 },
  errBox: {
    marginBottom: 10,
    borderRadius: 10,
    backgroundColor: 'rgba(196,92,92,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(196,92,92,0.2)',
    padding: 12,
  },
  errText: { fontSize: 13, color: colors.danger },
  okBox: {
    marginBottom: 10,
    borderRadius: 10,
    backgroundColor: '#ecfdf5',
    borderWidth: 1,
    borderColor: '#a7f3d0',
    padding: 12,
  },
  okText: { fontSize: 13, color: '#047857' },
  card: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    backgroundColor: colors.card,
    padding: 14,
    marginBottom: 14,
    gap: 10,
  },
  infoGrid: { gap: 12 },
  infoCell: { gap: 4 },
  infoLabel: { fontSize: 11, color: colors.muted },
  infoValue: { fontSize: 14, fontWeight: '600', color: colors.foreground },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: colors.foreground },
  primaryBtn: {
    marginTop: 4,
    borderRadius: 10,
    backgroundColor: colors.accent,
    paddingVertical: 12,
    alignItems: 'center',
  },
  primaryBtnText: { fontSize: 14, fontWeight: '700', color: '#fff' },
  outlineBtn: {
    marginTop: 4,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    paddingVertical: 12,
    alignItems: 'center',
    backgroundColor: colors.background,
  },
  outlineBtnText: { fontSize: 14, fontWeight: '600', color: colors.foreground },
  btnDisabled: { opacity: 0.6 },
});
