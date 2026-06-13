export type PlatformStackParamList = {
  Overview: undefined;
  Companies: undefined;
  Plans: undefined;
  Landing: undefined;
  Payments: undefined;
  Referral: undefined;
  PromoCodes: undefined;
};

export type PlatformNavId =
  | 'overview'
  | 'companies'
  | 'plans'
  | 'landing'
  | 'payments'
  | 'referral'
  | 'promo';

export const PLATFORM_NAV: {
  id: PlatformNavId;
  label: string;
  screen: keyof PlatformStackParamList;
}[] = [
  { id: 'overview', label: 'Overview', screen: 'Overview' },
  { id: 'companies', label: 'Companies', screen: 'Companies' },
  { id: 'plans', label: 'Plans', screen: 'Plans' },
  { id: 'landing', label: 'Landing page', screen: 'Landing' },
  { id: 'payments', label: 'Payments', screen: 'Payments' },
  { id: 'referral', label: 'Referral', screen: 'Referral' },
  { id: 'promo', label: 'Promo codes', screen: 'PromoCodes' },
];
