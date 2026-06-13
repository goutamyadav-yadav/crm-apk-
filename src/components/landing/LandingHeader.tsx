import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../../theme/colors';

export const LANDING_NAV = [
  { id: 'features', label: 'Features' },
  { id: 'modules', label: 'Modules' },
  { id: 'pricing', label: 'Pricing' },
  { id: 'how-it-works', label: 'How it works' },
  { id: 'testimonials', label: 'Stories' },
  { id: 'faq', label: 'FAQ' },
  { id: 'contact', label: 'Contact' },
] as const;

export type LandingNavId = (typeof LANDING_NAV)[number]['id'];

type Props = {
  activeSectionId: LandingNavId | null;
  onLogin: () => void;
  onNavPress: (sectionId: LandingNavId) => void;
};

export function LandingHeader({ activeSectionId, onLogin, onNavPress }: Props) {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.header, { paddingTop: insets.top }]}>
      <View style={styles.topRow}>
        <View style={styles.brand}>
          <View style={styles.logoBox}>
            <Text style={styles.logoText}>IA</Text>
          </View>
          <Text style={styles.brandName} numberOfLines={1}>
            IntefAI <Text style={styles.brandMuted}>CRM</Text>
          </Text>
        </View>
        <View style={styles.actions}>
          <Pressable onPress={() => onNavPress('features')} hitSlop={6}>
            <Text style={styles.explore}>Explore</Text>
          </Pressable>
          <Pressable style={styles.loginBtn} onPress={onLogin}>
            <Text style={styles.loginText}>Login</Text>
          </Pressable>
        </View>
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.navScrollView}
        contentContainerStyle={styles.navScroll}
        keyboardShouldPersistTaps="always"
        nestedScrollEnabled
      >
        {LANDING_NAV.map((item) => {
          const active = activeSectionId === item.id;
          return (
            <Pressable
              key={item.id}
              onPress={() => onNavPress(item.id)}
              style={[styles.navItem, active && styles.navItemActive]}
              accessibilityState={{ selected: active }}
            >
              <Text style={[styles.navLink, active && styles.navLinkActive]}>
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    backgroundColor: colors.card,
    borderBottomWidth: 1,
    borderBottomColor: colors.cardBorder,
    zIndex: 100,
    elevation: 4,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    height: 48,
    overflow: 'hidden',
  },
  brand: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    minWidth: 0,
    marginRight: 8,
  },
  logoBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: colors.sidebar,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
  },
  logoText: { color: colors.accentSoft, fontWeight: '700', fontSize: 12 },
  brandName: { fontSize: 15, fontWeight: '600', color: colors.foreground },
  brandMuted: { fontWeight: '400', color: colors.muted },
  actions: { flexDirection: 'row', alignItems: 'center' },
  explore: { fontSize: 13, fontWeight: '500', color: colors.muted, marginRight: 8 },
  loginBtn: {
    backgroundColor: colors.accent,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
  },
  loginText: { color: colors.white, fontSize: 13, fontWeight: '600' },
  navScrollView: { maxHeight: 44 },
  navScroll: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
    paddingRight: 20,
  },
  navItem: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'transparent',
    marginRight: 6,
  },
  navItemActive: {
    backgroundColor: 'rgba(45, 157, 140, 0.12)',
    borderColor: 'rgba(45, 157, 140, 0.35)',
  },
  navLink: { fontSize: 13, fontWeight: '500', color: colors.muted },
  navLinkActive: { color: colors.accent, fontWeight: '600' },
});
