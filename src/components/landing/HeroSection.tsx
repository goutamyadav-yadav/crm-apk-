import { Dimensions, Pressable, StyleSheet, Text, View } from 'react-native';
import type { PublicSiteSettings } from '../../lib/site-settings';
import { colors } from '../../theme/colors';

type Props = {
  settings: PublicSiteSettings;
  onGetStarted: () => void;
};

export function HeroSection({ settings, onGetStarted }: Props) {
  const height = Math.max(480, Dimensions.get('window').height - 120);

  return (
    <View style={[styles.hero, { minHeight: height }]}>
      <View style={styles.orbTeal} />
      <View style={styles.orbBlue} />
      <View style={styles.content}>
        <Text style={styles.eyebrow}>INTEFAI IT SOLUTIONS</Text>
        <Text style={styles.headline}>{settings.heroHeadline}</Text>
        <Text style={styles.sub}>{settings.heroSubheadline}</Text>
        <Pressable style={styles.cta} onPress={onGetStarted}>
          <Text style={styles.ctaText}>{settings.heroCtaText} →</Text>
        </Pressable>
        <View style={styles.stats}>
          {settings.stats.map((stat, i) => (
            <View key={`${stat.label}-${i}`} style={styles.statCol}>
              <Text style={styles.statValue}>{stat.value}</Text>
              <Text style={styles.statLabel}>{stat.label}</Text>
            </View>
          ))}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { backgroundColor: colors.sidebar, overflow: 'hidden' },
  orbTeal: {
    position: 'absolute',
    top: '8%',
    left: '-10%',
    width: '70%',
    height: '45%',
    borderRadius: 999,
    backgroundColor: 'rgba(45, 157, 140, 0.35)',
  },
  orbBlue: {
    position: 'absolute',
    bottom: '10%',
    right: '-15%',
    width: '55%',
    height: '40%',
    borderRadius: 999,
    backgroundColor: 'rgba(100, 180, 200, 0.2)',
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingVertical: 32,
  },
  eyebrow: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 3,
    color: colors.accentSoft,
  },
  headline: {
    marginTop: 14,
    fontSize: 32,
    fontWeight: '700',
    color: colors.white,
    lineHeight: 38,
  },
  sub: {
    marginTop: 16,
    fontSize: 16,
    lineHeight: 24,
    color: 'rgba(255,255,255,0.85)',
  },
  cta: {
    marginTop: 28,
    alignSelf: 'flex-start',
    backgroundColor: colors.accent,
    paddingHorizontal: 22,
    paddingVertical: 14,
    borderRadius: 12,
  },
  ctaText: { color: colors.white, fontSize: 14, fontWeight: '600' },
  stats: { marginTop: 36, flexDirection: 'row' },
  statCol: { flex: 1, marginRight: 8 },
  statValue: { fontSize: 22, fontWeight: '700', color: colors.accentSoft },
  statLabel: {
    marginTop: 4,
    fontSize: 11,
    lineHeight: 15,
    color: 'rgba(255,255,255,0.65)',
  },
});
