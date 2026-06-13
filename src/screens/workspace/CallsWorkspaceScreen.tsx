import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  AppState,
  Linking,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  ConvertToLeadModal,
  DeleteCallLogModal,
  type ConvertToLeadForm,
} from '../../components/calls/CallLogAuxModals';
import { CallLogCard } from '../../components/calls/CallLogCard';
import {
  CallLogFormModal,
  type CallLogFormState,
} from '../../components/calls/CallLogFormModal';
import { CallLogModal } from '../../components/leads/LeadAuxModals';
import { ListPagination } from '../../components/platform/ListPagination';
import { FilterSelect } from '../../components/ui/FilterSelect';
import { DateField } from '../../components/ui/DateField';
import { TextField } from '../../components/ui/TextField';
import { WorkspaceShell } from '../../components/workspace/WorkspaceShell';
import { useAuth } from '../../context/AuthContext';
import {
  CALL_DIRECTIONS,
  CALL_LOG_PAGE_LIMIT,
  CALL_SCOPE_OPTIONS,
  type CallDirection,
  type CallLog,
  type CallLogsListResponse,
} from '../../lib/call-log-types';
import {
  DATE_PRESETS,
  buildLeadsDateParams,
  toDateInput,
  type DatePreset,
} from '../../lib/leads-date';
import { DEFAULT_PHONE_COUNTRY } from '../../lib/phone-countries';
import { formatCallDuration, phoneForTel } from '../../lib/format-duration';
import {
  normalizePhoneForStorage,
  phoneFromStored,
  validateCallLogFormFields,
} from '../../lib/form-validation';
import { apiJson, ApiError } from '../../services/api';
import { colors } from '../../theme/colors';

const EMPTY_CONVERT: ConvertToLeadForm = {
  name: '',
  email: '',
  companyName: '',
  source: 'Call Log',
  remarks: '',
};

type CallPromptTarget = {
  phone: string;
  contactName?: string;
  leadId?: string;
  startedAt: number;
};

function emptyForm(): CallLogFormState {
  return {
    contactName: '',
    phone: { countryDial: DEFAULT_PHONE_COUNTRY.dial, nationalNumber: '' },
    direction: 'OUTGOING',
    durationSeconds: '0',
    outcome: '',
    notes: '',
  };
}

