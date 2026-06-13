import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  AppState,
  Linking,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { FollowUpLabelBadge } from '../../components/follow-ups/FollowUpLabelBadge';
import { CallLogModal } from '../../components/leads/LeadAuxModals';
import { DateTimeField } from '../../components/ui/DateTimeField';
import { FilterSelect } from '../../components/ui/FilterSelect';
import { TextField } from '../../components/ui/TextField';
import { WorkspaceShell } from '../../components/workspace/WorkspaceShell';
import { useAuth } from '../../context/AuthContext';
import { formatCallDuration } from '../../lib/format-duration';
import {
  DEFAULT_FOLLOW_UP_LABEL,
  FOLLOW_UP_LABELS,
  type FollowUpLabel,
} from '../../lib/follow-up-labels';
import type {
  LeadCallRow,
  LeadDetail,
  LeadDetailTab,
  LeadFollowUpRow,
  LeadRemark,
  LeadVideoMeetingRow,
} from '../../lib/lead-detail-types';
import {
  LEAD_STATUSES,
  type AssignableUser,
  type LeadStatus,
} from '../../lib/leads-types';
import type { WorkspaceStackParamList } from '../../navigation/workspace-types';
import { apiJson, ApiError } from '../../services/api';
import { colors } from '../../theme/colors';

type Props = NativeStackScreenProps<WorkspaceStackParamList, 'LeadDetail'>;

const ASSIGN_ROLES = new Set([
  'SUPER_ADMIN',
  'ADMIN',
  'TEAM_LEADER',
  'SALES_EXECUTIVE',
]);

const TABS: { key: LeadDetailTab; label: string }[] = [
  { key: 'overview', label: 'Overview' },
  { key: 'remarks', label: 'Remarks' },
  { key: 'calls', label: 'Calls' },
  { key: 'followups', label: 'Follow-ups' },
];

