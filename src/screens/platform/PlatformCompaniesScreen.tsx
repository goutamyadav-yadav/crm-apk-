import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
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
import { TextField } from '../../components/ui/TextField';
import {
  PlatformAccountActions,
  type AccountActionHandlers,
} from '../../components/platform/PlatformAccountActions';
import { PlatformRegisterPanel } from '../../components/platform/PlatformRegisterPanel';
import { ListPagination } from '../../components/platform/ListPagination';
import { PlatformShell } from '../../components/platform/PlatformShell';
import { useAuth } from '../../context/AuthContext';
import {
  formatPaymentCell,
  formatPlanCell,
  formatPlatformDate,
  statusLabel,
} from '../../lib/platform-account-format';
import { asPagedResponse } from '../../lib/pagination';
import {
  PLATFORM_PAGE_SIZE,
  type ActivateSignupResponse,
  type CompanyStatus,
  type PagedResponse,
  type PlatformAccount,
  type PlatformAccountSource,
  type PlatformPlan,
  type RecordType,
  type SignupPaymentStatus,
  type SignupRequestStatus,
  type SubscriptionStatus,
} from '../../lib/platform-types';
import type { PlatformStackParamList } from '../../navigation/platform-types';
import { apiJson, ApiError } from '../../services/api';
import { colors } from '../../theme/colors';

type Props = NativeStackScreenProps<PlatformStackParamList, 'Companies'>;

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

const SIGNUP_STATUSES: { value: SignupRequestStatus; label: string }[] = [
  { value: 'PENDING_PAYMENT', label: 'Awaiting payment' },
  { value: 'PENDING_APPROVAL', label: 'Ready to activate' },
  { value: 'REJECTED', label: 'Rejected' },
];

const PAYMENT_STATUSES: { value: SignupPaymentStatus; label: string }[] = [
  { value: 'PAID', label: 'Paid' },
  { value: 'FAILED', label: 'Failed' },
  { value: 'PENDING', label: 'Payment pending' },
  { value: 'NOT_REQUIRED', label: 'No payment (trial)' },
];

const RECORD_TYPES: { value: RecordType; label: string }[] = [
  { value: 'company', label: 'Active companies' },
  { value: 'signup', label: 'Pending registrations' },
];

const SOURCES: { value: PlatformAccountSource; label: string }[] = [
  { value: 'PUBLIC', label: 'Self signup' },
  { value: 'PLATFORM', label: 'Admin registration' },
  { value: 'DIRECT', label: 'Direct (legacy)' },
];

const PAYMENT_METHODS = [
  { value: 'MANUAL_UPI', label: 'UPI' },
  { value: 'MANUAL_BANK', label: 'Bank transfer' },
  { value: 'MANUAL_CASH', label: 'Cash' },
  { value: 'COMPLIMENTARY', label: 'Complimentary' },
] as const;

