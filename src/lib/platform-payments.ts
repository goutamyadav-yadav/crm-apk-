import type { PlatformPayment } from './platform-types';

export const PAYMENT_METHOD_OPTIONS = [
  { value: 'MANUAL_UPI' as const, label: 'UPI' },
  { value: 'MANUAL_BANK' as const, label: 'Bank transfer' },
  { value: 'MANUAL_CASH' as const, label: 'Cash' },
  { value: 'RAZORPAY' as const, label: 'Razorpay' },
  { value: 'COMPLIMENTARY' as const, label: 'Complimentary' },
];

export function rupees(paise?: number) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format((paise ?? 0) / 100);
}

export function formatPaymentDate(value?: string | Date) {
  if (!value) return '—';
  return new Date(value).toLocaleDateString('en-IN', { dateStyle: 'medium' });
}

export function parsePositiveInt(value: string) {
  const digits = value.replace(/\D/g, '');
  if (!digits) return null;
  const n = Number(digits);
  return Number.isFinite(n) && n > 0 ? n : null;
}

export function previewAccessWindow(
  currentPeriodEnd: string | undefined,
  days: number,
): { from: Date; to: Date } {
  const now = new Date();
  const from =
    currentPeriodEnd && new Date(currentPeriodEnd) > now
      ? new Date(currentPeriodEnd)
      : now;
  const to = new Date(from.getTime() + days * 24 * 60 * 60 * 1000);
  return { from, to };
}

export function paymentCompanyName(
  companyId: PlatformPayment['companyId'],
): string {
  if (typeof companyId === 'string') return '—';
  return companyId?.name ?? '—';
}
