import {
  formatPlanPrice,
  planDurationLabel,
  type LandingPlan,
} from '../../lib/landing-plans';

export function planOptionLabel(plan: LandingPlan): string {
  const price =
    plan.pricePaise === 0
      ? 'Free'
      : formatPlanPrice(plan.pricePaise, plan.currency);
  const duration =
    plan.pricePaise > 0 ? ` ${planDurationLabel(plan.durationDays)}` : '';
  const trial =
    plan.trialDays > 0 ? ` · ${plan.trialDays}d trial` : '';
  return `${plan.name} — ${price}${duration}${trial}`;
}
