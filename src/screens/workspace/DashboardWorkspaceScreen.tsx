import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { ChartCard } from '../../components/dashboard/ChartCard';
import { MonthlyLeadsChart } from '../../components/dashboard/MonthlyLeadsChart';
import { StatusDistributionChart } from '../../components/dashboard/StatusDistributionChart';
import { StatCard } from '../../components/platform/StatCard';
import { WorkspaceShell } from '../../components/workspace/WorkspaceShell';
import { useAuth } from '../../context/AuthContext';
import type {
  DashboardSummary,
  EmployeePerformanceRow,
  MonthlyLeadsRow,
} from '../../lib/types';
import type { WorkspaceStackParamList } from '../../navigation/workspace-types';
import { apiJson, ApiError } from '../../services/api';
import { colors } from '../../theme/colors';

const SUPPORT_EMAIL = 'solution@intefai.com';

const STAT_TILES: { label: string; key: keyof DashboardSummary }[] = [
  { label: 'Total leads', key: 'totalLeads' },
  { label: 'Hot', key: 'hotLeads' },
  { label: 'Warm', key: 'warmLeads' },
  { label: 'Cold', key: 'coldLeads' },
  { label: 'Converted', key: 'convertedLeads' },
  { label: 'Rejected', key: 'rejectedLeads' },
  { label: 'Follow-up status', key: 'followUpLeads' },
  { label: "Today's calls", key: 'todayCalls' },
];

function showPerformance(role: string | undefined) {
  return (
    role === 'SUPER_ADMIN' || role === 'ADMIN' || role === 'TEAM_LEADER'
  );
}

