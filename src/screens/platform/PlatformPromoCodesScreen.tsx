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
import Clipboard from '@react-native-clipboard/clipboard';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { FilterSelect } from '../../components/ui/FilterSelect';
import { DateField } from '../../components/ui/DateField';
import { TextField } from '../../components/ui/TextField';
import { PlatformShell } from '../../components/platform/PlatformShell';
import { useAuth } from '../../context/AuthContext';
import {
  formatPromoDiscount,
  planOptionLabel,
  promoPlanNames,
  type PromoCodeRow,
  type PromoDiscountType,
} from '../../lib/platform-promo-codes';
import type { PlatformPlan } from '../../lib/platform-types';
import type { PlatformStackParamList } from '../../navigation/platform-types';
import { apiJson, ApiError } from '../../services/api';
import { colors } from '../../theme/colors';

type Props = NativeStackScreenProps<PlatformStackParamList, 'PromoCodes'>;

const DISCOUNT_TYPES: { value: PromoDiscountType; label: string }[] = [
  { value: 'PERCENT', label: 'Percent (%)' },
  { value: 'FIXED', label: 'Fixed amount (₹)' },
];

function PlanCheckRow({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <Pressable style={styles.planRow} onPress={() => onChange(!checked)}>
      <View style={[styles.checkBox, checked && styles.checkBoxOn]}>
        {checked ? <Text style={styles.checkMark}>✓</Text> : null}
      </View>
      <Text style={styles.planLabel}>{label}</Text>
    </Pressable>
  );
}

