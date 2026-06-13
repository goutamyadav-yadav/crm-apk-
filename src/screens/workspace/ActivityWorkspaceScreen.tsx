import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { ActivityLogCard } from '../../components/activity/ActivityLogCard';
import { ListPagination } from '../../components/platform/ListPagination';
import { WorkspaceShell } from '../../components/workspace/WorkspaceShell';
import { useAuth } from '../../context/AuthContext';
import {
  ACTIVITY_PAGE_LIMIT,
  type ActivityLogPagedResponse,
} from '../../lib/activity-types';
import { apiJson, ApiError } from '../../services/api';
import { colors } from '../../theme/colors';

export function ActivityWorkspaceScreen() {
  const { effectiveNav } = useAuth();
  const canAccess = effectiveNav.includes('activity');

  const [data, setData] = useState<ActivityLogPagedResponse | null>(null);
  const [page, setPage] = useState(1);
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    setErr(null);
    try {
      const res = await apiJson<ActivityLogPagedResponse>(
        `/activity?page=${page}&limit=${ACTIVITY_PAGE_LIMIT}`,
      );
      setData(res);
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : 'Failed to load activity');
    }
  }, [page]);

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

  async function onRefresh() {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }

  const pages = data
    ? Math.max(1, Math.ceil(data.total / data.limit))
    : 1;

  if (!canAccess) {
    return (
      <WorkspaceShell screen="Activity">
        <View style={styles.denied}>
          <Text style={styles.pageTitle}>Activity log</Text>
          <Text style={styles.pageSub}>
            Audit trail for security and coaching (admins).
          </Text>
          <Text style={styles.deniedText}>
            Only company admins can view the activity log.
          </Text>
        </View>
      </WorkspaceShell>
    );
  }

  if (loading && !data) {
    return (
      <WorkspaceShell screen="Activity">
        <View style={styles.boot}>
          <Text style={styles.pageTitle}>Activity log</Text>
          <Text style={styles.pageSub}>
            Audit trail for security and coaching (admins).
          </Text>
          <ActivityIndicator color={colors.accent} style={styles.loader} />
        </View>
      </WorkspaceShell>
    );
  }

  return (
    <WorkspaceShell screen="Activity">
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => void onRefresh()} />
        }
      >
        <Text style={styles.pageTitle}>Activity log</Text>
        <Text style={styles.pageSub}>
          Audit trail for security and coaching (admins).
        </Text>

        {err ? <Text style={styles.err}>{err}</Text> : null}

        <View style={styles.listCard}>
          {loading && !data?.items.length ? (
            <ActivityIndicator color={colors.accent} style={styles.loader} />
          ) : null}
          {!loading && data?.items.length === 0 ? (
            <Text style={styles.empty}>No activity yet.</Text>
          ) : null}
          {data?.items.map((row, i) => (
            <ActivityLogCard
              key={row._id ?? `${row.createdAt}-${i}`}
              row={row}
            />
          ))}
          {data && data.total > 0 ? (
            <ListPagination
              page={data.page}
              pages={pages}
              total={data.total}
              limit={ACTIVITY_PAGE_LIMIT}
              itemLabel="entries"
              onPageChange={setPage}
              disabled={loading}
            />
          ) : null}
        </View>
      </ScrollView>
    </WorkspaceShell>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingHorizontal: 16, paddingBottom: 28 },
  boot: { paddingHorizontal: 16, paddingTop: 8 },
  denied: { paddingHorizontal: 16, paddingTop: 8 },
  pageTitle: { fontSize: 22, fontWeight: '700', color: colors.foreground },
  pageSub: { marginTop: 4, marginBottom: 12, fontSize: 13, color: colors.muted },
  loader: { marginVertical: 24 },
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
    marginBottom: 10,
    padding: 10,
    borderRadius: 8,
    backgroundColor: 'rgba(196,92,92,0.08)',
  },
  listCard: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    backgroundColor: colors.card,
    paddingHorizontal: 12,
    minHeight: 80,
  },
  empty: {
    padding: 24,
    textAlign: 'center',
    fontSize: 13,
    color: colors.muted,
  },
});
