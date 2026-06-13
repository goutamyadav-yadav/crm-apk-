import type { LeadStatus } from './leads-types';

export type LeadSourceProvider =
  | 'META_ADS'
  | 'GOOGLE_ADS'
  | 'WEBSITE_FORM'
  | 'GENERIC_WEBHOOK'
  | 'LINKEDIN'
  | 'WHATSAPP'
  | 'MARKETPLACE';

export interface LeadSourceEndpoints {
  generic: string;
  meta: string;
  google: string;
}

export interface LeadSource {
  id: string;
  name: string;
  provider: LeadSourceProvider;
  ingestKey: string;
  active: boolean;
  sourceLabel: string | null;
  defaultStatus: LeadStatus | null;
  defaultAssigneeId: string | null;
  config: Record<string, unknown>;
  ingestCount: number;
  lastIngestedAt: string | null;
  endpoints: LeadSourceEndpoints;
  hasSigningSecret: boolean;
}

export interface LeadSourceCreated extends LeadSource {
  signingSecret: string;
}

export interface MetaWebhookSetup {
  ok: boolean;
  callbackUrl: string;
  verifyToken: string | null;
  hasPageAccessToken: boolean;
  hasAppSecret: boolean;
  companySlug: string | null;
  metaDeveloperSteps: string[];
  crmSteps: string[];
  note: string;
}

export interface MetaEnsureResponse {
  source: LeadSource;
  metaAppWebhook: { callbackUrl: string; verifyToken: string | null };
  ready: boolean;
  missing: string[];
}

export const LEAD_SOURCE_PROVIDERS: {
  value: LeadSourceProvider;
  label: string;
  hint: string;
}[] = [
  {
    value: 'META_ADS',
    label: 'Meta Ads',
    hint: 'Use the Meta webhook URL and page access token for lead form delivery.',
  },
  {
    value: 'GOOGLE_ADS',
    label: 'Google Ads',
    hint: 'Send Google lead form payloads to the Google endpoint or via Zapier.',
  },
  {
    value: 'WEBSITE_FORM',
    label: 'Website form',
    hint: 'Post JSON from your landing page or form builder to the generic webhook.',
  },
  {
    value: 'GENERIC_WEBHOOK',
    label: 'Generic webhook',
    hint: 'Use for Zapier, Make, custom scripts, or any other automation tool.',
  },
  {
    value: 'LINKEDIN',
    label: 'LinkedIn',
    hint: 'Forward LinkedIn lead gen payloads to the generic webhook.',
  },
  {
    value: 'WHATSAPP',
    label: 'WhatsApp',
    hint: 'Forward WhatsApp lead notifications through your middleware.',
  },
  {
    value: 'MARKETPLACE',
    label: 'Marketplace',
    hint: 'Use for IndiaMART, Justdial, 99acres, and similar partner feeds.',
  },
];

export function providerLabel(provider: LeadSourceProvider): string {
  return LEAD_SOURCE_PROVIDERS.find((p) => p.value === provider)?.label ?? provider;
}