function PromoRow({
  row,
  copiedId,
  onCopy,
  onToggle,
}: {
  row: PromoCodeRow;
  copiedId: string | null;
  onCopy: (row: PromoCodeRow) => void;
  onToggle: (row: PromoCodeRow) => void;
}) {
  return (
    <View style={styles.row}>
      <View style={styles.rowHead}>
        <View style={styles.rowMain}>
          <Text style={styles.code}>{row.code}</Text>
          {row.label ? <Text style={styles.rowLabel}>{row.label}</Text> : null}
        </View>
        <Text
          style={[styles.status, row.isActive ? styles.statusActive : styles.statusInactive]}
        >
          {row.isActive ? 'Active' : 'Inactive'}
        </Text>
      </View>
      <View style={styles.rowGrid}>
        <View style={styles.rowCol}>
          <Text style={styles.colLabel}>Discount</Text>
          <Text style={styles.colValue}>{formatPromoDiscount(row)}</Text>
        </View>
        <View style={styles.rowCol}>
          <Text style={styles.colLabel}>Usage</Text>
          <Text style={styles.colValue}>
            {row.usedCount}
            {row.maxUses ? ` / ${row.maxUses}` : ''}
          </Text>
        </View>
      </View>
      <View style={styles.rowBlock}>
        <Text style={styles.colLabel}>Plans</Text>
        <Text style={styles.colMuted}>{promoPlanNames(row)}</Text>
      </View>
      <View style={styles.rowActions}>
        <Pressable onPress={() => onCopy(row)}>
          <Text style={styles.actionAccent}>
            {copiedId === row._id ? 'Copied!' : 'Copy'}
          </Text>
        </Pressable>
        <Pressable onPress={() => onToggle(row)}>
          <Text style={styles.actionMuted}>
            {row.isActive ? 'Deactivate' : 'Activate'}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

export function PlatformPromoCodesScreen({ navigation }: Props) {
  const { logout } = useAuth();
  const [items, setItems] = useState<PromoCodeRow[]>([]);
  const [plans, setPlans] = useState<PlatformPlan[]>([]);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [form, setForm] = useState({
    code: '',
    label: '',
    discountType: 'PERCENT' as PromoDiscountType,
    discountValue: 10,
    maxUses: '',
    validUntil: '',
    planIds: [] as string[],
  });

  const load = useCallback(async () => {
    const [list, planList] = await Promise.all([
      apiJson<{ items: PromoCodeRow[] }>('/platform/promo-codes'),
      apiJson<PlatformPlan[]>('/platform/plans'),
    ]);
    setItems(list.items ?? []);
    setPlans(planList ?? []);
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

  function togglePlan(planId: string) {
    setForm((f) => ({
      ...f,
      planIds: f.planIds.includes(planId)
        ? f.planIds.filter((id) => id !== planId)
        : [...f.planIds, planId],
    }));
  }

  async function create() {
    setBusy(true);
    setMsg(null);
    setErr(null);
    try {
      const body: Record<string, unknown> = {
        label: form.label.trim() || undefined,
        discountType: form.discountType,
        discountValue:
          form.discountType === 'FIXED'
            ? Math.round(Number(form.discountValue) * 100)
            : Number(form.discountValue),
        planIds: form.planIds.length ? form.planIds : undefined,
      };
      if (form.code.trim()) body.code = form.code.trim();
      if (form.maxUses.trim()) body.maxUses = Number(form.maxUses);
      if (form.validUntil.trim()) {
        body.validUntil = new Date(form.validUntil.trim()).toISOString();
      }

      const created = await apiJson<PromoCodeRow>('/platform/promo-codes', {
        method: 'POST',
        body: JSON.stringify(body),
      });
      setMsg(`Created promo code ${created.code}. Copy and share it with customers.`);
      setForm({
        code: '',
        label: '',
        discountType: 'PERCENT',
        discountValue: 10,
        maxUses: '',
        validUntil: '',
        planIds: [],
      });
      await load();
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : 'Create failed');
    } finally {
      setBusy(false);
    }
  }

  async function toggleActive(row: PromoCodeRow) {
    setErr(null);
    try {
      await apiJson(`/platform/promo-codes/${row._id}`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive: !row.isActive }),
      });
      await load();
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : 'Update failed');
    }
  }

  function handleCopy(row: PromoCodeRow) {
    try {
      Clipboard.setString(row.code);
      setCopiedId(row._id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      setErr('Could not copy to clipboard.');
    }
  }

  if (loading) {
    return (
      <PlatformShell
        active="promo"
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
      active="promo"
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
        <Text style={styles.title}>Promo codes</Text>
        <Text style={styles.desc}>
          Create discount codes to share manually. Customers enter them at checkout
          when buying or renewing a plan.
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
          <Text style={styles.panelTitle}>Create promo code</Text>

          <View style={styles.form}>
            <TextField
              label="Code (optional — auto-generated if empty)"
              value={form.code}
              onChangeText={(v) =>
                setForm((f) => ({
                  ...f,
                  code: v.toUpperCase().replace(/\s/g, ''),
                }))
              }
              placeholder="e.g. LAUNCH50"
              autoCapitalize="characters"
              maxLength={24}
            />
            <TextField
              label="Internal label (optional)"
              value={form.label}
              onChangeText={(v) => setForm((f) => ({ ...f, label: v }))}
              placeholder="e.g. Partner ABC — March offer"
            />

            <FilterSelect
              label="Discount type"
              value={form.discountType}
              allLabel="Select type"
              options={[...DISCOUNT_TYPES]}
              fullWidth
              onChange={(v) => {
                if (v) setForm((f) => ({ ...f, discountType: v }));
              }}
            />
            <TextField
              label={
                form.discountType === 'PERCENT' ? 'Discount (%)' : 'Discount (₹)'
              }
              value={String(form.discountValue)}
              onChangeText={(v) =>
                setForm((f) => ({
                  ...f,
                  discountValue: Number(v) || 0,
                }))
              }
              keyboardType="numeric"
            />

            <TextField
              label="Max uses (optional)"
              value={form.maxUses}
              onChangeText={(v) => setForm((f) => ({ ...f, maxUses: v }))}
              placeholder="Unlimited"
              keyboardType="numeric"
            />
            <DateField
              label="Valid until (optional)"
              value={form.validUntil}
              onChange={(v) => setForm((f) => ({ ...f, validUntil: v }))}
              placeholder="mm/dd/yyyy"
            />

            <Text style={styles.fieldLabel}>Limit to plans (optional)</Text>
            <ScrollView
              style={styles.planList}
              nestedScrollEnabled
              keyboardShouldPersistTaps="handled"
            >
              {plans.map((p) => (
                <PlanCheckRow
                  key={p._id}
                  label={planOptionLabel(p)}
                  checked={form.planIds.includes(p._id)}
                  onChange={() => togglePlan(p._id)}
                />
              ))}
            </ScrollView>
            <Text style={styles.hint}>
              Tap to select multiple. Leave empty for all plans.
            </Text>

            <Pressable
              style={[styles.primaryBtn, busy && styles.btnDisabled]}
              disabled={busy}
              onPress={() => void create()}
            >
              {busy ? (
                <ActivityIndicator color={colors.white} />
              ) : (
                <Text style={styles.primaryBtnText}>Create promo code</Text>
              )}
            </Pressable>
          </View>
        </View>

        <View style={styles.panel}>
          <Text style={styles.panelTitle}>Active & past codes</Text>
          {items.length === 0 ? (
            <Text style={styles.empty}>No promo codes yet.</Text>
          ) : (
            items.map((row) => (
              <PromoRow
                key={row._id}
                row={row}
                copiedId={copiedId}
                onCopy={handleCopy}
                onToggle={(r) => void toggleActive(r)}
              />
            ))
          )}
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
  },
  panelTitle: { fontSize: 17, fontWeight: '600', color: colors.foreground },
  form: { marginTop: 16, gap: 10 },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '500',
    color: colors.muted,
    marginBottom: 4,
  },
  hint: { fontSize: 11, color: colors.muted, lineHeight: 16, marginTop: -4 },
  planList: {
    borderWidth: 1,
    borderColor: colors.cardBorder,
    borderRadius: 10,
    backgroundColor: colors.background,
    maxHeight: 160,
    overflow: 'hidden',
  },
  planRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.cardBorder,
  },
  planLabel: { flex: 1, fontSize: 13, color: colors.foreground },
  checkBox: {
    width: 20,
    height: 20,
    borderRadius: 5,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkBoxOn: { backgroundColor: colors.accent, borderColor: colors.accent },
  checkMark: { color: colors.white, fontSize: 12, fontWeight: '700' },
  primaryBtn: {
    marginTop: 8,
    backgroundColor: colors.accent,
    borderRadius: 10,
    paddingVertical: 13,
    paddingHorizontal: 18,
    alignItems: 'center',
    alignSelf: 'flex-start',
    minWidth: 160,
  },
  primaryBtnText: { color: colors.white, fontSize: 14, fontWeight: '600' },
  btnDisabled: { opacity: 0.55 },
  empty: { marginTop: 16, fontSize: 14, color: colors.muted },
  row: {
    marginTop: 14,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: colors.cardBorder,
    gap: 10,
  },
  rowHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
  },
  rowMain: { flex: 1 },
  code: {
    fontSize: 16,
    fontWeight: '700',
    fontFamily: 'monospace',
    letterSpacing: 0.5,
    color: colors.foreground,
  },
  rowLabel: { marginTop: 4, fontSize: 12, color: colors.muted },
  status: { fontSize: 13, fontWeight: '600' },
  statusActive: { color: '#047857' },
  statusInactive: { color: colors.muted },
  rowGrid: { flexDirection: 'row', gap: 12 },
  rowCol: { flex: 1 },
  rowBlock: {},
  colLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: colors.muted,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
    marginBottom: 4,
  },
  colValue: { fontSize: 13, color: colors.foreground },
  colMuted: { fontSize: 13, color: colors.muted, lineHeight: 18 },
  rowActions: { flexDirection: 'row', gap: 16 },
  actionAccent: { fontSize: 13, fontWeight: '600', color: colors.accent },
  actionMuted: { fontSize: 13, fontWeight: '600', color: colors.muted },
});
