import { useState } from 'react';
import {
  Alert,
  Linking,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { TextField } from '../ui/TextField';
import { colors } from '../../theme/colors';

const SUPPORT_EMAIL = 'support@intefai.com';
const CONTENT_MAX_WIDTH = 520;

type Props = {
  onLogin: () => void;
  onScrollToHero: () => void;
};

function InfoCard({
  title,
  body,
  linkLabel,
  onPress,
}: {
  title: string;
  body: string;
  linkLabel: string;
  onPress: () => void;
}) {
  return (
    <View style={styles.infoCard}>
      <Text style={styles.infoTitle}>{title}</Text>
      <Text style={styles.infoBody}>{body}</Text>
      <Pressable onPress={onPress} hitSlop={8}>
        <Text style={styles.infoLink}>{linkLabel}</Text>
      </Pressable>
    </View>
  );
}

export function LandingContactSection({ onLogin, onScrollToHero }: Props) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [company, setCompany] = useState('');
  const [message, setMessage] = useState('');
  const [sent, setSent] = useState(false);

  async function onSubmit() {
    if (!name.trim() || !email.trim() || !message.trim()) {
      Alert.alert('Missing fields', 'Please fill name, work email, and message.');
      return;
    }
    const subject = encodeURIComponent(`IntefAI CRM inquiry from ${name.trim()}`);
    const body = encodeURIComponent(
      `Name: ${name.trim()}\nEmail: ${email.trim()}\nCompany: ${company.trim()}\n\n${message.trim()}`,
    );
    const url = `mailto:${SUPPORT_EMAIL}?subject=${subject}&body=${body}`;
    try {
      const can = await Linking.canOpenURL(url);
      if (!can) {
        Alert.alert('Email', `Write to ${SUPPORT_EMAIL}`);
        return;
      }
      await Linking.openURL(url);
      setSent(true);
    } catch {
      Alert.alert('Email', `Could not open mail app. Email ${SUPPORT_EMAIL}`);
    }
  }

  return (
    <View>
      <View style={styles.hero}>
        <View style={styles.heroOrbTeal} />
        <View style={styles.heroOrbBlue} />
        <View style={styles.heroInner}>
          <View style={styles.heroBadge}>
            <Text style={styles.heroBadgeText}>CONTACT</Text>
          </View>
          <Text style={styles.heroTitle}>
            Let&apos;s talk about your sales workflow
          </Text>
          <Text style={styles.heroSub}>
            Questions about IntefAI CRM, demos, pricing, or partnerships — send
            us a message and we&apos;ll respond within one business day.
          </Text>
        </View>
      </View>

      <View style={styles.bodySection}>
        <View style={styles.bodyInner}>
          <View style={styles.formCard}>
            {sent ? (
              <View style={styles.sentBox}>
                <Text style={styles.sentText}>
                  Thanks! Your email app should open — if it didn&apos;t, write
                  to{' '}
                  <Text
                    style={styles.sentLink}
                    onPress={() =>
                      void Linking.openURL(`mailto:${SUPPORT_EMAIL}`)
                    }
                  >
                    {SUPPORT_EMAIL}
                  </Text>
                  .
                </Text>
              </View>
            ) : null}

            <View style={styles.nameEmailRow}>
              <View style={styles.nameEmailCol}>
                <TextField
                  label="Your name"
                  required
                  value={name}
                  onChangeText={setName}
                  placeholder="Full name"
                />
              </View>
              <View style={styles.nameEmailCol}>
                <TextField
                  label="Work email"
                  required
                  value={email}
                  onChangeText={setEmail}
                  placeholder="you@company.com"
                  keyboardType="email-address"
                  autoCapitalize="none"
                />
              </View>
            </View>

            <TextField
              label="Company"
              value={company}
              onChangeText={setCompany}
              placeholder="Company name"
            />
            <Text style={styles.fieldLabel}>Message *</Text>
            <TextInput
              style={styles.textArea}
              value={message}
              onChangeText={setMessage}
              placeholder="Tell us about your team size, current tools, and what you need…"
              placeholderTextColor="#9ca3af"
              multiline
              numberOfLines={5}
              textAlignVertical="top"
            />

            <Pressable style={styles.submit} onPress={() => void onSubmit()}>
              <Text style={styles.submitText}>Send message</Text>
            </Pressable>
          </View>

          <View style={styles.sidebar}>
            <InfoCard
              title="Email"
              body={SUPPORT_EMAIL}
              linkLabel="Email us →"
              onPress={() => void Linking.openURL(`mailto:${SUPPORT_EMAIL}`)}
            />
            <InfoCard
              title="Product demo"
              body="Already have access? Sign in to explore the full CRM."
              linkLabel="Login →"
              onPress={onLogin}
            />
            <InfoCard
              title="Watch overview"
              body="See the full-screen product video on our homepage."
              linkLabel="Home hero video →"
              onPress={onScrollToHero}
            />
            <View style={styles.salesCard}>
              <Text style={styles.salesEyebrow}>SALES TEAMS</Text>
              <Text style={styles.salesBody}>
                IntefAI CRM is built for IT services, agencies, and B2B teams
                that live on leads, calls, and follow-ups every day.
              </Text>
            </View>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: {
    backgroundColor: colors.sidebar,
    overflow: 'hidden',
    paddingVertical: 48,
    paddingHorizontal: 20,
  },
  heroOrbTeal: {
    position: 'absolute',
    top: '8%',
    left: '-12%',
    width: '72%',
    height: '42%',
    borderRadius: 999,
    backgroundColor: 'rgba(45, 157, 140, 0.35)',
  },
  heroOrbBlue: {
    position: 'absolute',
    bottom: '6%',
    right: '-8%',
    width: '55%',
    height: '38%',
    borderRadius: 999,
    backgroundColor: 'rgba(56, 120, 140, 0.28)',
  },
  heroInner: {
    width: '100%',
    maxWidth: CONTENT_MAX_WIDTH,
    alignSelf: 'center',
    alignItems: 'center',
  },
  heroBadge: {
    borderWidth: 1,
    borderColor: 'rgba(45, 157, 140, 0.4)',
    backgroundColor: 'rgba(45, 157, 140, 0.15)',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  heroBadgeText: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 2,
    color: colors.accentSoft,
  },
  heroTitle: {
    marginTop: 16,
    fontSize: 26,
    fontWeight: '700',
    color: colors.white,
    textAlign: 'center',
    lineHeight: 32,
  },
  heroSub: {
    marginTop: 14,
    fontSize: 14,
    color: 'rgba(255,255,255,0.8)',
    textAlign: 'center',
    lineHeight: 22,
  },
  bodySection: {
    backgroundColor: colors.background,
    paddingVertical: 40,
    paddingHorizontal: 20,
  },
  bodyInner: {
    width: '100%',
    maxWidth: CONTENT_MAX_WIDTH + 80,
    alignSelf: 'center',
    gap: 32,
  },
  formCard: {
    backgroundColor: colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    padding: 24,
    shadowColor: '#1a3d38',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.08,
    shadowRadius: 24,
    elevation: 4,
  },
  nameEmailRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 4,
  },
  nameEmailCol: { flex: 1, minWidth: 140 },
  sentBox: {
    backgroundColor: 'rgba(45, 157, 140, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(45, 157, 140, 0.25)',
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
  },
  sentText: { fontSize: 13, color: colors.foreground, lineHeight: 20 },
  sentLink: { color: colors.accent, fontWeight: '600' },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '500',
    color: colors.muted,
    marginBottom: 6,
    marginTop: 8,
  },
  textArea: {
    borderWidth: 1,
    borderColor: colors.cardBorder,
    backgroundColor: colors.inputFill,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontSize: 14,
    color: colors.foreground,
    minHeight: 120,
    marginBottom: 12,
  },
  submit: {
    marginTop: 8,
    backgroundColor: colors.accent,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  submitText: { color: colors.white, fontSize: 14, fontWeight: '600' },
  sidebar: { gap: 20 },
  infoCard: {
    backgroundColor: colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    padding: 20,
    elevation: 2,
  },
  infoTitle: { fontSize: 16, fontWeight: '600', color: colors.foreground },
  infoBody: { marginTop: 8, fontSize: 14, color: colors.muted, lineHeight: 20 },
  infoLink: {
    marginTop: 12,
    fontSize: 14,
    fontWeight: '600',
    color: colors.accent,
  },
  salesCard: {
    backgroundColor: colors.sidebar,
    borderRadius: 16,
    padding: 24,
  },
  salesEyebrow: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 2,
    color: colors.accentSoft,
  },
  salesBody: {
    marginTop: 12,
    fontSize: 14,
    color: 'rgba(255,255,255,0.75)',
    lineHeight: 22,
  },
});
