export interface LandingConfig {
  pricingEyebrow: string;
  pricingTitle: string;
  pricingDescription: string;
  annualDiscountPercent: number;
  whatsappNumber: string;
  supportEmail: string;
  crmLoginUrl: string;
}

export const DEFAULT_LANDING_CONFIG: LandingConfig = {
  pricingEyebrow: 'Plans and subscription',
  pricingTitle: 'Choose the level of control your business needs',
  pricingDescription:
    'Start with the plan that matches your team size today. Upgrade when your pipeline grows.',
  annualDiscountPercent: 10,
  whatsappNumber: '',
  supportEmail: '',
  crmLoginUrl: '',
};
