import type { FollowUpLabel } from './follow-up-labels';
import type { Lead } from './leads-types';

export type LeadDetailTab = 'overview' | 'remarks' | 'calls' | 'followups';

export interface LeadRemark {
  _id: string;
  body: string;
  type: string;
  createdAt: string;
  userId: { fullName: string; email: string };
}

export interface LeadCallRow {
  _id: string;
  startedAt: string;
  endedAt?: string;
  durationSeconds: number;
  outcome?: string;
  notes?: string;
  userId: { fullName: string };
}

export interface LeadVideoMeetingRow {
  _id: string;
  roomName: string;
  meetingLink: string;
  startTime: string;
  endTime?: string;
  durationSeconds: number;
  status: string;
  notes?: string;
  summary?: string;
  outcome?: string;
  createdBy: { fullName: string };
}

export interface LeadFollowUpRow {
  _id: string;
  scheduledAt: string;
  note?: string;
  status: string;
  label?: FollowUpLabel;
}

export type LeadDetail = Lead & {
  remarksSummary?: string;
};