export function CallsWorkspaceScreen() {
  const { user } = useAuth();
  const isAdmin =
    user?.role === 'SUPER_ADMIN' || user?.role === 'ADMIN';

  const [data, setData] = useState<CallLogsListResponse | null>(null);
  const [page, setPage] = useState(1);
  const [direction, setDirection] = useState<'' | CallDirection>('');
  const [search, setSearch] = useState('');
  const [scope, setScope] = useState<'mine' | 'all'>('mine');
  const [datePreset, setDatePreset] = useState<DatePreset>('all');
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');
  const [filtersOpen, setFiltersOpen] = useState(false);

  const [showCreate, setShowCreate] = useState(false);
  const [createForm, setCreateForm] = useState(emptyForm);
  const [createErrors, setCreateErrors] = useState<Record<string, string>>({});

  const [editing, setEditing] = useState<CallLog | null>(null);
  const [editForm, setEditForm] = useState(emptyForm);

  const [deleting, setDeleting] = useState<CallLog | null>(null);
  const [converting, setConverting] = useState<CallLog | null>(null);
  const [convertForm, setConvertForm] = useState(EMPTY_CONVERT);

  const [callPrompt, setCallPrompt] = useState<CallPromptTarget | null>(null);
  const [activeCallLogId, setActiveCallLogId] = useState<string | null>(null);
  const [callForm, setCallForm] = useState({
    durationSeconds: 0,
    outcome: '',
    notes: '',
  });
  const [callEnded, setCallEnded] = useState(false);
  const [savingCall, setSavingCall] = useState(false);
  const callWasHiddenRef = useRef(false);

  const [err, setErr] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const activeFilterCount =
    (direction ? 1 : 0) +
    (datePreset !== 'all' ? 1 : 0) +
    (isAdmin && scope === 'all' ? 1 : 0);

  const load = useCallback(async () => {
    setErr(null);
    try {
      const params = new URLSearchParams();
      params.set('page', String(page));
      params.set('limit', String(CALL_LOG_PAGE_LIMIT));
      if (direction) params.set('direction', direction);
      if (search.trim()) params.set('search', search.trim());
      if (isAdmin && scope === 'all') params.set('scope', 'all');
      const dates = buildLeadsDateParams(datePreset, customFrom, customTo);
      if (dates.dateFrom) params.set('dateFrom', dates.dateFrom);
      if (dates.dateTo) params.set('dateTo', dates.dateTo);

      const res = await apiJson<CallLogsListResponse>(`/call-logs?${params}`);
      setData(res);
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : 'Failed to load call logs');
    }
  }, [page, direction, search, scope, isAdmin, datePreset, customFrom, customTo]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    void load().finally(() => {
      if (!cancelled) setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [load]);

  useEffect(() => {
    if (!success) return;
    const t = setTimeout(() => setSuccess(null), 3500);
    return () => clearTimeout(t);
  }, [success]);

  useEffect(() => {
    if (!callPrompt) return;
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'background' || state === 'inactive') {
        callWasHiddenRef.current = true;
      } else if (state === 'active' && callWasHiddenRef.current) {
        setCallEnded(true);
      }
    });
    return () => sub.remove();
  }, [callPrompt]);

  useEffect(() => {
    if (!callPrompt || callEnded) return;
    const tick = () => {
      const secs = Math.max(
        0,
        Math.floor((Date.now() - callPrompt.startedAt) / 1000),
      );
      setCallForm((f) => ({ ...f, durationSeconds: secs }));
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [callPrompt, callEnded]);

  async function onRefresh() {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }

  function applyFilters() {
    setPage(1);
    void load();
    setFiltersOpen(false);
  }

  function clearFilters() {
    setDirection('');
    setScope('mine');
    setDatePreset('all');
    setCustomFrom('');
    setCustomTo('');
    setPage(1);
    setFiltersOpen(false);
  }

  async function submitCreate() {
    const errors = validateCallLogFormFields({
      phone: createForm.phone,
      contactName: createForm.contactName,
    });
    if (Object.keys(errors).length > 0) {
      setCreateErrors(errors);
      return;
    }
    setCreateErrors({});
    setErr(null);
    try {
      const phone = normalizePhoneForStorage(createForm.phone);
      await apiJson('/call-logs', {
        method: 'POST',
        body: JSON.stringify({
          phone,
          contactName: createForm.contactName.trim() || undefined,
          direction: createForm.direction,
          durationSeconds: Number(createForm.durationSeconds) || 0,
          outcome: createForm.outcome || undefined,
          notes: createForm.notes.trim() || undefined,
        }),
      });
      setShowCreate(false);
      setCreateForm(emptyForm());
      setSuccess('Call logged.');
      void load();
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : 'Failed to save call');
    }
  }

  function openEdit(log: CallLog) {
    setEditing(log);
    setEditForm({
      contactName: log.contactName ?? '',
      phone: phoneFromStored(log.phone),
      direction: log.direction,
      durationSeconds: String(log.durationSeconds ?? 0),
      outcome: log.outcome ?? '',
      notes: log.notes ?? '',
    });
  }

  async function submitEdit() {
    if (!editing) return;
    setErr(null);
    try {
      await apiJson(`/call-logs/${editing._id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          contactName: editForm.contactName.trim() || undefined,
          direction: editForm.direction,
          durationSeconds: Number(editForm.durationSeconds) || 0,
          outcome: editForm.outcome || undefined,
          notes: editForm.notes.trim() || undefined,
        }),
      });
      setEditing(null);
      setSuccess('Call updated.');
      void load();
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : 'Update failed');
    }
  }

  async function submitDelete() {
    if (!deleting) return;
    setErr(null);
    try {
      await apiJson(`/call-logs/${deleting._id}`, { method: 'DELETE' });
      setDeleting(null);
      setSuccess('Call log deleted.');
      void load();
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : 'Delete failed');
    }
  }

  function openConvert(log: CallLog) {
    setConvertForm({
      ...EMPTY_CONVERT,
      name: log.contactName ?? '',
    });
    setConverting(log);
  }

  async function submitConvert() {
    if (!converting) return;
    setErr(null);
    try {
      const res = await apiJson<{
        created: boolean;
        lead: { leadId: string; name: string };
      }>(`/call-logs/${converting._id}/convert-to-lead`, {
        method: 'POST',
        body: JSON.stringify({
          name: convertForm.name.trim() || undefined,
          email: convertForm.email.trim() || undefined,
          companyName: convertForm.companyName.trim() || undefined,
          source: convertForm.source.trim() || undefined,
          remarks: convertForm.remarks.trim() || undefined,
        }),
      });
      setConverting(null);
      setSuccess(
        res.created
          ? `Lead created: ${res.lead.leadId} — ${res.lead.name}`
          : `Linked to lead: ${res.lead.leadId} — ${res.lead.name}`,
      );
      void load();
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : 'Convert failed');
    }
  }

  async function beginCall(log: CallLog) {
    setErr(null);
    callWasHiddenRef.current = false;
    setCallEnded(false);
    setCallForm({ durationSeconds: 0, outcome: '', notes: '' });

    const target: CallPromptTarget = {
      phone: log.phone,
      contactName: log.contactName,
      leadId: log.leadId?._id,
      startedAt: Date.now(),
    };
    const tel = phoneForTel(log.phone);

    if (log.leadId?._id) {
      try {
        const res = await apiJson<{ callLogId: string; dial: string }>(
          `/leads/${log.leadId._id}/calls/start`,
          { method: 'POST' },
        );
        setActiveCallLogId(res.callLogId);
        setCallPrompt(target);
        setPage(1);
        await Linking.openURL(res.dial || `tel:${tel}`);
        void load();
      } catch (e) {
        setErr(e instanceof ApiError ? e.message : 'Call start failed');
      }
      return;
    }

    setActiveCallLogId(null);
    setCallPrompt(target);
    await Linking.openURL(`tel:${tel}`);
  }

  async function closeCallPrompt() {
    const callId = activeCallLogId;
    setCallPrompt(null);
    setActiveCallLogId(null);
    setCallEnded(false);
    if (callId) {
      try {
        await apiJson(`/calls/${callId}/end`, {
          method: 'POST',
          body: JSON.stringify({ durationSeconds: 0 }),
        });
      } catch {
        /* dismiss */
      }
    }
  }

  async function saveActiveCall() {
    if (!callPrompt || savingCall) return;
    const talkSeconds = callForm.durationSeconds;
    setSavingCall(true);
    setErr(null);
    try {
      if (activeCallLogId) {
        await apiJson(`/calls/${activeCallLogId}/end`, {
          method: 'POST',
          body: JSON.stringify({
            durationSeconds: talkSeconds,
            outcome: callForm.outcome || undefined,
            notes: callForm.notes || undefined,
          }),
        });
      } else {
        await apiJson('/call-logs', {
          method: 'POST',
          body: JSON.stringify({
            phone: callPrompt.phone,
            contactName: callPrompt.contactName || undefined,
            direction: 'OUTGOING',
            startedAt: new Date(callPrompt.startedAt).toISOString(),
            durationSeconds: talkSeconds,
            outcome: callForm.outcome || undefined,
            notes: callForm.notes || undefined,
            leadId: callPrompt.leadId,
          }),
        });
      }
      setCallPrompt(null);
      setActiveCallLogId(null);
      setCallEnded(false);
      setPage(1);
      setSuccess(`Call saved — talk time: ${formatCallDuration(talkSeconds)}`);
      void load();
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : 'Failed to save call');
    } finally {
      setSavingCall(false);
    }
  }

  const pages = data
    ? Math.max(1, Math.ceil(data.total / data.limit))
    : 1;

  const promptName =
    callPrompt?.contactName?.trim() ||
    data?.items.find((i) => i._id === activeCallLogId)?.contactName ||
    'Unknown';

  return (
    <WorkspaceShell screen="Calls">
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => void onRefresh()} />
        }
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.pageTitle}>Call log</Text>
        <Text style={styles.pageSub}>
          Log every call you make or receive, then turn unknown numbers into
          leads in one tap.
        </Text>

        <View style={styles.headerActions}>
          {callPrompt ? (
            <>
              <View style={styles.liveChip}>
                <View style={styles.liveDot} />
                <Text style={styles.liveChipText}>
                  {formatCallDuration(callForm.durationSeconds)}
                </Text>
              </View>
              <Pressable
                style={styles.outlineBtn}
                onPress={() => void saveActiveCall()}
                disabled={savingCall}
              >
                <Text style={styles.outlineBtnText}>
                  {savingCall ? 'Saving…' : 'Save call'}
                </Text>
              </Pressable>
            </>
          ) : null}
          <Pressable
            style={styles.primaryBtn}
            onPress={() => {
              setCreateForm(emptyForm());
              setCreateErrors({});
              setShowCreate(true);
            }}
          >
            <Text style={styles.primaryBtnText}>Log a call</Text>
          </Pressable>
        </View>

        {err ? <Text style={styles.err}>{err}</Text> : null}
        {success ? <Text style={styles.ok}>{success}</Text> : null}

        <View style={styles.searchRow}>
          <TextField
            label=""
            value={search}
            onChangeText={(v) => {
              setPage(1);
              setSearch(v);
            }}
            placeholder="Phone, contact, notes…"
          />
          <Pressable
            style={styles.filterToggle}
            onPress={() => setFiltersOpen((o) => !o)}
          >
            <Text style={styles.filterToggleText}>Filters</Text>
            {activeFilterCount > 0 ? (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{activeFilterCount}</Text>
              </View>
            ) : null}
          </Pressable>
        </View>

        {filtersOpen ? (
          <View style={styles.filterPanel}>
            <FilterSelect
              label="Type"
              value={direction}
              options={CALL_DIRECTIONS.filter((d) => d.value !== '').map((d) => ({
                value: d.value,
                label: d.label,
              }))}
              allLabel="All calls"
              onChange={(v) => {
                setPage(1);
                setDirection((v || '') as '' | CallDirection);
              }}
              fullWidth
            />
            <FilterSelect
              label="When"
              value={datePreset}
              options={DATE_PRESETS}
              allLabel="All time"
              onChange={(v) => {
                const preset = (v || 'all') as DatePreset;
                setPage(1);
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
                  onChange={(v) => {
                    setPage(1);
                    setCustomFrom(v);
                  }}
                />
                <DateField
                  label="To"
                  value={customTo}
                  onChange={(v) => {
                    setPage(1);
                    setCustomTo(v);
                  }}
                />
              </>
            ) : null}
            {isAdmin ? (
              <FilterSelect
                label="Scope"
                value={scope}
                options={CALL_SCOPE_OPTIONS}
                allLabel="My calls"
                onChange={(v) => {
                  setPage(1);
                  setScope((v === 'all' ? 'all' : 'mine') as 'mine' | 'all');
                }}
                fullWidth
              />
            ) : null}
            <View style={styles.filterActions}>
              <Pressable style={styles.primaryBtn} onPress={applyFilters}>
                <Text style={styles.primaryBtnText}>Apply</Text>
              </Pressable>
              {activeFilterCount > 0 ? (
                <Pressable style={styles.outlineBtn} onPress={clearFilters}>
                  <Text style={styles.outlineBtnText}>Clear</Text>
                </Pressable>
              ) : null}
            </View>
          </View>
        ) : null}

        <View style={styles.listCard}>
          {loading && !data ? (
            <ActivityIndicator color={colors.accent} style={styles.loader} />
          ) : null}
          {!loading && data?.items.length === 0 ? (
            <Text style={styles.empty}>
              No call logs match these filters yet. Tap Log a call to add one.
            </Text>
          ) : null}
          {data?.items.map((log) => (
            <CallLogCard
              key={log._id}
              log={log}
              isLive={Boolean(activeCallLogId) && activeCallLogId === log._id}
              liveDurationSeconds={
                activeCallLogId === log._id ? callForm.durationSeconds : undefined
              }
              showAgent={isAdmin && scope === 'all'}
              onCall={() => void beginCall(log)}
              onEdit={() => openEdit(log)}
              onDelete={() => setDeleting(log)}
              onConvert={() => openConvert(log)}
            />
          ))}
          {data && data.total > 0 ? (
            <ListPagination
              page={data.page}
              pages={pages}
              total={data.total}
              limit={CALL_LOG_PAGE_LIMIT}
              itemLabel="calls"
              onPageChange={setPage}
            />
          ) : null}
        </View>
      </ScrollView>

      <CallLogFormModal
        visible={showCreate}
        title="Log a call"
        mode="create"
        form={createForm}
        fieldErrors={createErrors}
        onChange={(patch) => setCreateForm((f) => ({ ...f, ...patch }))}
        onClearError={(key) =>
          setCreateErrors((prev) => {
            const next = { ...prev };
            delete next[key];
            return next;
          })
        }
        onSubmit={() => void submitCreate()}
        onClose={() => {
          setShowCreate(false);
          setCreateErrors({});
        }}
      />

      <CallLogFormModal
        visible={!!editing}
        title="Edit call log"
        mode="edit"
        form={editForm}
        fieldErrors={{}}
        phoneDisplay={editing?.phone}
        onChange={(patch) => setEditForm((f) => ({ ...f, ...patch }))}
        onClearError={() => {}}
        onSubmit={() => void submitEdit()}
        onClose={() => setEditing(null)}
      />

      <DeleteCallLogModal
        visible={!!deleting}
        log={deleting}
        onConfirm={() => void submitDelete()}
        onClose={() => setDeleting(null)}
      />

      <ConvertToLeadModal
        visible={!!converting}
        log={converting}
        form={convertForm}
        onChange={(patch) => setConvertForm((f) => ({ ...f, ...patch }))}
        onSubmit={() => void submitConvert()}
        onClose={() => setConverting(null)}
      />

      <CallLogModal
        visible={!!callPrompt}
        contactName={promptName}
        phone={callPrompt?.phone ?? ''}
        durationSeconds={callForm.durationSeconds}
        callEnded={callEnded}
        outcome={callForm.outcome}
        notes={callForm.notes}
        saving={savingCall}
        onOutcomeChange={(v) => setCallForm((f) => ({ ...f, outcome: v }))}
        onNotesChange={(v) => setCallForm((f) => ({ ...f, notes: v }))}
        onSave={() => void saveActiveCall()}
        onClose={() => void closeCallPrompt()}
      />
    </WorkspaceShell>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingHorizontal: 16, paddingBottom: 28 },
  pageTitle: { fontSize: 22, fontWeight: '700', color: colors.foreground },
  pageSub: { marginTop: 4, marginBottom: 12, fontSize: 13, color: colors.muted },
  headerActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    alignItems: 'center',
    marginBottom: 12,
  },
  liveChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: '#a7f3d0',
    backgroundColor: '#ecfdf5',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  liveDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#10b981',
  },
  liveChipText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#047857',
  },
  outlineBtn: {
    borderWidth: 1,
    borderColor: colors.cardBorder,
    backgroundColor: colors.card,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  outlineBtnText: { fontSize: 13, fontWeight: '600', color: colors.foreground },
  primaryBtn: {
    backgroundColor: colors.accent,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  primaryBtnText: { color: colors.white, fontSize: 13, fontWeight: '700' },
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
  searchRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, marginBottom: 10 },
  filterToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    backgroundColor: colors.card,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 12,
    marginBottom: 4,
  },
  filterToggleText: { fontSize: 13, fontWeight: '600', color: colors.foreground },
  badge: {
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  badgeText: { fontSize: 10, fontWeight: '700', color: colors.white },
  filterPanel: {
    gap: 8,
    marginBottom: 12,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    backgroundColor: colors.card,
  },
  filterActions: { flexDirection: 'row', gap: 8, marginTop: 4 },
  listCard: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    backgroundColor: colors.card,
    paddingHorizontal: 12,
    minHeight: 120,
  },
  loader: { marginVertical: 24 },
  empty: {
    padding: 24,
    textAlign: 'center',
    fontSize: 13,
    color: colors.muted,
  },
});
