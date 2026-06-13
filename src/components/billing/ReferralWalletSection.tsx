import { useCallback, useEffect, useState } from 'react';
import {
  Linking,
  Pressable,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import Clipboard from '@react-native-clipboard/clipboard';
import {
  inviteMessage,
  inviteUrlForCode,
  type ReferralMeResponse,
} from '../../lib/referral-types';
import { PUBLIC_WEB_ORIGIN } from '../../lib/support';
import { formatPlanPrice } from '../../lib/landing-plans';
import { apiJson, ApiError } from '../../services/api';
import { colors } from '../../theme/colors';
type Props = {
  onWalletLoaded?: (walletBalancePaise: number) => void;
};

export function ReferralWalletSection({ onWalletLoaded }: Props) {
  const [data, setData] = useState<ReferralMeResponse | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [copied, setCopied] = useState<'link' | 'code' | null>(null);

  const load = useCallback(async () => {
    setErr(null);
    const res = await apiJson<ReferralMeResponse>('/referral/me');
    setData(res);
    onWalletLoaded?.(res.walletBalancePaise);
  }, [onWalletLoaded]);

  useEffect(() => {
    void load().catch((e) =>
      setErr(
        e instanceof ApiError ? e.message : 'Failed to load referral',
      ),
    );
  }, [load]);

  function flashCopied(kind: 'link' | 'code') {
    setCopied(kind);
    setTimeout(() => setCopied(null), 2000);
  }

  function copyText(text: string, kind: 'link' | 'code') {
    Clipboard.setString(text);
    flashCopied(kind);
  }

  async function shareNative() {
    if (!data?.referralCode) return;
    const text = inviteMessage(
      data.referralCode,
      PUBLIC_WEB_ORIGIN,
      data.settings.referralPercentage,
    );
    try {
      await Share.share({
        title: 'IntefAI CRM referral',
        message: text,
      });
    } catch {
      copyText(inviteUrlForCode(data.referralCode), 'link');
    }
  }

  if (err) {
    return (
      <View style={[styles.card, styles.errBox]}>
        <Text style={styles.errText}>{err}</Text>
      </View>
    );
  }

  if (!data) {
    return (
      <View style={styles.card}>
        <Text style={styles.loading}>Loading referral & wallet…</Text>
      </View>
    );
  }

  const inviteUrl = inviteUrlForCode(data.referralCode);
  const shareText = inviteMessage(
    data.referralCode,
    PUBLIC_WEB_ORIGIN,
    data.settings.referralPercentage,
  );

  return (
    <View style={styles.card}>
      <Text style={styles.sectionTitle}>Referral & wallet</Text>
      <Text style={styles.sectionSub}>
        Invite companies with your code. When they pay for their first plan, you
        earn {data.settings.referralPercentage}% in your wallet.
      </Text>

      <View style={styles.walletBox}>
        <Text style={styles.walletLabel}>Wallet balance</Text>
        <Text style={styles.walletAmount}>
          {formatPlanPrice(data.walletBalancePaise)}
        </Text>
        <Text style={styles.walletHint}>
          Use at checkout (up to {data.settings.maxWalletUsagePercent}% of plan
          price)
        </Text>
      </View>

      <View style={styles.shareBox}>
        <Text style={styles.shareLabel}>Share your referral</Text>
        <View style={styles.codeRow}>
          <Text style={styles.code}>{data.referralCode}</Text>
          <Pressable
            style={styles.smallBtn}
            onPress={() => copyText(data.referralCode, 'code')}
          >
            <Text style={styles.smallBtnText}>
              {copied === 'code' ? 'Copied!' : 'Copy code'}
            </Text>
          </Pressable>
        </View>

        <Text style={styles.fieldLabel}>Invite link</Text>
        <TextInput
          value={inviteUrl}
          editable={false}
          selectTextOnFocus
          style={styles.linkInput}
        />
        <View style={styles.btnRow}>
          <Pressable
            style={styles.smallBtn}
            onPress={() => copyText(inviteUrl, 'link')}
          >
            <Text style={styles.smallBtnText}>
              {copied === 'link' ? 'Link copied!' : 'Copy link'}
            </Text>
          </Pressable>
          <Pressable
            style={styles.waBtn}
            onPress={() =>
              void Linking.openURL(
                `https://wa.me/?text=${encodeURIComponent(shareText)}`,
              )
            }
          >
            <Text style={styles.waBtnText}>WhatsApp</Text>
          </Pressable>
          <Pressable style={styles.smallBtn} onPress={() => void shareNative()}>
            <Text style={styles.smallBtnText}>Share…</Text>
          </Pressable>
        </View>
      </View>

      {data.referrals.length > 0 ? (
        <View style={styles.listBlock}>
          <Text style={styles.listTitle}>Your referrals</Text>
          {data.referrals.map((r) => (
            <View key={r.id} style={styles.listRow}>
              <View style={styles.flex}>
                <Text style={styles.listName}>
                  {r.referredName ?? r.referredEmail ?? 'Invitee'}
                </Text>
                {r.referredEmail ? (
                  <Text style={styles.listEmail}>{r.referredEmail}</Text>
                ) : null}
              </View>
              <View style={styles.listRight}>
                <Text
                  style={[
                    styles.statusBadge,
                    r.status === 'CREDITED' && styles.statusCredited,
                    r.status === 'PENDING' && styles.statusPending,
                  ]}
                >
                  {r.status === 'PENDING' ? 'Pending first payment' : r.status}
                </Text>
                {r.status === 'CREDITED' && r.rewardPaise > 0 ? (
                  <Text style={styles.reward}>
                    +{formatPlanPrice(r.rewardPaise)}
                  </Text>
                ) : null}
              </View>
            </View>
          ))}
        </View>
      ) : null}

      {data.transactions.length > 0 ? (
        <View style={styles.listBlock}>
          <Text style={styles.listTitle}>Wallet history</Text>
          {data.transactions.map((t) => (
            <View key={t.id} style={styles.txRow}>
              <Text style={styles.txReason} numberOfLines={2}>
                {t.reason}
              </Text>
              <Text
                style={[
                  styles.txAmount,
                  t.type === 'credit' && styles.txCredit,
                ]}
              >
                {t.type === 'credit' ? '+' : ''}
                {formatPlanPrice(Math.abs(t.amountPaise))}
              </Text>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    backgroundColor: colors.card,
    padding: 14,
    marginBottom: 16,
  },
  errBox: { backgroundColor: 'rgba(196,92,92,0.08)' },
  errText: { fontSize: 13, color: colors.danger },
  loading: { fontSize: 13, color: colors.muted },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: colors.foreground },
  sectionSub: { marginTop: 4, fontSize: 12, color: colors.muted, lineHeight: 18 },
  walletBox: {
    marginTop: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#a7f3d0',
    backgroundColor: 'rgba(16,185,129,0.08)',
    padding: 12,
  },
  walletLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#047857',
    textTransform: 'uppercase',
  },
  walletAmount: {
    marginTop: 4,
    fontSize: 22,
    fontWeight: '700',
    color: '#064e3b',
  },
  walletHint: { marginTop: 4, fontSize: 11, color: '#047857' },
  shareBox: {
    marginTop: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    padding: 12,
  },
  shareLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.muted,
    textTransform: 'uppercase',
  },
  codeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 8,
  },
  code: {
    fontSize: 20,
    fontWeight: '700',
    fontFamily: 'monospace',
    letterSpacing: 2,
    color: colors.foreground,
  },
  fieldLabel: { marginTop: 12, fontSize: 11, fontWeight: '500', color: colors.muted },
  linkInput: {
    marginTop: 6,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 11,
    fontFamily: 'monospace',
    color: colors.foreground,
    backgroundColor: colors.inputFill,
  },
  btnRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  smallBtn: {
    borderWidth: 1,
    borderColor: colors.cardBorder,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: colors.card,
  },
  smallBtnText: { fontSize: 12, fontWeight: '600', color: colors.foreground },
  waBtn: {
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: '#25D366',
  },
  waBtnText: { fontSize: 12, fontWeight: '600', color: '#fff' },
  listBlock: { marginTop: 14 },
  listTitle: { fontSize: 14, fontWeight: '600', marginBottom: 8 },
  listRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: colors.cardBorder,
  },
  flex: { flex: 1 },
  listName: { fontSize: 13, fontWeight: '600' },
  listEmail: { fontSize: 11, color: colors.muted, marginTop: 2 },
  listRight: { alignItems: 'flex-end' },
  statusBadge: {
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
    backgroundColor: colors.muted + '33',
    color: colors.muted,
  },
  statusCredited: { backgroundColor: '#d1fae5', color: '#047857' },
  statusPending: { backgroundColor: '#fef3c7', color: '#b45309' },
  reward: { marginTop: 4, fontSize: 11, fontWeight: '600', color: '#047857' },
  txRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: colors.cardBorder,
  },
  txReason: { flex: 1, fontSize: 12, color: colors.foreground },
  txAmount: { fontSize: 12, fontWeight: '600' },
  txCredit: { color: '#047857' },
});
