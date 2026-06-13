import { useState } from 'react';
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { BillingSubscriptionSection } from '../../components/billing/BillingSubscriptionSection';
import { ReferralWalletSection } from '../../components/billing/ReferralWalletSection';
import { WorkspaceShell } from '../../components/workspace/WorkspaceShell';
import { useAuth } from '../../context/AuthContext';
import { colors } from '../../theme/colors';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useNavigation } from '@react-navigation/native';
import type { WorkspaceStackParamList } from '../../navigation/workspace-types';

export function BillingWorkspaceScreen() {
  const { effectiveNav } = useAuth();
  const navigation =
    useNavigation<NativeStackNavigationProp<WorkspaceStackParamList>>();
  const canAccess = effectiveNav.includes('billing');

  const [useWallet, setUseWallet] = useState(false);
  const [walletBalancePaise, setWalletBalancePaise] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  async function onRefresh() {
    setRefreshing(true);
    setRefreshKey((k) => k + 1);
    setRefreshing(false);
  }

  if (!canAccess) {
    return (
      <WorkspaceShell screen="Billing">
        <View style={styles.denied}>
          <Text style={styles.pageTitle}>Billing</Text>
          <Text style={styles.pageSub}>
            Renew your plan, manage payments, and use referral wallet balance.
          </Text>
          <Text style={styles.deniedText}>
            Billing is only available for company administrators.
          </Text>
          <Pressable onPress={() => navigation.navigate('Profile')}>
            <Text style={styles.link}>Go to profile</Text>
          </Pressable>
        </View>
      </WorkspaceShell>
    );
  }

  return (
    <WorkspaceShell screen="Billing">
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void onRefresh()}
          />
        }
      >
        <Text style={styles.eyebrow}>Subscription</Text>
        <Text style={styles.pageTitle}>Billing</Text>
        <Text style={styles.pageSub}>
          Renew your plan, manage payments, and use referral wallet balance.
        </Text>

        <ReferralWalletSection
          key={`ref-${refreshKey}`}
          onWalletLoaded={setWalletBalancePaise}
        />

        <BillingSubscriptionSection
          key={`sub-${refreshKey}`}
          walletBalancePaise={walletBalancePaise}
          useWallet={useWallet}
          onUseWalletChange={setUseWallet}
        />
      </ScrollView>
    </WorkspaceShell>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingHorizontal: 16, paddingBottom: 28 },
  denied: { paddingHorizontal: 16, paddingTop: 8 },
  eyebrow: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.accent,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  pageTitle: { fontSize: 22, fontWeight: '700', color: colors.foreground },
  pageSub: { marginTop: 4, marginBottom: 12, fontSize: 13, color: colors.muted },
  deniedText: {
    marginTop: 12,
    fontSize: 13,
    color: colors.muted,
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    backgroundColor: colors.card,
  },
  link: {
    marginTop: 12,
    fontSize: 14,
    fontWeight: '600',
    color: colors.accent,
  },
});
