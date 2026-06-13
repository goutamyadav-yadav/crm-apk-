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
import { WorkspaceShell } from '../../components/workspace/WorkspaceShell';
import { useAuth } from '../../context/AuthContext';
import { formatCallDuration } from '../../lib/format-duration';
import { liveCallRoleLabel, type TeamLiveRow } from '../../lib/live-calls-types';
import { apiJson, ApiError } from '../../services/api';
import { colors } from '../../theme/colors';

const REFRESH_MS = 10_000;

function formatLastUpdated(d: Date): string {
  return d.toLocaleTimeString('en-IN', {
    hour: 'numeric',
    minute: '2-digit',
    second: '2-digit',
  });
}

function StatCard({
  label,
  value,
  tone,
}: {
  label: string;
  value: number;
  tone: 'onCall' | 'available';
}) {
  return (
    <View
      style={[
        styles.statCard,
        tone === 'onCall' ? styles.statOnCall : styles.statAvailable,
      ]}
    >
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={styles.statValue}>{value}</Text>
    </View>
  );
}

function MemberCard({ row, onCall }: { row: TeamLiveRow; onCall: boolean }) {
  const call = row.activeCall;
  const contact =
    call?.leadName ?? call?.contactName ?? (onCall ? 'Contact' : null);
  const phone = call?.leadPhone ?? call?.phone;

  return (
    <View
      style={[styles.memberCard, onCall && styles.memberCardOnCall]}
    >
      <View style={styles.memberMain}>
        <View style={styles.nameRow}>
          <Text style={styles.memberName} numberOfLines={1}>
            {row.fullName}
          </Text>
          <View
            style={[
              styles.badge,
              onCall ? styles.badgeOnCall : styles.badgeAvailable,
            ]}
          >
            <Text
              style={[
                styles.badgeText,
                onCall ? styles.badgeTextOnCall : styles.badgeTextAvailable,
              ]}
            >
              {onCall ? 'ON CALL' : 'AVAILABLE'}
            </Text>
          </View>
        </View>
        <Text style={styles.memberMeta} numberOfLines={2}>
          {row.email}
          {row.designation ? ` · ${row.designation}` : ''}
          {` · ${liveCallRoleLabel(row.role)}`}
        </Text>
      </View>
      {onCall && call ? (
        <View style={styles.callMeta}>
          <Text style={styles.elapsed}>
            {formatCallDuration(call.elapsedSeconds)}
          </Text>
          {contact || phone ? (
            <Text style={styles.callContact} numberOfLines={1}>
              {contact}
              {phone ? ` · ${phone}` : ''}
            </Text>
          ) : null}
          <Text style={styles.callStarted}>
            Started{' '}
            {new Date(call.startedAt).toLocaleTimeString('en-IN', {
              hour: '2-digit',
              minute: '2-digit',
            })}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

function MemberSection({
  title,
  empty,
  rows,
  onCall,
  showPulse,
}: {
  title: string;
  empty: string;
  rows: TeamLiveRow[];
  onCall: boolean;
  showPulse?: boolean;
}) {
  return (
    <View style={styles.section}>
      <View style={styles.sectionHead}>
        {showPulse ? <View style={styles.pulseDot} /> : null}
        <Text style={[styles.sectionTitle, !onCall && styles.sectionTitleMuted]}>
          {title}
        </Text>
      </View>
      {rows.length === 0 ? (
        <View style={styles.emptyBox}>
          <Text style={styles.emptyText}>{empty}</Text>
        </View>
      ) : (
        <View style={styles.memberList}>
          {rows.map((row) => (
            <MemberCard key={row.userId} row={row} onCall={onCall} />
          ))}
        </View>
      )}
    </View>
  );
}

export function LiveCallsWorkspaceScreen() {
  const { effectiveNav } = useAuth();
  const canAccess = effectiveNav.includes('live-calls');

  const [rows, setRows] = useState<TeamLiveRow[]>([]);
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const load = useCallback(async () => {
    setErr(null);
    try {
      const data = await apiJson<TeamLiveRow[]>('/call-logs/live-status');
      setRows(data);
      setLastUpdated(new Date());
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : 'Failed to load live status');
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
    const id = setInterval(() => void load(), REFRESH_MS);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, [canAccess, load]);

  const onCall = useMemo(() => rows.filter((r) => r.onCall), [rows]);
  const available = useMemo(() => rows.filter((r) => !r.onCall), [rows]);

  async function onRefresh() {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }

  if (!canAccess) {
    return (
      <WorkspaceShell screen="LiveCalls">
        <View style={styles.denied}>
          <Text style={styles.pageTitle}>Live calls</Text>
          <Text style={styles.pageSub}>Team call tracking for admins.</Text>
          <Text style={styles.deniedText}>
            Only company admins can view live call status.
          </Text>
        </View>
      </WorkspaceShell>
    );
  }

  if (loading && rows.length === 0) {
    return (
      <WorkspaceShell screen="LiveCalls">
        <View style={styles.boot}>
          <Text style={styles.pageTitle}>Live calls</Text>
          <Text style={styles.pageSub}>
            See which team members are on a call right now. Auto-refreshes every
            10 seconds.
          </Text>
          <ActivityIndicator color={colors.accent} style={styles.loader} />
        </View>
      </WorkspaceShell>
    );
  }

  return (
    <WorkspaceShell screen="LiveCalls">
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => void onRefresh()} />
        }
      >
        <View style={styles.header}>
          <View style={styles.headerText}>
            <Text style={styles.pageTitle}>Live calls</Text>
            <Text style={styles.pageSub}>
              See which team members are on a call right now. Auto-refreshes
              every 10 seconds.
            </Text>
            {lastUpdated ? (
              <Text style={styles.updated}>
                Last updated {formatLastUpdated(lastUpdated)}
              </Text>
            ) : null}
          </View>
          <Pressable style={styles.refreshBtn} onPress={() => void load()}>
            <Text style={styles.refreshText}>Refresh</Text>
          </Pressable>
        </View>

        {err ? <Text style={styles.err}>{err}</Text> : null}

        <View style={styles.stats}>
          <StatCard label="ON CALL" value={onCall.length} tone="onCall" />
          <StatCard label="AVAILABLE" value={available.length} tone="available" />
        </View>

        <MemberSection
          title={`On call (${onCall.length})`}
          empty="No one is on a call right now."
          rows={onCall}
          onCall
          showPulse
        />

        <MemberSection
          title={`Available (${available.length})`}
          empty="Everyone is on a call."
          rows={available}
          onCall={false}
        />
      </ScrollView>
    </WorkspaceShell>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingHorizontal: 16, paddingBottom: 28 },
  boot: { paddingHorizontal: 16, paddingTop: 8 },
  denied: { paddingHorizontal: 16, paddingTop: 8 },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 12,
  },
  headerText: { flex: 1, minWidth: 0 },
  pageTitle: { fontSize: 22, fontWeight: '700', color: colors.foreground },
  pageSub: { marginTop: 4, fontSize: 13, color: colors.muted, lineHeight: 18 },
  updated: { marginTop: 6, fontSize: 11, color: colors.muted },
  refreshBtn: {
    borderWidth: 1,
    borderColor: colors.cardBorder,
    backgroundColor: colors.card,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  refreshText: { fontSize: 13, fontWeight: '600', color: colors.foreground },
  loader: { marginTop: 32 },
  deniedText: {
    marginTop: 16,
    fontSize: 13,
    color: colors.danger,
    padding: 12,
    borderRadius: 8,
    backgroundColor: 'rgba(196,92,92,0.08)',
  },
  err: {
    fontSize: 13,
    color: colors.danger,
    marginBottom: 10,
    padding: 10,
    borderRadius: 8,
    backgroundColor: 'rgba(196,92,92,0.08)',
  },
  stats: { flexDirection: 'row', gap: 10, marginBottom: 16 },
  statCard: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 1,
    padding: 14,
  },
  statOnCall: {
    borderColor: '#a7f3d0',
    backgroundColor: 'rgba(16,185,129,0.08)',
  },
  statAvailable: {
    borderColor: colors.cardBorder,
    backgroundColor: colors.card,
  },
  statLabel: {
    fontSize: 10,
    fontWeight: '600',
    letterSpacing: 0.5,
    color: colors.muted,
  },
  statValue: {
    marginTop: 4,
    fontSize: 28,
    fontWeight: '700',
    color: colors.foreground,
    fontVariant: ['tabular-nums'],
  },
  section: { marginBottom: 16 },
  sectionHead: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  pulseDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#10b981',
  },
  sectionTitle: { fontSize: 14, fontWeight: '700', color: colors.foreground },
  sectionTitleMuted: { color: colors.muted, fontWeight: '600' },
  emptyBox: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    backgroundColor: colors.card,
    padding: 16,
  },
  emptyText: { fontSize: 13, color: colors.muted, textAlign: 'center' },
  memberList: { gap: 8 },
  memberCard: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    backgroundColor: colors.card,
    padding: 14,
    gap: 10,
  },
  memberCardOnCall: {
    borderColor: '#a7f3d0',
  },
  memberMain: {},
  nameRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
  },
  memberName: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.foreground,
    flexShrink: 1,
  },
  badge: {
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  badgeOnCall: { backgroundColor: '#d1fae5' },
  badgeAvailable: { backgroundColor: '#f1f5f9' },
  badgeText: { fontSize: 9, fontWeight: '700', letterSpacing: 0.4 },
  badgeTextOnCall: { color: '#065f46' },
  badgeTextAvailable: { color: colors.muted },
  memberMeta: { marginTop: 4, fontSize: 11, color: colors.muted, lineHeight: 16 },
  callMeta: {
    borderTopWidth: 1,
    borderTopColor: colors.cardBorder,
    paddingTop: 10,
    alignItems: 'flex-end',
  },
  elapsed: {
    fontSize: 18,
    fontWeight: '700',
    color: '#047857',
    fontVariant: ['tabular-nums'],
  },
  callContact: { marginTop: 4, fontSize: 11, color: colors.muted },
  callStarted: { marginTop: 2, fontSize: 10, color: colors.muted },
});
