import type { UserRole } from './types';

export interface UserProfile {
  _id: string;
  email: string;
  fullName: string;
  role: UserRole;
  designation?: string;
  mobile?: string;
  department?: string;
  profilePhotoUrl?: string;
  status?: string;
}

export function profileRoleLabel(role: UserRole): string {
  const labels: Record<UserRole, string> = {
    PLATFORM_OWNER: 'Platform Owner',
    SUPER_ADMIN: 'Super Admin',
    ADMIN: 'Admin',
    TEAM_LEADER: 'Team Leader',
    SALES_EXECUTIVE: 'Sales / Telecaller',
  };
  return labels[role] ?? role;
}
