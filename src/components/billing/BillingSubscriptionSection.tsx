import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  Pressable,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { PromoCodeCheckout } from '../register/PromoCodeCheckout';
import { PaymentHistoryCard } from './PaymentHistoryCard';
import { useAuth } from '../../context/AuthContext';
import type {
  BillingMeResponse,
  BillingRazorpayOrderResponse,
  UpgradePlanOption,
} from '../../lib/billing-types';
import {
  formatDateShort,
  renewalPreviewEnd,
} from '../../lib/billing-types';
import { formatPlanPrice } from '../../lib/landing-plans';
import {
  RENEWAL_REMINDER_DAYS,
  shouldShowSubscriptionBanner,
  subscriptionBannerMessage,
  subscriptionBannerPalette,
} from '../../lib/subscription';
import { intefaiMailto, intefaiWhatsAppUrl } from '../../lib/support';
import type { PromoValidateResult } from '../../lib/types';
import type { RazorpayAutopayResponse } from '../../lib/billing-types';
import { apiJson, ApiError } from '../../services/api';
import {
  openRazorpayCheckout,
  RazorpayPaymentError,
} from '../../services/razorpay';
import { colors } from '../../theme/colors';

type Props = {
  walletBalancePaise: number;
  useWallet: boolean;
  onUseWalletChange: (v: boolean) => void;
};

