import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { colors } from '../../theme/colors';
import type { LandingNavId } from './LandingHeader';

const SUPPORT_EMAIL = 'support@intefai.com';

const PRODUCT_LINKS: { id: LandingNavId; label: string }[] = [
  { id: 'features', label: 'Features' },
  { id: 'modules', label: 'Modules' },
  { id: 'pricing', label: 'Pricing' },
  { id: 'how-it-works', label: 'How it works' },
  { id: 'faq', label: 'FAQ' },
];

const COMPANY_LINKS: {
  label: string;
  action: 'contact' | 'login' | 'testimonials';
}[] = [
  { label: 'Contact us', action: 'contact' },
  { label: 'Login', action: 'login' },
  { label: 'Customer stories', action: 'testimonials' },
];

type Props = {
  onLogin: () => void;
  onContact: () => void;
  onNavigateSection: (id: LandingNavId) => void;
  onPrivacy: () => void;
  onTerms: () => void;
  onHome?: () => void;
};

export function LandingFooter({
  onLogin,
  onContact,
  onNavigateSection,
  onPrivacy,
  onTerms,
  onHome,
}: Props) {
  const year = new Date().getFullYear();

  return (
    <View style={styles.footer}>
      <View style={styles.grid}>
        <View style={styles.brandCol}>
          <Pressable
            onPress={onHome}
            disabled={!onHome}
            style={styles.brandRow}
          >
            <View style={styles.logoBox}>
              <Text style={styles.logoText}>IA</Text>
            </View>
            <Text style={styles.brandName}>IntefAI CRM</Text>
          </Pressable>
          <Text style={styles.tagline}>
            Calm, focused CRM for Indian sales teams — leads, calls, follow-ups,
            and reporting in one workspace.
          </Text>
        </View>

        <View style={styles.col}>
          <Text style={styles.colTitle}>PRODUCT</Text>
          {PRODUCT_LINKS.map((link) => (
            <Pressable
              key={link.id}
              onPress={() => onNavigateSection(link.id)}
              style={styles.linkRow}
            >
              <Text style={styles.link}>{link.label}</Text>
            </Pressable>
          ))}
        </View>

        <View style={styles.col}>
          <Text style={styles.colTitle}>COMPANY</Text>
          {COMPANY_LINKS.map((link) => (
            <Pressable
              key={link.label}
              onPress={() => {
                if (link.action === 'contact') onContact();
                else if (link.action === 'login') onLogin();
                else onNavigateSection('testimonials');
              }}
              style={styles.linkRow}
            >
              <Text style={styles.link}>{link.label}</Text>
            </Pressable>
          ))}
        </View>

        <View style={styles.col}>
          <Text style={styles.colTitle}>LEGAL</Text>
          <Pressable onPress={onPrivacy} style={styles.linkRow}>
            <Text style={styles.link}>Privacy Policy</Text>
          </Pressable>
          <Pressable onPress={onTerms} style={styles.linkRow}>
            <Text style={styles.link}>Terms & Payment</Text>
          </Pressable>
        </View>

        <View style={styles.col}>
          <Text style={styles.colTitle}>CONTACT</Text>
          <Pressable
            onPress={() => void Linking.openURL(`mailto:${SUPPORT_EMAIL}`)}
            style={styles.linkRow}
          >
            <Text style={styles.link}>{SUPPORT_EMAIL}</Text>
          </Pressable>
          <Text style={styles.contactLine}>IntefAI IT Solutions</Text>
          <Text style={styles.contactLine}>India</Text>
          <Pressable style={styles.cta} onPress={onContact}>
            <Text style={styles.ctaText}>Get in touch</Text>
          </Pressable>
        </View>
      </View>

      <View style={styles.bottomBar}>
        <Text style={styles.copy}>© {year} IntefAI IT Solutions. All rights reserved.</Text>
        <View style={styles.bottomLinks}>
          <Pressable onPress={onPrivacy}>
            <Text style={styles.bottomLink}>Privacy Policy</Text>
          </Pressable>
          <Text style={styles.dot}>·</Text>
          <Pressable onPress={onTerms}>
            <Text style={styles.bottomLink}>Terms & Payment</Text>
          </Pressable>
        </View>
        <Text style={styles.tag}>Built for leads, calls & growth.</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  footer: {
    backgroundColor: colors.sidebar,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.1)',
    marginTop: 24,
  },
  grid: {
    paddingHorizontal: 20,
    paddingTop: 36,
    paddingBottom: 24,
    gap: 28,
  },
  brandCol: { marginBottom: 4 },
  brandRow: { flexDirection: 'row', alignItems: 'center' },
  logoBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: 'rgba(45, 157, 140, 0.2)',
    borderWidth: 1,
    borderColor: 'rgba(45, 157, 140, 0.3)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  logoText: { color: colors.accentSoft, fontWeight: '700', fontSize: 13 },
  brandName: { fontSize: 18, fontWeight: '600', color: colors.white },
  tagline: {
    marginTop: 14,
    fontSize: 14,
    color: 'rgba(255,255,255,0.65)',
    lineHeight: 22,
    maxWidth: 320,
  },
  col: {},
  colTitle: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 2,
    color: colors.accentSoft,
    marginBottom: 12,
  },
  linkRow: { marginBottom: 10 },
  link: { fontSize: 14, color: 'rgba(255,255,255,0.7)' },
  contactLine: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.7)',
    marginBottom: 8,
  },
  cta: {
    marginTop: 12,
    alignSelf: 'flex-start',
    backgroundColor: colors.accent,
    borderRadius: 12,
    paddingHorizontal: 18,
    paddingVertical: 11,
  },
  ctaText: { color: colors.white, fontSize: 14, fontWeight: '600' },
  bottomBar: {
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.1)',
    paddingHorizontal: 20,
    paddingVertical: 18,
    gap: 10,
  },
  copy: { fontSize: 12, color: 'rgba(255,255,255,0.5)' },
  bottomLinks: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
  bottomLink: { fontSize: 12, color: 'rgba(255,255,255,0.5)' },
  dot: { fontSize: 12, color: 'rgba(255,255,255,0.3)' },
  tag: { fontSize: 12, color: 'rgba(255,255,255,0.5)' },
});
