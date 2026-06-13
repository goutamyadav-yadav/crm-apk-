import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { PlanCard } from '../../components/platform/PlanCard';
import { PlatformShell } from '../../components/platform/PlatformShell';
import { TextField } from '../../components/ui/TextField';
import { useAuth } from '../../context/AuthContext';
import {
  blankForm,
  buildPlanPayload,
  FEATURE_KEYS,
  fromPlan,
  rupees,
  SUGGESTED_TEMPLATES,
  type PlanForm,
} from '../../lib/platform-plans-form';
import type { PlatformPlan } from '../../lib/platform-types';
import type { PlatformStackParamList } from '../../navigation/platform-types';
import { apiJson, ApiError } from '../../services/api';
import { colors } from '../../theme/colors';

type Props = NativeStackScreenProps<PlatformStackParamList, 'Plans'>;

function CheckRow({
  label,
  checked,
  onChange,
  disabled,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <Pressable
      style={[styles.checkRow, disabled && styles.checkDisabled]}
      onPress={() => !disabled && onChange(!checked)}
      disabled={disabled}
    >
      <View style={[styles.checkBox, checked && styles.checkBoxOn]}>
        {checked ? <Text style={styles.checkMark}>✓</Text> : null}
      </View>
      <Text style={styles.checkLabel}>{label}</Text>
    </Pressable>
  );
}

