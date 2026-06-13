/** Sidebar items — keys match backend `/permissions/me` nav (same as web app-shell). */
export type WorkspaceNavKey =
  | 'dashboard'
  | 'leads'
  | 'calls'
  | 'follow-ups'
  | 'reports'
  | 'team'
  | 'live-calls'
  | 'integrations'
  | 'activity'
  | 'billing'
  | 'support'
  | 'profile';

export type WorkspaceScreenName =
  | 'Dashboard'
  | 'Leads'
  | 'Calls'
  | 'FollowUps'
  | 'Reports'
  | 'Team'
  | 'LiveCalls'
  | 'Integrations'
  | 'Activity'
  | 'Billing'
  | 'Support'
  | 'Profile';

export type WorkspaceNavItem = {
  key: WorkspaceNavKey;
  screen: WorkspaceScreenName;
  label: string;
  webPath: string;
};

/** Order matches web `app-shell.tsx`. */
export const WORKSPACE_NAV_ITEMS: WorkspaceNavItem[] = [
  { key: 'dashboard', screen: 'Dashboard', label: 'Dashboard', webPath: '/dashboard' },
  { key: 'leads', screen: 'Leads', label: 'Leads', webPath: '/leads' },
  { key: 'calls', screen: 'Calls', label: 'Call log', webPath: '/calls' },
  { key: 'follow-ups', screen: 'FollowUps', label: 'Follow-ups', webPath: '/follow-ups' },
  { key: 'reports', screen: 'Reports', label: 'Reports', webPath: '/reports' },
  { key: 'team', screen: 'Team', label: 'Team', webPath: '/team' },
  { key: 'live-calls', screen: 'LiveCalls', label: 'Live calls', webPath: '/live-calls' },
  {
    key: 'integrations',
    screen: 'Integrations',
    label: 'Lead sources',
    webPath: '/integrations',
  },
  { key: 'activity', screen: 'Activity', label: 'Activity', webPath: '/activity' },
  { key: 'billing', screen: 'Billing', label: 'Billing', webPath: '/billing' },
  { key: 'support', screen: 'Support', label: 'Support', webPath: '/support' },
  { key: 'profile', screen: 'Profile', label: 'My profile', webPath: '/profile' },
];

const SCREEN_TO_KEY = Object.fromEntries(
  WORKSPACE_NAV_ITEMS.map((n) => [n.screen, n.key]),
) as Record<WorkspaceScreenName, WorkspaceNavKey>;

export function navKeyForScreen(screen: WorkspaceScreenName): WorkspaceNavKey {
  return SCREEN_TO_KEY[screen];
}

export function screenForNavKey(key: WorkspaceNavKey): WorkspaceScreenName {
  const item = WORKSPACE_NAV_ITEMS.find((n) => n.key === key);
  return item?.screen ?? 'Profile';
}

export function navItemForScreen(screen: WorkspaceScreenName): WorkspaceNavItem {
  return (
    WORKSPACE_NAV_ITEMS.find((n) => n.screen === screen) ??
    WORKSPACE_NAV_ITEMS[WORKSPACE_NAV_ITEMS.length - 1]
  );
}
