export interface LiveCallActive {
  callLogId: string;
  startedAt: string;
  phone: string;
  contactName: string | null;
  leadName: string | null;
  leadPhone: string | null;
  elapsedSeconds: number;
}

export interface TeamLiveRow {
  userId: string;
  fullName: string;
  email: string;
  role: string;
  designation: string | null;
  onCall: boolean;
  activeCall: LiveCallActive | null;
}

export const LIVE_CALL_ROLE_LABEL: Record<string, string> = {
  ADMIN: 'Admin',
  SUPER_ADMIN: 'Super Admin',
  TEAM_LEADER: 'Team Leader',
  SALES_EXECUTIVE: 'Staff',
};

export function liveCallRoleLabel(role: string): string {
  return LIVE_CALL_ROLE_LABEL[role] ?? role.replace(/_/g, ' ');
}
