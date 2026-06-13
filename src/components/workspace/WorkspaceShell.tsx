import { useCallback, useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { resetToLogin } from '../../lib/navigation-reset';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useAuth } from '../../context/AuthContext';
import {
  canAccessWorkspaceScreen,
  workspaceLandingScreen,
} from '../../lib/nav-access';
import {
  WORKSPACE_NAV_ITEMS,
  navItemForScreen,
  type WorkspaceScreenName,
} from '../../lib/workspace-nav';
import type { WorkspaceStackParamList } from '../../navigation/workspace-types';
import { colors } from '../../theme/colors';

type Props = {
  screen: WorkspaceScreenName;
  children: React.ReactNode;
};

function roleLabel(user: {
  role: string;
  companyRole?: { name: string } | null;
}, isSuperAdmin: boolean) {
  if (isSuperAdmin) return 'Company owner';
  if (user.companyRole?.name) return user.companyRole.name;
  const m: Record<string, string> = {
    ADMIN: 'Company admin',
    TEAM_LEADER: 'Team Leader',
    SALES_EXECUTIVE: 'Staff',
    SUPER_ADMIN: 'Super Admin',
  };
  return m[user.role] ?? user.role;
}

export function WorkspaceShell({ screen, children }: Props) {
  const insets = useSafeAreaInsets();
  const navigation =
    useNavigation<NativeStackNavigationProp<WorkspaceStackParamList>>();
  const {
    user,
    company,
    effectiveNav,
    isSuperAdmin,
    logout,
    refreshPermissions,
  } = useAuth();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const meta = navItemForScreen(screen);

  const menuLinks = useMemo(
    () => WORKSPACE_NAV_ITEMS.filter((n) => effectiveNav.includes(n.key)),
    [effectiveNav],
  );

  useFocusEffect(
    useCallback(() => {
      void refreshPermissions();
    }, [refreshPermissions]),
  );

  useFocusEffect(
    useCallback(() => {
      if (canAccessWorkspaceScreen(screen, effectiveNav)) return;
      const landing = workspaceLandingScreen(effectiveNav);
      if (screen !== landing) {
        navigation.replace(landing);
      }
    }, [screen, effectiveNav, navigation]),
  );

  async function onLogout() {
    setDrawerOpen(false);
    await logout();
    resetToLogin(navigation);
  }

  function goTo(target: WorkspaceScreenName) {
    setDrawerOpen(false);
    if (target === screen) return;
    navigation.navigate(target);
  }

  if (!user) return null;

  return (
    <View style={[styles.page, { paddingTop: insets.top }]}>
      <View style={styles.topBar}>
        <Pressable
          style={styles.menuBtn}
          onPress={() => setDrawerOpen(true)}
          accessibilityLabel="Open menu"
        >
          <Text style={styles.menuIcon}>☰</Text>
        </Pressable>
        <View style={styles.topBarText}>
          <Text style={styles.topTitle} numberOfLines={1}>
            {meta.label}
          </Text>
          <Text style={styles.topSub} numberOfLines={1}>
            {company?.name ?? 'CRM Workspace'}
          </Text>
        </View>
      </View>

      <View style={styles.body}>{children}</View>

      <Modal visible={drawerOpen} transparent animationType="fade">
        <View style={styles.backdrop}>
          <Pressable
            style={styles.backdropTap}
            onPress={() => setDrawerOpen(false)}
          />
          <View style={[styles.drawer, { paddingTop: insets.top + 12 }]}>
            <View style={styles.drawerHead}>
              <Text style={styles.drawerBrand}>IntefAI CRM</Text>
              <Pressable onPress={() => setDrawerOpen(false)} hitSlop={8}>
                <Text style={styles.drawerClose}>✕</Text>
              </Pressable>
            </View>
            <Text style={styles.drawerUser}>{user.fullName}</Text>
            <Text style={styles.drawerMeta}>
              {roleLabel(user, isSuperAdmin)}
            </Text>

            <ScrollView style={styles.drawerScroll} keyboardShouldPersistTaps="handled">
              {menuLinks.map((item) => {
                const active = item.screen === screen;
                return (
                  <Pressable
                    key={item.key}
                    style={[styles.drawerLink, active && styles.drawerLinkActive]}
                    onPress={() => goTo(item.screen)}
                  >
                    <Text
                      style={[
                        styles.drawerLinkText,
                        active && styles.drawerLinkTextActive,
                      ]}
                    >
                      {item.label}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            <Pressable style={styles.logout} onPress={() => void onLogout()}>
              <Text style={styles.logoutText}>Sign out</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.background },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.cardBorder,
    backgroundColor: colors.card,
  },
  menuBtn: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuIcon: { fontSize: 22, color: colors.foreground },
  topBarText: { flex: 1, minWidth: 0, paddingRight: 8 },
  topTitle: { fontSize: 17, fontWeight: '700', color: colors.foreground },
  topSub: { fontSize: 12, color: colors.muted, marginTop: 2 },
  body: { flex: 1 },
  backdrop: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  backdropTap: {
    ...StyleSheet.absoluteFillObject,
  },
  drawer: {
    width: '82%',
    maxWidth: 320,
    height: '100%',
    backgroundColor: colors.sidebar,
    paddingHorizontal: 16,
    paddingBottom: 20,
  },
  drawerHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  drawerBrand: {
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 1,
    color: colors.accentSoft,
  },
  drawerClose: { fontSize: 22, color: colors.white, padding: 4 },
  drawerUser: { fontSize: 16, fontWeight: '600', color: colors.white },
  drawerMeta: { fontSize: 12, color: 'rgba(255,255,255,0.65)', marginTop: 4 },
  drawerScroll: { flex: 1, marginTop: 16 },
  drawerLink: {
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 10,
    marginBottom: 4,
  },
  drawerLinkActive: { backgroundColor: 'rgba(255,255,255,0.12)' },
  drawerLinkText: { fontSize: 15, color: 'rgba(255,255,255,0.85)' },
  drawerLinkTextActive: { color: colors.white, fontWeight: '600' },
  logout: {
    marginTop: 12,
    backgroundColor: 'rgba(255,255,255,0.1)',
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  logoutText: { color: colors.white, fontWeight: '600' },
});
