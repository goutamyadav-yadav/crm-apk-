import { StyleSheet, Text, View } from 'react-native';
import type { BillingPayment } from '../../lib/billing-types';
import {
  formatDateShort,
  paymentBuyerLabel,
  paymentPlanName,
} from '../../lib/billing-types';
import {
  gatewayMethodLabel,
  getPaymentBreakdown,
} from '../../lib/payment-breakdown';
import { formatPlanPrice } from '../../lib/landing-plans';
import { colors } from '../../theme/colors';

type Props = { payment: BillingPayment };

function PaymentBreakdown({ payment }: Props) {
  const b = getPaymentBreakdown(payment);
  const gatewayLabel = gatewayMethodLabel(payment.method);

  if (b.totalPaise <= 0) {
    return <Text style={styles.muted}>—</Text>;
  }

  if (b.isWalletOnly) {
    return (
      <View>
        <Text style={styles.amount}>{formatPlanPrice(b.totalPaise)}</Text>
        <Text style={styles.walletTag}>Wallet {formatPlanPrice(b.walletPaise)}</Text>
      </View>
    );
  }

  if (b.isSplit) {
    return (
      <View>
        <Text style={styles.amount}>{formatPlanPrice(b.totalPaise)}</Text>
        <Text style={styles.splitLine}>
          Wallet {formatPlanPrice(b.walletPaise)} + {gatewayLabel}{' '}
          {formatPlanPrice(b.gatewayPaise)}
        </Text>
      </View>
    );
  }

  return (
    <View>
      <Text style={styles.amount}>{formatPlanPrice(b.totalPaise)}</Text>
      <Text style={styles.muted}>{gatewayLabel}</Text>
    </View>
  );
}

function PaymentMethodBadge({ payment }: Props) {
  const b = getPaymentBreakdown(payment);
  const gatewayLabel = gatewayMethodLabel(payment.method);

  if (b.isWalletOnly) {
    return <Text style={styles.badgeWallet}>Referral wallet</Text>;
  }
  if (b.isSplit) {
    return <Text style={styles.badgeWallet}>Wallet + {gatewayLabel}</Text>;
  }
  return <Text style={styles.muted}>{gatewayLabel}</Text>;
}

export function PaymentHistoryCard({ payment }: Props) {
  const period =
    payment.periodFrom && payment.periodTo
      ? `${formatDateShort(payment.periodFrom)} → ${formatDateShort(payment.periodTo)}`
      : '—';

  return (
    <View style={styles.card}>
      <Text style={styles.date}>
        {new Date(payment.receivedAt).toLocaleDateString('en-IN')}
      </Text>
      <Text style={styles.planName}>{paymentPlanName(payment)}</Text>
      <Text style={styles.buyer}>{paymentBuyerLabel(payment)}</Text>
      <PaymentMethodBadge payment={payment} />
      <PaymentBreakdown payment={payment} />
      <Text style={styles.ref} numberOfLines={1}>
        {payment.reference ?? '—'}
      </Text>
      <Text style={styles.period}>{period}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.cardBorder,
    gap: 4,
  },
  date: { fontSize: 13, fontWeight: '600', color: colors.foreground },
  planName: { fontSize: 13, fontWeight: '600', color: colors.foreground },
  buyer: { fontSize: 11, color: colors.muted },
  muted: { fontSize: 12, color: colors.muted },
  amount: { fontSize: 13, fontWeight: '600', color: colors.foreground },
  walletTag: { fontSize: 11, color: '#047857', marginTop: 2 },
  splitLine: { fontSize: 11, color: colors.muted, marginTop: 2 },
  badgeWallet: {
    fontSize: 11,
    fontWeight: '600',
    color: '#047857',
    alignSelf: 'flex-start',
  },
  ref: { fontSize: 11, fontFamily: 'monospace', color: colors.muted },
  period: { fontSize: 11, color: colors.muted, marginTop: 2 },
});
