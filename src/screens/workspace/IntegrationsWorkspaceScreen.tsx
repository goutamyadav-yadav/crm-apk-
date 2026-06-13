import { useCallback, useEffect, useMemo, useState } from 'react';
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
import { CopyableValueRow } from '../../components/integrations/CopyableValueRow';
import { LeadSourceCard } from '../../components/integrations/LeadSourceCard';
import { FilterSelect } from '../../components/ui/FilterSelect';
import { PasswordField } from '../../components/ui/PasswordField';
import { TextField } from '../../components/ui/TextField';
import { WorkspaceShell } from '../../components/workspace/WorkspaceShell';
import { useAuth } from '../../context/AuthContext';
import {
  LEAD_SOURCE_PROVIDERS,
  type LeadSource,
  type LeadSourceCreated,
  type LeadSourceProvider,
  type MetaEnsureResponse,
  type MetaWebhookSetup,
} from '../../lib/lead-sources-types';
import { apiJson, ApiError } from '../../services/api';
import { colors } from '../../theme/colors';

export function IntegrationsWorkspaceScreen() {
  const { effectiveNav } = useAuth();
  const canAccess = effectiveNav.includes('integrations');

  const [sources, setSources] = useState<LeadSource[]>([]);
  const [metaSetup, setMetaSetup] = useState<MetaWebhookSetup | null>(null);
  const [metaEnsure, setMetaEnsure] = useState<MetaEnsureResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  const [revealedSecret, setRevealedSecret] = useState<string | null>(null);

  const [form, setForm] = useState({
    name: '',
    provider: 'META_ADS' as LeadSourceProvider,
    sourceLabel: '',
    metaVerifyToken: 'intefai_verify',
    metaAppSecret: '',
    pageAccessToken: '',
  });

  const [metaTokens, setMetaTokens] = useState({
    pageAccessToken: '',
    metaAppSecret: '',
  });

  const load = useCallback(async () => {
    setErr(null);
    try {
      const [rows, setup, ensured] = await Promise.all([
        apiJson<LeadSource[]>('/lead-sources'),
        apiJson<MetaWebhookSetup>('/webhook/meta/setup'),
        apiJson<MetaEnsureResponse>('/lead-sources/meta/ensure', {
          method: 'POST',
        }),
      ]);
      setSources(rows);
      setMetaSetup(setup);
      setMetaEnsure(ensured);
      const metaSource =
        rows.find((s) => s.provider === 'META_ADS') ?? ensured.source;
      setMetaTokens({
        pageAccessToken: String(metaSource.config?.pageAccessToken ?? ''),
        metaAppSecret: String(metaSource.config?.metaAppSecret ?? ''),
      });
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : 'Failed to load lead sources');
    }
  }, []);

  useEffect(() => {
    if (!canAccess) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    void load().finally(() => {
      if (!cancelled) setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [canAccess, load]);

  useEffect(() => {
    if (!ok) return;
    const t = setTimeout(() => setOk(null), 4000);
    return () => clearTimeout(t);
  }, [ok]);

  const providerOptions = LEAD_SOURCE_PROVIDERS.map((p) => ({
    value: p.value,
    label: p.label,
  }));

  const selectedProvider = useMemo(
    () => LEAD_SOURCE_PROVIDERS.find((p) => p.value === form.provider),
    [form.provider],
  );

  const metaReady =
    Boolean(metaEnsure?.ready) || Boolean(metaSetup?.hasPageAccessToken);

  async function onRefresh() {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }

  function flashCopied(label: string) {
    setOk(`${label} copied.`);
  }

  async function createSource() {
    setBusy(true);
    setErr(null);
    setOk(null);
    try {
      const config: Record<string, string> = {};
      if (form.metaVerifyToken.trim()) {
        config.metaVerifyToken = form.metaVerifyToken.trim();
      }
      if (form.metaAppSecret.trim()) {
        config.metaAppSecret = form.metaAppSecret.trim();
      }
      if (form.pageAccessToken.trim()) {
        config.pageAccessToken = form.pageAccessToken.trim();
      }
      const created = await apiJson<LeadSourceCreated>('/lead-sources', {
        method: 'POST',
        body: JSON.stringify({
          name: form.name.trim(),
          provider: form.provider,
          sourceLabel: form.sourceLabel.trim() || undefined,
          config,
        }),
      });
      setRevealedSecret(created.signingSecret);
      setForm({
        name: '',
        provider: form.provider,
        sourceLabel: '',
        metaVerifyToken: '',
        metaAppSecret: '',
        pageAccessToken: '',
      });
      setOk('Lead source created. Copy the signing secret now — shown only once.');
      await load();
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : 'Failed to create lead source');
    } finally {
      setBusy(false);
    }
  }

  async function saveMetaTokens() {
    const metaSource =
      sources.find((s) => s.provider === 'META_ADS') ?? metaEnsure?.source;
    if (!metaSource) {
      setErr('Meta lead source not found. Reload the page.');
      return;
    }
    setBusy(true);
    setErr(null);
    setOk(null);
    try {
      await apiJson(`/lead-sources/${metaSource.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          config: {
            ...metaSource.config,
            pageAccessToken: metaTokens.pageAccessToken.trim() || undefined,
            metaAppSecret: metaTokens.metaAppSecret.trim() || undefined,
            metaVerifyToken:
              metaSetup?.verifyToken ??
              String(metaSource.config?.metaVerifyToken ?? 'intefai_verify'),
          },
        }),
      });
      setOk('Meta tokens saved. Lead forms will fetch name and phone via leadgen_id.');
      await load();
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : 'Failed to save Meta tokens');
    } finally {
      setBusy(false);
    }
  }

  async function toggleActive(source: LeadSource) {
    setBusy(true);
    setErr(null);
    try {
      await apiJson(`/lead-sources/${source.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ active: !source.active }),
      });
      await load();
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : 'Failed to update lead source');
    } finally {
      setBusy(false);
    }
  }

  async function rotateSecret(source: LeadSource) {
    setBusy(true);
    setErr(null);
    setOk(null);
    try {
      const rotated = await apiJson<LeadSourceCreated>(
        `/lead-sources/${source.id}/rotate-signing-secret`,
        { method: 'POST' },
      );
      setRevealedSecret(rotated.signingSecret);
      setOk('Signing secret rotated. Update your automation tools.');
      await load();
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : 'Failed to rotate signing secret');
    } finally {
      setBusy(false);
    }
  }

  async function removeSource(source: LeadSource) {
    setBusy(true);
    setErr(null);
    try {
      await apiJson(`/lead-sources/${source.id}`, { method: 'DELETE' });
      await load();
      setOk(`Removed "${source.name}".`);
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : 'Failed to delete lead source');
    } finally {
      setBusy(false);
    }
  }

  if (!canAccess) {
    return (
      <WorkspaceShell screen="Integrations">
        <View style={styles.denied}>
          <Text style={styles.pageTitle}>Lead sources</Text>
          <Text style={styles.deniedText}>
            Only company admins can manage automatic lead sources.
          </Text>
        </View>
      </WorkspaceShell>
    );
  }

  if (loading && !metaSetup && sources.length === 0) {
    return (
      <WorkspaceShell screen="Integrations">
        <View style={styles.boot}>
          <Text style={styles.kicker}>INTEGRATIONS</Text>
          <Text style={styles.pageTitle}>Lead sources</Text>
          <ActivityIndicator color={colors.accent} style={styles.loader} />
        </View>
      </WorkspaceShell>
    );
  }

  return (
    <WorkspaceShell screen="Integrations">
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => void onRefresh()} />
        }
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.kicker}>INTEGRATIONS</Text>
        <Text style={styles.pageTitle}>Lead sources</Text>
        <Text style={styles.pageSub}>
          Connect Meta Ads, Google Ads, website forms, and other channels so new
          leads land in IntefAI CRM automatically. Each source gets its own secure
          webhook URL and signing secret.
        </Text>
        <Text style={styles.pageSub}>
          Paste URLs into Meta, Google Ads, Zapier, or your website. Use Verify
          link to confirm the endpoint is reachable.
        </Text>

        {err ? <Text style={styles.err}>{err}</Text> : null}
        {ok ? <Text style={styles.ok}>{ok}</Text> : null}

        {metaSetup ? (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Meta Lead Ads — boss ko ye do</Text>
            <Text style={styles.cardSub}>{metaSetup.note}</Text>
            <CopyableValueRow
              label="Callback URL"
              value={metaSetup.callbackUrl}
              onCopied={() => flashCopied('Callback URL')}
            />
            <CopyableValueRow
              label="Verify token"
              value={metaSetup.verifyToken ?? 'intefai_verify'}
              onCopied={() => flashCopied('Verify token')}
            />
            {metaSetup.metaDeveloperSteps.map((step, i) => (
              <Text key={step} style={styles.step}>
                {i + 1}. {step}
              </Text>
            ))}
            <TextField
              label="Page access token (leadgen_id → naam, phone)"
              value={metaTokens.pageAccessToken}
              onChangeText={(v) =>
                setMetaTokens((p) => ({ ...p, pageAccessToken: v }))
              }
              placeholder="Meta Graph API — Page token"
              autoCapitalize="none"
            />
            <PasswordField
              label="App secret (optional — signature verify)"
              value={metaTokens.metaAppSecret}
              onChangeText={(v) =>
                setMetaTokens((p) => ({ ...p, metaAppSecret: v }))
              }
              placeholder="Meta App Secret"
            />
            <View style={styles.metaSaveRow}>
              <Pressable
                style={[
                  styles.primaryBtn,
                  (busy || !metaTokens.pageAccessToken.trim()) && styles.disabled,
                ]}
                onPress={() => void saveMetaTokens()}
                disabled={busy || !metaTokens.pageAccessToken.trim()}
              >
                <Text style={styles.primaryBtnText}>Save Meta tokens</Text>
              </Pressable>
              <Text
                style={[styles.metaStatus, metaReady && styles.metaStatusReady]}
              >
                {metaReady
                  ? 'Ready for live leads'
                  : 'Page token required for lead details'}
              </Text>
            </View>
          </View>
        ) : null}

        {revealedSecret ? (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Signing secret</Text>
            <Text style={styles.cardSub}>
              Send as Authorization: Bearer on generic webhook requests. Copy now
              — shown only once.
            </Text>
            <Text style={styles.secret} selectable>
              {revealedSecret}
            </Text>
            <Pressable
              style={styles.outlineBtn}
              onPress={() => {
                Clipboard.setString(revealedSecret);
                flashCopied('Signing secret');
              }}
            >
              <Text style={styles.outlineBtnText}>Copy secret</Text>
            </Pressable>
          </View>
        ) : null}

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Add a source</Text>
          <TextField
            label="Source name"
            value={form.name}
            onChangeText={(v) => setForm((f) => ({ ...f, name: v }))}
            placeholder="Meta apartment campaign"
          />
          <FilterSelect
            label="Channel"
            value={form.provider}
            options={providerOptions}
            allLabel="Select channel"
            onChange={(v) => {
              if (v) setForm((f) => ({ ...f, provider: v as LeadSourceProvider }));
            }}
            fullWidth
          />
          <TextField
            label="CRM source label"
            value={form.sourceLabel}
            onChangeText={(v) => setForm((f) => ({ ...f, sourceLabel: v }))}
            placeholder="Meta Ads"
          />
          {selectedProvider ? (
            <Text style={styles.hint}>{selectedProvider.hint}</Text>
          ) : null}
          {form.provider === 'META_ADS' ? (
            <>
              <TextField
                label="Meta verify token"
                value={form.metaVerifyToken}
                onChangeText={(v) =>
                  setForm((f) => ({ ...f, metaVerifyToken: v }))
                }
              />
              <PasswordField
                label="Meta app secret"
                value={form.metaAppSecret}
                onChangeText={(v) => setForm((f) => ({ ...f, metaAppSecret: v }))}
                placeholder="Optional"
              />
              <TextField
                label="Page access token"
                value={form.pageAccessToken}
                onChangeText={(v) =>
                  setForm((f) => ({ ...f, pageAccessToken: v }))
                }
                autoCapitalize="none"
              />
            </>
          ) : null}
          <Pressable
            style={[styles.primaryBtn, (busy || !form.name.trim()) && styles.disabled]}
            onPress={() => void createSource()}
            disabled={busy || !form.name.trim()}
          >
            <Text style={styles.primaryBtnText}>Create lead source</Text>
          </Pressable>
        </View>

        <Text style={styles.sectionTitle}>Connected sources</Text>
        {loading ? (
          <Text style={styles.hint}>Loading lead sources…</Text>
        ) : sources.length === 0 ? (
          <Text style={styles.hint}>
            No automatic sources yet. Create one to get webhook URLs.
          </Text>
        ) : (
          sources.map((source) => (
            <LeadSourceCard
              key={source.id}
              source={source}
              busy={busy}
              onToggleActive={() => void toggleActive(source)}
              onRotateSecret={() => void rotateSecret(source)}
              onRemove={() => void removeSource(source)}
              onCopied={() => flashCopied('URL')}
            />
          ))
        )}
      </ScrollView>
    </WorkspaceShell>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingHorizontal: 16, paddingBottom: 28 },
  boot: { paddingHorizontal: 16, paddingTop: 8 },
  denied: { paddingHorizontal: 16, paddingTop: 8 },
  kicker: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.2,
    color: colors.accent,
  },
  pageTitle: { marginTop: 4, fontSize: 22, fontWeight: '700', color: colors.foreground },
  pageSub: { marginTop: 6, fontSize: 13, color: colors.muted, lineHeight: 18 },
  loader: { marginTop: 24 },
  deniedText: {
    marginTop: 12,
    fontSize: 13,
    color: colors.danger,
    padding: 12,
    borderRadius: 8,
    backgroundColor: 'rgba(196,92,92,0.08)',
  },
  err: {
    fontSize: 13,
    color: colors.danger,
    marginBottom: 8,
    padding: 10,
    borderRadius: 8,
    backgroundColor: 'rgba(196,92,92,0.08)',
  },
  ok: {
    fontSize: 13,
    color: '#047857',
    marginBottom: 8,
    padding: 10,
    borderRadius: 8,
    backgroundColor: '#ecfdf5',
  },
  card: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    backgroundColor: colors.card,
    padding: 14,
    marginBottom: 12,
    gap: 10,
  },
  cardTitle: { fontSize: 15, fontWeight: '700', color: colors.foreground },
  cardSub: { fontSize: 12, color: colors.muted, lineHeight: 18 },
  step: { fontSize: 12, color: colors.muted, lineHeight: 18 },
  metaSaveRow: { gap: 8 },
  metaStatus: { fontSize: 11, fontWeight: '600', color: colors.muted },
  metaStatusReady: { color: colors.accent },
  secret: {
    fontSize: 11,
    color: colors.foreground,
    fontFamily: 'monospace',
    lineHeight: 16,
  },
  hint: { fontSize: 12, color: colors.muted, lineHeight: 18 },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.foreground,
    marginBottom: 8,
  },
  primaryBtn: {
    backgroundColor: colors.accent,
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
  },
  primaryBtnText: { color: colors.white, fontSize: 14, fontWeight: '700' },
  outlineBtn: {
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderColor: colors.cardBorder,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  outlineBtnText: { fontSize: 13, fontWeight: '600', color: colors.foreground },
  disabled: { opacity: 0.6 },
});
