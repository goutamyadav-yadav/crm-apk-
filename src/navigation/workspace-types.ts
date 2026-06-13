import type { WorkspaceScreenName } from '../lib/workspace-nav';

export type WorkspaceStackParamList = {
  Dashboard: undefined;
  Leads: undefined;
  LeadDetail: { leadId: string };
  Calls: undefined;
  FollowUps: undefined;
  Reports: undefined;
  Team: undefined;
  LiveCalls: undefined;
  Integrations: undefined;
  Activity: undefined;
  Billing: undefined;
  Support: undefined;
  Profile: undefined;
};

export type WorkspaceRootParams = {
  initialScreen?: WorkspaceScreenName;
};
