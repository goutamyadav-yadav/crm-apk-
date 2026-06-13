import { getApiBase } from '../services/api';

export type VideoProvider = 'self-hosted' | 'youtube' | 'vimeo';

export type LandingFeature = {
  title: string;
  description: string;
  icon: string;
};

export type LandingStat = { value: string; label: string };

export type PublicSiteSettings = {
  heroVideoEnabled: boolean;
  videoProvider: VideoProvider;
  heroVideoUrl?: string;
  heroVideoPosterUrl?: string;
  youtubeVideoId?: string;
  vimeoVideoId?: string;
  heroHeadline: string;
  heroSubheadline: string;
  heroCtaText: string;
  features: LandingFeature[];
  stats: LandingStat[];
  ctaHeadline: string;
  ctaSubheadline: string;
};

export type SiteSettingsFull = PublicSiteSettings & {
  _id?: string;
  key?: string;
};

/** Resolve hero video URL for device/emulator (replace localhost with API host). */
export function resolveHeroVideoUrl(url: string | undefined): string | undefined {
  const raw = url?.trim();
  if (!raw) return undefined;
  try {
    const parsed = new URL(raw);
    const apiHost = new URL(getApiBase()).hostname;
    if (
      parsed.hostname === 'localhost' ||
      parsed.hostname === '127.0.0.1' ||
      parsed.hostname === '10.0.2.2'
    ) {
      parsed.hostname = apiHost;
      return parsed.toString();
    }
    return raw;
  } catch {
    if (raw.startsWith('/')) {
      return `${getApiBase().replace(/\/api$/, '')}${raw}`;
    }
    return raw;
  }
}

export const DEFAULT_SITE_SETTINGS: PublicSiteSettings = {
  heroVideoEnabled: true,
  videoProvider: 'self-hosted',
  heroVideoUrl: undefined,
  heroHeadline: 'Close more deals with a CRM built for Indian sales teams',
  heroSubheadline:
    'Leads, calls, follow-ups, and team performance — one calm workspace your reps actually enjoy using.',
  heroCtaText: 'Get started with your 5 days free trial',
  features: [
    {
      title: 'Lead pipeline that stays clean',
      description:
        'Capture, assign, and track every lead with statuses, remarks, and bulk import — no spreadsheet chaos.',
      icon: 'pipeline',
    },
    {
      title: 'Calls & follow-ups in sync',
      description:
        'Log calls, schedule follow-ups, and see who needs attention today from one dashboard.',
      icon: 'phone',
    },
    {
      title: 'Reports your managers trust',
      description:
        'Export leads and call logs, monitor team activity, and spot bottlenecks before revenue slips.',
      icon: 'chart',
    },
    {
      title: 'Multi-tenant SaaS ready',
      description:
        'Plans, billing, and per-company workspaces — built for agencies and growing IT businesses.',
      icon: 'layers',
    },
  ],
  stats: [
    { value: '10×', label: 'Faster follow-up discipline' },
    { value: '1', label: 'Workspace for leads, calls & team' },
    { value: '24/7', label: 'Cloud access for field sales' },
  ],
  ctaHeadline: 'Ready to run your pipeline with clarity?',
  ctaSubheadline:
    'Sign in with your company account or ask your admin for access.',
};

export async function fetchPublicSiteSettings(): Promise<PublicSiteSettings> {
  try {
    const res = await fetch(`${getApiBase()}/public/site-settings`);
    if (!res.ok) return DEFAULT_SITE_SETTINGS;
    const raw = (await res.json()) as Partial<PublicSiteSettings>;
    return {
      ...DEFAULT_SITE_SETTINGS,
      ...raw,
      heroCtaText: raw.heroCtaText?.trim() || DEFAULT_SITE_SETTINGS.heroCtaText,
      features: raw.features?.length ? raw.features : DEFAULT_SITE_SETTINGS.features,
      stats: raw.stats?.length ? raw.stats : DEFAULT_SITE_SETTINGS.stats,
    };
  } catch {
    return DEFAULT_SITE_SETTINGS;
  }
}
