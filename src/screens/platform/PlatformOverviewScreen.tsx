import { useCallback, useEffect, useRef, useState } from 'react';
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
import { FilterSelect } from '../../components/ui/FilterSelect';
import { PlatformShell } from '../../components/platform/PlatformShell';
import { ListPagination } from '../../components/platform/ListPagination';
import { StatCard } from '../../components/platform/StatCard';
import { useAuth } from '../../context/AuthContext';
import { asPagedResponse } from '../../lib/pagination';
import {
  PLATFORM_PAGE_SIZE,
  type CompanyStatus,
  type PlatformCompany,
  type PlatformDashboard,
  type PagedResponse,
  type SubscriptionStatus,
} from '../../lib/platform-types';
import type { PlatformStackParamList } from '../../navigation/platform-types';
import { apiJson, ApiError } from '../../services/api';
import { colors } from '../../theme/colors';

type Props = NativeStackScreenProps<PlatformStackParamList, 'Overview'>;

const COMPANY_STATUSES: { value: CompanyStatus; label: string }[] = [
  { value: 'ACTIVE', label: 'Active' },
  { value: 'SUSPENDED', label: 'Suspended' },
  { value: 'CANCELLED', label: 'Cancelled' },
];

const SUBSCRIPTION_STATUSES: { value: SubscriptionStatus; label: string }[] = [
  { value: 'TRIAL', label: 'Trial' },
  { value: 'ACTIVE', label: 'Active' },
  { value: 'GRACE', label: 'Grace' },
  { value: 'EXPIRED', label: 'Expired' },
  { value: 'CANCELLED', label: 'Cancelled' },
];

function rupees(paise?: number) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format((paise ?? 0) / 100);
}

