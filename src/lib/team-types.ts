import type { UserRole } from './types';

export interface CompanyRole {
  _id: string;
  name: string;
  description?: string;
  nav: string[];
  actions: string[];
  isSystem: boolean;
}

export interface PermissionOptionsResponse {
  nav: { key: string; label: string }[];
  actions: { key: string; label: string }[];
}

export interface AdminPermissionsMatrix {
  nav: string[];
  actions: string[];
}

export interface TeamEmployee {
  _id: string;
  fullName: string;
  email: string;
  role: UserRole;
  companyRoleId?: string | { _id: string; name: string };
  designation?: string;
  mobile?: string;
  department?: string;
  status?: string;
}

export type UserAvailability = {
  emailTaken: boolean;
  emailMessage?: string;
  mobileTaken: boolean;
  mobileMessage?: string;
  available: boolean;
};

export function roleDisplayName(emp: TeamEmployee): string {
  if (emp.role === 'ADMIN' || emp.role === 'SUPER_ADMIN') return 'Admin';
  const cr = emp.companyRoleId;
  if (cr && typeof cr === 'object' && 'name' in cr) return cr.name;
  return emp.role.replace(/_/g, ' ');
}
