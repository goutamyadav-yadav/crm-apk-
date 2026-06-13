import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
import { TextField } from '../../components/ui/TextField';
import { ListPagination } from '../../components/platform/ListPagination';
import { PlatformShell } from '../../components/platform/PlatformShell';
import { useAuth } from '../../context/AuthContext';
import { asPagedResponse } from '../../lib/pagination';
import {
  formatPaymentDate,
  parsePositiveInt,
  PAYMENT_METHOD_OPTIONS,
  paymentCompanyName,
  previewAccessWindow,
  rupees,
} from '../../lib/platform-payments';
import {
  PLATFORM_PAGE_SIZE,
  type PagedResponse,
  type PaymentMethod,
  type PlatformCompany,
  type PlatformPayment,
} from '../../lib/platform-types';
import type { PlatformStackParamList } from '../../navigation/platform-types';
import { apiJson, ApiError } from '../../services/api';
import { colors } from '../../theme/colors';

type Props = NativeStackScreenProps<PlatformStackParamList, 'Payments'>;

function PaymentRow({ payment }: { payment: PlatformPayment }) {
  const period =
    payment.periodFrom && payment.periodTo
      ? `${formatPaymentDate(payment.periodFrom)} → ${formatPaymentDate(payment.periodTo)}`
      : '—';

  return (
    <View style={styles.row}>
      <View style={styles.rowGrid}>
        <View style={styles.rowCol}>
          <Text style={styles.rowLabel}>Date</Text>
          <Text style={styles.rowValue}>{formatPaymentDate(payment.receivedAt)}</Text>
        </View>
        <View style={styles.rowCol}>
          <Text style={styles.rowLabel}>Amount</Text>
          <Text style={styles.rowAmount}>{rupees(payment.amountPaise)}</Text>
        </View>
      </View>
      <View style={styles.rowBlock}>
        <Text style={styles.rowLabel}>Company</Text>
        <Text style={styles.rowValue}>{paymentCompanyName(payment.companyId)}</Text>
      </View>
      <View style={styles.rowGrid}>
        <View style={styles.rowCol}>
          <Text style={styles.rowLabel}>Method</Text>
          <Text style={styles.rowValue}>{payment.method}</Text>
        </View>
        <View style={styles.rowCol}>
          <Text style={styles.rowLabel}>Reference</Text>
          <Text style={styles.rowValue}>{payment.reference ?? '—'}</Text>
        </View>
      </View>
      <View style={styles.rowBlock}>
        <Text style={styles.rowLabel}>Access period</Text>
        <Text style={styles.rowValue}>{period}</Text>
      </View>
    </View>
  );
}

