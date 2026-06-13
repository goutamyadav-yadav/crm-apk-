import type { SubscriptionSummary } from './types';

export type CompanyStatus = 'ACTIVE' | 'SUSPENDED' | 'CANCELLED';

export type SubscriptionStatus =
  | 'TRIAL'
  | 'ACTIVE'
  | 'GRACE'
  | 'EXPIRED'
  | 'CANCELLED';

export type SignupRequestStatus =
  | 'PENDING_PAYMENT'
  | 'PENDING_APPROVAL'
  | 'ACTIVATED'
  | 'REJECTED';

export type SignupPaymentStatus =
  | 'NOT_REQUIRED'
  | 'PENDING'
  | 'PAID'
  | 'FAILED';

export type PlatformAccountSource = 'PUBLIC' | 'PLATFORM' | 'DIRECT';

export type RecordType = 'company' | 'signup';

export interface PlanUsageSummary {
  subscriptions: number;
  signups: number;
  payments: number;
  inUse: boolean;
}

export interface PlatformPlan {
  _id: string;
  name: string;
  slug: string;
  tagline?: string;
  pricePaise: number;
  currency: string;
  durationDays: number;
  maxUsers: number;
  maxLeadsPerPeriod: number;
  features: Record<string, boolean>;
  trialDays: number;
  isActive: boolean;
  isDefault: boolean;
  showOnLandingPage?: boolean;
  sortOrder?: number;
  showOnLanding?: boolean;
  featuredOnLanding?: boolean;
  landingHighlights?: string[];
  usage?: PlanUsageSummary;
}

export interface PlatformAccount {
  rowType: RecordType;
  id: string;
  companyId?: string;
  signupId?: string;
  displayName: string;
  slug: string;
  ownerEmail: string;
  ownerName?: string;
  phone?: string;
  planName?: string;
  planId?: string;
  source: PlatformAccountSource;
  sourceLabel?: string;
  isTrialRequest?: boolean;
  companyStatus?: CompanyStatus;
  subscriptionStatus?: SubscriptionStatus;
  signupStatus?: SignupRequestStatus;
  paymentStatus?: SignupPaymentStatus;
  paymentMethod?: string;
  amountPaise?: number;
  planPricePaise?: number;
  lastPaymentAt?: string;
  lastPaymentPlanName?: string;
  paymentNote?: string;
  paymentFailureReason?: string;
  userCount?: number;
  createdAt?: string;
}

export interface ActivateSignupResponse {
  signupId: string;
  companyId: string;
  companyName: string;
  slug: string;
  credentials: { email: string; password: string };
  credentialsEmailed?: boolean;
  message: string;
}

export interface VerifySignupOtpResponse {
  email: string;
  emailVerificationToken: string;
  expiresInMinutes: number;
}

export interface PagedResponse<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  pages: number;
}

export interface PlatformCompany {
  _id: string;
  name: string;
  slug: string;
  ownerEmail: string;
  status: CompanyStatus;
  subscription: SubscriptionSummary | null;
  userCount: number;
}

export interface PlatformDashboard {
  companies: {
    total: number;
    active: number;
    suspended: number;
    cancelled: number;
  };
  revenuePaise: { thisMonth: number; thisYear: number; lifetime: number };
  activity: {
    totalUsers: number;
    totalLeads: number;
    leadsThisMonth: number;
    callsThisMonth: number;
  };
}

export const PLATFORM_PAGE_SIZE = 10;

export type PaymentMethod =
  | 'MANUAL_UPI'
  | 'MANUAL_BANK'
  | 'MANUAL_CASH'
  | 'RAZORPAY'
  | 'COMPLIMENTARY';

export interface PlatformPayment {
  _id: string;
  companyId:
    | string
    | { _id: string; name: string; slug: string };
  planId?:
    | string
    | { _id: string; name: string; slug: string; pricePaise: number };
  method: string;
  amountPaise: number;
  currency?: string;
  reference?: string;
  receivedAt: string;
  notes?: string;
  periodFrom?: string;
  periodTo?: string;
  createdAt?: string;
}
