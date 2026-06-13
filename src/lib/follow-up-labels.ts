export type FollowUpLabel =
  | 'GENERAL'
  | 'VERY_CRITICAL'
  | 'CALL_NOT_RESPONDED'
  | 'NOT_INTERESTED'
  | 'INTERESTED'
  | 'CALLBACK_REQUESTED'
  | 'MEETING_SCHEDULED'
  | 'PROPOSAL_SENT'
  | 'NEGOTIATION'
  | 'ON_HOLD'
  | 'VOICEMAIL_LEFT'
  | 'BUSY_TRY_AGAIN'
  | 'WRONG_NUMBER'
  | 'QUALIFIED'
  | 'UNQUALIFIED'
  | 'PAYMENT_PENDING'
  | 'CONVERTED';

export type FollowUpStatus = 'PENDING' | 'COMPLETED' | 'MISSED';

export interface FollowUpLabelConfig {
  value: FollowUpLabel;
  title: string;
  badge: {
    backgroundColor: string;
    borderColor: string;
    color: string;
  };
}

export const FOLLOW_UP_LABELS: FollowUpLabelConfig[] = [
  {
    value: 'VERY_CRITICAL',
    title: 'Very critical',
    badge: { backgroundColor: '#fee2e2', borderColor: '#fca5a5', color: '#991b1b' },
  },
  {
    value: 'CALL_NOT_RESPONDED',
    title: 'Call not responded',
    badge: { backgroundColor: '#ffedd5', borderColor: '#fdba74', color: '#9a3412' },
  },
  {
    value: 'NOT_INTERESTED',
    title: 'Not interested',
    badge: { backgroundColor: '#f1f5f9', borderColor: '#cbd5e1', color: '#334155' },
  },
  {
    value: 'INTERESTED',
    title: 'Interested',
    badge: { backgroundColor: '#d1fae5', borderColor: '#6ee7b7', color: '#065f46' },
  },
  {
    value: 'CALLBACK_REQUESTED',
    title: 'Callback requested',
    badge: { backgroundColor: '#e0f2fe', borderColor: '#7dd3fc', color: '#075985' },
  },
  {
    value: 'MEETING_SCHEDULED',
    title: 'Meeting scheduled',
    badge: { backgroundColor: '#ede9fe', borderColor: '#c4b5fd', color: '#5b21b6' },
  },
  {
    value: 'PROPOSAL_SENT',
    title: 'Proposal sent',
    badge: { backgroundColor: '#e0e7ff', borderColor: '#a5b4fc', color: '#3730a3' },
  },
  {
    value: 'NEGOTIATION',
    title: 'Negotiation',
    badge: { backgroundColor: '#fef3c7', borderColor: '#fcd34d', color: '#92400e' },
  },
  {
    value: 'ON_HOLD',
    title: 'On hold',
    badge: { backgroundColor: '#fef9c3', borderColor: '#fde047', color: '#854d0e' },
  },
  {
    value: 'VOICEMAIL_LEFT',
    title: 'Voicemail left',
    badge: { backgroundColor: '#cffafe', borderColor: '#67e8f9', color: '#155e75' },
  },
  {
    value: 'BUSY_TRY_AGAIN',
    title: 'Busy — try again',
    badge: { backgroundColor: '#fff7ed', borderColor: '#fed7aa', color: '#c2410c' },
  },
  {
    value: 'WRONG_NUMBER',
    title: 'Wrong number',
    badge: { backgroundColor: '#ffe4e6', borderColor: '#fda4af', color: '#9f1239' },
  },
  {
    value: 'QUALIFIED',
    title: 'Qualified',
    badge: { backgroundColor: '#ccfbf1', borderColor: '#5eead4', color: '#115e59' },
  },
  {
    value: 'UNQUALIFIED',
    title: 'Unqualified',
    badge: { backgroundColor: '#f5f5f4', borderColor: '#d6d3d1', color: '#44403c' },
  },
  {
    value: 'PAYMENT_PENDING',
    title: 'Payment pending',
    badge: { backgroundColor: '#fffbeb', borderColor: '#fbbf24', color: '#78350f' },
  },
  {
    value: 'CONVERTED',
    title: 'Converted',
    badge: { backgroundColor: '#dcfce7', borderColor: '#4ade80', color: '#14532d' },
  },
  {
    value: 'GENERAL',
    title: 'General',
    badge: { backgroundColor: '#e8f5f2', borderColor: '#d5e8e3', color: '#1e2d2b' },
  },
];

const labelMap = new Map(
  FOLLOW_UP_LABELS.map((l) => [l.value, l] as const),
);

export function followUpLabelConfig(
  label?: FollowUpLabel | string | null,
): FollowUpLabelConfig {
  if (label && labelMap.has(label as FollowUpLabel)) {
    return labelMap.get(label as FollowUpLabel)!;
  }
  return labelMap.get('GENERAL')!;
}

export const DEFAULT_FOLLOW_UP_LABEL: FollowUpLabel = 'GENERAL';

export const FOLLOW_UP_LABEL_FILTER_OPTIONS = FOLLOW_UP_LABELS.map((l) => ({
  value: l.value,
  label: l.title,
}));

/** First six labels shown as quick-filter chips (matches web). */
export const FOLLOW_UP_CHIP_LABELS = FOLLOW_UP_LABELS.slice(0, 6);
