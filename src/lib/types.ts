export type UserRole =
  | 'PLATFORM_OWNER'
  | 'SUPER_ADMIN'
  | 'ADMIN'
  | 'TEAM_LEADER'
  | 'SALES_EXECUTIVE';

export interface CompanyRoleRef {
  id: string;
  name: string;
}

export interface EffectiveAccess {
  nav: string[];
  actions: string[];
  isAdmin: boolean;
  isSuperAdmin: boolean;
  companyRole: CompanyRoleRef | null;
}

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  companyId?: string | null;
  companyRole?: CompanyRoleRef | null;
}

export interface CompanyPublic {
  id: string;
  name: string;
  slug: string;
  ownerEmail: string;
  status: string;
}

export type SubscriptionStatus =
  | 'TRIAL'
  | 'ACTIVE'
  | 'GRACE'
  | 'EXPIRED'
  | 'CANCELLED';

export interface SubscriptionPlanSummary {
  name: string;
  pricePaise?: number;
  durationDays?: number;
}

export interface SubscriptionSummary {
  status: SubscriptionStatus;
  isActive: boolean;
  daysRemaining: number;
  currentPeriodEnd: string;
  plan: SubscriptionPlanSummary | null;
}

export interface LoginResponse {
  accessToken: string;
  user: AuthUser;
  access: EffectiveAccess;
  company: CompanyPublic | null;
  subscription: SubscriptionSummary | null;
}

export interface AuthMeResponse {
  user: AuthUser;
  access: EffectiveAccess;
  company: CompanyPublic | null;
  subscription: SubscriptionSummary | null;
}

export interface VerifySignupOtpResponse {
  email: string;
  emailVerificationToken: string;
  expiresInMinutes: number;
}

export interface PublicSignupResponse {
  _id: string;
  fullName: string;
  email: string;
  companyName: string;
  slug: string;
  planId: string;
  isTrialRequest: boolean;
  status: string;
  paymentStatus: string;
  amountPaise: number;
  paymentFailureReason?: string;
  requiresPayment: boolean;
  activated?: boolean;
  credentialsSent?: boolean;
  message: string;
}

export interface SignupRazorpayOrderResponse {
  keyId: string;
  orderId: string;
  amountPaise: number;
  grossAmountPaise?: number;
  promoDiscountPaise?: number;
  promoCode?: string;
  currency: string;
}

export type PromoValidateResult = {
  valid: boolean;
  message?: string;
  code?: string;
  discountPaise?: number;
  payablePaise?: number;
  grossAmountPaise?: number;
};

export interface DashboardRenewalSummary {
  daysRemaining: number;
  status: SubscriptionStatus;
  planName: string | null;
  currentPeriodEnd: string;
  autoRenew: boolean;
  showReminder: boolean;
}

export interface DashboardSummary {
  totalLeads: number;
  byStatus: Record<string, number>;
  hotLeads: number;
  warmLeads: number;
  coldLeads: number;
  convertedLeads: number;
  rejectedLeads: number;
  followUpLeads: number;
  todayCalls: number;
  pendingFollowUpsToday: number;
  missedFollowUps: number;
  renewal: DashboardRenewalSummary | null;
}

export type MonthlyLeadsRow = {
  _id: { y: number; m: number };
  count: number;
};

export type EmployeePerformanceRow = {
  fullName: string;
  total: number;
  converted: number;
};
