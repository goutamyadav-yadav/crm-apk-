import type { WorkspaceScreenName } from '../lib/workspace-nav';

export type RootStackParamList = {
  Privacy: undefined;
  Terms: undefined;
  Login: undefined;
  ForgotPassword: undefined;
  Register: { planSlug?: string; ref?: string } | undefined;
  Platform: undefined;
  Workspace: { initialScreen?: WorkspaceScreenName } | undefined;
};
