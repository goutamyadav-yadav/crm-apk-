import { PUBLIC_WEB_ORIGIN } from './support';

export interface ReferralMeResponse {
  referralCode: string;
  walletBalancePaise: number;
  settings: {
    enabled: boolean;
    referralPercentage: number;
    maxWalletUsagePercent: number;
  };
  referrals: {
    id: string;
    referredName?: string;
    referredEmail?: string;
    status: string;
    rewardPaise: number;
    planAmountPaise: number;
    creditedAt?: string;
    createdAt?: string;
  }[];
  transactions: {
    id: string;
    amountPaise: number;
    type: string;
    reason: string;
    balanceAfterPaise: number;
    createdAt?: string;
  }[];
}

export function inviteUrlForCode(code: string, origin = PUBLIC_WEB_ORIGIN) {
  return `${origin}/register?ref=${encodeURIComponent(code)}`;
}

export function inviteMessage(
  code: string,
  origin: string,
  rewardPct: number,
) {
  const url = inviteUrlForCode(code, origin);
  return [
    'Join IntefAI CRM with my referral link:',
    url,
    '',
    `Referral code: ${code}`,
    `You sign up — when your company pays for the first plan, I earn ${rewardPct}% in my wallet.`,
  ].join('\n');
}