export function PlatformPaymentsScreen({ navigation }: Props) {
  const { logout } = useAuth();
  const scrollRef = useRef<ScrollView>(null);
  const listAnchorY = useRef(0);

  const [companyOptions, setCompanyOptions] = useState<PlatformCompany[]>([]);
  const [companySearch, setCompanySearch] = useState('');
  const [selectedCompany, setSelectedCompany] = useState<PlatformCompany | null>(
    null,
  );
  const [paymentsData, setPaymentsData] =
    useState<PagedResponse<PlatformPayment> | null>(null);
  const [paymentPage, setPaymentPage] = useState(1);
  const [paymentSearch, setPaymentSearch] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod | ''>('');
  const [paymentCompanyId, setPaymentCompanyId] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [loadingCompanies, setLoadingCompanies] = useState(false);
  const [loadingPayments, setLoadingPayments] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const [companyId, setCompanyId] = useState('');
  const [method, setMethod] = useState<PaymentMethod>('MANUAL_UPI');
  const [amountRupees, setAmountRupees] = useState('');
  const [extensionDays, setExtensionDays] = useState('');
  const [reference, setReference] = useState('');
  const [notes, setNotes] = useState('');

  const plan = selectedCompany?.subscription?.plan ?? null;
  const planDurationDays = plan?.durationDays ?? 30;
  const extensionDaysValue =
    parsePositiveInt(extensionDays) ?? planDurationDays;

  const accessPreview = useMemo(() => {
    if (!selectedCompany) return null;
    return previewAccessWindow(
      selectedCompany.subscription?.currentPeriodEnd,
      extensionDaysValue,
    );
  }, [selectedCompany, extensionDaysValue]);

  const companySelectOptions = useMemo(
    () =>
      companyOptions.map((c) => ({
        value: c._id,
        label: `${c.name} · ${c.ownerEmail}`,
      })),
    [companyOptions],
  );

  const companyFilterOptions = useMemo(
    () => companyOptions.map((c) => ({ value: c._id, label: c.name })),
    [companyOptions],
  );

  const loadCompanyOptions = useCallback(async () => {
    setLoadingCompanies(true);
    try {
      const params = new URLSearchParams({
        page: '1',
        limit: String(PLATFORM_PAGE_SIZE),
      });
      if (companySearch.trim()) params.set('search', companySearch.trim());
      const response = await apiJson<PagedResponse<PlatformCompany> | PlatformCompany[]>(
        `/platform/companies?${params}`,
      );
      setCompanyOptions(asPagedResponse(response).items);
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : 'Failed to load companies');
    } finally {
      setLoadingCompanies(false);
    }
  }, [companySearch]);

  const loadPayments = useCallback(async () => {
    setLoadingPayments(true);
    try {
      const params = new URLSearchParams({
        page: String(paymentPage),
        limit: String(PLATFORM_PAGE_SIZE),
      });
      if (paymentSearch.trim()) params.set('search', paymentSearch.trim());
      if (paymentMethod) params.set('method', paymentMethod);
      if (paymentCompanyId) params.set('companyId', paymentCompanyId);
      const response = await apiJson<PagedResponse<PlatformPayment> | PlatformPayment[]>(
        `/platform/payments?${params}`,
      );
      const paged = asPagedResponse(response);
      if (paged.page !== paymentPage) {
        setPaymentPage(paged.page);
        return;
      }
      setPaymentsData(paged);
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : 'Failed to load payments');
    } finally {
      setLoadingPayments(false);
    }
  }, [paymentPage, paymentSearch, paymentMethod, paymentCompanyId]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadCompanyOptions();
    }, 250);
    return () => clearTimeout(timer);
  }, [loadCompanyOptions]);

  useEffect(() => {
    void loadPayments();
  }, [loadPayments]);

  useEffect(() => {
    if (!companyId) {
      setSelectedCompany(null);
      return;
    }
    const match = companyOptions.find((c) => c._id === companyId);
    if (match) {
      setSelectedCompany(match);
      return;
    }
    let cancelled = false;
    void apiJson<PlatformCompany>(`/platform/companies/${companyId}`)
      .then((company) => {
        if (!cancelled) setSelectedCompany(company);
      })
      .catch(() => {
        if (!cancelled) setSelectedCompany(null);
      });
    return () => {
      cancelled = true;
    };
  }, [companyId, companyOptions]);

  function onCompanyChange(nextId: string) {
    setCompanyId(nextId);
    const company = companyOptions.find((c) => c._id === nextId) ?? null;
    setSelectedCompany(company);
    const nextPlan = company?.subscription?.plan;
    if (!nextPlan) {
      setAmountRupees('');
      setExtensionDays('');
      return;
    }
    setAmountRupees(
      nextPlan.pricePaise != null
        ? String(Math.round(nextPlan.pricePaise / 100))
        : '',
    );
    setExtensionDays(
      nextPlan.durationDays != null ? String(nextPlan.durationDays) : '',
    );
  }

  function resetForm() {
    setCompanyId('');
    setSelectedCompany(null);
    setMethod('MANUAL_UPI');
    setAmountRupees('');
    setExtensionDays('');
    setReference('');
    setNotes('');
  }

  async function onRefresh() {
    setRefreshing(true);
    try {
      await Promise.all([loadCompanyOptions(), loadPayments()]);
    } finally {
      setRefreshing(false);
    }
  }

  async function onSignOut() {
    await logout();
    navigation.getParent()?.reset({ index: 0, routes: [{ name: 'Login' }] });
  }

  async function recordPayment() {
    setErr(null);
    setOk(null);

    if (!companyId) {
      setErr('Select a company.');
      return;
    }

    const amount = parsePositiveInt(amountRupees);
    if (!amount) {
      setErr('Enter the amount received in rupees.');
      return;
    }

    setBusy(true);
    try {
      const customDays = parsePositiveInt(extensionDays);
      const created = await apiJson<PlatformPayment>('/platform/payments', {
        method: 'POST',
        body: JSON.stringify({
          companyId,
          method,
          amountPaise: amount * 100,
          reference: reference.trim() || undefined,
          notes: notes.trim() || undefined,
          receivedAt: new Date().toISOString(),
          customDays: customDays ?? undefined,
        }),
      });
      resetForm();
      setPaymentPage(1);
      await loadPayments();
      const period =
        created.periodFrom && created.periodTo
          ? `${formatPaymentDate(created.periodFrom)} → ${formatPaymentDate(created.periodTo)}`
          : 'updated';
      setOk(`Payment recorded. Access period ${period}.`);
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : 'Failed to record payment');
    } finally {
      setBusy(false);
    }
  }

  function goToPaymentPage(next: number) {
    setPaymentPage(next);
    scrollRef.current?.scrollTo({
      y: Math.max(0, listAnchorY.current - 8),
      animated: true,
    });
  }

  const payments = paymentsData?.items ?? [];

  return (
    <PlatformShell
      active="payments"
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
        <Text style={styles.title}>Payments & recharge</Text>
        <Text style={styles.desc}>
          Record money received from a customer. Saving extends CRM access from
          today or from the current period end, whichever is later.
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

        <View style={styles.panel}>
          <Text style={styles.panelTitle}>Record payment</Text>

          <View style={styles.form}>
            <Text style={styles.fieldLabel}>Company</Text>
            <TextInput
              style={styles.search}
              value={companySearch}
              onChangeText={setCompanySearch}
              placeholder="Search company name, slug, or owner email"
              placeholderTextColor="#9ca3af"
            />
            <Text style={styles.hint}>
              Search narrows the list to the first {PLATFORM_PAGE_SIZE} matches.
            </Text>
            <FilterSelect
              label=""
              value={companyId}
              allLabel={
                loadingCompanies ? 'Loading companies…' : 'Select company'
              }
              options={companySelectOptions}
              fullWidth
              onChange={(v) => onCompanyChange(v)}
            />

            <FilterSelect
              label="Payment method"
              value={method}
              allLabel="Select method"
              options={[...PAYMENT_METHOD_OPTIONS]}
              fullWidth
              onChange={(v) => {
                if (v) setMethod(v);
              }}
            />

            <TextField
              label="Amount received (₹)"
              value={amountRupees}
              onChangeText={(v) => setAmountRupees(v.replace(/[^\d]/g, ''))}
              keyboardType="numeric"
              placeholder={
                plan?.pricePaise != null
                  ? String(Math.round(plan.pricePaise / 100))
                  : '999'
              }
            />
            <Text style={styles.hint}>
              {plan
                ? `Suggested from ${plan.name}: ${rupees(plan.pricePaise)}`
                : 'Enter the rupee amount you received.'}
            </Text>

            <TextField
              label="Access extension (days)"
              value={extensionDays}
              onChangeText={(v) => setExtensionDays(v.replace(/[^\d]/g, ''))}
              keyboardType="numeric"
              placeholder={String(planDurationDays)}
            />
            <Text style={styles.hint}>
              Leave blank to use plan duration ({planDurationDays} days).
            </Text>

            <TextField
              label="Reference / UTR (optional)"
              value={reference}
              onChangeText={setReference}
              placeholder="UPI transaction id"
            />
            <TextField
              label="Notes (optional)"
              value={notes}
              onChangeText={setNotes}
              placeholder="Who paid, invoice note, etc."
            />

            {selectedCompany && accessPreview ? (
              <View style={styles.infoBox}>
                <Text style={styles.infoTitle}>How access will update</Text>
                <Text style={styles.infoText}>
                  Plan: {plan?.name ?? '—'} · Current period ends{' '}
                  {formatPaymentDate(selectedCompany.subscription?.currentPeriodEnd)}
                </Text>
                <Text style={styles.infoText}>
                  After recording:{' '}
                  <Text style={styles.infoStrong}>
                    {formatPaymentDate(accessPreview.from)} →{' '}
                    {formatPaymentDate(accessPreview.to)}
                  </Text>{' '}
                  ({extensionDaysValue} days). Active days stack after the current
                  end date.
                </Text>
              </View>
            ) : null}

            <Pressable
              style={[styles.primaryBtn, busy && styles.btnDisabled]}
              disabled={busy}
              onPress={() => void recordPayment()}
            >
              {busy ? (
                <ActivityIndicator color={colors.white} />
              ) : (
                <Text style={styles.primaryBtnText}>Record payment</Text>
              )}
            </Pressable>
          </View>
        </View>

        <View
          style={styles.panel}
          onLayout={(e) => {
            listAnchorY.current = e.nativeEvent.layout.y;
          }}
        >
          <Text style={styles.panelTitle}>Recent payments</Text>
          <Text style={styles.panelDesc}>
            Period shows the CRM access window added by each payment.
          </Text>

          <View style={styles.filters}>
            <View style={styles.searchWrap}>
              <Text style={styles.fieldLabel}>Search</Text>
              <TextInput
                style={styles.search}
                value={paymentSearch}
                onChangeText={(v) => {
                  setPaymentSearch(v);
                  setPaymentPage(1);
                }}
                placeholder="Reference or notes"
                placeholderTextColor="#9ca3af"
              />
            </View>
            <FilterSelect
              label="Company"
              value={paymentCompanyId}
              allLabel="All companies"
              options={companyFilterOptions}
              fullWidth
              onChange={(v) => {
                setPaymentCompanyId(v);
                setPaymentPage(1);
              }}
            />
            <FilterSelect
              label="Method"
              value={paymentMethod}
              allLabel="All methods"
              options={[...PAYMENT_METHOD_OPTIONS]}
              fullWidth
              onChange={(v) => {
                setPaymentMethod(v);
                setPaymentPage(1);
              }}
            />
          </View>

          {loadingPayments && payments.length > 0 ? (
            <Text style={styles.refreshing}>Refreshing list…</Text>
          ) : null}

          {loadingPayments && payments.length === 0 ? (
            <ActivityIndicator color={colors.accent} style={styles.loader} />
          ) : null}

          {payments.length === 0 && !loadingPayments ? (
            <Text style={styles.empty}>No payments match these filters.</Text>
          ) : null}

          {payments.map((payment) => (
            <PaymentRow key={payment._id} payment={payment} />
          ))}

          {paymentsData ? (
            <ListPagination
              page={paymentsData.page}
              pages={paymentsData.pages}
              total={paymentsData.total}
              limit={paymentsData.limit}
              onPageChange={goToPaymentPage}
              disabled={loadingPayments}
              itemLabel="payments"
            />
          ) : null}
        </View>
      </ScrollView>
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
  form: { marginTop: 16, gap: 10 },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '500',
    color: colors.muted,
    marginBottom: 6,
  },
  hint: { fontSize: 11, color: colors.muted, lineHeight: 16, marginTop: -4 },
  searchWrap: {},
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
  infoBox: {
    marginTop: 4,
    padding: 12,
    borderRadius: 10,
    backgroundColor: 'rgba(45, 157, 140, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(45, 157, 140, 0.2)',
    gap: 6,
  },
  infoTitle: { fontSize: 14, fontWeight: '600', color: colors.foreground },
  infoText: { fontSize: 13, lineHeight: 20, color: colors.muted },
  infoStrong: { fontWeight: '600', color: colors.foreground },
  primaryBtn: {
    marginTop: 8,
    backgroundColor: colors.accent,
    borderRadius: 10,
    paddingVertical: 13,
    paddingHorizontal: 18,
    alignItems: 'center',
    alignSelf: 'flex-start',
    minWidth: 160,
  },
  primaryBtnText: { color: colors.white, fontSize: 14, fontWeight: '600' },
  btnDisabled: { opacity: 0.55 },
  filters: { marginTop: 16, gap: 12 },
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
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: colors.cardBorder,
    gap: 10,
  },
  rowGrid: { flexDirection: 'row', gap: 12 },
  rowCol: { flex: 1 },
  rowBlock: {},
  rowLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: colors.muted,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
    marginBottom: 4,
  },
  rowValue: { fontSize: 13, color: colors.foreground, lineHeight: 18 },
  rowAmount: { fontSize: 15, fontWeight: '700', color: colors.foreground },
});
