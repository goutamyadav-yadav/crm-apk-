import type { AuthUser, CompanyPublic, SubscriptionSummary } from './types';
import {
  navKeyForScreen,
  type WorkspaceNavKey,
  type WorkspaceScreenName,
} from './workspace-nav';

export type PostLoginScreen = 'Platform' | 'Workspace';

export function canAccessNavKey(
  key: WorkspaceNavKey,
  effectiveNav: string[],
): boolean {
  return effectiveNav.includes(key);
}

export function canAccessWorkspaceScreen(
  screen: WorkspaceScreenName,
  effectiveNav: string[],
): boolean {
  return canAccessNavKey(navKeyForScreen(screen), effectiveNav);
}

/** First workspace screen after login — dashboard if allowed, else profile (web). */
export function workspaceLandingScreen(
  effectiveNav: string[],
): WorkspaceScreenName {
  if (effectiveNav.includes('dashboard')) return 'Dashboard';
  return 'Profile';
}

export function needsBillingRedirect(
  user: AuthUser,
  company: CompanyPublic | null,
  subscription: SubscriptionSummary | null,
  effectiveNav: string[],
): boolean {
  return (
    isCompanyOwnerUser(user, company) &&
    Boolean(subscription) &&
    !subscription!.isActive &&
    effectiveNav.includes('billing')
  );
}

/** Stack screen after login — mirrors web auth-provider + guards. */
export function resolveLoginRedirect(
  user: AuthUser,
  company: CompanyPublic | null,
  subscription: SubscriptionSummary | null,
  effectiveNav: string[],
): { screen: PostLoginScreen; workspaceInitial?: WorkspaceScreenName } {
  if (usesPlatformConsole(user.role, user.companyId)) {
    return { screen: 'Platform' };
  }
  if (needsBillingRedirect(user, company, subscription, effectiveNav)) {
    return { screen: 'Workspace', workspaceInitial: 'Billing' };
  }
  return {
    screen: 'Workspace',
    workspaceInitial: workspaceLandingScreen(effectiveNav),
  };
}

export function loginResultToRoute(result: {
  isPlatformOwner: boolean;
  needsBilling: boolean;
  landingScreen: WorkspaceScreenName;
}): { screen: PostLoginScreen; workspaceInitial?: WorkspaceScreenName } {
  if (result.isPlatformOwner) return { screen: 'Platform' };
  return {
    screen: 'Workspace',
    workspaceInitial: result.needsBilling ? 'Billing' : result.landingScreen,
  };
}

export function resolveSessionRedirect(
  isPlatformOwner: boolean,
  effectiveNav: string[],
): { screen: PostLoginScreen; workspaceInitial?: WorkspaceScreenName } {
  if (isPlatformOwner) return { screen: 'Platform' };
  return {
    screen: 'Workspace',
    workspaceInitial: workspaceLandingScreen(effectiveNav),
  };
}

export function usesPlatformConsole(
  role: string | undefined,
  companyId: string | null | undefined,
) {
  return role === 'PLATFORM_OWNER' || (role === 'SUPER_ADMIN' && !companyId);
}

export function isCompanyOwnerUser(
  user: { role: string; email: string; companyId?: string | null },
  company: { ownerEmail: string } | null,
): boolean {
  return (
    (user.role === 'SUPER_ADMIN' && Boolean(user.companyId)) ||
    (user.role === 'ADMIN' &&
      Boolean(user.companyId) &&
      company?.ownerEmail?.toLowerCase() === user.email.toLowerCase())
  );
}

/** Routes that should trigger post-login redirect from marketing/auth screens. */
export const PUBLIC_ROOT_ROUTES = new Set([
  'Privacy',
  'Terms',
  'Login',
  'ForgotPassword',
  'Register',
]);