export function DashboardWorkspaceScreen() {
  const navigation =
    useNavigation<NativeStackNavigationProp<WorkspaceStackParamList>>();
  const { user, effectiveNav } = useAuth();

  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [monthly, setMonthly] = useState<MonthlyLeadsRow[]>([]);
  const [performance, setPerformance] = useState<EmployeePerformanceRow[]>([]);
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    setErr(null);
    try {
      const summaryData = await apiJson<DashboardSummary>('/dashboard/summary');
      setSummary(summaryData);

      try {
        const monthlyData = await apiJson<MonthlyLeadsRow[]>(
          '/dashboard/monthly-leads?months=6',
        );
        setMonthly(monthlyData);
      } catch {
        setMonthly([]);
      }

      if (showPerformance(user?.role)) {
        try {
          const performanceData = await apiJson<EmployeePerformanceRow[]>(
            '/dashboard/employee-performance',
          );
          setPerformance(performanceData);
        } catch {
          setPerformance([]);
        }
      } else {
        setPerformance([]);
      }
    } catch (e) {
      const message = e instanceof ApiError ? e.message : 'Load failed';
      setSummary(null);
      setErr(
        message === 'Forbidden resource'
          ? 'Your account cannot open this workspace dashboard yet. Sign in with your company admin account, or contact IntefAI support to activate your subscription.'
          : message,
      );
    }
  }, [user?.role]);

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

  async function onRefresh() {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }

  const pieData =
    summary &&
    Object.entries(summary.byStatus).map(([name, value]) => ({
      name: name.replace(/_/g, ' '),
      value,
    }));

  const barData = monthly.map((row) => ({
    label: `${row._id.y}-${String(row._id.m).padStart(2, '0')}`,
    leads: row.count,
  }));

  const canBilling = effectiveNav.includes('billing');

  if (err) {
    return (
      <WorkspaceShell screen="Dashboard">
        <View style={styles.errBox}>
          <Text style={styles.errText}>{err}</Text>
          <View style={styles.errActions}>
            {canBilling ? (
              <Pressable onPress={() => navigation.navigate('Billing')}>
                <Text style={styles.errLink}>Open billing</Text>
              </Pressable>
            ) : null}
            <Pressable
              onPress={() => void Linking.openURL(`mailto:${SUPPORT_EMAIL}`)}
            >
              <Text style={styles.errLink}>Contact support</Text>
            </Pressable>
          </View>
        </View>
      </WorkspaceShell>
    );
  }

  return (
    <WorkspaceShell screen="Dashboard">
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => void onRefresh()} />
        }
      >
        <Text style={styles.pageTitle}>Dashboard</Text>
        <Text style={styles.pageSub}>
          Snapshot of leads, calls, and follow-ups — tailored to your role.
        </Text>

        {loading && !summary ? (
          <ActivityIndicator
            color={colors.accent}
            style={styles.loader}
            size="large"
          />
        ) : null}

        {summary?.renewal?.showReminder ? (
          <View style={styles.renewal}>
            <Text style={styles.renewalTitle}>Renewal due soon</Text>
            <Text style={styles.renewalBody}>
              {summary.renewal.planName
                ? `${summary.renewal.planName} has ${summary.renewal.daysRemaining} day${summary.renewal.daysRemaining === 1 ? '' : 's'} left.`
                : `${summary.renewal.daysRemaining} day${summary.renewal.daysRemaining === 1 ? '' : 's'} of access remain.`}
              {summary.renewal.autoRenew
                ? ' Auto-renew is enabled on your account.'
                : ' Recharge in My profile when you are ready.'}
            </Text>
            {canBilling ? (
              <Pressable onPress={() => navigation.navigate('Billing')}>
                <Text style={styles.renewalLink}>Manage subscription</Text>
              </Pressable>
            ) : null}
          </View>
        ) : null}

        {summary ? (
          <>
            <View style={styles.statGrid}>
              {STAT_TILES.map(({ label, key }) => (
                <StatCard
                  key={key}
                  label={label}
                  value={summary[key] as number}
                />
              ))}
            </View>

            <ChartCard title="Lead status distribution">
              <StatusDistributionChart data={pieData ?? []} />
            </ChartCard>

            <ChartCard title="Monthly new leads">
              <MonthlyLeadsChart data={barData} />
            </ChartCard>

            {performance.length > 0 ? (
              <View style={styles.tableCard}>
                <Text style={styles.tableTitle}>Employee performance</Text>
                <View style={styles.tableHead}>
                  <Text style={[styles.th, styles.colName]}>Name</Text>
                  <Text style={[styles.th, styles.colNum]}>Assigned</Text>
                  <Text style={[styles.th, styles.colNum]}>Converted</Text>
                </View>
                {performance.map((row) => (
                  <View key={row.fullName} style={styles.tableRow}>
                    <Text style={[styles.td, styles.colName]} numberOfLines={1}>
                      {row.fullName}
                    </Text>
                    <Text style={[styles.td, styles.colNum]}>{row.total}</Text>
                    <Text style={[styles.td, styles.colNum]}>
                      {row.converted}
                    </Text>
                  </View>
                ))}
              </View>
            ) : null}

            <View style={styles.highlightRow}>
              <View style={[styles.highlight, styles.highlightAccent]}>
                <Text style={styles.highlightTitle}>Today's follow-ups</Text>
                <Text style={styles.highlightValue}>
                  {summary.pendingFollowUpsToday}
                </Text>
                <Text style={styles.highlightSub}>Pending for today</Text>
              </View>
              <View style={[styles.highlight, styles.highlightWarn]}>
                <Text style={styles.highlightTitle}>Missed follow-ups</Text>
                <Text style={[styles.highlightValue, styles.warnValue]}>
                  {summary.missedFollowUps}
                </Text>
                <Text style={styles.highlightSub}>
                  Past due & still pending
                </Text>
              </View>
            </View>
          </>
        ) : null}
      </ScrollView>
    </WorkspaceShell>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingHorizontal: 16, paddingBottom: 28, paddingTop: 4 },
  pageTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: colors.foreground,
  },
  pageSub: {
    marginTop: 4,
    marginBottom: 16,
    fontSize: 13,
    color: colors.muted,
    lineHeight: 20,
  },
  loader: { marginVertical: 40 },
  renewal: {
    backgroundColor: '#e0f2fe',
    borderWidth: 1,
    borderColor: '#bae6fd',
    borderRadius: 12,
    padding: 14,
    marginBottom: 16,
  },
  renewalTitle: { fontSize: 14, fontWeight: '600', color: '#0c4a6e' },
  renewalBody: {
    marginTop: 6,
    fontSize: 13,
    lineHeight: 20,
    color: '#0c4a6e',
  },
  renewalLink: {
    marginTop: 10,
    fontSize: 13,
    fontWeight: '700',
    color: colors.accent,
    textDecorationLine: 'underline',
  },
  statGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 8,
  },
  tableCard: {
    backgroundColor: colors.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    padding: 14,
    marginBottom: 16,
  },
  tableTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.foreground,
    marginBottom: 10,
  },
  tableHead: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: colors.cardBorder,
    paddingBottom: 8,
  },
  tableRow: {
    flexDirection: 'row',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: `${colors.cardBorder}99`,
  },
  th: { fontSize: 12, fontWeight: '600', color: colors.muted },
  td: { fontSize: 14, color: colors.foreground },
  colName: { flex: 1, paddingRight: 8 },
  colNum: { width: 72, textAlign: 'right' },
  highlightRow: { flexDirection: 'row', gap: 10 },
  highlight: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 1,
    padding: 14,
  },
  highlightAccent: {
    backgroundColor: `${colors.accentSoft}66`,
    borderColor: colors.cardBorder,
  },
  highlightWarn: {
    backgroundColor: 'rgba(212, 160, 23, 0.12)',
    borderColor: 'rgba(212, 160, 23, 0.35)',
  },
  highlightTitle: { fontSize: 13, fontWeight: '600', color: colors.foreground },
  highlightValue: {
    marginTop: 8,
    fontSize: 28,
    fontWeight: '700',
    color: colors.accent,
  },
  warnValue: { color: colors.warning },
  highlightSub: { marginTop: 4, fontSize: 11, color: colors.muted },
  errBox: {
    margin: 16,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(196, 92, 92, 0.35)',
    backgroundColor: 'rgba(196, 92, 92, 0.08)',
  },
  errText: { fontSize: 14, lineHeight: 22, color: colors.danger },
  errActions: { flexDirection: 'row', flexWrap: 'wrap', gap: 16, marginTop: 12 },
  errLink: { fontSize: 14, fontWeight: '700', color: colors.accent },
});
