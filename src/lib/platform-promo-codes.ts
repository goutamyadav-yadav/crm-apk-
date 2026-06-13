import type { PlatformPlan } from './platform-types';

export type PromoDiscountType = 'PERCENT' | 'FIXED';

export type PromoCodeRow = {
  _id: string;
  code: string;
  label?: string;
  discountType: PromoDiscountType;
  discountValue: number;
  isActive: boolean;
  maxUses?: number;
  usedCount: number;
  validFrom?: string;
  validUntil?: string;
  planIds?: Array<string | { _id: string; name: string; slug: string }>;
  createdAt?: string;
};

export function formatPromoDiscount(row: PromoCodeRow) {
  if (row.discountType === 'PERCENT') {
    return `${row.discountValue}% off`;
  }
  return `₹${(row.discountValue / 100).toFixed(0)} off`;
}

export function promoPlanNames(row: PromoCodeRow) {
  const plans = row.planIds ?? [];
  if (!plans.length) return 'All plans';
  return plans
    .map((p) => (typeof p === 'object' && p && 'name' in p ? p.name : 'Plan'))
    .join(', ');
}

export function planOptionLabel(p: PlatformPlan) {
  return `${p.name} — ₹${(p.pricePaise / 100).toFixed(0)}`;
}
