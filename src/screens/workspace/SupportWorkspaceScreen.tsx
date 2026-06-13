import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SupportContactSection } from '../../components/support/SupportContactSection';
import { WorkspaceShell } from '../../components/workspace/WorkspaceShell';
import { colors } from '../../theme/colors';

export function SupportWorkspaceScreen() {
  return (
    <WorkspaceShell screen="Support">
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={styles.eyebrow}>Help</Text>
        <Text style={styles.pageTitle}>Support</Text>
        <Text style={styles.pageSub}>
          Contact IntefAI for billing, access, onboarding, or product help.
        </Text>

        <SupportContactSection />
      </ScrollView>
    </WorkspaceShell>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingHorizontal: 16, paddingBottom: 28 },
  eyebrow: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.accent,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  pageTitle: { fontSize: 22, fontWeight: '700', color: colors.foreground },
  pageSub: { marginTop: 4, marginBottom: 16, fontSize: 13, color: colors.muted },
});
