import type { UserRole } from './types';

export type LeadStatus =
  | 'HOT'
  | 'WARM'
  | 'COLD'
  | 'INTERESTED'
  | 'FOLLOW_UP'
  | 'CONVERTED'
  | 'REJECTED'
  | 'NOT_REACHABLE';

export const LEAD_STATUSES: LeadStatus[] = [
  'HOT',
  'WARM',
  'COLD',
  'INTERESTED',
  'FOLLOW_UP',
  'CONVERTED',
  'REJECTED',
  'NOT_REACHABLE',
];

export interface Lead {
  _id: string;
  leadId: string;
  name: string;
  phone: string;
  email?: string;
  companyName?: string;
  source?: string;
  status: LeadStatus;
  assignedTo?: {
    _id: string;
    fullName: string;
    email: string;
    role: UserRole;
  } | null;
  assignedAt?: string;
  createdAt?: string;
  remarksSummary?: string;
}

export interface LeadsListResponse {
  items: Lead[];
  total: number;
  page: number;
  limit: number;
  pages: number;
}

export interface AssignableUser {
  _id: string;
  fullName: string;
  email: string;
  role: UserRole;
}

export type ImportRow = {
  phone: string;
  name?: string;
  email?: string;
  companyName?: string;
  source?: string;
  remarks?: string;
};

export type ImportSkipped = { row: number; phone: string; reason: string };

export type ImportReport = {
  total: number;
  imported: { row: number; leadId: string; phone: string; name: string }[];
  duplicatesInDb: ImportSkipped[];
  duplicatesInFile: ImportSkipped[];
  errors: ImportSkipped[];
  summary: {
    total: number;
    imported: number;
    duplicatesInDb: number;
    duplicatesInFile: number;
    errors: number;
  };
};

export const LEADS_PAGE_LIMIT = 15;
