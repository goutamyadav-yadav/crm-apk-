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
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { FollowUpLabelBadge } from '../../components/follow-ups/FollowUpLabelBadge';
import { FollowUpSection } from '../../components/follow-ups/FollowUpSection';
import type { FollowUpItem } from '../../components/follow-ups/FollowUpItemCard';
import { FilterSelect } from '../../components/ui/FilterSelect';
import { WorkspaceShell } from '../../components/workspace/WorkspaceShell';
import {
  FOLLOW_UP_CHIP_LABELS,
  FOLLOW_UP_LABEL_FILTER_OPTIONS,
  type FollowUpLabel,
} from '../../lib/follow-up-labels';
import type { WorkspaceStackParamList } from '../../navigation/workspace-types';
import { apiJson, ApiError } from '../../services/api';
import { colors } from '../../theme/colors';

export function FollowUpsWorkspaceScreen() {
  const navigation =
    useNavigation<NativeStackNavigationProp<WorkspaceStackParamList>>();

  const [today, setToday] = useState<FollowUpItem[]>([]);
  const [missed, setMissed] = useState<FollowUpItem[]>([]);
  const [labelFilter, setLabelFilter] = useState<FollowUpLabel | ''>('');
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setErr(null);
    try {
      const [t, m] = await Promise.all([
        apiJson<FollowUpItem[]>('/follow-ups/today'),
        apiJson<FollowUpItem[]>('/follow-ups/missed'),
      ]);
      setToday(t);
      setMissed(m);
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : 'Failed to load follow-ups');
    }
  }, []);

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

  async function updateLabel(id: string, label: FollowUpLabel) {
    setUpdatingId(id);
    setErr(null);
    try {
      await apiJson(`/follow-ups/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ label }),
      });
      setToday((rows) =>
        rows.map((r) => (r._id === id ? { ...r, label } : r)),
      );
      setMissed((rows) =>
        rows.map((r) => (r._id === id ? { ...r, label } : r)),
      );
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : 'Update failed');
    } finally {
      setUpdatingId(null);
    }
  }

  function openLead() {
    navigation.navigate('Leads');
  }

  if (loading && today.length === 0 && missed.length === 0) {
    return (
      <WorkspaceShell screen="FollowUps">
        <View style={styles.boot}>
          <Text style={styles.pageTitle}>Follow-ups</Text>
          <Text style={styles.pageSub}>
            Today's queue and overdue items — use color labels to prioritize.
          </Text>
          <ActivityIndicator
            color={colors.accent}
            style={styles.loader}
            size="large"
          />
        </View>
      </WorkspaceShell>
    );
  }

  return (
    <WorkspaceShell screen="FollowUps">
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => void onRefresh()} />
        }
      >
        <Text style={styles.pageTitle}>Follow-ups</Text>
        <Text style={styles.pageSub}>
          Today's queue and overdue items — use color labels to prioritize.
        </Text>

        {err ? <Text style={styles.err}>{err}</Text> : null}

        <View style={styles.filters}>
          <FilterSelect
            label="Filter by label"
            value={labelFilter}
            options={FOLLOW_UP_LABEL_FILTER_OPTIONS}
            allLabel="All labels"
            onChange={(v) => setLabelFilter((v || '') as FollowUpLabel | '')}
            fullWidth
          />
          <View style={styles.chips}>
            {FOLLOW_UP_CHIP_LABELS.map((l) => (
              <Pressable
                key={l.value}
                onPress={() =>
                  setLabelFilter((cur) => (cur === l.value ? '' : l.value))
                }
              >
                <FollowUpLabelBadge
                  label={l.value}
                  dimmed={Boolean(labelFilter && labelFilter !== l.value)}
                />
              </Pressable>
            ))}
          </View>
        </View>

        <View style={styles.columns}>
          <FollowUpSection
            title="Today (pending)"
            items={today}
            tone="accent"
            labelFilter={labelFilter}
            updatingId={updatingId}
            onLabelChange={(id, label) => void updateLabel(id, label)}
            onOpenLead={openLead}
          />
          <FollowUpSection
            title="Missed / overdue"
            items={missed}
            tone="warning"
            labelFilter={labelFilter}
            updatingId={updatingId}
            onLabelChange={(id, label) => void updateLabel(id, label)}
            onOpenLead={openLead}
          />
        </View>
      </ScrollView>
    </WorkspaceShell>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingHorizontal: 16, paddingBottom: 28 },
  boot: { flex: 1, paddingHorizontal: 16, paddingTop: 8 },
  pageTitle: { fontSize: 22, fontWeight: '700', color: colors.foreground },
  pageSub: { marginTop: 4, marginBottom: 14, fontSize: 13, color: colors.muted },
  loader: { marginTop: 32 },
  err: {
    fontSize: 13,
    color: colors.danger,
    marginBottom: 10,
    padding: 10,
    borderRadius: 8,
    backgroundColor: 'rgba(196,92,92,0.08)',
  },
  filters: { gap: 10, marginBottom: 14 },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  columns: { gap: 12 },
});
