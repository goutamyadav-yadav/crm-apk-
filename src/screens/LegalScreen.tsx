import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { intefaiMailto } from '../lib/support';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../navigation/types';
import { colors } from '../theme/colors';

export function PrivacyScreen({ navigation }: NativeStackScreenProps<RootStackParamList, 'Privacy'>) {
  return (
    <LegalScreen
      badge="Privacy"
      title="Privacy Policy"
      subtitle="Your privacy matters. This policy explains what we collect, why we collect it, and how we keep your CRM and payment data secure."
      onBack={() => navigation.goBack()}
      onContact={() => void Linking.openURL(intefaiMailto('Legal inquiry'))}
    />
  );
}

export function TermsScreen({ navigation }: NativeStackScreenProps<RootStackParamList, 'Terms'>) {
  return (
    <LegalScreen
      badge="Terms & billing"
      title="Terms of Service & Payment Policy"
      subtitle="Please read these terms before using IntefAI CRM or purchasing a subscription."
      onBack={() => navigation.goBack()}
      onContact={() => void Linking.openURL(intefaiMailto('Legal inquiry'))}
    />
  );
}

function LegalScreen({
  badge,
  title,
  subtitle,
  onBack,
  onContact,
}: {
  badge: string;
  title: string;
  subtitle: string;
  onBack: () => void;
  onContact: () => void;
}) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <Pressable onPress={onBack} style={styles.back} hitSlop={8}>
        <Text style={styles.backText}>← Back</Text>
      </Pressable>
      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          { paddingBottom: Math.max(insets.bottom, 24) },
        ]}
      >
        <Text style={styles.badge}>{badge.toUpperCase()}</Text>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.subtitle}>{subtitle}</Text>
        <Text style={styles.body}>
          Full legal text is on the IntefAI CRM website. For questions about
          privacy, billing, or terms, contact us and we will help.
        </Text>
        <Pressable style={styles.cta} onPress={onContact}>
          <Text style={styles.ctaText}>Contact us</Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  back: { paddingHorizontal: 20, paddingVertical: 12 },
  backText: { fontSize: 14, fontWeight: '600', color: colors.accent },
  scroll: { paddingHorizontal: 20, paddingTop: 8 },
  badge: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 2,
    color: colors.accent,
  },
  title: {
    marginTop: 12,
    fontSize: 22,
    fontWeight: '700',
    color: colors.foreground,
    lineHeight: 28,
  },
  subtitle: {
    marginTop: 10,
    fontSize: 14,
    color: colors.muted,
    lineHeight: 22,
  },
  body: {
    marginTop: 20,
    fontSize: 14,
    color: colors.foreground,
    lineHeight: 22,
  },
  cta: {
    marginTop: 24,
    alignSelf: 'flex-start',
    backgroundColor: colors.accent,
    borderRadius: 12,
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  ctaText: { color: colors.white, fontSize: 14, fontWeight: '600' },
});