function generatePassword() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789!@#$';
  let out = '';
  for (let i = 0; i < 12; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

function AccountRow({
  row,
  handlers,
}: {
  row: PlatformAccount;
  handlers: AccountActionHandlers;
}) {
  const plan = formatPlanCell(row);
  const payment = formatPaymentCell(row);

  return (
    <View style={styles.row}>
      <View style={styles.rowSection}>
        <Text style={styles.rowLabel}>Company name</Text>
        <Text style={styles.companyName}>{row.displayName}</Text>
        <Text style={styles.meta}>{row.slug}</Text>
        <Text style={styles.meta}>
          {row.ownerName ? `${row.ownerName} · ` : ''}
          {row.ownerEmail}
        </Text>
        {row.phone ? <Text style={styles.meta}>{row.phone}</Text> : null}
      </View>

      <View style={styles.rowGrid}>
        <View style={styles.rowCol}>
          <Text style={styles.rowLabel}>Plan</Text>
          {plan ? (
            <>
              <Text style={styles.cellPrimary}>{plan.title}</Text>
              {plan.priceLine ? (
                <Text style={styles.meta}>{plan.priceLine}</Text>
              ) : null}
              {plan.trial ? (
                <Text style={styles.accentLine}>Trial</Text>
              ) : null}
            </>
          ) : (
            <Text style={styles.meta}>—</Text>
          )}
        </View>
        <View style={styles.rowCol}>
          <Text style={styles.rowLabel}>Source</Text>
          <Text style={styles.cellPrimary}>
            {row.sourceLabel ?? row.source}
          </Text>
        </View>
      </View>

      <View style={styles.rowGrid}>
        <View style={styles.rowCol}>
          <Text style={styles.rowLabel}>Status</Text>
          <Text style={styles.statusText}>{statusLabel(row)}</Text>
          {row.rowType === 'company' && row.userCount != null ? (
            <Text style={styles.meta}>{row.userCount} users</Text>
          ) : null}
        </View>
        <View style={styles.rowCol}>
          <Text style={styles.rowLabel}>Payment</Text>
          {payment ? (
            <>
              <Text
                style={[
                  styles.cellPrimary,
                  payment.danger && styles.dangerText,
                ]}
              >
                {payment.primary}
              </Text>
              {payment.secondary ? (
                <Text style={styles.meta}>{payment.secondary}</Text>
              ) : null}
              {payment.accent ? (
                <Text style={styles.accentLine}>{payment.accent}</Text>
              ) : null}
            </>
          ) : (
            <Text style={styles.meta}>—</Text>
          )}
        </View>
      </View>

      <View style={styles.rowFooter}>
        <View>
          <Text style={styles.rowLabel}>Created</Text>
          <Text style={styles.meta}>{formatPlatformDate(row.createdAt)}</Text>
        </View>
        <PlatformAccountActions row={row} handlers={handlers} />
      </View>
    </View>
  );
}

export function PlatformCompaniesScreen({ navigation }: Props) {
  const { logout } = useAuth();
  const [data, setData] = useState<PagedResponse<PlatformAccount> | null>(null);
  const [plans, setPlans] = useState<PlatformPlan[]>([]);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [searchDebounced, setSearchDebounced] = useState('');
  const [recordType, setRecordType] = useState<RecordType | ''>('');
  const [companyStatusFilter, setCompanyStatusFilter] = useState<
    CompanyStatus | ''
  >('');
  const [subscriptionStatus, setSubscriptionStatus] = useState<
    SubscriptionStatus | ''
  >('');
  const [signupStatus, setSignupStatus] = useState<SignupRequestStatus | ''>(
    '',
  );
  const [paymentStatus, setPaymentStatus] = useState<SignupPaymentStatus | ''>(
    '',
  );
  const [source, setSource] = useState<PlatformAccountSource | ''>('');
  const [err, setErr] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const [activateId, setActivateId] = useState<string | null>(null);
  const [password, setPassword] = useState('');
  const [credentials, setCredentials] = useState<ActivateSignupResponse | null>(
    null,
  );
  const [markPaymentId, setMarkPaymentId] = useState<string | null>(null);
  const [markMethod, setMarkMethod] = useState('MANUAL_UPI');
  const [markReference, setMarkReference] = useState('');
  const [deleteCompanyId, setDeleteCompanyId] = useState<string | null>(null);

  const listRequestRef = useRef(0);
  const scrollRef = useRef<ScrollView>(null);
  const listAnchorY = useRef(0);

  const fetchList = useCallback(async () => {
    const params = new URLSearchParams({
      page: String(page),
      limit: String(PLATFORM_PAGE_SIZE),
    });
    if (searchDebounced.trim()) params.set('search', searchDebounced.trim());
    if (recordType) params.set('recordType', recordType);
    if (companyStatusFilter) params.set('companyStatus', companyStatusFilter);
    if (subscriptionStatus) params.set('subscriptionStatus', subscriptionStatus);
    if (signupStatus) params.set('signupStatus', signupStatus);
    if (paymentStatus) params.set('paymentStatus', paymentStatus);
    if (source) params.set('source', source);

    const [accounts, planList] = await Promise.all([
      apiJson<PagedResponse<PlatformAccount> | PlatformAccount[]>(
        `/platform/accounts?${params}`,
      ),
      apiJson<PlatformPlan[]>('/platform/plans'),
    ]);
    return { accounts: asPagedResponse(accounts), planList };
  }, [
    page,
    searchDebounced,
    recordType,
    companyStatusFilter,
    subscriptionStatus,
    signupStatus,
    paymentStatus,
    source,
  ]);

  const load = useCallback(async () => {
    const req = ++listRequestRef.current;
    setErr(null);
    setLoading(true);
    try {
      const { accounts, planList } = await fetchList();
      if (req !== listRequestRef.current) return;
      if (accounts.page !== page) {
        setPage(accounts.page);
        return;
      }
      setData(accounts);
      setPlans(planList);
    } catch (e) {
      if (req !== listRequestRef.current) return;
      setErr(e instanceof ApiError ? e.message : 'Failed to load companies');
    } finally {
      if (req === listRequestRef.current) setLoading(false);
    }
  }, [fetchList, page]);

  const reloadAfterAction = useCallback(async () => {
    setLoading(true);
    setErr(null);
    try {
      const { accounts, planList } = await fetchList();
      if (accounts.page !== page) {
        setPage(accounts.page);
        return;
      }
      setData(accounts);
      setPlans(planList);
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : 'Failed to refresh list');
    } finally {
      setLoading(false);
    }
  }, [fetchList, page]);

  useEffect(() => {
    const t = setTimeout(() => {
      setSearchDebounced(search);
      setPage(1);
    }, 350);
    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => {
    void load();
  }, [load]);

  async function onRefresh() {
    setRefreshing(true);
    await reloadAfterAction();
    setRefreshing(false);
  }

  async function onSignOut() {
    await logout();
    navigation.getParent()?.reset({ index: 0, routes: [{ name: 'Login' }] });
  }

  async function activateSignup(id: string, sendCredentialsEmail: boolean) {
    if (sendCredentialsEmail && password.trim().length < 8) {
      setErr('Password must be at least 8 characters to email login details.');
      return;
    }
    setBusyId(id);
    setErr(null);
    setOk(null);
    try {
      const res = await apiJson<ActivateSignupResponse>(
        `/platform/signup-requests/${id}/activate`,
        {
          method: 'POST',
          body: JSON.stringify({
            ownerPassword: password.trim() || undefined,
            sendCredentialsEmail,
          }),
        },
      );
      setCredentials(res);
      setActivateId(null);
      setPassword('');
      setOk(res.message);
      await reloadAfterAction();
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : 'Activation failed');
    } finally {
      setBusyId(null);
    }
  }

  async function emailCredentialsToCustomer() {
    if (!credentials?.signupId) return;
    const pwd = credentials.credentials.password;
    if (!pwd || pwd.length < 8) {
      setErr('Password must be at least 8 characters.');
      return;
    }
    setBusyId(credentials.signupId);
    setErr(null);
    try {
      const res = await apiJson<{ message: string }>(
        `/platform/signup-requests/${credentials.signupId}/send-credentials-email`,
        {
          method: 'POST',
          body: JSON.stringify({ password: pwd }),
        },
      );
      setOk(res.message);
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : 'Could not send email');
    } finally {
      setBusyId(null);
    }
  }

  function rejectSignup(id: string) {
    Alert.alert(
      'Reject registration',
      'Reject this registration?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reject',
          style: 'destructive',
          onPress: () => void doRejectSignup(id),
        },
      ],
    );
  }

  async function doRejectSignup(id: string) {
    setBusyId(id);
    try {
      await apiJson(`/platform/signup-requests/${id}/reject`, {
        method: 'POST',
        body: JSON.stringify({ reason: 'Rejected by platform admin' }),
      });
      setOk('Registration rejected.');
      await reloadAfterAction();
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : 'Reject failed');
    } finally {
      setBusyId(null);
    }
  }

  function removeSignup(id: string) {
    Alert.alert(
      'Delete registration',
      'Delete this registration from the list? (Soft delete — data is kept but hidden.)',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => void doRemoveSignup(id),
        },
      ],
    );
  }

  async function doRemoveSignup(id: string) {
    setBusyId(id);
    try {
      await apiJson(`/platform/signup-requests/${id}`, { method: 'DELETE' });
      setOk('Registration deleted from the list.');
      await reloadAfterAction();
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : 'Remove failed');
    } finally {
      setBusyId(null);
    }
  }

  async function markPayment(id: string) {
    setBusyId(id);
    try {
      await apiJson(`/platform/signup-requests/${id}/mark-payment`, {
        method: 'POST',
        body: JSON.stringify({
          method: markMethod,
          reference: markReference.trim() || undefined,
          receivedAt: new Date().toISOString(),
        }),
      });
      setMarkPaymentId(null);
      setMarkReference('');
      setOk('Payment recorded. You can now activate the account.');
      await reloadAfterAction();
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : 'Could not record payment');
    } finally {
      setBusyId(null);
    }
  }

  function updateCompanyStatus(companyId: string, status: CompanyStatus) {
    const labels: Record<CompanyStatus, string> = {
      ACTIVE: 'activate',
      SUSPENDED: 'suspend',
      CANCELLED: 'cancel',
    };
    Alert.alert(
      'Confirm',
      `${labels[status]} this company account?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Confirm',
          style: status === 'CANCELLED' ? 'destructive' : 'default',
          onPress: () => void doUpdateCompanyStatus(companyId, status),
        },
      ],
    );
  }

  async function doUpdateCompanyStatus(
    companyId: string,
    status: CompanyStatus,
  ) {
    const labels: Record<CompanyStatus, string> = {
      ACTIVE: 'activate',
      SUSPENDED: 'suspend',
      CANCELLED: 'cancel',
    };
    setBusyId(companyId);
    try {
      await apiJson(`/platform/companies/${companyId}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      setOk(`Account ${labels[status]}d.`);
      await reloadAfterAction();
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : 'Update failed');
    } finally {
      setBusyId(null);
    }
  }

  function cancelSubscription(companyId: string) {
    Alert.alert(
      'Cancel subscription',
      "Cancel this company's subscription?",
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Confirm',
          style: 'destructive',
          onPress: () => void doCancelSubscription(companyId),
        },
      ],
    );
  }

  async function doCancelSubscription(companyId: string) {
    setBusyId(companyId);
    try {
      await apiJson(`/platform/companies/${companyId}/cancel-subscription`, {
        method: 'POST',
      });
      setOk('Subscription cancelled.');
      await reloadAfterAction();
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : 'Could not cancel subscription');
    } finally {
      setBusyId(null);
    }
  }

  async function confirmDeleteCompany() {
    if (!deleteCompanyId) return;
    setBusyId(deleteCompanyId);
    try {
      await apiJson(`/platform/companies/${deleteCompanyId}`, {
        method: 'DELETE',
      });
      setOk('Company deleted from the list.');
      await reloadAfterAction();
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : 'Delete failed');
    } finally {
      setBusyId(null);
      setDeleteCompanyId(null);
    }
  }

  const rows = data?.items ?? [];
  const activatingRow = activateId
    ? rows.find((r) => r.signupId === activateId || r.id === activateId)
    : null;

  const actionHandlers: AccountActionHandlers = {
    onActivate: (id) => {
      setActivateId(id);
      setPassword(generatePassword());
    },
    onReject: rejectSignup,
    onMarkPayment: (id) => setMarkPaymentId(id),
    onRemoveSignup: removeSignup,
    onDeleteCompany: setDeleteCompanyId,
    onSetCompanyStatus: updateCompanyStatus,
    onCancelSubscription: cancelSubscription,
    onManageAdminAccess: (_companyId, companyName) =>
      Alert.alert(
        'Admin access',
        `Manage admin permissions for ${companyName} on the web platform console.`,
      ),
    busyId,
  };

  function goToPage(next: number) {
    setPage(next);
    scrollRef.current?.scrollTo({
      y: Math.max(0, listAnchorY.current - 8),
      animated: true,
    });
  }

  return (
    <PlatformShell
      active="companies"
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
        <Text style={styles.title}>Companies & accounts</Text>
        <Text style={styles.desc}>
          Self-serve signups and admin registrations in one place. Search, filter,
          and use Actions to activate, suspend, cancel, or record payment.
        </Text>

        {err ? (
          <View style={styles.alertErr}>
            <Text style={styles.alertErrText}>{err}</Text>
          </View>
        ) : null}
        {ok ? (
          <View style={styles.alertOk}>
            <Text style={styles.alertOkText}>{ok}</Text>
          </View>
        ) : null}

        {credentials ? (
          <View style={styles.panel}>
            <Text style={styles.panelTitle}>Credentials to share with company admin</Text>
            <Text style={styles.meta}>
              Company:{' '}
              <Text style={styles.cellPrimary}>
                {credentials.companyName} ({credentials.slug})
              </Text>
            </Text>
            <Text style={[styles.meta, styles.credLine]}>
              Login email:{' '}
              <Text style={styles.mono}>{credentials.credentials.email}</Text>
            </Text>
            <Text style={[styles.meta, styles.credLine]}>
              Password:{' '}
              <Text style={styles.mono}>{credentials.credentials.password}</Text>
            </Text>
            <View style={styles.btnRow}>
              <Pressable
                style={[styles.primaryBtn, busyId === credentials.signupId && styles.btnDisabled]}
                disabled={busyId === credentials.signupId}
                onPress={() => void emailCredentialsToCustomer()}
              >
                <Text style={styles.primaryBtnText}>
                  {busyId === credentials.signupId
                    ? 'Sending…'
                    : 'Email login details to company admin'}
                </Text>
              </Pressable>
              <Pressable
                style={styles.secondaryBtn}
                onPress={() => setCredentials(null)}
              >
                <Text style={styles.secondaryBtnText}>Dismiss</Text>
              </Pressable>
            </View>
          </View>
        ) : null}

        <PlatformRegisterPanel
          plans={plans}
          onRegistered={() => void reloadAfterAction()}
        />

        <View
          style={styles.panel}
          onLayout={(e) => {
            listAnchorY.current = e.nativeEvent.layout.y;
          }}
        >
          <Text style={styles.panelTitle}>All companies</Text>
          <Text style={styles.panelDesc}>
            Active companies and pending registrations. Search waits briefly after
            you type; filters apply to the full list.
          </Text>

          <View style={styles.filters}>
            <View style={styles.searchWrap}>
              <Text style={styles.fieldLabel}>Search</Text>
              <TextInput
                style={styles.search}
                value={search}
                onChangeText={setSearch}
                placeholder="Name, email, phone, company, slug"
                placeholderTextColor="#9ca3af"
              />
            </View>
            <FilterSelect
              label="Type"
              value={recordType}
              allLabel="All"
              options={RECORD_TYPES}
              fullWidth
              onChange={(v) => {
                setRecordType(v);
                setPage(1);
              }}
            />
            <FilterSelect
              label="Source"
              value={source}
              allLabel="All sources"
              options={SOURCES}
              fullWidth
              onChange={(v) => {
                setSource(v);
                setPage(1);
              }}
            />
            <FilterSelect
              label="Company status"
              value={companyStatusFilter}
              allLabel="All"
              options={COMPANY_STATUSES}
              fullWidth
              onChange={(v) => {
                setCompanyStatusFilter(v);
                setPage(1);
              }}
            />
            <FilterSelect
              label="Subscription"
              value={subscriptionStatus}
              allLabel="All"
              options={SUBSCRIPTION_STATUSES}
              fullWidth
              onChange={(v) => {
                setSubscriptionStatus(v);
                setPage(1);
              }}
            />
            <FilterSelect
              label="Registration"
              value={signupStatus}
              allLabel="All"
              options={SIGNUP_STATUSES}
              fullWidth
              onChange={(v) => {
                setSignupStatus(v);
                setPage(1);
              }}
            />
            <FilterSelect
              label="Payment"
              value={paymentStatus}
              allLabel="All"
              options={PAYMENT_STATUSES}
              fullWidth
              onChange={(v) => {
                setPaymentStatus(v);
                setPage(1);
              }}
            />
          </View>

          {loading && rows.length > 0 ? (
            <Text style={styles.refreshing}>Refreshing list…</Text>
          ) : null}

          {loading && rows.length === 0 ? (
            <ActivityIndicator color={colors.accent} style={styles.loader} />
          ) : null}

          {rows.length === 0 && !loading ? (
            <Text style={styles.empty}>No accounts match these filters.</Text>
          ) : null}

          {rows.map((row) => (
            <AccountRow
              key={`${row.rowType}-${row.id}`}
              row={row}
              handlers={actionHandlers}
            />
          ))}

          {data ? (
            <ListPagination
              page={data.page}
              pages={data.pages}
              total={data.total}
              limit={data.limit}
              onPageChange={goToPage}
              disabled={loading}
              itemLabel="companies"
            />
          ) : null}
        </View>
      </ScrollView>

      <Modal visible={Boolean(activateId)} transparent animationType="fade">
        <View style={styles.modalBg}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Activate account</Text>
            <Text style={styles.modalDesc}>
              Creates the company workspace and admin user.
              {activatingRow?.ownerEmail
                ? ` Login email: ${activatingRow.ownerEmail}`
                : ''}
            </Text>
            <TextField
              label="Admin password (min 8 characters)"
              value={password}
              onChangeText={setPassword}
            />
            <Pressable
              style={styles.linkBtn}
              onPress={() => setPassword(generatePassword())}
            >
              <Text style={styles.linkBtnText}>Generate password</Text>
            </Pressable>
            <View style={styles.modalActions}>
              <Pressable
                style={styles.secondaryBtn}
                onPress={() => {
                  setActivateId(null);
                  setPassword('');
                }}
              >
                <Text style={styles.secondaryBtnText}>Cancel</Text>
              </Pressable>
              <Pressable
                style={[styles.secondaryBtn, busyId === activateId && styles.btnDisabled]}
                disabled={busyId === activateId}
                onPress={() => activateId && void activateSignup(activateId, false)}
              >
                <Text style={styles.secondaryBtnText}>
                  {busyId === activateId ? 'Activating…' : 'Activate only'}
                </Text>
              </Pressable>
              <Pressable
                style={[
                  styles.primaryBtn,
                  (busyId === activateId || password.trim().length < 8) &&
                    styles.btnDisabled,
                ]}
                disabled={busyId === activateId || password.trim().length < 8}
                onPress={() => activateId && void activateSignup(activateId, true)}
              >
                <Text style={styles.primaryBtnText}>
                  {busyId === activateId ? 'Activating…' : 'Activate & email'}
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      <Modal visible={Boolean(markPaymentId)} transparent animationType="fade">
        <View style={styles.modalBg}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Mark payment received</Text>
            <FilterSelect
              label="Payment method"
              value={markMethod}
              allLabel="Select"
              options={[...PAYMENT_METHODS]}
              fullWidth
              onChange={(v) => {
                if (v) setMarkMethod(v);
              }}
            />
            <TextField
              label="Reference (optional)"
              value={markReference}
              onChangeText={setMarkReference}
            />
            <View style={styles.modalActions}>
              <Pressable
                style={styles.secondaryBtn}
                onPress={() => setMarkPaymentId(null)}
              >
                <Text style={styles.secondaryBtnText}>Cancel</Text>
              </Pressable>
              <Pressable
                style={[
                  styles.primaryBtn,
                  busyId === markPaymentId && styles.btnDisabled,
                ]}
                disabled={busyId === markPaymentId}
                onPress={() => markPaymentId && void markPayment(markPaymentId)}
              >
                <Text style={styles.primaryBtnText}>
                  {busyId === markPaymentId ? 'Saving…' : 'Confirm payment'}
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      <Modal visible={Boolean(deleteCompanyId)} transparent animationType="fade">
        <View style={styles.modalBg}>
          <View style={styles.modalCard}>
            <Text style={[styles.modalTitle, styles.dangerText]}>
              Delete company
            </Text>
            <Text style={styles.modalDesc}>
              This will remove the company from the platform list (soft delete).
              Data and payment history are kept, but the company will be hidden
              from customers.
            </Text>
            <View style={styles.modalActions}>
              <Pressable
                style={styles.secondaryBtn}
                disabled={busyId === deleteCompanyId}
                onPress={() => setDeleteCompanyId(null)}
              >
                <Text style={styles.secondaryBtnText}>Cancel</Text>
              </Pressable>
              <Pressable
                style={[styles.primaryBtn, busyId === deleteCompanyId && styles.btnDisabled]}
                disabled={busyId === deleteCompanyId}
                onPress={() => void confirmDeleteCompany()}
              >
                <Text style={styles.primaryBtnText}>
                  {busyId === deleteCompanyId ? 'Deleting…' : 'Delete company'}
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </PlatformShell>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: 16, paddingBottom: 32 },
  title: { fontSize: 24, fontWeight: '700', color: colors.foreground },
  desc: { marginTop: 8, fontSize: 14, lineHeight: 22, color: colors.muted },
  alertErr: {
    marginTop: 16,
    backgroundColor: 'rgba(196, 92, 92, 0.1)',
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: 'rgba(196, 92, 92, 0.2)',
  },
  alertErrText: { fontSize: 13, color: colors.danger },
  alertOk: {
    marginTop: 16,
    backgroundColor: 'rgba(45, 157, 140, 0.1)',
    borderRadius: 10,
    padding: 12,
  },
  alertOkText: { fontSize: 13, color: colors.accent },
  panel: {
    marginTop: 20,
    backgroundColor: colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    padding: 16,
    overflow: 'hidden',
  },
  panelTitle: { fontSize: 17, fontWeight: '600', color: colors.foreground },
  panelDesc: { marginTop: 6, fontSize: 13, lineHeight: 20, color: colors.muted },
  filters: { marginTop: 16, gap: 12 },
  searchWrap: {},
  fieldLabel: {
    fontSize: 12,
    fontWeight: '500',
    color: colors.muted,
    marginBottom: 6,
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
  refreshing: {
    marginTop: 12,
    fontSize: 12,
    color: colors.accent,
    fontWeight: '500',
  },
  loader: { marginVertical: 24 },
  empty: {
    marginTop: 16,
    paddingVertical: 20,
    textAlign: 'center',
    fontSize: 14,
    color: colors.muted,
  },
  row: {
    marginTop: 12,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: colors.cardBorder,
    gap: 12,
  },
  rowSection: { gap: 2 },
  rowLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: colors.muted,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
    marginBottom: 4,
  },
  companyName: { fontSize: 16, fontWeight: '600', color: colors.foreground },
  meta: { fontSize: 12, color: colors.muted, lineHeight: 18 },
  rowGrid: { flexDirection: 'row', gap: 12 },
  rowCol: { flex: 1 },
  cellPrimary: { fontSize: 13, fontWeight: '500', color: colors.foreground },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.foreground,
    textTransform: 'uppercase',
  },
  accentLine: { fontSize: 11, color: colors.accent, marginTop: 2 },
  dangerText: { color: colors.danger },
  rowFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    gap: 12,
  },
  credLine: { marginTop: 8 },
  mono: { fontFamily: 'monospace', color: colors.foreground },
  btnRow: { marginTop: 12, gap: 10 },
  primaryBtn: {
    backgroundColor: colors.accent,
    borderRadius: 10,
    paddingVertical: 12,
    paddingHorizontal: 14,
    alignItems: 'center',
  },
  primaryBtnText: { color: colors.white, fontSize: 13, fontWeight: '600' },
  secondaryBtn: {
    borderWidth: 1,
    borderColor: colors.cardBorder,
    backgroundColor: colors.card,
    borderRadius: 10,
    paddingVertical: 11,
    paddingHorizontal: 14,
    alignItems: 'center',
  },
  secondaryBtnText: { fontSize: 13, fontWeight: '600', color: colors.foreground },
  btnDisabled: { opacity: 0.55 },
  modalBg: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    backgroundColor: colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    padding: 20,
    gap: 12,
  },
  modalTitle: { fontSize: 18, fontWeight: '600', color: colors.foreground },
  modalDesc: { fontSize: 14, lineHeight: 20, color: colors.muted },
  modalActions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 },
  linkBtn: { alignSelf: 'flex-start', marginTop: -4 },
  linkBtnText: { fontSize: 13, fontWeight: '600', color: colors.accent },
});
