import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { TextField } from '../../components/ui/TextField';
import { PlatformShell } from '../../components/platform/PlatformShell';
import { useAuth } from '../../context/AuthContext';
import type { PlatformStackParamList } from '../../navigation/platform-types';
import { apiJson, ApiError } from '../../services/api';
import { colors } from '../../theme/colors';

type Props = NativeStackScreenProps<PlatformStackParamList, 'Referral'>;

type ReferralSettings = {
  enabled: boolean;
  referralPercentage: number;
  maxWalletUsagePercent: number;
};

const PREVIEW_PLAN_PRICE = 500;

function CheckRow({
  label,
  description,
  checked,
  onChange,
}: {
  label: string;
  description?: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <Pressable style={styles.checkWrap} onPress={() => onChange(!checked)}>
      <View style={styles.checkRow}>
        <View style={[styles.checkBox, checked && styles.checkBoxOn]}>
          {checked ? <Text style={styles.checkMark}>✓</Text> : null}
        </View>
        <View style={styles.checkText}>
          <Text style={styles.checkLabel}>{label}</Text>
          {description ? (
            <Text style={styles.checkDesc}>{description}</Text>
          ) : null}
        </View>
      </View>
    </Pressable>
  );
}

export function PlatformReferralScreen({ navigation }: Props) {
  const { logout } = useAuth();
  const [form, setForm] = useState<ReferralSettings>({
    enabled: true,
    referralPercentage: 10,
    maxWalletUsagePercent: 100,
  });
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const load = useCallback(async () => {
    setErr(null);
    const s = await apiJson<ReferralSettings>('/platform/referral/settings');
    setForm({
      enabled: s.enabled ?? true,
      referralPercentage: s.referralPercentage ?? 10,
      maxWalletUsagePercent: s.maxWalletUsagePercent ?? 100,
    });
  }, []);

  useEffect(() => {
    setLoading(true);
    void load()
      .catch((e) =>
        setErr(e instanceof ApiError ? e.message : 'Failed to load'),
      )
      .finally(() => setLoading(false));
  }, [load]);

  async function onRefresh() {
    setRefreshing(true);
    try {
      await load();
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : 'Failed to refresh');
    } finally {
      setRefreshing(false);
    }
  }

  async function onSignOut() {
    await logout();
    navigation.getParent()?.reset({ index: 0, routes: [{ name: 'Login' }] });
  }

  async function save() {
    setBusy(true);
    setMsg(null);
    setErr(null);
    try {
      await apiJson('/platform/referral/settings', {
        method: 'PATCH',
        body: JSON.stringify(form),
      });
      setMsg('Referral settings saved.');
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : 'Save failed');
    } finally {
      setBusy(false);
    }
  }

  const previewReward =
    (PREVIEW_PLAN_PRICE * Math.max(0, form.referralPercentage ?? 0)) / 100;

  if (loading) {
    return (
      <PlatformShell
        active="referral"
        navigation={navigation}
        onSignOut={() => void onSignOut()}
      >
        <View style={styles.boot}>
          <ActivityIndicator color={colors.accent} size="large" />
        </View>
      </PlatformShell>
    );
  }

  return (
    <PlatformShell
      active="referral"
      navigation={navigation}
      onSignOut={() => void onSignOut()}
    >
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => void onRefresh()} />
        }
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.title}>Referral program</Text>
        <Text style={styles.desc}>
          Set reward % when someone refers a new company that pays for a plan.
          Rewards go to the referrer's wallet after the first successful payment.
        </Text>

        {msg ? (
          <View style={styles.alertOk}>
            <Text style={styles.alertOkText}>{msg}</Text>
          </View>
        ) : null}
        {err ? (
          <View style={styles.alertErr}>
            <Text style={styles.alertErrText}>{err}</Text>
          </View>
        ) : null}

        <View style={styles.panel}>
          <Text style={styles.panelTitle}>Settings</Text>

          <CheckRow
            label="Referral program enabled"
            description="When enabled, rewards are credited after referred user's first successful paid plan purchase."
            checked={form.enabled}
            onChange={(v) => setForm((f) => ({ ...f, enabled: v }))}
          />

          <TextField
            label="Referral reward (% of plan price)"
            value={String(form.referralPercentage)}
            onChangeText={(v) => {
              const next = v === '' ? 0 : Number(v);
              setForm((f) => ({
                ...f,
                referralPercentage: Number.isFinite(next) ? next : 0,
              }));
            }}
            keyboardType="numeric"
          />
          <Text style={styles.hint}>
            Example: 10% on ₹500 plan gives ₹50 wallet credit to referrer.
          </Text>

          <TextField
            label="Max wallet usage per purchase (%)"
            value={String(form.maxWalletUsagePercent)}
            onChangeText={(v) => {
              const next = v === '' ? 0 : Number(v);
              setForm((f) => ({
                ...f,
                maxWalletUsagePercent: Number.isFinite(next) ? next : 0,
              }));
            }}
            keyboardType="numeric"
          />
          <Text style={styles.hint}>
            Limit how much of any purchase can be paid from wallet.
          </Text>

          <View style={styles.preview}>
            <Text style={styles.previewEyebrow}>Live preview</Text>
            <Text style={styles.previewText}>
              If plan price is{' '}
              <Text style={styles.previewStrong}>₹{PREVIEW_PLAN_PRICE}</Text> and
              reward is{' '}
              <Text style={styles.previewStrong}>{form.referralPercentage}%</Text>,
              then referrer gets:
            </Text>
            <Text style={styles.previewAmount}>₹{Math.round(previewReward)}</Text>
            <Text style={styles.previewFoot}>
              Wallet usage cap:{' '}
              <Text style={styles.previewStrong}>
                {form.maxWalletUsagePercent}%
              </Text>{' '}
              per purchase.
            </Text>
          </View>

          <Pressable
            style={[styles.primaryBtn, busy && styles.btnDisabled]}
            disabled={busy}
            onPress={() => void save()}
          >
            {busy ? (
              <ActivityIndicator color={colors.white} />
            ) : (
              <Text style={styles.primaryBtnText}>Save settings</Text>
            )}
          </Pressable>
        </View>
      </ScrollView>
    </PlatformShell>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: 16, paddingBottom: 32 },
  boot: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 24, fontWeight: '700', color: colors.foreground },
  desc: { marginTop: 8, fontSize: 14, lineHeight: 22, color: colors.muted },
  alertErr: {
    marginTop: 16,
    backgroundColor: 'rgba(196, 92, 92, 0.1)',
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: 'rgba(196, 92, 92, 0.2)',
  },
  alertErrText: { fontSize: 13, color: colors.danger },
  alertOk: {
    marginTop: 16,
    backgroundColor: 'rgba(45, 157, 140, 0.1)',
    borderRadius: 10,
    padding: 12,
  },
  alertOkText: { fontSize: 13, color: colors.accent },
  panel: {
    marginTop: 20,
    backgroundColor: colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    padding: 16,
    gap: 12,
  },
  panelTitle: { fontSize: 17, fontWeight: '600', color: colors.foreground },
  checkWrap: {
    borderWidth: 1,
    borderColor: colors.cardBorder,
    backgroundColor: colors.background,
    borderRadius: 10,
    padding: 12,
  },
  checkRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  checkBox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  checkBoxOn: { backgroundColor: colors.accent, borderColor: colors.accent },
  checkMark: { color: colors.white, fontSize: 14, fontWeight: '700' },
  checkText: { flex: 1 },
  checkLabel: { fontSize: 14, fontWeight: '600', color: colors.foreground },
  checkDesc: { marginTop: 4, fontSize: 12, lineHeight: 18, color: colors.muted },
  hint: { fontSize: 11, color: colors.muted, lineHeight: 16, marginTop: -4 },
  preview: {
    marginTop: 4,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.35)',
    backgroundColor: 'rgba(16, 185, 129, 0.08)',
    padding: 16,
    gap: 8,
  },
  previewEyebrow: {
    fontSize: 11,
    fontWeight: '700',
    color: '#047857',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  previewText: { fontSize: 14, lineHeight: 22, color: '#064e3b' },
  previewStrong: { fontWeight: '700' },
  previewAmount: {
    fontSize: 28,
    fontWeight: '700',
    color: '#064e3b',
    marginTop: 4,
  },
  previewFoot: { fontSize: 12, color: '#047857', marginTop: 8, lineHeight: 18 },
  primaryBtn: {
    marginTop: 8,
    backgroundColor: colors.accent,
    borderRadius: 10,
    paddingVertical: 13,
    paddingHorizontal: 18,
    alignItems: 'center',
    alignSelf: 'flex-start',
    minWidth: 140,
  },
  primaryBtnText: { color: colors.white, fontSize: 14, fontWeight: '600' },
  btnDisabled: { opacity: 0.55 },
});
