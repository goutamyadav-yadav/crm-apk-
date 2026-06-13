import type { BillingPayment } from './billing-types';

export type PaymentBreakdown = {
  totalPaise: number;
  walletPaise: number;
  gatewayPaise: number;
  isWalletOnly: boolean;
  isSplit: boolean;
};

function walletFromNotes(notes?: string): number | null {
  if (!notes) return null;
  const m = notes.match(/wallet\s*₹?\s*([\d,]+(?:\.\d+)?)/i);
  if (!m) return null;
  const rupees = Number(m[1].replace(/,/g, ''));
  if (!Number.isFinite(rupees) || rupees <= 0) return null;
  return Math.round(rupees * 100);
}

export function getPaymentBreakdown(p: BillingPayment): PaymentBreakdown {
  const totalPaise = p.amountPaise ?? 0;
  let walletPaise = Math.max(0, p.walletUsedPaise ?? 0);
  let gatewayPaise = Math.max(0, p.gatewayAmountPaise ?? 0);

  if (walletPaise === 0 && gatewayPaise === 0) {
    const legacyWallet = walletFromNotes(p.notes);
    if (legacyWallet != null && legacyWallet > 0 && legacyWallet < totalPaise) {
      walletPaise = legacyWallet;
      gatewayPaise = Math.max(0, totalPaise - walletPaise);
    } else if (
      legacyWallet != null &&
      legacyWallet >= totalPaise &&
      totalPaise > 0
    ) {
      walletPaise = totalPaise;
      gatewayPaise = 0;
    } else if (p.method === 'RAZORPAY' || p.method === 'STRIPE') {
      gatewayPaise = totalPaise;
    } else {
      gatewayPaise = totalPaise;
    }
  }

  if (walletPaise > 0 && gatewayPaise === 0 && totalPaise > walletPaise) {
    gatewayPaise = totalPaise - walletPaise;
  }
  if (walletPaise + gatewayPaise > totalPaise && totalPaise > 0) {
    const scale = totalPaise / (walletPaise + gatewayPaise);
    walletPaise = Math.round(walletPaise * scale);
    gatewayPaise = Math.max(0, totalPaise - walletPaise);
  }

  return {
    totalPaise,
    walletPaise,
    gatewayPaise,
    isWalletOnly: walletPaise > 0 && gatewayPaise === 0,
    isSplit: walletPaise > 0 && gatewayPaise > 0,
  };
}

export function gatewayMethodLabel(method: string): string {
  switch (method) {
    case 'RAZORPAY':
      return 'Razorpay';
    case 'STRIPE':
      return 'Stripe';
    case 'MANUAL_UPI':
      return 'UPI / bank';
    case 'MANUAL_BANK':
      return 'Bank transfer';
    case 'MANUAL_CASH':
      return 'Cash';
    case 'COMPLIMENTARY':
      return 'Complimentary';
    default:
      return method.replace(/_/g, ' ');
  }
}
