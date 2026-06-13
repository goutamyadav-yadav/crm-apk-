import type { SubscriptionStatus } from './types';

export interface BillingPlanSummary {
  id: string;
  name: string;
  slug: string;
  pricePaise: number;
  currency: string;
  durationDays: number;
  maxUsers?: number;
  maxLeadsPerPeriod?: number;
}

export interface BillingSubscriptionSummary {
  status: SubscriptionStatus;
  isActive: boolean;
  daysRemaining: number;
  currentPeriodEnd: string;
  graceEndsAt: string;
  autoRenew: boolean;
  plan: BillingPlanSummary | null;
}

export interface BillingPayment {
  _id: string;
  planId:
    | string
    | { _id: string; name: string; slug: string; pricePaise?: number };
  method: string;
  amountPaise: number;
  walletUsedPaise?: number;
  gatewayAmountPaise?: number;
  promoCode?: string;
  promoDiscountPaise?: number;
  currency: string;
  reference?: string;
  receivedAt: string;
  notes?: string;
  recordedBy?:
    | string
    | { _id?: string; fullName?: string; email?: string };
  periodFrom?: string;
  periodTo?: string;
}

export interface BillingMeResponse {
  platformOwner: boolean;
  subscription: BillingSubscriptionSummary | null;
  payments: BillingPayment[];
  onlinePaymentAvailable?: boolean;
}

export interface BillingRazorpayOrderResponse {
  keyId: string;
  orderId: string | null;
  amountPaise: number;
  grossAmountPaise?: number;
  promoDiscountPaise?: number;
  promoCode?: string;
  walletUsedPaise?: number;
  currency: string;
  planName: string;
  durationDays: number;
  purpose?: 'renew' | 'upgrade';
  payWithWalletOnly?: boolean;
}

export interface UpgradePlanOption {
  id: string;
  name: string;
  slug: string;
  tagline?: string;
  pricePaise: number;
  currency: string;
  durationDays: number;
  maxUsers: number;
  maxLeadsPerPeriod: number;
}

export interface UpgradePlansResponse {
  items: UpgradePlanOption[];
}

export interface RazorpayAutopayResponse {
  keyId: string;
  subscriptionId: string;
  shortUrl?: string;
  status: string;
}

export function formatDateShort(value?: string) {
  if (!value) return '—';
  return new Date(value).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function renewalPreviewEnd(
  currentPeriodEnd?: string,
  durationDays = 30,
) {
  const now = new Date();
  const from =
    currentPeriodEnd && new Date(currentPeriodEnd) > now
      ? new Date(currentPeriodEnd)
      : now;
  return new Date(from.getTime() + durationDays * 24 * 60 * 60 * 1000);
}

export function paymentBuyerLabel(p: {
  method?: string;
  recordedBy?: string | { fullName?: string; email?: string };
}) {
  if (p.recordedBy && typeof p.recordedBy === 'object') {
    return p.recordedBy.fullName || p.recordedBy.email || 'Platform admin';
  }
  if (p.method === 'RAZORPAY' || p.method === 'STRIPE') {
    return 'Company admin (self-service)';
  }
  return 'Platform admin';
}

export function paymentPlanName(p: BillingPayment) {
  if (typeof p.planId === 'object' && p.planId && 'name' in p.planId) {
    return p.planId.name;
  }
  return '—';
}