export function PlatformOverviewScreen({ navigation }: Props) {
  const { logout } = useAuth();
  const [dashboard, setDashboard] = useState<PlatformDashboard | null>(null);
  const [companies, setCompanies] = useState<PagedResponse<PlatformCompany> | null>(
    null,
  );
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<CompanyStatus | ''>('');
  const [subscriptionStatus, setSubscriptionStatus] = useState<
    SubscriptionStatus | ''
  >('');
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const scrollRef = useRef<ScrollView>(null);
  const listAnchorY = useRef(0);

  const load = useCallback(async () => {
    setErr(null);
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: String(PLATFORM_PAGE_SIZE),
      });
      if (search.trim()) params.set('search', search.trim());
      if (status) params.set('status', status);
      if (subscriptionStatus) params.set('subscriptionStatus', subscriptionStatus);

      const [dashboardData, companyData] = await Promise.all([
        apiJson<PlatformDashboard>('/platform/dashboard'),
        apiJson<PagedResponse<PlatformCompany> | PlatformCompany[]>(
          `/platform/companies?${params}`,
        ),
      ]);
      const paged = asPagedResponse(companyData);
      if (paged.page !== page) {
        setPage(paged.page);
        return;
      }
      setDashboard(dashboardData);
      setCompanies(paged);
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : 'Failed to load platform console');
    }
  }, [page, search, status, subscriptionStatus]);

  useEffect(() => {
    setLoading(true);
    void load().finally(() => setLoading(false));
  }, [load]);

  async function onRefresh() {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }

  async function onSignOut() {
    await logout();
    navigation.getParent()?.reset({ index: 0, routes: [{ name: 'Login' }] });
  }

  const rows = companies?.items ?? [];

  function goToPage(next: number) {
    setPage(next);
    scrollRef.current?.scrollTo({
      y: Math.max(0, listAnchorY.current - 8),
      animated: true,
    });
  }

  return (
    <PlatformShell
      active="overview"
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
        <Text style={styles.title}>Platform overview</Text>
        <Text style={styles.desc}>
          Monitor tenants, revenue, and activity across the IntefAI CRM SaaS estate.
        </Text>

        {err ? (
          <View style={styles.alert}>
            <Text style={styles.alertText}>{err}</Text>
          </View>
        ) : null}

        {loading && !dashboard ? (
          <ActivityIndicator color={colors.accent} style={styles.loader} />
        ) : (
          <>
            <View style={styles.stats}>
              <StatCard
                label="Companies"
                value={dashboard?.companies.total ?? 0}
                sub={`${dashboard?.companies.active ?? 0} active`}
              />
              <StatCard
                label="Revenue MTD"
                value={rupees(dashboard?.revenuePaise.thisMonth)}
                sub="Manual + gateway payments"
              />
              <StatCard
                label="Total leads"
                value={dashboard?.activity.totalLeads ?? 0}
                sub={`${dashboard?.activity.leadsThisMonth ?? 0} this month`}
              />
              <StatCard
                label="Calls this month"
                value={dashboard?.activity.callsThisMonth ?? 0}
                sub={`${dashboard?.activity.totalUsers ?? 0} tenant users`}
              />
            </View>

            <View
              style={styles.panel}
              onLayout={(e) => {
                listAnchorY.current = e.nativeEvent.layout.y;
              }}
            >
              <View style={styles.panelHead}>
                <View style={styles.panelHeadText}>
                  <Text style={styles.panelTitle}>Companies / Tenants</Text>
                  <Text style={styles.panelDesc}>
                    Search and filter the tenant list without loading every
                    account at once.
                  </Text>
                </View>
                <Pressable onPress={() => navigation.navigate('Companies')}>
                  <Text style={styles.panelLink}>Manage all →</Text>
                </Pressable>
              </View>

              <View style={styles.filters}>
                <View style={styles.searchWrap}>
                  <Text style={styles.fieldLabel}>Search</Text>
                  <TextInput
                    style={styles.search}
                    value={search}
                    onChangeText={(v) => {
                      setSearch(v);
                      setPage(1);
                    }}
                    placeholder="Name, slug, or owner email"
                    placeholderTextColor="#9ca3af"
                  />
                </View>
                <View style={styles.filterRow}>
                  <FilterSelect
                    label="Company status"
                    value={status}
                    allLabel="All statuses"
                    options={COMPANY_STATUSES}
                    onChange={(v) => {
                      setStatus(v);
                      setPage(1);
                    }}
                  />
                  <FilterSelect
                    label="Subscription"
                    value={subscriptionStatus}
                    allLabel="All subscriptions"
                    options={SUBSCRIPTION_STATUSES}
                    onChange={(v) => {
                      setSubscriptionStatus(v);
                      setPage(1);
                    }}
                  />
                </View>
              </View>

              {rows.length === 0 && !loading ? (
                <Text style={styles.empty}>No companies match these filters.</Text>
              ) : null}

              {rows.map((c) => (
                <View key={c._id} style={styles.row}>
                  <View style={styles.rowMain}>
                    <Text style={styles.companyName}>{c.name}</Text>
                    <Text style={styles.companySlug}>{c.slug}</Text>
                  </View>
                  <Text style={styles.rowMeta}>{c.ownerEmail}</Text>
                  <View style={styles.rowBottom}>
                    <Text style={styles.plan}>
                      {c.subscription?.plan?.name ?? '—'}
                    </Text>
                    <View style={styles.badge}>
                      <Text style={styles.badgeText}>
                        {c.subscription?.status ?? c.status}
                      </Text>
                    </View>
                    <Text style={styles.users}>{c.userCount} users</Text>
                  </View>
                </View>
              ))}

              {companies ? (
                <ListPagination
                  page={companies.page}
                  pages={companies.pages}
                  total={companies.total}
                  limit={companies.limit}
                  onPageChange={goToPage}
                  disabled={loading}
                  itemLabel="companies"
                />
              ) : null}
            </View>
          </>
        )}
      </ScrollView>
    </PlatformShell>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: 16, paddingBottom: 32 },
  title: { fontSize: 24, fontWeight: '700', color: colors.foreground },
  desc: { marginTop: 8, fontSize: 14, lineHeight: 22, color: colors.muted },
  alert: {
    marginTop: 16,
    backgroundColor: 'rgba(196, 92, 92, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(196, 92, 92, 0.2)',
    borderRadius: 10,
    padding: 12,
  },
  alertText: { fontSize: 13, color: colors.danger },
  loader: { marginTop: 32 },
  stats: {
    marginTop: 20,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  panel: {
    marginTop: 24,
    backgroundColor: colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    overflow: 'hidden',
  },
  panelHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.cardBorder,
    gap: 12,
  },
  panelHeadText: { flex: 1 },
  panelTitle: { fontSize: 17, fontWeight: '600', color: colors.foreground },
  panelDesc: { marginTop: 4, fontSize: 13, color: colors.muted, lineHeight: 18 },
  panelLink: { fontSize: 13, fontWeight: '600', color: colors.accent },
  filters: {
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.cardBorder,
    gap: 12,
  },
  searchWrap: {},
  fieldLabel: {
    fontSize: 12,
    fontWeight: '500',
    color: colors.muted,
    marginBottom: 6,
  },
  filterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  search: {
    borderWidth: 1,
    borderColor: colors.cardBorder,
    backgroundColor: colors.inputFill,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontSize: 14,
    color: colors.foreground,
  },
  empty: {
    padding: 20,
    textAlign: 'center',
    fontSize: 14,
    color: colors.muted,
  },
  row: {
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderTopWidth: 1,
    borderTopColor: colors.cardBorder,
  },
  rowMain: {},
  companyName: { fontSize: 15, fontWeight: '600', color: colors.foreground },
  companySlug: { marginTop: 2, fontSize: 12, color: colors.muted },
  rowMeta: { marginTop: 6, fontSize: 13, color: colors.muted },
  rowBottom: {
    marginTop: 8,
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  plan: { fontSize: 13, color: colors.foreground, fontWeight: '500' },
  badge: {
    backgroundColor: colors.background,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  badgeText: { fontSize: 11, fontWeight: '600', color: colors.muted },
  users: { marginLeft: 'auto', fontSize: 12, color: colors.muted },
});