export function PlatformPlansScreen({ navigation }: Props) {
  const { logout } = useAuth();
  const scrollRef = useRef<ScrollView>(null);
  const formAnchorY = useRef(0);

  const [plans, setPlans] = useState<PlatformPlan[]>([]);
  const [err, setErr] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<PlanForm>(blankForm());

  const isEditing = editingId !== null;
  const usedSlugs = useMemo(
    () => new Set(plans.map((p) => p.slug.toLowerCase())),
    [plans],
  );

  const load = useCallback(async () => {
    setErr(null);
    const list = await apiJson<PlatformPlan[]>(
      '/platform/plans?includeInactive=true&withUsage=true',
    );
    setPlans(list);
  }, []);

  useEffect(() => {
    setLoading(true);
    void load()
      .catch((e) =>
        setErr(e instanceof ApiError ? e.message : 'Failed to load plans'),
      )
      .finally(() => setLoading(false));
  }, [load]);

  async function onRefresh() {
    setRefreshing(true);
    try {
      await load();
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : 'Failed to refresh plans');
    } finally {
      setRefreshing(false);
    }
  }

  async function onSignOut() {
    await logout();
    navigation.getParent()?.reset({ index: 0, routes: [{ name: 'Login' }] });
  }

  function setField<K extends keyof PlanForm>(key: K, value: PlanForm[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function setFeature(key: string, value: boolean) {
    setForm((f) => ({ ...f, features: { ...f.features, [key]: value } }));
  }

  function applyTemplate(id: string) {
    const t = SUGGESTED_TEMPLATES.find((x) => x.id === id);
    if (!t) return;
    setEditingId(null);
    let suggested = { ...t.form, features: { ...t.form.features } };
    if (usedSlugs.has(suggested.slug)) {
      let i = 2;
      while (usedSlugs.has(`${t.form.slug}-${i}`)) i++;
      suggested = {
        ...suggested,
        slug: `${t.form.slug}-${i}`,
        name: `${t.form.name} ${i}`,
      };
    }
    setForm(suggested);
    setErr(null);
    setOk(null);
    scrollRef.current?.scrollTo({
      y: Math.max(0, formAnchorY.current - 8),
      animated: true,
    });
  }

  function startEdit(p: PlatformPlan) {
    setEditingId(p._id);
    setForm(fromPlan(p));
    setErr(null);
    setOk(null);
    scrollRef.current?.scrollTo({ y: 0, animated: true });
  }

  function cancelEdit() {
    setEditingId(null);
    setForm(blankForm());
    setErr(null);
    setOk(null);
  }

  async function submit() {
    if (!form.name.trim() || !form.slug.trim()) {
      setErr('Plan name and slug are required.');
      return;
    }
    setBusy(true);
    setErr(null);
    setOk(null);
    try {
      const payload = buildPlanPayload(form);
      if (isEditing) {
        await apiJson(`/platform/plans/${editingId}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        });
        setOk('Plan updated');
      } else {
        await apiJson('/platform/plans', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        setOk('Plan created');
      }
      cancelEdit();
      await load();
    } catch (e) {
      setErr(
        e instanceof ApiError
          ? e.message
          : isEditing
            ? 'Failed to update plan'
            : 'Failed to create plan',
      );
    } finally {
      setBusy(false);
    }
  }

  async function togglePlan(p: PlatformPlan, patch: Partial<PlanForm>) {
    setBusy(true);
    setErr(null);
    try {
      await apiJson(`/platform/plans/${p._id}`, {
        method: 'PATCH',
        body: JSON.stringify(patch),
      });
      await load();
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : 'Update failed');
    } finally {
      setBusy(false);
    }
  }

  async function softDeletePlan(p: PlatformPlan) {
    setBusy(true);
    setErr(null);
    setOk(null);
    try {
      await apiJson(`/platform/plans/${p._id}`, { method: 'DELETE' });
      setOk(`"${p.name}" removed from active plans.`);
      await load();
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : 'Failed to delete plan');
    } finally {
      setBusy(false);
    }
  }

  return (
    <PlatformShell
      active="plans"
      navigation={navigation}
      onSignOut={() => void onSignOut()}
    >
      <ScrollView
        ref={scrollRef}
        contentContainerStyle={styles.scroll}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => void onRefresh()} />
        }
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.title}>Pricing plans</Text>
        <Text style={styles.desc}>
          Create and manage subscription plans. Toggle landing visibility per plan
          for the public pricing section.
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

        {loading && plans.length === 0 ? (
          <ActivityIndicator color={colors.accent} style={styles.loader} />
        ) : null}

        {!isEditing ? (
          <View style={styles.panel}>
            <Text style={styles.panelTitle}>Quick start templates</Text>
            <View style={styles.templates}>
              {SUGGESTED_TEMPLATES.map((t) => (
                <Pressable
                  key={t.id}
                  style={styles.templateCard}
                  onPress={() => applyTemplate(t.id)}
                >
                  <Text style={styles.templateName}>{t.form.name}</Text>
                  <Text style={styles.templateDesc}>{t.description}</Text>
                  <Text style={styles.templatePrice}>
                    {rupees(t.form.pricePaise)}
                    <Text style={styles.templatePeriod}> / {t.form.durationDays}d</Text>
                  </Text>
                  <Text style={styles.templateMeta}>
                    {t.form.maxUsers === 0
                      ? 'Unlimited users'
                      : `Up to ${t.form.maxUsers} users`}
                  </Text>
                </Pressable>
              ))}
            </View>
            <Text style={styles.templateHint}>
              Click a template to pre-fill the form below, then adjust before saving.
            </Text>
          </View>
        ) : null}

        <View
          style={styles.panel}
          onLayout={(e) => {
            formAnchorY.current = e.nativeEvent.layout.y;
          }}
        >
          <View style={styles.panelHead}>
            <View style={styles.panelHeadText}>
              <Text style={styles.panelTitle}>
                {isEditing ? 'Edit plan' : 'Create plan'}
              </Text>
              <Text style={styles.panelDesc}>
                {isEditing
                  ? 'All fields are editable — slug is locked once created.'
                  : 'Pick a template above or fill in your own values.'}
              </Text>
            </View>
            {isEditing ? (
              <Pressable onPress={cancelEdit}>
                <Text style={styles.cancelLink}>Cancel edit</Text>
              </Pressable>
            ) : null}
          </View>

          <View style={styles.form}>
            <TextField
              label="Plan name"
              required
              value={form.name}
              onChangeText={(v) => setField('name', v)}
            />
            <TextField
              label={isEditing ? 'Slug (read-only)' : 'Slug'}
              required
              value={form.slug}
              editable={!isEditing}
              onChangeText={(v) =>
                setField('slug', v.toLowerCase().replace(/\s+/g, '-'))
              }
            />
            <TextField
              label="Tagline (optional)"
              value={form.tagline}
              onChangeText={(v) => setField('tagline', v)}
            />
            <TextField
              label="Price (₹)"
              value={String(form.pricePaise / 100)}
              onChangeText={(v) =>
                setField('pricePaise', Math.round(Number(v || 0) * 100))
              }
              keyboardType="numeric"
            />
            <TextField
              label="Duration (days)"
              value={String(form.durationDays)}
              onChangeText={(v) => setField('durationDays', Number(v || 1))}
              keyboardType="numeric"
            />
            <TextField
              label="Trial days (new companies)"
              value={String(form.trialDays)}
              onChangeText={(v) => setField('trialDays', Number(v || 0))}
              keyboardType="numeric"
            />
            <TextField
              label="Max users (0 = unlimited)"
              value={String(form.maxUsers)}
              onChangeText={(v) => setField('maxUsers', Number(v || 0))}
              keyboardType="numeric"
            />
            <Text style={styles.fieldHint}>Includes admin and all roles</Text>
            <TextField
              label="Max leads / period (0 = unlimited)"
              value={String(form.maxLeadsPerPeriod)}
              onChangeText={(v) => setField('maxLeadsPerPeriod', Number(v || 0))}
              keyboardType="numeric"
            />
            <TextField
              label="Sort order (smaller = first)"
              value={String(form.sortOrder)}
              onChangeText={(v) => setField('sortOrder', Number(v || 0))}
              keyboardType="numeric"
            />

            <View style={styles.checkGrid}>
              <CheckRow
                label="Active (visible in pickers)"
                checked={form.isActive}
                onChange={(v) => setField('isActive', v)}
              />
              <CheckRow
                label="Default plan for new companies"
                checked={form.isDefault}
                onChange={(v) => setField('isDefault', v)}
              />
              <CheckRow
                label="Show on marketing landing page"
                checked={form.showOnLandingPage}
                onChange={(v) => setField('showOnLandingPage', v)}
              />
              <CheckRow
                label='Featured ("Most popular") on landing'
                checked={form.featuredOnLanding}
                disabled={!form.showOnLandingPage}
                onChange={(v) => setField('featuredOnLanding', v)}
              />
            </View>

            <Text style={styles.fieldLabel}>Landing page bullets (one per line)</Text>
            <TextInput
              style={[
                styles.textarea,
                !form.showOnLandingPage && styles.textareaDisabled,
              ]}
              value={form.landingHighlightsText}
              editable={form.showOnLandingPage}
              onChangeText={(v) => setField('landingHighlightsText', v)}
              placeholder={'Up to 10 users\nLead management and follow-ups'}
              placeholderTextColor="#9ca3af"
              multiline
              numberOfLines={4}
              textAlignVertical="top"
            />

            <Text style={styles.featuresTitle}>Features included</Text>
            <View style={styles.featuresGrid}>
              {FEATURE_KEYS.map((f) => (
                <CheckRow
                  key={f.key}
                  label={f.label}
                  checked={form.features[f.key] ?? true}
                  onChange={(v) => setFeature(f.key, v)}
                />
              ))}
            </View>

            <View style={styles.formActions}>
              <Pressable
                style={[styles.primaryBtn, busy && styles.btnDisabled]}
                disabled={busy}
                onPress={() => void submit()}
              >
                {busy ? (
                  <ActivityIndicator color={colors.white} />
                ) : (
                  <Text style={styles.primaryBtnText}>
                    {isEditing ? 'Save changes' : 'Create plan'}
                  </Text>
                )}
              </Pressable>
              {!isEditing ? (
                <Pressable
                  style={styles.secondaryBtn}
                  onPress={() => setForm(blankForm())}
                >
                  <Text style={styles.secondaryBtnText}>Reset</Text>
                </Pressable>
              ) : null}
            </View>
          </View>
        </View>

        <View style={styles.cards}>
          {plans.map((p) => (
            <PlanCard
              key={p._id}
              plan={p}
              busy={busy}
              onToggleLanding={(plan) =>
                void togglePlan(plan, {
                  showOnLandingPage: !(plan.showOnLandingPage !== false),
                })
              }
              onEdit={startEdit}
              onToggleActive={(plan) =>
                void togglePlan(plan, { isActive: !plan.isActive })
              }
              onMakeDefault={(plan) => void togglePlan(plan, { isDefault: true })}
              onDelete={(plan) => void softDeletePlan(plan)}
            />
          ))}
          {plans.length === 0 && !loading ? (
            <View style={styles.emptyPanel}>
              <Text style={styles.emptyText}>
                No plans yet — pick a template above to get started.
              </Text>
            </View>
          ) : null}
        </View>
      </ScrollView>
    </PlatformShell>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: 16, paddingBottom: 32 },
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
  loader: { marginTop: 32 },
  panel: {
    marginTop: 20,
    backgroundColor: colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    padding: 16,
  },
  panelHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
  },
  panelHeadText: { flex: 1 },
  panelTitle: { fontSize: 17, fontWeight: '600', color: colors.foreground },
  panelDesc: { marginTop: 6, fontSize: 13, lineHeight: 20, color: colors.muted },
  cancelLink: { fontSize: 13, fontWeight: '600', color: colors.accent },
  templates: { marginTop: 12, gap: 10 },
  templateCard: {
    borderWidth: 1,
    borderColor: colors.cardBorder,
    backgroundColor: colors.background,
    borderRadius: 12,
    padding: 14,
  },
  templateName: { fontSize: 16, fontWeight: '600', color: colors.foreground },
  templateDesc: { marginTop: 4, fontSize: 12, color: colors.muted, lineHeight: 18 },
  templatePrice: { marginTop: 8, fontSize: 18, fontWeight: '700', color: colors.foreground },
  templatePeriod: { fontSize: 12, fontWeight: '400', color: colors.muted },
  templateMeta: { marginTop: 4, fontSize: 12, color: colors.muted },
  templateHint: { marginTop: 12, fontSize: 12, color: colors.muted, lineHeight: 18 },
  form: { marginTop: 16, gap: 10 },
  fieldHint: { marginTop: -6, fontSize: 11, color: colors.muted },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '500',
    color: colors.muted,
    marginBottom: 6,
  },
  textarea: {
    borderWidth: 1,
    borderColor: colors.cardBorder,
    backgroundColor: colors.inputFill,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontSize: 14,
    color: colors.foreground,
    minHeight: 96,
  },
  textareaDisabled: { opacity: 0.55 },
  checkGrid: { gap: 10, marginTop: 4 },
  checkRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  checkDisabled: { opacity: 0.5 },
  checkBox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkBoxOn: {
    backgroundColor: colors.accent,
    borderColor: colors.accent,
  },
  checkMark: { color: colors.white, fontSize: 14, fontWeight: '700' },
  checkLabel: { flex: 1, fontSize: 14, color: colors.foreground },
  featuresTitle: {
    marginTop: 8,
    fontSize: 12,
    fontWeight: '500',
    color: colors.muted,
  },
  featuresGrid: { gap: 10, marginTop: 8 },
  formActions: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 8 },
  primaryBtn: {
    backgroundColor: colors.accent,
    borderRadius: 10,
    paddingVertical: 13,
    paddingHorizontal: 18,
    alignItems: 'center',
    minWidth: 140,
  },
  primaryBtnText: { color: colors.white, fontSize: 14, fontWeight: '600' },
  secondaryBtn: {
    borderWidth: 1,
    borderColor: colors.cardBorder,
    backgroundColor: colors.card,
    borderRadius: 10,
    paddingVertical: 12,
    paddingHorizontal: 18,
    alignItems: 'center',
  },
  secondaryBtnText: { fontSize: 14, fontWeight: '600', color: colors.foreground },
  btnDisabled: { opacity: 0.55 },
  cards: { marginTop: 20, gap: 12 },
  emptyPanel: {
    backgroundColor: colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    padding: 32,
    alignItems: 'center',
  },
  emptyText: { fontSize: 14, color: colors.muted, textAlign: 'center' },
});