export function BillingSubscriptionSection({
  walletBalancePaise,
  useWallet,
  onUseWalletChange,
}: Props) {
  const { user, refreshUser } = useAuth();
  const [data, setData] = useState<BillingMeResponse | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  const [paying, setPaying] = useState(false);
  const [upgradePayingId, setUpgradePayingId] = useState<string | null>(null);
  const [upgradePlans, setUpgradePlans] = useState<UpgradePlanOption[]>([]);
  const [autoRenewBusy, setAutoRenewBusy] = useState(false);
  const [autopayBusy, setAutopayBusy] = useState(false);
  const [renewPromo, setRenewPromo] = useState<PromoValidateResult | null>(null);
  const [upgradePromo, setUpgradePromo] = useState<PromoValidateResult | null>(
    null,
  );
  const [upgradePromoPlanId, setUpgradePromoPlanId] = useState('');

  const load = useCallback(async () => {
    const response = await apiJson<BillingMeResponse>('/billing/me');
    setData(response);
    return response;
  }, []);

  useEffect(() => {
    let cancelled = false;
    void load()
      .then(() => !cancelled && setErr(null))
      .catch((e) =>
        !cancelled &&
        setErr(e instanceof ApiError ? e.message : 'Failed to load billing'),
      );
    void apiJson<{ items: UpgradePlanOption[] }>('/billing/upgrade-plans')
      .then((r) => {
        if (cancelled) return;
        const items = r.items ?? [];
        setUpgradePlans(items);
        if (items[0]?.id) {
          setUpgradePromoPlanId((prev) => prev || items[0].id);
        }
      })
      .catch(() => !cancelled && setUpgradePlans([]));
    return () => {
      cancelled = true;
    };
  }, [load]);

  async function payWithRazorpay(targetPlanId?: string) {
    setErr(null);
    setOk(null);
    if (targetPlanId) setUpgradePayingId(targetPlanId);
    else setPaying(true);
    try {
      const promoCode = targetPlanId
        ? upgradePromo?.valid &&
          upgradePromo.code &&
          upgradePromoPlanId === targetPlanId
          ? upgradePromo.code
          : undefined
        : renewPromo?.valid && renewPromo.code
          ? renewPromo.code
          : undefined;

      const body = {
        ...(targetPlanId ? { targetPlanId } : {}),
        useWallet: useWallet && walletBalancePaise > 0,
        ...(promoCode ? { promoCode } : {}),
      };

      if (body.useWallet) {
        const preview = await apiJson<BillingRazorpayOrderResponse>(
          '/billing/razorpay/order',
          { method: 'POST', body: JSON.stringify(body) },
        );
        if (preview.payWithWalletOnly) {
          await apiJson('/billing/pay-with-wallet', {
            method: 'POST',
            body: JSON.stringify(body),
          });
          await load();
          await refreshUser();
          setOk(
            `Paid ${formatPlanPrice(preview.grossAmountPaise ?? preview.amountPaise)} using wallet.`,
          );
          onUseWalletChange(false);
          return;
        }
      }

      const order = await apiJson<BillingRazorpayOrderResponse>(
        '/billing/razorpay/order',
        { method: 'POST', body: JSON.stringify(body) },
      );
      if (!order.orderId) {
        throw new Error('Could not create payment order.');
      }

      const isUpgrade = order.purpose === 'upgrade';
      const payment = await openRazorpayCheckout({
        keyId: order.keyId,
        orderId: order.orderId,
        amountPaise: order.amountPaise,
        currency: order.currency,
        name: 'IntefAI CRM',
        description: isUpgrade
          ? `Upgrade to ${order.planName} · ${order.durationDays} days`
          : `${order.planName} · ${order.durationDays} days access`,
        prefill: {
          email: user?.email ?? '',
          name: user?.fullName ?? '',
        },
      });

      await apiJson('/billing/razorpay/verify', {
        method: 'POST',
        body: JSON.stringify(payment),
      });
      await load();
      await refreshUser();
      const upgradeRes = await apiJson<{ items: UpgradePlanOption[] }>(
        '/billing/upgrade-plans',
      );
      setUpgradePlans(upgradeRes.items ?? []);
      setOk(
        isUpgrade
          ? `Upgrade successful. You are now on ${order.planName} for ${order.durationDays} days.`
          : `Payment received. Your subscription is extended by ${order.durationDays} days.`,
      );
    } catch (e) {
      const message =
        e instanceof RazorpayPaymentError
          ? e.message
          : e instanceof ApiError
            ? e.message
            : e instanceof Error
              ? e.message
              : 'Payment failed';
      if (message !== 'Payment cancelled.') {
        setErr(message);
      }
    } finally {
      setPaying(false);
      setUpgradePayingId(null);
    }
  }

  async function toggleAutoRenew(enabled: boolean) {
    setErr(null);
    setOk(null);
    setAutoRenewBusy(true);
    try {
      await apiJson<{ autoRenew: boolean }>('/billing/auto-renew', {
        method: 'PATCH',
        body: JSON.stringify({ enabled }),
      });
      await load();
      await refreshUser();
      setOk(
        enabled
          ? 'Auto-renew preference saved. Complete Razorpay autopay setup when ready.'
          : 'Auto-renew turned off.',
      );
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : 'Failed to update auto-renew');
    } finally {
      setAutoRenewBusy(false);
    }
  }

  async function setupAutopay() {
    setErr(null);
    setOk(null);
    setAutopayBusy(true);
    try {
      const session = await apiJson<RazorpayAutopayResponse>(
        '/billing/razorpay/autopay',
        { method: 'POST' },
      );
      if (session.shortUrl) {
        await Linking.openURL(session.shortUrl);
      }
      await load();
      setOk('Razorpay autopay setup opened in your browser.');
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : 'Failed to start autopay setup');
    } finally {
      setAutopayBusy(false);
    }
  }

  const sub = data?.subscription;
  const plan = sub?.plan;
  const durationDays = plan?.durationDays ?? 30;
  const renewPreviewTo = sub
    ? renewalPreviewEnd(sub.currentPeriodEnd, durationDays)
    : null;
  const canUpgradeOnline =
    Boolean(data?.onlinePaymentAvailable) && upgradePlans.length > 0;
  const canPayOnline =
    Boolean(data?.onlinePaymentAvailable) &&
    Boolean(plan) &&
    (plan?.pricePaise ?? 0) > 0;
  const renewDueSoon =
    sub &&
    (sub.status === 'EXPIRED' ||
      sub.status === 'GRACE' ||
      (sub.status === 'ACTIVE' && sub.daysRemaining <= RENEWAL_REMINDER_DAYS));

  const renewGrossPaise = plan?.pricePaise ?? 0;
  const renewChargePaise =
    renewPromo?.valid && renewPromo.payablePaise != null
      ? renewPromo.payablePaise
      : renewGrossPaise;
  const renewHasPromoDiscount =
    renewPromo?.valid &&
    renewChargePaise > 0 &&
    renewChargePaise < renewGrossPaise;

  if (!data && !err) {
    return (
      <View style={styles.card}>
        <ActivityIndicator color={colors.accent} />
        <Text style={styles.loadingText}>Loading billing details…</Text>
      </View>
    );
  }

  const bannerPalette = sub ? subscriptionBannerPalette(sub.status) : null;

  return (
    <View style={styles.wrap}>
      <Text style={styles.eyebrow}>Billing</Text>
      <Text style={styles.sectionTitle}>Your company subscription</Text>
      <Text style={styles.sectionSub}>
        Manage your company&apos;s CRM subscription here. This is not for
        creating new accounts or paying for individual leads.
      </Text>

      <View style={styles.infoBox}>
        <Text style={styles.infoTitle}>Two actions on this page:</Text>
        <Text style={styles.infoItem}>
          • Renew / extend — next period for the same plan (
          {plan?.name ?? 'current'}).
        </Text>
        <Text style={styles.infoItem}>
          • Upgrade — switch to a higher plan (section below).
        </Text>
      </View>

      {sub && shouldShowSubscriptionBanner(sub) && bannerPalette ? (
        <View
          style={[
            styles.banner,
            {
              backgroundColor: bannerPalette.bg,
              borderColor: bannerPalette.border,
            },
          ]}
        >
          <Text style={[styles.bannerText, { color: bannerPalette.text }]}>
            {subscriptionBannerMessage(sub)}
          </Text>
        </View>
      ) : null}

      {err ? (
        <View style={styles.errBox}>
          <Text style={styles.errText}>{err}</Text>
        </View>
      ) : null}
      {ok ? (
        <View style={styles.okBox}>
          <Text style={styles.okText}>{ok}</Text>
        </View>
      ) : null}

      {sub ? (
        <>
          <View style={styles.planCard}>
            <View style={styles.planHeader}>
              <View style={styles.flex}>
                <Text style={styles.label}>Current plan</Text>
                <Text style={styles.planName}>
                  {sub.plan?.name ?? 'Custom plan'}
                </Text>
                <Text style={styles.statusLine}>
                  Status:{' '}
                  <Text style={styles.statusValue}>{sub.status}</Text>
                </Text>
              </View>
              <View style={styles.priceCol}>
                <Text style={styles.label}>Price</Text>
                <Text style={styles.price}>
                  {formatPlanPrice(sub.plan?.pricePaise ?? 0)}
                </Text>
                <Text style={styles.durationHint}>
                  {sub.plan?.durationDays ?? 30} days per recharge
                </Text>
              </View>
            </View>
            <View style={styles.datesRow}>
              <View style={styles.dateBox}>
                <Text style={styles.label}>Paid until</Text>
                <Text style={styles.dateValue}>
                  {new Date(sub.currentPeriodEnd).toLocaleString('en-IN')}
                </Text>
                {sub.status === 'ACTIVE' &&
                sub.daysRemaining <= RENEWAL_REMINDER_DAYS ? (
                  <Text style={styles.reminder}>
                    {sub.daysRemaining} day
                    {sub.daysRemaining === 1 ? '' : 's'} left before renewal is
                    due.
                  </Text>
                ) : null}
              </View>
              <View style={styles.dateBox}>
                <Text style={styles.label}>Grace ends</Text>
                <Text style={styles.dateValue}>
                  {new Date(sub.graceEndsAt).toLocaleString('en-IN')}
                </Text>
              </View>
            </View>
          </View>

          <View style={styles.renewCard}>
            <Text style={styles.eyebrow}>1 · Renew current plan</Text>
            <Text style={styles.renewTitle}>Renew current plan</Text>
            <Text style={styles.sectionSub}>
              Extend your current {plan?.name ?? 'subscription'} plan access.
            </Text>

            {renewPreviewTo && sub ? (
              <View style={styles.previewBox}>
                <Text style={styles.previewLine}>
                  Current access until:{' '}
                  <Text style={styles.previewStrong}>
                    {formatDateShort(sub.currentPeriodEnd)}
                  </Text>
                </Text>
                <Text style={styles.previewLine}>
                  New expiry after renewal:{' '}
                  <Text style={styles.previewGreen}>
                    {formatDateShort(renewPreviewTo.toISOString())}
                  </Text>{' '}
                  (+{durationDays} days)
                </Text>
              </View>
            ) : null}

            {!renewDueSoon && sub.status === 'ACTIVE' ? (
              <Text style={styles.earlyRenew}>
                Your subscription is active for another {sub.daysRemaining} day
                {sub.daysRemaining === 1 ? '' : 's'}. You may renew early to
                extend your access period.
              </Text>
            ) : null}

            {canPayOnline ? (
              <>
                <Text style={styles.payLine}>
                  Pay{' '}
                  <Text style={styles.payStrong}>
                    {formatPlanPrice(renewChargePaise)}
                  </Text>
                  {renewHasPromoDiscount ? (
                    <Text style={styles.strike}>
                      {' '}
                      {formatPlanPrice(renewGrossPaise)}
                    </Text>
                  ) : null}{' '}
                  via Razorpay to extend {plan?.name ?? 'plan'} by {durationDays}{' '}
                  days.
                </Text>
                {plan?.id && plan.pricePaise > 0 ? (
                  <PromoCodeCheckout
                    planId={plan.id}
                    grossAmountPaise={plan.pricePaise}
                    applied={renewPromo}
                    onApplied={setRenewPromo}
                    disabled={paying || upgradePayingId !== null}
                  />
                ) : null}
                {walletBalancePaise > 0 ? (
                  <View style={styles.walletRow}>
                    <Switch
                      value={useWallet}
                      onValueChange={onUseWalletChange}
                      trackColor={{ true: colors.accent }}
                    />
                    <Text style={styles.walletLabel}>
                      Apply wallet balance ({formatPlanPrice(walletBalancePaise)})
                    </Text>
                  </View>
                ) : null}
                <Pressable
                  style={[
                    styles.primaryBtn,
                    (paying || upgradePayingId !== null) && styles.btnDisabled,
                  ]}
                  disabled={paying || upgradePayingId !== null}
                  onPress={() => void payWithRazorpay()}
                >
                  <Text style={styles.primaryBtnText}>
                    {paying
                      ? 'Opening checkout…'
                      : `Renew ${plan?.name ?? 'plan'} — ${formatPlanPrice(renewChargePaise)}`}
                  </Text>
                </Pressable>
              </>
            ) : (
              <Text style={styles.sectionSub}>
                Online renewal is not available. Contact IntefAI below for manual
                UPI or bank transfer.
              </Text>
            )}

            <View style={styles.autoRenewBox}>
              <View style={styles.walletRow}>
                <Switch
                  value={Boolean(sub.autoRenew)}
                  disabled={autoRenewBusy}
                  onValueChange={(v) => void toggleAutoRenew(v)}
                  trackColor={{ true: colors.accent }}
                />
                <Text style={styles.autoRenewText}>
                  Enable auto-renew — renew automatically after mandate approval.
                </Text>
              </View>
              {canPayOnline && sub.autoRenew ? (
                <Pressable
                  style={[styles.outlineBtn, autopayBusy && styles.btnDisabled]}
                  disabled={autopayBusy}
                  onPress={() => void setupAutopay()}
                >
                  <Text style={styles.outlineBtnText}>
                    {autopayBusy ? 'Opening Razorpay…' : 'Set up Razorpay autopay'}
                  </Text>
                </Pressable>
              ) : null}
            </View>

            <View style={styles.contactRow}>
              <Pressable
                style={styles.outlineBtn}
                onPress={() => void Linking.openURL(intefaiMailto())}
              >
                <Text style={styles.outlineBtnText}>Email IntefAI</Text>
              </Pressable>
              <Pressable
                style={styles.outlineBtn}
                onPress={() => void Linking.openURL(intefaiWhatsAppUrl())}
              >
                <Text style={styles.outlineBtnText}>WhatsApp IntefAI</Text>
              </Pressable>
            </View>
          </View>

          {upgradePlans.length > 0 ? (
            <View style={styles.upgradeSection}>
              <Text style={styles.eyebrow}>2 · Upgrade to a higher plan</Text>
              <Text style={styles.sectionSub}>
                You are on {plan?.name}. Payment activates a higher plan — it
                does not only extend your current end date.
              </Text>
              {canUpgradeOnline && upgradePromoPlanId ? (
                <View style={styles.promoPlanPick}>
                  <Text style={styles.label}>Promo for upgrade plan</Text>
                  <View style={styles.planChips}>
                    {upgradePlans.map((p) => (
                      <Pressable
                        key={p.id}
                        style={[
                          styles.chip,
                          upgradePromoPlanId === p.id && styles.chipActive,
                        ]}
                        onPress={() => {
                          setUpgradePromoPlanId(p.id);
                          setUpgradePromo(null);
                        }}
                      >
                        <Text
                          style={[
                            styles.chipText,
                            upgradePromoPlanId === p.id && styles.chipTextActive,
                          ]}
                        >
                          {p.name}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                  <PromoCodeCheckout
                    planId={upgradePromoPlanId}
                    grossAmountPaise={
                      upgradePlans.find((p) => p.id === upgradePromoPlanId)
                        ?.pricePaise ?? 0
                    }
                    applied={upgradePromo}
                    onApplied={setUpgradePromo}
                    disabled={upgradePayingId !== null || paying}
                  />
                </View>
              ) : null}
              {upgradePlans.map((upgradePlan) => {
                const upgradeGross = upgradePlan.pricePaise;
                const upgradePromoApplies =
                  upgradePromo?.valid &&
                  upgradePromoPlanId === upgradePlan.id &&
                  upgradePromo.payablePaise != null;
                const upgradeCharge = upgradePromoApplies
                  ? upgradePromo.payablePaise!
                  : upgradeGross;
                const upgradeHasPromo =
                  upgradePromoApplies && upgradeCharge < upgradeGross;

                return (
                  <View key={upgradePlan.id} style={styles.upgradeCard}>
                    <Text style={styles.upgradeName}>{upgradePlan.name}</Text>
                    {upgradePlan.tagline ? (
                      <Text style={styles.tagline}>{upgradePlan.tagline}</Text>
                    ) : null}
                    <Text style={styles.upgradePrice}>
                      {formatPlanPrice(upgradeCharge)}
                      {upgradeHasPromo ? (
                        <Text style={styles.strike}>
                          {' '}
                          {formatPlanPrice(upgradeGross)}
                        </Text>
                      ) : null}
                    </Text>
                    <Text style={styles.upgradeMeta}>
                      {upgradePlan.durationDays} days · up to{' '}
                      {upgradePlan.maxUsers > 0
                        ? upgradePlan.maxUsers
                        : '∞'}{' '}
                      users
                    </Text>
                    {canUpgradeOnline ? (
                      <Pressable
                        style={[
                          styles.primaryBtn,
                          (upgradePayingId !== null || paying) &&
                            styles.btnDisabled,
                        ]}
                        disabled={upgradePayingId !== null || paying}
                        onPress={() => void payWithRazorpay(upgradePlan.id)}
                      >
                        <Text style={styles.primaryBtnText}>
                          {upgradePayingId === upgradePlan.id
                            ? 'Opening checkout…'
                            : upgradeHasPromo
                              ? `Upgrade — ${formatPlanPrice(upgradeCharge)}`
                              : 'Upgrade with Razorpay'}
                        </Text>
                      </Pressable>
                    ) : (
                      <Text style={styles.sectionSub}>
                        Contact IntefAI to upgrade to this plan.
                      </Text>
                    )}
                  </View>
                );
              })}
            </View>
          ) : null}
        </>
      ) : null}

      <View style={styles.historyCard}>
        <Text style={styles.historyTitle}>Payment history</Text>
        <Text style={styles.sectionSub}>
          Total plan charge plus wallet vs Razorpay breakdown.
        </Text>
        {(data?.payments ?? []).length === 0 ? (
          <Text style={styles.empty}>No payments recorded yet.</Text>
        ) : (
          (data?.payments ?? []).map((p) => (
            <PaymentHistoryCard key={p._id} payment={p} />
          ))
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 12 },
  card: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    backgroundColor: colors.card,
    padding: 20,
    alignItems: 'center',
    gap: 8,
  },
  loadingText: { fontSize: 13, color: colors.muted },
  eyebrow: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.accent,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  sectionTitle: { fontSize: 18, fontWeight: '700', color: colors.foreground },
  sectionSub: { fontSize: 13, color: colors.muted, lineHeight: 19 },
  infoBox: {
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    backgroundColor: colors.background,
    padding: 12,
    gap: 6,
  },
  infoTitle: { fontSize: 13, fontWeight: '600' },
  infoItem: { fontSize: 12, color: colors.muted, lineHeight: 18 },
  banner: { borderRadius: 10, borderWidth: 1, padding: 12 },
  bannerText: { fontSize: 13, lineHeight: 19 },
  errBox: {
    borderRadius: 10,
    backgroundColor: 'rgba(196,92,92,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(196,92,92,0.2)',
    padding: 12,
  },
  errText: { fontSize: 13, color: colors.danger },
  okBox: {
    borderRadius: 10,
    backgroundColor: '#ecfdf5',
    borderWidth: 1,
    borderColor: '#a7f3d0',
    padding: 12,
  },
  okText: { fontSize: 13, color: '#047857' },
  planCard: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    backgroundColor: colors.background,
    padding: 14,
  },
  planHeader: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  flex: { flex: 1 },
  label: { fontSize: 11, color: colors.muted },
  planName: { marginTop: 4, fontSize: 17, fontWeight: '700' },
  statusLine: { marginTop: 4, fontSize: 13, color: colors.muted },
  statusValue: { fontWeight: '600', color: colors.foreground },
  priceCol: { alignItems: 'flex-end' },
  price: { marginTop: 4, fontSize: 17, fontWeight: '700' },
  durationHint: { marginTop: 2, fontSize: 11, color: colors.muted },
  datesRow: { flexDirection: 'row', gap: 10, marginTop: 12 },
  dateBox: {
    flex: 1,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    backgroundColor: colors.card,
    padding: 10,
  },
  dateValue: { marginTop: 4, fontSize: 12, fontWeight: '600' },
  reminder: { marginTop: 6, fontSize: 11, color: '#0369a1' },
  renewCard: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    backgroundColor: colors.background,
    padding: 14,
    gap: 10,
  },
  renewTitle: { fontSize: 15, fontWeight: '700' },
  previewBox: {
    borderRadius: 8,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.cardBorder,
    padding: 10,
    gap: 4,
  },
  previewLine: { fontSize: 11, color: colors.muted },
  previewStrong: { fontWeight: '600', color: colors.foreground },
  previewGreen: { fontWeight: '600', color: '#047857' },
  earlyRenew: {
    fontSize: 11,
    color: '#0369a1',
    backgroundColor: '#f0f9ff',
    borderWidth: 1,
    borderColor: '#bae6fd',
    borderRadius: 8,
    padding: 10,
  },
  payLine: { fontSize: 13, color: colors.muted },
  payStrong: { fontWeight: '600', color: colors.foreground },
  strike: { textDecorationLine: 'line-through', color: colors.muted },
  walletRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  walletLabel: { flex: 1, fontSize: 13, color: '#047857' },
  primaryBtn: {
    borderRadius: 10,
    backgroundColor: colors.accent,
    paddingVertical: 12,
    alignItems: 'center',
  },
  primaryBtnText: { fontSize: 14, fontWeight: '700', color: '#fff' },
  btnDisabled: { opacity: 0.6 },
  autoRenewBox: {
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    padding: 12,
    gap: 10,
  },
  autoRenewText: { flex: 1, fontSize: 12, color: colors.muted },
  outlineBtn: {
    flex: 1,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    paddingVertical: 11,
    alignItems: 'center',
    backgroundColor: colors.card,
  },
  outlineBtnText: { fontSize: 13, fontWeight: '600' },
  contactRow: { flexDirection: 'row', gap: 8 },
  upgradeSection: { gap: 10 },
  promoPlanPick: { gap: 8 },
  planChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    borderWidth: 1,
    borderColor: colors.cardBorder,
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  chipActive: { borderColor: colors.accent, backgroundColor: 'rgba(45,157,140,0.1)' },
  chipText: { fontSize: 12, color: colors.muted },
  chipTextActive: { color: colors.accent, fontWeight: '600' },
  upgradeCard: {
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    backgroundColor: colors.card,
    padding: 12,
    gap: 6,
  },
  upgradeName: { fontSize: 15, fontWeight: '700' },
  tagline: { fontSize: 11, color: colors.muted },
  upgradePrice: { fontSize: 17, fontWeight: '700' },
  upgradeMeta: { fontSize: 11, color: colors.muted },
  historyCard: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    backgroundColor: colors.card,
    paddingHorizontal: 12,
    paddingTop: 14,
    paddingBottom: 4,
  },
  historyTitle: { fontSize: 15, fontWeight: '700' },
  empty: {
    paddingVertical: 20,
    textAlign: 'center',
    fontSize: 13,
    color: colors.muted,
  },
});
