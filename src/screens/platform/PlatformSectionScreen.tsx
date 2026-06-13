import { ScrollView, StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { PlatformShell } from '../../components/platform/PlatformShell';
import { useAuth } from '../../context/AuthContext';
import type {
  PlatformNavId,
  PlatformStackParamList,
} from '../../navigation/platform-types';
import { colors } from '../../theme/colors';

const COPY: Record<
  Exclude<PlatformNavId, 'overview'>,
  { title: string; webPath: string; note: string }
> = {
  companies: {
    title: 'Companies',
    webPath: '/platform/companies',
    note: 'Full tenant list, filters, and company detail — next slice.',
  },
  plans: {
    title: 'Plans',
    webPath: '/platform/plans',
    note: 'Create and edit SaaS plans, trials, and landing highlights.',
  },
  landing: {
    title: 'Landing page',
    webPath: '/platform/landing',
    note: 'Hero copy, features, stats, and hero video settings.',
  },
  payments: {
    title: 'Payments',
    webPath: '/platform/payments',
    note: 'Gateway and manual payment records across tenants.',
  },
  referral: {
    title: 'Referral',
    webPath: '/platform/referral',
    note: 'Referral program settings and partner codes.',
  },
  promo: {
    title: 'Promo codes',
    webPath: '/platform/promo-codes',
    note: 'Discount codes for signup and billing.',
  },
};

type ScreenKey = Exclude<keyof PlatformStackParamList, 'Overview'>;

const SCREEN_META: Record<ScreenKey, { active: PlatformNavId; copyKey: keyof typeof COPY }> = {
  Companies: { active: 'companies', copyKey: 'companies' },
  Plans: { active: 'plans', copyKey: 'plans' },
  Landing: { active: 'landing', copyKey: 'landing' },
  Payments: { active: 'payments', copyKey: 'payments' },
  Referral: { active: 'referral', copyKey: 'referral' },
  PromoCodes: { active: 'promo', copyKey: 'promo' },
};

export function createPlatformSectionScreen(screen: ScreenKey) {
  return function PlatformSectionScreen({
    navigation,
  }: NativeStackScreenProps<PlatformStackParamList, typeof screen>) {
    const { logout } = useAuth();
    const meta = SCREEN_META[screen];
    const copy = COPY[meta.copyKey];

    async function onSignOut() {
      await logout();
      navigation.getParent()?.reset({ index: 0, routes: [{ name: 'Login' }] });
    }

    return (
      <PlatformShell
        active={meta.active}
        navigation={navigation}
        onSignOut={() => void onSignOut()}
      >
        <ScrollView contentContainerStyle={styles.scroll}>
          <Text style={styles.path}>{copy.webPath}</Text>
          <Text style={styles.title}>{copy.title}</Text>
          <Text style={styles.note}>{copy.note}</Text>
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Coming in next update</Text>
            <Text style={styles.cardBody}>
              Overview is live with real API data. This section will match the web
              console screen for {copy.title.toLowerCase()}.
            </Text>
          </View>
        </ScrollView>
      </PlatformShell>
    );
  };
}

const styles = StyleSheet.create({
  scroll: { padding: 16, paddingBottom: 32 },
  path: { fontSize: 13, color: colors.muted, fontWeight: '500' },
  title: {
    marginTop: 6,
    fontSize: 24,
    fontWeight: '700',
    color: colors.foreground,
  },
  note: { marginTop: 10, fontSize: 14, lineHeight: 22, color: colors.muted },
  card: {
    marginTop: 24,
    backgroundColor: colors.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    padding: 18,
  },
  cardTitle: { fontSize: 16, fontWeight: '600', color: colors.foreground },
  cardBody: { marginTop: 8, fontSize: 14, lineHeight: 22, color: colors.muted },
});

