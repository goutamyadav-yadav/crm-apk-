import type { UserRole } from './types';

export type CallDirection = 'INCOMING' | 'OUTGOING' | 'MISSED';

export interface CallLog {
  _id: string;
  phone: string;
  contactName?: string;
  direction: CallDirection;
  outcome?: string;
  notes?: string;
  startedAt: string;
  endedAt?: string;
  durationSeconds: number;
  userId?: {
    _id: string;
    fullName: string;
    email: string;
    role: UserRole;
  } | null;
  leadId?: {
    _id: string;
    leadId: string;
    name: string;
    phone: string;
  } | null;
}

export interface CallLogsListResponse {
  items: CallLog[];
  total: number;
  page: number;
  limit: number;
}

export const CALL_LOG_PAGE_LIMIT = 20;

export const CALL_DIRECTIONS: { value: '' | CallDirection; label: string }[] = [
  { value: '', label: 'All calls' },
  { value: 'INCOMING', label: 'Incoming' },
  { value: 'OUTGOING', label: 'Outgoing' },
  { value: 'MISSED', label: 'Missed' },
];

export const CALL_OUTCOMES: { value: string; label: string }[] = [
  { value: '', label: '—' },
  { value: 'ANSWERED', label: 'Answered' },
  { value: 'NO_ANSWER', label: 'No answer' },
  { value: 'BUSY', label: 'Busy' },
  { value: 'INTERESTED', label: 'Interested' },
  { value: 'NOT_INTERESTED', label: 'Not interested' },
  { value: 'CALL_BACK_LATER', label: 'Call back later' },
  { value: 'WRONG_NUMBER', label: 'Wrong number' },
];

export const CALL_SCOPE_OPTIONS = [
  { value: 'mine', label: 'My calls' },
  { value: 'all', label: 'All teammates' },
];

export function formatCallLogDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatOutcomeLabel(outcome?: string): string {
  if (!outcome) return '';
  return outcome.replace(/_/g, ' ');
}
