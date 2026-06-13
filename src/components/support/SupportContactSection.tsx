import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import {
  INTEFAI_SUPPORT_EMAIL,
  INTEFAI_WEBSITE_URL,
  intefaiMailto,
  intefaiWhatsAppUrl,
} from '../../lib/support';
import { colors } from '../../theme/colors';

const WHATSAPP_MESSAGE =
  'Hello IntefAI, I need help with my CRM account.';

export function SupportContactSection() {
  return (
    <View style={styles.card}>
      <Text style={styles.eyebrow}>Support</Text>
      <Text style={styles.cardTitle}>Contact IntefAI</Text>
      <Text style={styles.cardSub}>
        Reach us for billing, account access, onboarding, or product help.
      </Text>

      <Pressable
        style={styles.contactBox}
        onPress={() => void Linking.openURL(intefaiMailto('CRM Support'))}
      >
        <Text style={styles.contactLabel}>Email</Text>
        <Text style={styles.contactValue}>{INTEFAI_SUPPORT_EMAIL}</Text>
        <Text style={styles.contactHint}>
          Billing receipts, plan changes, and account questions.
        </Text>
      </Pressable>

      <Pressable
        style={styles.contactBox}
        onPress={() => void Linking.openURL(intefaiWhatsAppUrl(WHATSAPP_MESSAGE))}
      >
        <Text style={styles.contactLabel}>WhatsApp</Text>
        <Text style={styles.contactValue}>Chat with IntefAI</Text>
        <Text style={styles.contactHint}>
          Fast help for recharge, access, and day-to-day support.
        </Text>
      </Pressable>

      <View style={styles.websiteRow}>
        <View style={styles.websiteText}>
          <Text style={styles.websiteTitle}>Product website</Text>
          <Text style={styles.websiteSub}>
            Updates, documentation, and company information.
          </Text>
        </View>
        <Pressable
          style={styles.websiteBtn}
          onPress={() => void Linking.openURL(INTEFAI_WEBSITE_URL)}
        >
          <Text style={styles.websiteBtnText}>Visit intefai.com</Text>
        </Pressable>
      </View>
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
    gap: 12,
  },
  eyebrow: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.accent,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  cardTitle: { fontSize: 18, fontWeight: '700', color: colors.foreground },
  cardSub: { fontSize: 13, color: colors.muted, lineHeight: 19 },
  contactBox: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    backgroundColor: colors.background,
    padding: 14,
  },
  contactLabel: { fontSize: 11, color: colors.muted },
  contactValue: {
    marginTop: 6,
    fontSize: 15,
    fontWeight: '700',
    color: colors.foreground,
  },
  contactHint: { marginTop: 8, fontSize: 11, color: colors.muted, lineHeight: 16 },
  websiteRow: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    backgroundColor: colors.background,
    padding: 14,
    gap: 12,
  },
  websiteText: { gap: 4 },
  websiteTitle: { fontSize: 14, fontWeight: '600', color: colors.foreground },
  websiteSub: { fontSize: 11, color: colors.muted, lineHeight: 16 },
  websiteBtn: {
    alignSelf: 'flex-start',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    backgroundColor: colors.card,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  websiteBtnText: { fontSize: 13, fontWeight: '600', color: colors.foreground },
});
