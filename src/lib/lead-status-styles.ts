import type { LeadStatus } from './leads-types';

export type LeadStatusBadgeStyle = {
  label: string;
  dotColor: string;
  backgroundColor: string;
  borderColor: string;
  color: string;
};

const STATUS_STYLES: Record<LeadStatus, LeadStatusBadgeStyle> = {
  HOT: {
    label: 'Hot',
    dotColor: '#dc2626',
    backgroundColor: '#fef2f2',
    borderColor: '#fecaca',
    color: '#991b1b',
  },
  WARM: {
    label: 'Warm',
    dotColor: '#ea580c',
    backgroundColor: '#fff7ed',
    borderColor: '#fed7aa',
    color: '#9a3412',
  },
  COLD: {
    label: 'Cold',
    dotColor: '#2563eb',
    backgroundColor: '#eff6ff',
    borderColor: '#bfdbfe',
    color: '#1e40af',
  },
  INTERESTED: {
    label: 'Interested',
    dotColor: '#0891b2',
    backgroundColor: '#ecfeff',
    borderColor: '#a5f3fc',
    color: '#0e7490',
  },
  FOLLOW_UP: {
    label: 'Follow up',
    dotColor: '#7c3aed',
    backgroundColor: '#f5f3ff',
    borderColor: '#ddd6fe',
    color: '#5b21b6',
  },
  CONVERTED: {
    label: 'Converted',
    dotColor: '#059669',
    backgroundColor: '#ecfdf5',
    borderColor: '#a7f3d0',
    color: '#047857',
  },
  REJECTED: {
    label: 'Rejected',
    dotColor: '#be123c',
    backgroundColor: '#fff1f2',
    borderColor: '#fecdd3',
    color: '#9f1239',
  },
  NOT_REACHABLE: {
    label: 'Not reachable',
    dotColor: '#64748b',
    backgroundColor: '#f8fafc',
    borderColor: '#e2e8f0',
    color: '#475569',
  },
};

const FALLBACK: LeadStatusBadgeStyle = {
  label: 'Unknown',
  dotColor: '#64748b',
  backgroundColor: '#f8fafc',
  borderColor: '#e2e8f0',
  color: '#475569',
};

export function leadStatusStyle(status: LeadStatus | string): LeadStatusBadgeStyle {
  if (status in STATUS_STYLES) {
    return STATUS_STYLES[status as LeadStatus];
  }
  return {
    ...FALLBACK,
    label: String(status).replace(/_/g, ' ').toLowerCase().replace(/^\w/, (c) => c.toUpperCase()),
  };
}
