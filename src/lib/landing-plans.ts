import { getApiBase } from '../services/api';

export type LandingPlan = {
  _id: string;
  slug: string;
  name: string;
  tagline?: string;
  pricePaise: number;
  currency: string;
  durationDays: number;
  trialDays: number;
  maxUsers?: number;
  maxLeadsPerPeriod?: number;
  isDefault?: boolean;
  featuredOnLanding?: boolean;
  landingHighlights?: string[];
  sortOrder?: number;
};

export function formatPlanPrice(paise: number, currency = 'INR') {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(paise / 100);
}

export function planDurationLabel(days: number) {
  if (days === 30) return 'per month';
  if (days === 365) return 'per year';
  return `per ${days} days`;
}

export function planHighlights(plan: LandingPlan): string[] {
  if (plan.landingHighlights?.length) return plan.landingHighlights;
  const lines: string[] = [];
  if (plan.maxUsers === 0 || plan.maxUsers === undefined) {
    lines.push('Unlimited users');
  } else {
    lines.push(`Up to ${plan.maxUsers} users`);
  }
  if (plan.maxLeadsPerPeriod === 0 || plan.maxLeadsPerPeriod === undefined) {
    lines.push('Unlimited leads');
  } else {
    lines.push(`${plan.maxLeadsPerPeriod.toLocaleString('en-IN')} leads / period`);
  }
  lines.push('Leads, calls & follow-ups');
  return lines;
}

export function planCtaLabel(plan: LandingPlan): string {
  if (plan.trialDays > 0 && plan.pricePaise > 0) return 'Start free trial';
  if (plan.pricePaise === 0) return 'Get started free';
  return 'Buy now';
}

function normalizePlan(raw: Record<string, unknown>): LandingPlan {
  return {
    _id: String(raw._id ?? raw.id ?? ''),
    slug: String(raw.slug ?? ''),
    name: String(raw.name ?? 'Plan'),
    tagline: raw.tagline ? String(raw.tagline) : undefined,
    pricePaise: Number(raw.pricePaise) || 0,
    currency: String(raw.currency ?? 'INR'),
    durationDays: Number(raw.durationDays) || 30,
    trialDays: Number(raw.trialDays) || 0,
    maxUsers: raw.maxUsers != null ? Number(raw.maxUsers) : undefined,
    maxLeadsPerPeriod:
      raw.maxLeadsPerPeriod != null ? Number(raw.maxLeadsPerPeriod) : undefined,
    isDefault: Boolean(raw.isDefault),
    featuredOnLanding: Boolean(
      raw.featuredOnLanding ?? raw.featured ?? raw.isDefault,
    ),
    landingHighlights: Array.isArray(raw.landingHighlights)
      ? raw.landingHighlights.map(String)
      : Array.isArray(raw.highlights)
        ? (raw.highlights as string[])
        : undefined,
    sortOrder: raw.sortOrder != null ? Number(raw.sortOrder) : undefined,
  };
}

export async function fetchLandingPlans(): Promise<LandingPlan[]> {
  try {
    const res = await fetch(`${getApiBase()}/public/plans`);
    if (!res.ok) return [];
    const data = await res.json();
    if (!Array.isArray(data)) return [];
    return data
      .map((item) => normalizePlan(item as Record<string, unknown>))
      .filter((p) => p._id && p.slug)
      .sort((a, b) => (a.sortOrder ?? 100) - (b.sortOrder ?? 100));
  } catch {
    return [];
  }
}
