import type { BillingSubscriptionSummary } from './billing-types';

export const RENEWAL_REMINDER_DAYS = 14;

export function shouldShowSubscriptionBanner(
  subscription: BillingSubscriptionSummary | null,
): subscription is BillingSubscriptionSummary {
  if (!subscription) return false;
  if (subscription.status === 'ACTIVE') {
    return subscription.daysRemaining <= RENEWAL_REMINDER_DAYS;
  }
  return true;
}

export function subscriptionBannerMessage(
  subscription: BillingSubscriptionSummary,
  companyName?: string,
): string {
  const { status, daysRemaining, plan } = subscription;
  const planLabel = plan ? ` of ${plan.name}` : '';

  if (status === 'ACTIVE') {
    const end = new Date(subscription.currentPeriodEnd).toLocaleDateString(
      'en-IN',
    );
    return `${daysRemaining} day${daysRemaining === 1 ? '' : 's'} left on your current plan${planLabel}. Paid access ends on ${end}. Recharge now to avoid interruption.`;
  }

  const messages: Record<Exclude<typeof status, 'ACTIVE'>, string> = {
    TRIAL: `${daysRemaining} day${daysRemaining === 1 ? '' : 's'} left in your free trial${planLabel}.`,
    GRACE: `Your subscription ended. You have ${daysRemaining} day${daysRemaining === 1 ? '' : 's'} of grace before the workspace becomes read-only.`,
    EXPIRED:
      'Your subscription has expired. The workspace is read-only until you recharge.',
    CANCELLED: `${companyName ?? 'Your account'} is cancelled. Contact support to reactivate.`,
  };

  return messages[status];
}

export function subscriptionBannerPalette(
  status: BillingSubscriptionSummary['status'],
): { bg: string; border: string; text: string } {
  if (status === 'ACTIVE') {
    return { bg: '#f0f9ff', border: '#bae6fd', text: '#0c4a6e' };
  }
  const palette: Record<
    Exclude<BillingSubscriptionSummary['status'], 'ACTIVE'>,
    { bg: string; border: string; text: string }
  > = {
    TRIAL: { bg: '#fffbeb', border: '#fde68a', text: '#78350f' },
    GRACE: { bg: '#fff7ed', border: '#fed7aa', text: '#9a3412' },
    EXPIRED: { bg: '#fff1f2', border: '#fecdd3', text: '#9f1239' },
    CANCELLED: { bg: '#fafafa', border: '#e4e4e7', text: '#3f3f46' },
  };
  return palette[status];
}
