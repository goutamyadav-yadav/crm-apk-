import type { PlatformAccount } from './platform-types';

const PAYMENT_METHOD_LABELS: Record<string, string> = {
  MANUAL_UPI: 'UPI',
  MANUAL_BANK: 'Bank',
  MANUAL_CASH: 'Cash',
  COMPLIMENTARY: 'Complimentary',
  RAZORPAY: 'Razorpay',
};

export function rupees(paise?: number) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format((paise ?? 0) / 100);
}

export function formatPlatformDate(value?: string) {
  if (!value) return '—';
  return new Date(value).toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

function formatShortDate(value?: string) {
  if (!value) return '';
  return new Date(value).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function statusLabel(row: PlatformAccount) {
  if (row.rowType === 'signup') {
    return row.signupStatus?.replace(/_/g, ' ') ?? '—';
  }
  const parts = [
    row.companyStatus,
    row.subscriptionStatus && row.subscriptionStatus !== row.companyStatus
      ? `Sub: ${row.subscriptionStatus}`
      : null,
  ].filter(Boolean);
  return parts.join(' · ') || '—';
}

export type PlanCell = {
  title: string;
  priceLine?: string;
  trial?: boolean;
};

export function formatPlanCell(row: PlatformAccount): PlanCell | null {
  if (!row.planName) return null;
  return {
    title: row.planName,
    priceLine:
      row.planPricePaise != null && row.planPricePaise > 0
        ? `${rupees(row.planPricePaise)} / period`
        : undefined,
    trial: row.isTrialRequest,
  };
}

export type PaymentCell = {
  primary: string;
  secondary?: string;
  accent?: string;
  danger?: boolean;
};

export function formatPaymentCell(row: PlatformAccount): PaymentCell | null {
  if (!row.paymentStatus) return null;

  if (row.paymentStatus === 'FAILED' && row.paymentFailureReason) {
    return {
      primary: 'Payment failed',
      secondary: row.paymentFailureReason,
      danger: true,
    };
  }

  if (row.paymentStatus === 'PENDING') {
    return {
      primary: 'Awaiting payment',
      secondary: row.amountPaise
        ? `Due ${rupees(row.amountPaise)}`
        : undefined,
    };
  }

  if (row.paymentStatus === 'NOT_REQUIRED') {
    return {
      primary: 'No payment required',
      accent: row.isTrialRequest ? 'Trial' : undefined,
    };
  }

  if (row.paymentStatus === 'PAID') {
    const method = row.paymentMethod
      ? (PAYMENT_METHOD_LABELS[row.paymentMethod] ?? row.paymentMethod)
      : null;
    const paidLine = row.amountPaise ? `Paid ${rupees(row.amountPaise)}` : 'Paid';
    const meta: string[] = [];
    if (method) meta.push(method);
    if (row.lastPaymentAt) meta.push(formatShortDate(row.lastPaymentAt));
    const planChanged =
      row.lastPaymentPlanName &&
      row.planName &&
      row.lastPaymentPlanName !== row.planName;
    if (planChanged) {
      meta.push(`for ${row.lastPaymentPlanName}`);
    } else if (row.lastPaymentPlanName && row.rowType === 'company') {
      meta.push(row.lastPaymentPlanName);
    }

    const accent =
      planChanged && row.planPricePaise
        ? `Upgraded to ${row.planName} (${rupees(row.planPricePaise)} / period)`
        : undefined;

    return {
      primary: paidLine,
      secondary: meta.length > 0 ? meta.join(' · ') : undefined,
      accent,
    };
  }

  return { primary: row.paymentStatus.replace(/_/g, ' ') };
}