export function LeadDetailWorkspaceScreen({ route }: Props) {
  const { leadId } = route.params;
  const navigation = useNavigation<Props['navigation']>();
  const { user } = useAuth();

  const [lead, setLead] = useState<LeadDetail | null>(null);
  const [remarks, setRemarks] = useState<LeadRemark[]>([]);
  const [calls, setCalls] = useState<LeadCallRow[]>([]);
  const [videoMeetings, setVideoMeetings] = useState<LeadVideoMeetingRow[]>([]);
  const [followUps, setFollowUps] = useState<LeadFollowUpRow[]>([]);
  const [assignable, setAssignable] = useState<AssignableUser[]>([]);
  const [tab, setTab] = useState<LeadDetailTab>('overview');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [companyName, setCompanyName] = useState('');
  const [source, setSource] = useState('');
  const [remarksSummary, setRemarksSummary] = useState('');
  const [note, setNote] = useState('');
  const [assignTo, setAssignTo] = useState('');
  const [assignConfirm, setAssignConfirm] = useState(false);

  const [fuDate, setFuDate] = useState('');
  const [fuNote, setFuNote] = useState('');
  const [fuLabel, setFuLabel] = useState<FollowUpLabel>(DEFAULT_FOLLOW_UP_LABEL);

  const [callPrompt, setCallPrompt] = useState<{ startedAt: number } | null>(
    null,
  );
  const [activeCallLogId, setActiveCallLogId] = useState<string | null>(null);
  const [callForm, setCallForm] = useState({
    durationSeconds: 0,
    outcome: '',
    notes: '',
  });
  const [callEnded, setCallEnded] = useState(false);
  const [savingCall, setSavingCall] = useState(false);
  const callWasHiddenRef = useRef(false);

  const load = useCallback(async () => {
    setErr(null);
    const results = await Promise.allSettled([
      apiJson<LeadDetail>(`/leads/${leadId}`),
      apiJson<LeadRemark[]>(`/leads/${leadId}/remarks`),
      apiJson<LeadCallRow[]>(`/leads/${leadId}/calls`),
      apiJson<LeadFollowUpRow[]>(`/leads/${leadId}/follow-ups`),
      apiJson<LeadVideoMeetingRow[]>(`/leads/${leadId}/video-meetings`),
    ]);

    const errors: string[] = [];
    if (results[0].status === 'fulfilled') {
      const l = results[0].value;
      setLead(l);
      setCompanyName(l.companyName ?? '');
      setSource(l.source ?? '');
      setRemarksSummary(l.remarksSummary ?? '');
    } else {
      const reason = results[0].reason;
      if (reason instanceof ApiError && reason.status === 403) {
        navigation.goBack();
        return;
      }
      setLead(null);
      errors.push(
        reason instanceof ApiError
          ? reason.message
          : 'Failed to load lead',
      );
    }

    if (results[1].status === 'fulfilled') setRemarks(results[1].value);
    else {
      setRemarks([]);
      errors.push('Could not load remarks');
    }
    if (results[2].status === 'fulfilled') setCalls(results[2].value);
    else {
      setCalls([]);
      errors.push('Could not load calls');
    }
    if (results[3].status === 'fulfilled') setFollowUps(results[3].value);
    else {
      setFollowUps([]);
      errors.push('Could not load follow-ups');
    }
    if (results[4].status === 'fulfilled') setVideoMeetings(results[4].value);
    else setVideoMeetings([]);

    if (errors.length > 0) setErr(errors.join(' · '));
  }, [leadId, navigation]);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      void load().finally(() => setLoading(false));
    }, [load]),
  );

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

  async function saveLead(patch: Partial<LeadDetail>) {
    setErr(null);
    try {
      await apiJson(`/leads/${leadId}`, {
        method: 'PATCH',
        body: JSON.stringify(patch),
      });
      await load();
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : 'Update failed');
    }
  }

  async function addRemark() {
    if (!note.trim()) return;
    setErr(null);
    try {
      await apiJson(`/leads/${leadId}/remarks`, {
        method: 'POST',
        body: JSON.stringify({ body: note }),
      });
      setNote('');
      await load();
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : 'Failed to add remark');
    }
  }

  async function startCall() {
    if (!lead?.phone || callPrompt) return;
    setErr(null);
    callWasHiddenRef.current = false;
    setCallEnded(false);
    setCallForm({ durationSeconds: 0, outcome: '', notes: '' });
    try {
      const res = await apiJson<{ callLogId: string; dial: string }>(
        `/leads/${leadId}/calls/start`,
        { method: 'POST' },
      );
      setActiveCallLogId(res.callLogId);
      setCallPrompt({ startedAt: Date.now() });
      await Linking.openURL(res.dial || `tel:${lead.phone.replace(/\s/g, '')}`);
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
      await load();
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : 'Failed to log call');
    } finally {
      setSavingCall(false);
    }
  }

  async function scheduleFollowUp() {
    if (!fuDate) return;
    setErr(null);
    try {
      await apiJson(`/leads/${leadId}/follow-ups`, {
        method: 'POST',
        body: JSON.stringify({
          scheduledAt: new Date(fuDate).toISOString(),
          note: fuNote || undefined,
          label: fuLabel,
        }),
      });
      setFuNote('');
      setFuLabel(DEFAULT_FOLLOW_UP_LABEL);
      await load();
      setSuccess('Follow-up scheduled.');
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : 'Schedule failed');
    }
  }

  async function patchFollowUp(
    followUpId: string,
    patch: { label?: FollowUpLabel; status?: string },
  ) {
    setErr(null);
    try {
      await apiJson(`/follow-ups/${followUpId}`, {
        method: 'PATCH',
        body: JSON.stringify(patch),
      });
      await load();
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : 'Follow-up update failed');
    }
  }

  async function assign() {
    if (!assignTo) return;
    setErr(null);
    try {
      const teammate = assignable.find((u) => u._id === assignTo);
      await apiJson(`/leads/${leadId}/assign`, {
        method: 'POST',
        body: JSON.stringify({ assignToUserId: assignTo }),
      });
      setAssignConfirm(false);
      setAssignTo('');
      setSuccess(
        `Lead ${lead?.assignedTo ? 'reassigned' : 'assigned'} to ${teammate?.fullName ?? 'teammate'}.`,
      );
      await load();
    } catch (e) {
      setAssignConfirm(false);
      setErr(e instanceof ApiError ? e.message : 'Assign failed');
    }
  }

  function tabCount(key: LeadDetailTab): number | null {
    if (key === 'remarks') return remarks.length;
    if (key === 'calls') return calls.length + videoMeetings.length;
    if (key === 'followups') return followUps.length;
    return null;
  }

  const canAssign = user && ASSIGN_ROLES.has(user.role);
  const statusOptions = LEAD_STATUSES.map((s) => ({
    value: s,
    label: s.replace(/_/g, ' '),
  }));
  const labelOptions = FOLLOW_UP_LABELS.map((l) => ({
    value: l.value,
    label: l.title,
  }));
  const assignOptions = assignable.map((u) => ({
    value: u._id,
    label: u.fullName,
  }));

  if (loading && !lead) {
    return (
      <WorkspaceShell screen="Leads">
        <View style={styles.boot}>
          <ActivityIndicator color={colors.accent} />
          <Text style={styles.bootText}>Loading lead…</Text>
        </View>
      </WorkspaceShell>
    );
  }

  if (!lead) {
    return (
      <WorkspaceShell screen="Leads">
        <View style={styles.boot}>
          {err ? <Text style={styles.errText}>{err}</Text> : null}
          <Pressable onPress={() => navigation.goBack()}>
            <Text style={styles.backLink}>← All leads</Text>
          </Pressable>
        </View>
      </WorkspaceShell>
    );
  }

  return (
    <WorkspaceShell screen="Leads">
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => void onRefresh()} />
        }
        keyboardShouldPersistTaps="handled"
      >
        <Pressable onPress={() => navigation.goBack()} hitSlop={8}>
          <Text style={styles.backLink}>← All leads</Text>
        </Pressable>

        <Text style={styles.title}>{lead.name}</Text>
        <Text style={styles.sub}>
          {lead.leadId} · {lead.phone}
          {lead.email ? ` · ${lead.email}` : ''}
        </Text>
        {lead.createdAt ? (
          <Text style={styles.created}>
            Created {new Date(lead.createdAt).toLocaleString('en-IN')}
          </Text>
        ) : null}

        <View style={styles.actionRow}>
          {callPrompt ? (
            <View style={styles.liveBadge}>
              <Text style={styles.liveDot}>●</Text>
              <Text style={styles.liveText}>
                {formatCallDuration(callForm.durationSeconds)}
              </Text>
            </View>
          ) : null}
          <Pressable
            style={[styles.callBtn, callPrompt && styles.btnDisabled]}
            disabled={!lead.phone || Boolean(callPrompt)}
            onPress={() => void startCall()}
          >
            <Text style={styles.callBtnText}>Call</Text>
          </Pressable>
          <Pressable
            style={styles.videoBtn}
            onPress={() =>
              Alert.alert(
                'Video meetings',
                'In-app video calls are coming in the next update.',
              )
            }
          >
            <Text style={styles.videoBtnText}>Video call</Text>
          </Pressable>
          {callPrompt ? (
            <Pressable style={styles.endBtn} onPress={() => setCallEnded(true)}>
              <Text style={styles.endBtnText}>End call</Text>
            </Pressable>
          ) : null}
        </View>

        {err ? (
          <View style={styles.errBox}>
            <Text style={styles.errText}>{err}</Text>
          </View>
        ) : null}
        {success ? (
          <View style={styles.okBox}>
            <Text style={styles.okText}>{success}</Text>
          </View>
        ) : null}

        {callPrompt ? (
          <View style={styles.onCallBox}>
            <Text style={styles.onCallTitle}>
              On call · {formatCallDuration(callForm.durationSeconds)}
            </Text>
            <Text style={styles.fieldLabel}>Call notes</Text>
            <TextInput
              style={styles.notesInput}
              value={callForm.notes}
              onChangeText={(notes) => setCallForm((f) => ({ ...f, notes }))}
              placeholder="What are you discussing?"
              placeholderTextColor="#9ca3af"
              multiline
            />
            <Pressable
              style={styles.saveCallBtn}
              onPress={() => void saveCall()}
              disabled={savingCall}
            >
              <Text style={styles.saveCallText}>
                {savingCall ? 'Saving…' : 'Save call'}
              </Text>
            </Pressable>
          </View>
        ) : null}

        <View style={styles.tabBar}>
          {TABS.map((t) => {
            const count = tabCount(t.key);
            const active = tab === t.key;
            return (
              <Pressable
                key={t.key}
                style={[styles.tab, active && styles.tabActive]}
                onPress={() => setTab(t.key)}
              >
                <Text style={[styles.tabText, active && styles.tabTextActive]}>
                  {t.label}
                  {count != null && count > 0 ? ` (${count})` : ''}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {tab === 'overview' ? (
          <View style={styles.section}>
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Details</Text>
              <FilterSelect
                label="Status"
                value={lead.status}
                options={statusOptions}
                onChange={(v) => {
                  if (v) void saveLead({ status: v as LeadStatus });
                }}
                fullWidth
              />
              <TextField
                label="Company"
                value={companyName}
                onChangeText={setCompanyName}
                onEndEditing={() => {
                  if (companyName !== (lead.companyName ?? '')) {
                    void saveLead({ companyName });
                  }
                }}
              />
              <TextField
                label="Source"
                value={source}
                onChangeText={setSource}
                onEndEditing={() => {
                  if (source !== (lead.source ?? '')) {
                    void saveLead({ source });
                  }
                }}
              />
              <Text style={styles.fieldLabel}>Summary</Text>
              <TextInput
                style={styles.summaryInput}
                value={remarksSummary}
                onChangeText={setRemarksSummary}
                onEndEditing={() => {
                  if (remarksSummary !== (lead.remarksSummary ?? '')) {
                    void saveLead({ remarksSummary });
                  }
                }}
                multiline
                numberOfLines={3}
                placeholderTextColor="#9ca3af"
              />
            </View>

            {canAssign ? (
              <View style={styles.card}>
                <Text style={styles.cardTitle}>Assignment</Text>
                <Text style={styles.muted}>
                  Currently:{' '}
                  <Text style={styles.strong}>
                    {lead.assignedTo?.fullName ?? 'Unassigned'}
                  </Text>
                </Text>
                {lead.assignedTo && lead.assignedAt ? (
                  <Text style={styles.mutedSmall}>
                    Assigned {new Date(lead.assignedAt).toLocaleString('en-IN')}
                  </Text>
                ) : null}
                <FilterSelect
                  label="Teammate"
                  value={assignTo}
                  options={assignOptions}
                  allLabel="Select teammate…"
                  onChange={setAssignTo}
                  fullWidth
                />
                <Pressable
                  style={[styles.primaryBtn, !assignTo && styles.btnDisabled]}
                  disabled={!assignTo}
                  onPress={() => setAssignConfirm(true)}
                >
                  <Text style={styles.primaryBtnText}>
                    {lead.assignedTo ? 'Reassign' : 'Assign'}
                  </Text>
                </Pressable>
              </View>
            ) : null}

            <View style={styles.card}>
              <Text style={styles.cardTitle}>Activity on this lead</Text>
              <View style={styles.statRow}>
                {(
                  [
                    ['remarks', 'Remarks', remarks.length],
                    ['calls', 'Calls', calls.length],
                    ['followups', 'Follow-ups', followUps.length],
                  ] as const
                ).map(([key, label, count]) => (
                  <Pressable
                    key={key}
                    style={styles.statBox}
                    onPress={() => setTab(key)}
                  >
                    <Text style={styles.statNum}>{count}</Text>
                    <Text style={styles.statLabel}>{label}</Text>
                  </Pressable>
                ))}
              </View>
              {followUps[0] ? (
                <Text style={styles.mutedSmall}>
                  Next follow-up:{' '}
                  <Text
                    style={styles.link}
                    onPress={() => setTab('followups')}
                  >
                    {new Date(followUps[0].scheduledAt).toLocaleString('en-IN')}
                  </Text>
                </Text>
              ) : null}
            </View>
          </View>
        ) : null}

        {tab === 'remarks' ? (
          <View style={styles.section}>
            <View style={styles.card}>
              <TextInput
                style={styles.remarkInput}
                value={note}
                onChangeText={setNote}
                placeholder="Add a timestamped note…"
                placeholderTextColor="#9ca3af"
                multiline
              />
              <Pressable style={styles.primaryBtn} onPress={() => void addRemark()}>
                <Text style={styles.primaryBtnText}>Add</Text>
              </Pressable>
            </View>
            {remarks.length === 0 ? (
              <Text style={styles.empty}>No remarks yet.</Text>
            ) : (
              remarks.map((r) => (
                <View key={r._id} style={styles.listCard}>
                  <Text style={styles.remarkBody}>{r.body}</Text>
                  <Text style={styles.listMeta}>
                    {r.userId?.fullName} ·{' '}
                    {new Date(r.createdAt).toLocaleString('en-IN')} · {r.type}
                  </Text>
                </View>
              ))
            )}
          </View>
        ) : null}

        {tab === 'calls' ? (
          <View style={styles.section}>
            {videoMeetings.length > 0 ? (
              <>
                <Text style={styles.sectionEyebrow}>Video meetings</Text>
                {videoMeetings.map((m) => (
                  <View key={m._id} style={styles.videoCard}>
                    <View style={styles.callRowHead}>
                      <View style={styles.flex}>
                        <Text style={styles.videoBadge}>Video</Text>
                        <Text style={styles.callUser}>{m.createdBy?.fullName}</Text>
                        <Text style={styles.listMeta}>
                          {new Date(m.startTime).toLocaleString('en-IN')}
                          {m.outcome ? ` · ${m.outcome}` : ''}
                          {m.status === 'active' ? ' · Live' : ''}
                        </Text>
                        {m.summary ? (
                          <Text style={styles.callNotes}>{m.summary}</Text>
                        ) : m.notes ? (
                          <Text style={styles.callNotes}>{m.notes}</Text>
                        ) : null}
                      </View>
                      <Text style={styles.durationBadge}>
                        {formatCallDuration(m.durationSeconds)}
                      </Text>
                    </View>
                  </View>
                ))}
              </>
            ) : null}
            {videoMeetings.length > 0 ? (
              <Text style={styles.sectionEyebrow}>Phone calls</Text>
            ) : null}
            {calls.length === 0 && videoMeetings.length === 0 ? (
              <Text style={styles.empty}>No calls logged yet.</Text>
            ) : (
              calls.map((c) => (
                <View key={c._id} style={styles.listCard}>
                  <View style={styles.callRowHead}>
                    <View style={styles.flex}>
                      <Text style={styles.callUser}>{c.userId?.fullName}</Text>
                      <Text style={styles.listMeta}>
                        {new Date(c.startedAt).toLocaleString('en-IN')}
                        {c.outcome ? ` · ${c.outcome.replace(/_/g, ' ')}` : ''}
                      </Text>
                      {c.notes ? (
                        <Text style={styles.callNotes}>{c.notes}</Text>
                      ) : null}
                    </View>
                    <Text style={styles.durationBadgeGreen}>
                      {formatCallDuration(c.durationSeconds)}
                    </Text>
                  </View>
                </View>
              ))
            )}
          </View>
        ) : null}

        {tab === 'followups' ? (
          <View style={styles.section}>
            <View style={styles.card}>
              <DateTimeField label="Schedule" value={fuDate} onChange={setFuDate} />
              <TextField label="Note" value={fuNote} onChangeText={setFuNote} />
              <FilterSelect
                label="Label"
                value={fuLabel}
                options={labelOptions}
                onChange={(v) => v && setFuLabel(v as FollowUpLabel)}
                fullWidth
              />
              <Pressable
                style={[styles.primaryBtn, !fuDate && styles.btnDisabled]}
                disabled={!fuDate}
                onPress={() => void scheduleFollowUp()}
              >
                <Text style={styles.primaryBtnText}>Schedule</Text>
              </Pressable>
            </View>
            {followUps.length === 0 ? (
              <Text style={styles.empty}>No follow-ups yet.</Text>
            ) : (
              followUps.map((f) => (
                <View key={f._id} style={styles.listCard}>
                  <View style={styles.fuHead}>
                    <View style={styles.flex}>
                      <Text style={styles.fuWhen}>
                        {new Date(f.scheduledAt).toLocaleString('en-IN')}
                      </Text>
                      {f.note ? <Text style={styles.callNotes}>{f.note}</Text> : null}
                    </View>
                    <View style={styles.fuBadges}>
                      <FollowUpLabelBadge label={f.label} />
                      <Text
                        style={[
                          styles.statusBadge,
                          f.status === 'COMPLETED' && styles.statusDone,
                          f.status === 'MISSED' && styles.statusMissed,
                        ]}
                      >
                        {f.status}
                      </Text>
                    </View>
                  </View>
                  <FilterSelect
                    label="Change label"
                    value={f.label ?? DEFAULT_FOLLOW_UP_LABEL}
                    options={labelOptions}
                    onChange={(v) => {
                      if (v) void patchFollowUp(f._id, { label: v as FollowUpLabel });
                    }}
                    fullWidth
                  />
                  {f.status === 'PENDING' ? (
                    <Pressable
                      style={styles.markDoneBtn}
                      onPress={() =>
                        void patchFollowUp(f._id, { status: 'COMPLETED' })
                      }
                    >
                      <Text style={styles.markDoneText}>Mark done</Text>
                    </Pressable>
                  ) : null}
                </View>
              ))
            )}
          </View>
        ) : null}
      </ScrollView>

      <CallLogModal
        visible={callPrompt !== null && callEnded && !savingCall}
        contactName={lead.name}
        phone={lead.phone}
        durationSeconds={callForm.durationSeconds}
        callEnded={callEnded}
        outcome={callForm.outcome}
        notes={callForm.notes}
        saving={savingCall}
        onOutcomeChange={(outcome) => setCallForm((f) => ({ ...f, outcome }))}
        onNotesChange={(notes) => setCallForm((f) => ({ ...f, notes }))}
        onSave={() => void saveCall()}
        onClose={() => void closeCallPrompt()}
      />

      <Modal visible={assignConfirm} transparent animationType="fade">
        <View style={styles.modalBg}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>
              {lead.assignedTo ? 'Confirm reassignment' : 'Confirm assignment'}
            </Text>
            <Text style={styles.modalSub}>
              {lead.assignedTo
                ? `Reassign ${lead.name} to ${assignable.find((u) => u._id === assignTo)?.fullName ?? 'teammate'}?`
                : `Assign ${lead.name} to ${assignable.find((u) => u._id === assignTo)?.fullName ?? 'teammate'}?`}
            </Text>
            <View style={styles.modalActions}>
              <Pressable style={styles.primaryBtn} onPress={() => void assign()}>
                <Text style={styles.primaryBtnText}>Confirm</Text>
              </Pressable>
              <Pressable
                style={styles.outlineBtn}
                onPress={() => setAssignConfirm(false)}
              >
                <Text style={styles.outlineBtnText}>Cancel</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </WorkspaceShell>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingHorizontal: 16, paddingBottom: 28 },
  boot: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  bootText: { marginTop: 12, fontSize: 13, color: colors.muted },
  backLink: { fontSize: 13, fontWeight: '600', color: colors.accent, marginBottom: 8 },
  title: { fontSize: 22, fontWeight: '700', color: colors.foreground },
  sub: { marginTop: 4, fontSize: 13, color: colors.muted, lineHeight: 19 },
  created: { marginTop: 4, fontSize: 11, color: colors.muted },
  actionRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 14 },
  liveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#fecaca',
    backgroundColor: '#fef2f2',
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  liveDot: { color: '#ef4444', fontSize: 10 },
  liveText: { fontSize: 13, fontWeight: '700', color: '#991b1b' },
  callBtn: {
    borderRadius: 10,
    backgroundColor: colors.accent,
    paddingHorizontal: 18,
    paddingVertical: 10,
  },
  callBtnText: { color: '#fff', fontSize: 14, fontWeight: '700' },
  videoBtn: {
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.accent,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  videoBtnText: { color: colors.accent, fontSize: 14, fontWeight: '700' },
  endBtn: {
    borderRadius: 10,
    backgroundColor: '#dc2626',
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  endBtnText: { color: '#fff', fontSize: 14, fontWeight: '700' },
  btnDisabled: { opacity: 0.5 },
  errBox: {
    marginTop: 10,
    borderRadius: 10,
    backgroundColor: 'rgba(196,92,92,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(196,92,92,0.2)',
    padding: 10,
  },
  errText: { fontSize: 13, color: colors.danger },
  okBox: {
    marginTop: 10,
    borderRadius: 10,
    backgroundColor: '#ecfdf5',
    borderWidth: 1,
    borderColor: '#a7f3d0',
    padding: 10,
  },
  okText: { fontSize: 13, color: '#047857' },
  onCallBox: {
    marginTop: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#fecaca',
    backgroundColor: '#fef2f2',
    padding: 12,
    gap: 8,
  },
  onCallTitle: { fontSize: 14, fontWeight: '700', color: '#991b1b' },
  fieldLabel: { fontSize: 11, color: colors.muted, marginTop: 4 },
  notesInput: {
    borderWidth: 1,
    borderColor: '#fecaca',
    borderRadius: 10,
    backgroundColor: '#fff',
    padding: 10,
    fontSize: 13,
    minHeight: 72,
    textAlignVertical: 'top',
  },
  saveCallBtn: {
    alignSelf: 'flex-start',
    backgroundColor: '#dc2626',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  saveCallText: { color: '#fff', fontWeight: '700', fontSize: 13 },
  tabBar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 16,
    marginBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.cardBorder,
    paddingBottom: 8,
  },
  tab: { paddingHorizontal: 10, paddingVertical: 8, borderRadius: 8 },
  tabActive: { backgroundColor: `${colors.accentSoft}66` },
  tabText: { fontSize: 13, color: colors.muted, fontWeight: '500' },
  tabTextActive: { color: colors.accent, fontWeight: '700' },
  section: { gap: 10 },
  card: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    backgroundColor: colors.card,
    padding: 14,
    gap: 10,
  },
  cardTitle: { fontSize: 14, fontWeight: '700', color: colors.foreground },
  summaryInput: {
    borderWidth: 1,
    borderColor: colors.cardBorder,
    borderRadius: 10,
    backgroundColor: colors.inputFill,
    padding: 10,
    fontSize: 14,
    minHeight: 80,
    textAlignVertical: 'top',
    color: colors.foreground,
  },
  muted: { fontSize: 13, color: colors.muted },
  mutedSmall: { fontSize: 11, color: colors.muted, marginTop: 4 },
  strong: { fontWeight: '600', color: colors.foreground },
  primaryBtn: {
    borderRadius: 10,
    backgroundColor: colors.accent,
    paddingVertical: 12,
    alignItems: 'center',
  },
  primaryBtnText: { fontSize: 14, fontWeight: '700', color: '#fff' },
  statRow: { flexDirection: 'row', gap: 8 },
  statBox: {
    flex: 1,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    backgroundColor: colors.background,
    paddingVertical: 12,
    alignItems: 'center',
  },
  statNum: { fontSize: 18, fontWeight: '700' },
  statLabel: { fontSize: 11, color: colors.muted, marginTop: 2 },
  link: { color: colors.accent, fontWeight: '600' },
  remarkInput: {
    borderWidth: 1,
    borderColor: colors.cardBorder,
    borderRadius: 10,
    backgroundColor: colors.inputFill,
    padding: 10,
    fontSize: 14,
    minHeight: 72,
    textAlignVertical: 'top',
  },
  listCard: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    backgroundColor: colors.card,
    padding: 12,
    gap: 8,
  },
  remarkBody: { fontSize: 14, color: colors.foreground, lineHeight: 20 },
  listMeta: { fontSize: 11, color: colors.muted },
  empty: {
    textAlign: 'center',
    paddingVertical: 24,
    fontSize: 13,
    color: colors.muted,
  },
  sectionEyebrow: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.muted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  videoCard: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#ddd6fe',
    backgroundColor: '#f5f3ff',
    padding: 12,
  },
  callRowHead: { flexDirection: 'row', justifyContent: 'space-between', gap: 10 },
  flex: { flex: 1, minWidth: 0 },
  videoBadge: {
    alignSelf: 'flex-start',
    fontSize: 10,
    fontWeight: '800',
    color: '#5b21b6',
    backgroundColor: '#ede9fe',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 4,
  },
  callUser: { fontSize: 14, fontWeight: '600' },
  callNotes: { marginTop: 4, fontSize: 12, color: colors.muted },
  durationBadge: {
    fontSize: 12,
    fontWeight: '700',
    color: '#5b21b6',
    backgroundColor: '#ede9fe',
    borderWidth: 1,
    borderColor: '#ddd6fe',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 6,
  },
  durationBadgeGreen: {
    fontSize: 12,
    fontWeight: '700',
    color: '#047857',
    backgroundColor: '#ecfdf5',
    borderWidth: 1,
    borderColor: '#a7f3d0',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 6,
  },
  fuHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
    alignItems: 'flex-start',
  },
  fuWhen: { fontSize: 14, fontWeight: '600' },
  fuBadges: { alignItems: 'flex-end', gap: 6 },
  statusBadge: {
    fontSize: 10,
    fontWeight: '700',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
    backgroundColor: `${colors.accentSoft}66`,
    color: colors.foreground,
  },
  statusDone: { backgroundColor: '#d1fae5', color: '#047857' },
  statusMissed: { backgroundColor: '#ffe4e6', color: '#9f1239' },
  markDoneBtn: {
    alignSelf: 'flex-start',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#6ee7b7',
    backgroundColor: '#ecfdf5',
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  markDoneText: { fontSize: 12, fontWeight: '600', color: '#047857' },
  modalBg: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.35)',
    justifyContent: 'center',
    padding: 24,
  },
  modalCard: {
    backgroundColor: colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    padding: 20,
    gap: 12,
  },
  modalTitle: { fontSize: 17, fontWeight: '700' },
  modalSub: { fontSize: 13, color: colors.muted, lineHeight: 19 },
  modalActions: { gap: 8, marginTop: 4 },
  outlineBtn: {
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    paddingVertical: 12,
    alignItems: 'center',
    backgroundColor: colors.background,
  },
  outlineBtnText: { fontSize: 14, fontWeight: '600' },
});
