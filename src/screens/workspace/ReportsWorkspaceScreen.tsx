import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { FilterSelect } from '../../components/ui/FilterSelect';
import { DateField } from '../../components/ui/DateField';
import { TextField } from '../../components/ui/TextField';
import { WorkspaceShell } from '../../components/workspace/WorkspaceShell';
import { useAuth } from '../../context/AuthContext';
import { CALL_DIRECTIONS } from '../../lib/call-log-types';
import {
  DATE_PRESETS,
  resolveDateRange,
  toDateInput,
  type DatePreset,
} from '../../lib/leads-date';
import { LEAD_STATUSES, type AssignableUser, type LeadStatus } from '../../lib/leads-types';
import { apiDownloadCsv, apiJson, ApiError } from '../../services/api';
import { colors } from '../../theme/colors';

function buildQuery(params: Record<string, string | undefined>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value) search.set(key, value);
  }
  const query = search.toString();
  return query ? `?${query}` : '';
}

export function ReportsWorkspaceScreen() {
  const { user, isCompanyAdmin } = useAuth();

  const canPickMember =
    user?.role === 'SUPER_ADMIN' ||
    user?.role === 'ADMIN' ||
    user?.role === 'TEAM_LEADER';

  const [assignable, setAssignable] = useState<AssignableUser[]>([]);
  const [datePreset, setDatePreset] = useState<DatePreset>('month');
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');
  const [memberId, setMemberId] = useState('');
  const [leadStatus, setLeadStatus] = useState<LeadStatus | ''>('');
  const [leadSource, setLeadSource] = useState('');
  const [callDirection, setCallDirection] = useState('');

  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [downloading, setDownloading] = useState<'leads' | 'calls' | null>(null);

  useEffect(() => {
    if (!canPickMember) return;
    let cancelled = false;
    void apiJson<AssignableUser[]>('/users/assignable')
      .then((rows) => {
        if (!cancelled) setAssignable(rows);
      })
      .catch(() => {
        if (!cancelled) setAssignable([]);
      });
    return () => {
      cancelled = true;
    };
  }, [canPickMember]);

  useEffect(() => {
    if (!msg) return;
    const t = setTimeout(() => setMsg(null), 4000);
    return () => clearTimeout(t);
  }, [msg]);

  const dateRange = useMemo(
    () => resolveDateRange(datePreset, customFrom, customTo),
    [datePreset, customFrom, customTo],
  );

  const sharedFilters = useMemo(() => {
    const params: Record<string, string | undefined> = {};
    if (dateRange.from) params.dateFrom = dateRange.from.toISOString();
    if (dateRange.to) params.dateTo = dateRange.to.toISOString();
    return params;
  }, [dateRange]);

  const leadFilters = useMemo(
    () => ({
      ...sharedFilters,
      assignedTo: canPickMember ? memberId || undefined : undefined,
      status: leadStatus || undefined,
      source: leadSource.trim() || undefined,
    }),
    [sharedFilters, canPickMember, memberId, leadStatus, leadSource],
  );

  const callFilters = useMemo(
    () => ({
      ...sharedFilters,
      userId: canPickMember ? memberId || undefined : undefined,
      direction: callDirection || undefined,
    }),
    [sharedFilters, canPickMember, memberId, callDirection],
  );

  const memberOptions = assignable.map((m) => ({
    value: m._id,
    label: `${m.fullName} · ${m.role.replace(/_/g, ' ')}`,
  }));

  const statusOptions = LEAD_STATUSES.map((s) => ({
    value: s,
    label: s.replace(/_/g, ' '),
  }));

  const directionOptions = CALL_DIRECTIONS.filter((d) => d.value !== '').map(
    (d) => ({ value: d.value, label: d.label }),
  );

  async function shareCsv(path: string, filename: string, kind: 'leads' | 'calls') {
    setMsg(null);
    setErr(null);
    setDownloading(kind);
    try {
      const csv = await apiDownloadCsv(path);
      await Share.share({
        message: csv,
        title: filename,
      });
      setMsg(`Shared ${filename} — save from your share sheet.`);
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : 'Download failed');
    } finally {
      setDownloading(null);
    }
  }

  return (
    <WorkspaceShell screen="Reports">
      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.pageTitle}>Reports</Text>
        <Text style={styles.pageSub}>
          Choose the date range and team filters, then export leads or call
          activity as CSV.
        </Text>

        {err ? <Text style={styles.err}>{err}</Text> : null}
        {msg ? <Text style={styles.ok}>{msg}</Text> : null}

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Shared filters</Text>
          <Text style={styles.cardSub}>These apply to both exports below.</Text>

          <FilterSelect
            label="Date range"
            value={datePreset}
            options={DATE_PRESETS}
            allLabel="This month"
            onChange={(v) => {
              const preset = (v || 'month') as DatePreset;
              setDatePreset(preset);
              if (preset === 'custom') {
                const today = toDateInput(new Date());
                setCustomFrom((p) => p || today);
                setCustomTo((p) => p || today);
              } else {
                setCustomFrom('');
                setCustomTo('');
              }
            }}
            fullWidth
          />

          {datePreset === 'custom' ? (
            <>
              <DateField
                label="From"
                value={customFrom}
                onChange={setCustomFrom}
              />
              <DateField
                label="To"
                value={customTo}
                onChange={setCustomTo}
              />
            </>
          ) : null}

          {canPickMember ? (
            <FilterSelect
              label="Team member"
              value={memberId}
              options={memberOptions}
              allLabel="Everyone in your scope"
              onChange={setMemberId}
              fullWidth
            />
          ) : (
            <Text style={styles.hint}>
              Your export includes only records visible to your role.
            </Text>
          )}

          {isCompanyAdmin ? (
            <Text style={styles.hint}>
              Leave team member blank to export the full company view.
            </Text>
          ) : null}
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Leads export</Text>
          <Text style={styles.cardSub}>
            Leads created in the selected date range, with optional status and
            source filters.
          </Text>

          <FilterSelect
            label="Status"
            value={leadStatus}
            options={statusOptions}
            allLabel="All statuses"
            onChange={(v) => setLeadStatus((v || '') as LeadStatus | '')}
            fullWidth
          />
          <TextField
            label="Source"
            value={leadSource}
            onChangeText={setLeadSource}
            placeholder="Website, referral, campaign…"
          />

          <Pressable
            style={[styles.downloadBtn, downloading === 'leads' && styles.disabled]}
            onPress={() =>
              void shareCsv(
                `/reports/export/leads.csv${buildQuery(leadFilters)}`,
                'leads.csv',
                'leads',
              )
            }
            disabled={downloading !== null}
          >
            {downloading === 'leads' ? (
              <ActivityIndicator color={colors.white} />
            ) : (
              <Text style={styles.downloadText}>Download leads CSV</Text>
            )}
          </Pressable>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Call activity</Text>
          <Text style={styles.cardSub}>
            Calls started in the selected date range, with optional direction
            filter.
          </Text>

          <FilterSelect
            label="Direction"
            value={callDirection}
            options={directionOptions}
            allLabel="All directions"
            onChange={setCallDirection}
            fullWidth
          />

          <Pressable
            style={[styles.downloadBtn, downloading === 'calls' && styles.disabled]}
            onPress={() =>
              void shareCsv(
                `/reports/export/calls.csv${buildQuery(callFilters)}`,
                'calls.csv',
                'calls',
              )
            }
            disabled={downloading !== null}
          >
            {downloading === 'calls' ? (
              <ActivityIndicator color={colors.white} />
            ) : (
              <Text style={styles.downloadText}>Download calls CSV</Text>
            )}
          </Pressable>
        </View>
      </ScrollView>
    </WorkspaceShell>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingHorizontal: 16, paddingBottom: 28 },
  pageTitle: { fontSize: 22, fontWeight: '700', color: colors.foreground },
  pageSub: { marginTop: 4, marginBottom: 14, fontSize: 13, color: colors.muted },
  err: {
    fontSize: 13,
    color: colors.danger,
    marginBottom: 10,
    padding: 10,
    borderRadius: 8,
    backgroundColor: 'rgba(196,92,92,0.08)',
  },
  ok: {
    fontSize: 13,
    color: colors.muted,
    marginBottom: 10,
    padding: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    backgroundColor: colors.card,
  },
  card: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    backgroundColor: colors.card,
    padding: 16,
    marginBottom: 12,
    gap: 10,
  },
  cardTitle: { fontSize: 15, fontWeight: '700', color: colors.foreground },
  cardSub: { fontSize: 11, color: colors.muted, marginBottom: 4 },
  hint: { fontSize: 11, color: colors.muted, lineHeight: 16 },
  downloadBtn: {
    marginTop: 6,
    backgroundColor: colors.accent,
    borderRadius: 10,
    paddingVertical: 13,
    alignItems: 'center',
  },
  downloadText: { color: colors.white, fontSize: 14, fontWeight: '700' },
  disabled: { opacity: 0.6 },
});
