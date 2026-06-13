import type { PlatformPlan } from './platform-types';

export const FEATURE_KEYS = [
  { key: 'calls', label: 'Click-to-call' },
  { key: 'callLog', label: 'Call log' },
  { key: 'csvImport', label: 'CSV import' },
  { key: 'followUps', label: 'Follow-ups' },
  { key: 'reports', label: 'Reports' },
  { key: 'activityLog', label: 'Activity log' },
  { key: 'teamManagement', label: 'Team management' },
  { key: 'permissionsMatrix', label: 'Permissions matrix' },
] as const;

export type PlanForm = {
  name: string;
  slug: string;
  tagline: string;
  pricePaise: number;
  durationDays: number;
  currency: string;
  maxUsers: number;
  maxLeadsPerPeriod: number;
  trialDays: number;
  isActive: boolean;
  isDefault: boolean;
  showOnLandingPage: boolean;
  sortOrder: number;
  features: Record<string, boolean>;
  featuredOnLanding: boolean;
  landingHighlightsText: string;
};

export function emptyFeatures(value = true): Record<string, boolean> {
  return Object.fromEntries(FEATURE_KEYS.map((f) => [f.key, value]));
}

export function blankForm(): PlanForm {
  return {
    name: '',
    slug: '',
    tagline: '',
    pricePaise: 99900,
    durationDays: 30,
    currency: 'INR',
    maxUsers: 10,
    maxLeadsPerPeriod: 0,
    trialDays: 7,
    isActive: true,
    isDefault: false,
    showOnLandingPage: true,
    sortOrder: 100,
    features: emptyFeatures(true),
    featuredOnLanding: false,
    landingHighlightsText: '',
  };
}

export const SUGGESTED_TEMPLATES: {
  id: string;
  description: string;
  form: PlanForm;
}[] = [
  {
    id: 'starter',
    description: 'Solo founders & teams just getting started',
    form: {
      name: 'Starter',
      slug: 'starter',
      tagline: 'Get started with the essentials',
      pricePaise: 99900,
      durationDays: 30,
      currency: 'INR',
      maxUsers: 5,
      maxLeadsPerPeriod: 1000,
      trialDays: 7,
      isActive: true,
      isDefault: true,
      showOnLandingPage: true,
      sortOrder: 10,
      featuredOnLanding: false,
      landingHighlightsText:
        'Up to 5 users\nLead management and follow-ups\nCall log and basic reports',
      features: {
        ...emptyFeatures(true),
        permissionsMatrix: false,
        activityLog: false,
      },
    },
  },
  {
    id: 'growth',
    description: 'Growing sales teams that need more headroom',
    form: {
      name: 'Growth',
      slug: 'growth',
      tagline: 'Scale your sales engine',
      pricePaise: 249900,
      durationDays: 30,
      currency: 'INR',
      maxUsers: 25,
      maxLeadsPerPeriod: 10000,
      trialDays: 7,
      isActive: true,
      isDefault: false,
      showOnLandingPage: true,
      sortOrder: 20,
      featuredOnLanding: true,
      landingHighlightsText:
        'Up to 25 users\nTeam management and permissions\nDashboards and CSV exports',
      features: emptyFeatures(true),
    },
  },
  {
    id: 'enterprise',
    description: 'Large teams with custom workflows & SLAs',
    form: {
      name: 'Enterprise',
      slug: 'enterprise',
      tagline: 'Unlimited everything + priority support',
      pricePaise: 599900,
      durationDays: 30,
      currency: 'INR',
      maxUsers: 0,
      maxLeadsPerPeriod: 0,
      trialDays: 14,
      isActive: true,
      isDefault: false,
      showOnLandingPage: true,
      sortOrder: 30,
      featuredOnLanding: false,
      landingHighlightsText: '',
      features: emptyFeatures(true),
    },
  },
];

export function fromPlan(p: PlatformPlan): PlanForm {
  return {
    name: p.name,
    slug: p.slug,
    tagline: p.tagline ?? '',
    pricePaise: p.pricePaise,
    durationDays: p.durationDays,
    currency: p.currency ?? 'INR',
    maxUsers: p.maxUsers,
    maxLeadsPerPeriod: p.maxLeadsPerPeriod,
    trialDays: p.trialDays,
    isActive: p.isActive,
    isDefault: p.isDefault,
    showOnLandingPage:
      p.showOnLandingPage !== false || p.showOnLanding === true,
    sortOrder: p.sortOrder ?? 100,
    features: { ...emptyFeatures(true), ...(p.features ?? {}) },
    featuredOnLanding: p.featuredOnLanding ?? false,
    landingHighlightsText: (p.landingHighlights ?? []).join('\n'),
  };
}

export function buildPlanPayload(form: PlanForm) {
  const { landingHighlightsText, features, ...rest } = form;
  return {
    ...rest,
    features,
    slug: form.slug.toLowerCase().trim(),
    tagline: form.tagline.trim() || undefined,
    landingHighlights: landingHighlightsText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean),
  };
}

export function planUsageHint(p: PlatformPlan) {
  const u = p.usage;
  if (!u?.inUse) return null;
  const parts: string[] = [];
  if (u.subscriptions) parts.push(`${u.subscriptions} subscription(s)`);
  if (u.signups) parts.push(`${u.signups} signup(s)`);
  if (u.payments) parts.push(`${u.payments} payment(s)`);
  return parts.join(' · ');
}

export function rupees(paise: number) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(paise / 100);
}

export function showOnLanding(p: PlatformPlan) {
  return p.showOnLandingPage !== false || p.showOnLanding === true;
}
