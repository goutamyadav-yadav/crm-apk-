import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  AppState,
  Linking,
  Pressable,
  RefreshControl,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { pick, types } from '@react-native-documents/picker';
import {
  BulkAssignBar,
  BulkConfirmModal,
  CallLogModal,
  ImportReportModal,
} from '../../components/leads/LeadAuxModals';
import { LeadCard } from '../../components/leads/LeadCard';
import { LeadFormModal, type LeadFormState } from '../../components/leads/LeadFormModal';
import { ListPagination } from '../../components/platform/ListPagination';
import { FilterSelect } from '../../components/ui/FilterSelect';
import { DateField } from '../../components/ui/DateField';
import { TextField } from '../../components/ui/TextField';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { WorkspaceShell } from '../../components/workspace/WorkspaceShell';
import { useAuth } from '../../context/AuthContext';
import type { WorkspaceStackParamList } from '../../navigation/workspace-types';
import { DEFAULT_PHONE_COUNTRY } from '../../lib/phone-countries';
import {
  DATE_PRESETS,
  buildLeadsDateParams,
  toDateInput,
  type DatePreset,
} from '../../lib/leads-date';
import { LEADS_CSV_TEMPLATE, parseLeadsCsvFile } from '../../lib/leads-csv';
import {
  LEAD_STATUSES,
  LEADS_PAGE_LIMIT,
  type AssignableUser,
  type ImportReport,
  type Lead,
  type LeadsListResponse,
} from '../../lib/leads-types';
import { phoneForTel } from '../../lib/format-duration';
import {
  phoneFromStored,
  prepareLeadPayload,
  validateLeadEditFormFields,
  validateLeadFormFields,
  type PhoneFieldValue,
} from '../../lib/form-validation';
import { apiJson, ApiError } from '../../services/api';
import { colors } from '../../theme/colors';

const BULK_ROLES = new Set([
  'SUPER_ADMIN',
  'ADMIN',
  'TEAM_LEADER',
  'SALES_EXECUTIVE',
]);

function emptyPhone(): PhoneFieldValue {
  return { countryDial: DEFAULT_PHONE_COUNTRY.dial, nationalNumber: '' };
}

function emptyForm(): LeadFormState {
  return {
    name: '',
    phone: emptyPhone(),
    email: '',
    companyName: '',
    source: '',
    status: 'COLD',
    assignedTo: '',
  };
}

