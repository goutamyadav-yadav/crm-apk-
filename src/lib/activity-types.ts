export interface ActivityLogUser {
  _id?: string;
  fullName: string;
  email: string;
  role?: string;
}

export interface ActivityLogRow {
  _id?: string;
  action: string;
  resource?: string;
  resourceId?: string;
  resourceName?: string;
  createdAt: string;
  userId?: ActivityLogUser | null;
}

export interface ActivityLogPagedResponse {
  items: ActivityLogRow[];
  total: number;
  page: number;
  limit: number;
}

export const ACTIVITY_PAGE_LIMIT = 25;

export function formatActivityAction(action: string): string {
  return action
    .toLowerCase()
    .split('_')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

export function formatActivityWhen(value: string): string {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

export function formatActivityResource(row: ActivityLogRow): string {
  const type = row.resource ?? '—';
  if (row.resourceName) return `${type}: ${row.resourceName}`;
  if (row.resourceId && row.resourceId.includes(',')) {
    return `${type}: ${row.resourceId.split(',').length} items`;
  }
  if (row.resourceId) return `${type}: ${row.resourceId}`;
  return type;
}