export function LeadsWorkspaceScreen() {
  const navigation =
    useNavigation<NativeStackNavigationProp<WorkspaceStackParamList>>();
  const { user } = useAuth();

  const [data, setData] = useState<LeadsListResponse | null>(null);
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const [source, setSource] = useState('');
  const [datePreset, setDatePreset] = useState<DatePreset>('all');
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');
  const [filtersOpen, setFiltersOpen] = useState(false);

  const [assignable, setAssignable] = useState<AssignableUser[]>([]);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [bulkUser, setBulkUser] = useState('');
  const [bulkConfirm, setBulkConfirm] = useState(false);

  const [showCreate, setShowCreate] = useState(false);
  const [createForm, setCreateForm] = useState(emptyForm);
  const [createErrors, setCreateErrors] = useState<Record<string, string>>({});

  const [editing, setEditing] = useState<Lead | null>(null);
  const [editForm, setEditForm] = useState(emptyForm);
  const [editErrors, setEditErrors] = useState<Record<string, string>>({});

  const [importing, setImporting] = useState(false);
  const [importFileName, setImportFileName] = useState<string | null>(null);
  const [importReport, setImportReport] = useState<ImportReport | null>(null);

  const [err, setErr] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busy, setBusy] = useState(false);

  const [callPrompt, setCallPrompt] = useState<{
    lead: Lead;
    startedAt: number;
  } | null>(null);
  const [activeCallLogId, setActiveCallLogId] = useState<string | null>(null);
  const [callForm, setCallForm] = useState({
    durationSeconds: 0,
    outcome: '',
    notes: '',
  });
  const [callEnded, setCallEnded] = useState(false);
  const [savingCall, setSavingCall] = useState(false);
  const callWasHiddenRef = useRef(false);
  const saveInFlightRef = useRef(false);

  const activeFilterCount =
    (status ? 1 : 0) + (source ? 1 : 0) + (datePreset !== 'all' ? 1 : 0);

  const canBulkSelect = user && BULK_ROLES.has(user.role);

  const load = useCallback(async (pageOverride?: number) => {
    setErr(null);
    const activePage = pageOverride ?? page;
    try {
      const params = new URLSearchParams();
      params.set('page', String(activePage));
      params.set('limit', String(LEADS_PAGE_LIMIT));
      if (status) params.set('status', status);
      if (search.trim()) params.set('search', search.trim());
      if (source.trim()) params.set('source', source.trim());
      const dates = buildLeadsDateParams(datePreset, customFrom, customTo);
      if (dates.dateFrom) params.set('dateFrom', dates.dateFrom);
      if (dates.dateTo) params.set('dateTo', dates.dateTo);

      const res = await apiJson<LeadsListResponse>(`/leads?${params}`);
      setData(res);
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : 'Failed to load leads');
    }
  }, [page, status, search, source, datePreset, customFrom, customTo]);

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
    let cancelled = false;
    void apiJson<AssignableUser[]>('/users/assignable')
      .then((u) => {
        if (!cancelled) setAssignable(u);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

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
    setStatus('');
    setSource('');
    setDatePreset('all');
    setCustomFrom('');
    setCustomTo('');
    setPage(1);
    setFiltersOpen(false);
  }

  async function createLead() {
    if (saveInFlightRef.current) return;
    const errors = validateLeadFormFields(createForm);
    if (Object.keys(errors).length > 0) {
      setCreateErrors(errors);
      return;
    }
    setCreateErrors({});
    saveInFlightRef.current = true;
    setBusy(true);
    setErr(null);
    try {
      const payload = prepareLeadPayload(createForm);
      await apiJson('/leads', {
        method: 'POST',
        body: JSON.stringify({
          ...payload,
          source: createForm.source || undefined,
          status: createForm.status,
          assignedTo: createForm.assignedTo || undefined,
        }),
      });
      setShowCreate(false);
      setCreateForm(emptyForm());
      setCreateErrors({});
      setPage(1);
      setSuccess('Lead created.');
      await load(1);
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : 'Create failed');
    } finally {
      saveInFlightRef.current = false;
      setBusy(false);
    }
  }

  async function saveEdit() {
    if (!editing || saveInFlightRef.current) return;
    const errors = validateLeadEditFormFields(editForm);
    if (Object.keys(errors).length > 0) {
      setEditErrors(errors);
      return;
    }
    setEditErrors({});
    saveInFlightRef.current = true;
    setBusy(true);
    setErr(null);
    try {
      const payload = prepareLeadPayload(editForm);
      await apiJson(`/leads/${editing._id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          ...payload,
          source: editForm.source || undefined,
          status: editForm.status,
        }),
      });
      setEditing(null);
      setEditErrors({});
      setSuccess('Lead updated.');
      await load();
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : 'Update failed');
    } finally {
      saveInFlightRef.current = false;
      setBusy(false);
    }
  }

  async function importCsv() {
    setErr(null);
    try {
      const result = await pick({
        type: [types.csv, types.plainText],
        allowMultiSelection: false,
      });
      const file = result[0];
      if (!file?.uri) return;
      setImporting(true);
      setImportFileName(file.name ?? 'import.csv');
      const text = await fetch(file.uri).then((r) => r.text());
      const rows = await parseLeadsCsvFile(text);
      const report = await apiJson<ImportReport>('/leads/import', {
        method: 'POST',
        body: JSON.stringify({ rows }),
      });
      setImportReport(report);
      if (report.summary.imported > 0) {
        setSuccess(
          `Imported ${report.summary.imported} of ${report.summary.total} leads.`,
        );
        void load();
      }
    } catch (e) {
      if (e && typeof e === 'object' && 'code' in e) {
        const code = (e as { code?: string }).code;
        if (code === 'OPERATION_CANCELED') return;
      }
      setErr(e instanceof ApiError ? e.message : 'CSV import failed');
    } finally {
      setImporting(false);
    }
  }

  async function bulkAssign() {
    if (!bulkUser || selected.size === 0) return;
    setErr(null);
    setBusy(true);
    try {
      const count = selected.size;
      const teammate = assignable.find((u) => u._id === bulkUser);
      await apiJson('/leads/bulk-assign', {
        method: 'POST',
        body: JSON.stringify({
          leadIds: Array.from(selected),
          assignToUserId: bulkUser,
        }),
      });
      setSelected(new Set());
      setBulkUser('');
      setBulkConfirm(false);
      setSuccess(
        `${count} lead${count === 1 ? '' : 's'} assigned to ${teammate?.fullName ?? 'teammate'}.`,
      );
      void load();
    } catch (e) {
      setBulkConfirm(false);
      setErr(e instanceof ApiError ? e.message : 'Bulk assign failed');
    } finally {
      setBusy(false);
    }
  }

  async function openCallPrompt(lead: Lead) {
    if (!lead.phone) return;
    setErr(null);
    callWasHiddenRef.current = false;
    setCallEnded(false);
    setCallForm({ durationSeconds: 0, outcome: '', notes: '' });
    try {
      const res = await apiJson<{ callLogId: string; dial: string }>(
        `/leads/${lead._id}/calls/start`,
        { method: 'POST' },
      );
      setActiveCallLogId(res.callLogId);
      setCallPrompt({ lead, startedAt: Date.now() });
      await Linking.openURL(res.dial || `tel:${phoneForTel(lead.phone)}`);
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : 'Call start failed');
    }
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

  async function saveCall() {
    if (!callPrompt || savingCall) return;
    setSavingCall(true);
    setErr(null);
    try {
      if (activeCallLogId) {
        await apiJson(`/calls/${activeCallLogId}/end`, {
          method: 'POST',
          body: JSON.stringify({
            durationSeconds: callForm.durationSeconds,
            outcome: callForm.outcome || undefined,
            notes: callForm.notes || undefined,
          }),
        });
      }
      setCallPrompt(null);
      setActiveCallLogId(null);
      setCallEnded(false);
      setSuccess(`Call saved — talk time: ${callForm.durationSeconds}s`);
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : 'Failed to log call');
    } finally {
      setSavingCall(false);
    }
  }

  function openEdit(lead: Lead) {
    setEditing(lead);
    setEditForm({
      name: lead.name ?? '',
      phone: phoneFromStored(lead.phone ?? ''),
      email: lead.email ?? '',
      companyName: lead.companyName ?? '',
      source: lead.source ?? '',
      status: lead.status,
      assignedTo: '',
    });
    setEditErrors({});
  }

  const statusOptions = LEAD_STATUSES.map((s) => ({
    value: s,
    label: s.replace(/_/g, ' '),
  }));

  const canBulk = canBulkSelect && selected.size > 0;

  return (
    <WorkspaceShell screen="Leads">
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => void onRefresh()} />
        }
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.pageTitle}>Leads</Text>
        <Text style={styles.pageSub}>
          Search, filter, assign, and open a lead for calls & follow-ups.
        </Text>

        <View style={styles.headerActions}>
          <Pressable onPress={() => void Share.share({ message: LEADS_CSV_TEMPLATE })}>
            <Text style={styles.linkBtn}>CSV template</Text>
          </Pressable>
          <Pressable
            style={styles.outlineBtn}
            onPress={() => void importCsv()}
            disabled={importing}
          >
            <Text style={styles.outlineBtnText}>
              {importing ? 'Importing…' : 'Import CSV'}
            </Text>
          </Pressable>
          <Pressable style={styles.primaryBtn} onPress={() => setShowCreate(true)}>
            <Text style={styles.primaryBtnText}>Add lead</Text>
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
            placeholder="Name, phone, email, company…"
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
              label="Status"
              value={status}
              options={statusOptions}
              allLabel="All"
              onChange={(v) => {
                setPage(1);
                setStatus(v);
              }}
              fullWidth
            />
            <TextField
              label="Source"
              value={source}
              onChangeText={(v) => {
                setPage(1);
                setSource(v);
              }}
              placeholder="e.g. Website"
            />
            <FilterSelect
              label="Created"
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

        {canBulk ? (
          <BulkAssignBar
            selectedCount={selected.size}
            bulkUser={bulkUser}
            assignable={assignable}
            onUserChange={setBulkUser}
            onAssignPress={() => setBulkConfirm(true)}
          />
        ) : null}

        <View style={styles.listCard}>
          {loading && !data ? (
            <ActivityIndicator color={colors.accent} style={styles.loader} />
          ) : null}
          {!loading && data?.items.length === 0 ? (
            <Text style={styles.empty}>No leads match these filters yet.</Text>
          ) : null}
          {data?.items.map((lead) => (
            <LeadCard
              key={lead._id}
              lead={lead}
              checked={selected.has(lead._id)}
              canSelect={!!canBulkSelect}
              onToggleSelect={() => {
                const next = new Set(selected);
                if (next.has(lead._id)) next.delete(lead._id);
                else next.add(lead._id);
                setSelected(next);
              }}
              onOpenDetail={() =>
                navigation.navigate('LeadDetail', { leadId: lead._id })
              }
              onEdit={() => openEdit(lead)}
              onCall={() => void openCallPrompt(lead)}
            />
          ))}
          {data && data.total > 0 ? (
            <ListPagination
              page={data.page}
              pages={data.pages}
              total={data.total}
              limit={LEADS_PAGE_LIMIT}
              itemLabel="leads"
              onPageChange={setPage}
            />
          ) : null}
        </View>
      </ScrollView>

      <LeadFormModal
        visible={showCreate}
        title="New lead"
        form={createForm}
        fieldErrors={createErrors}
        assignable={assignable}
        showAssign
        userId={user?.id}
        userRole={user?.role}
        onChange={(patch) => setCreateForm((f) => ({ ...f, ...patch }))}
        onClearError={(key) =>
          setCreateErrors((prev) => {
            const next = { ...prev };
            delete next[key];
            delete next._form;
            return next;
          })
        }
        onSubmit={() => void createLead()}
        submitting={busy && showCreate}
        onClose={() => {
          if (busy) return;
          setShowCreate(false);
          setCreateErrors({});
        }}
      />

      <LeadFormModal
        visible={!!editing}
        title={
          editing ? `Edit lead (${editing.leadId})` : 'Edit lead'
        }
        form={editForm}
        fieldErrors={editErrors}
        assignable={[]}
        showAssign={false}
        onChange={(patch) => setEditForm((f) => ({ ...f, ...patch }))}
        onClearError={(key) =>
          setEditErrors((prev) => {
            const next = { ...prev };
            delete next[key];
            return next;
          })
        }
        onSubmit={() => void saveEdit()}
        submitting={busy && !!editing}
        onClose={() => {
          if (busy) return;
          setEditing(null);
          setEditErrors({});
        }}
      />

      <ImportReportModal
        visible={!!importReport}
        fileName={importFileName}
        report={importReport}
        onClose={() => {
          setImportReport(null);
          setImportFileName(null);
        }}
      />

      <BulkConfirmModal
        visible={bulkConfirm}
        count={selected.size}
        assigneeName={
          assignable.find((u) => u._id === bulkUser)?.fullName ?? 'teammate'
        }
        onConfirm={() => void bulkAssign()}
        onClose={() => setBulkConfirm(false)}
      />

      <CallLogModal
        visible={!!callPrompt}
        contactName={callPrompt?.lead.name ?? ''}
        phone={callPrompt?.lead.phone ?? ''}
        durationSeconds={callForm.durationSeconds}
        callEnded={callEnded}
        outcome={callForm.outcome}
        notes={callForm.notes}
        saving={savingCall}
        onOutcomeChange={(v) => setCallForm((f) => ({ ...f, outcome: v }))}
        onNotesChange={(v) => setCallForm((f) => ({ ...f, notes: v }))}
        onSave={() => void saveCall()}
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
  linkBtn: { fontSize: 12, fontWeight: '600', color: colors.accent },
  outlineBtn: {
    borderWidth: 1,
    borderColor: colors.cardBorder,
    backgroundColor: colors.card,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  outlineBtnText: { fontSize: 13, fontWeight: '600', color: colors.foreground },
  primaryBtn: {
    backgroundColor: colors.accent,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  primaryBtnText: { fontSize: 13, fontWeight: '700', color: colors.white },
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
  searchRow: { flexDirection: 'row', gap: 8, alignItems: 'flex-end' },
  filterToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    backgroundColor: colors.card,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 11,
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
    backgroundColor: colors.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    padding: 14,
    marginBottom: 12,
    gap: 4,
  },
  filterActions: { flexDirection: 'row', gap: 8, marginTop: 8 },
  listCard: {
    backgroundColor: colors.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    overflow: 'hidden',
    minHeight: 120,
  },
  loader: { marginVertical: 32 },
  empty: {
    textAlign: 'center',
    color: colors.muted,
    fontSize: 14,
    padding: 24,
  },
});
