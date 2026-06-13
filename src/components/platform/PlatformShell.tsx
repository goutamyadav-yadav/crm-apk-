import { useState, type ReactNode } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useAuth } from '../../context/AuthContext';
import {
  PLATFORM_NAV,
  type PlatformNavId,
  type PlatformStackParamList,
} from '../../navigation/platform-types';
import { colors } from '../../theme/colors';

type Nav = NativeStackNavigationProp<PlatformStackParamList>;

type Props = {
  active: PlatformNavId;
  navigation: Nav;
  children: ReactNode;
  onSignOut: () => void;
};

export function PlatformShell({
  active,
  navigation,
  children,
  onSignOut,
}: Props) {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const [drawerOpen, setDrawerOpen] = useState(false);

  function goTo(id: PlatformNavId) {
    const item = PLATFORM_NAV.find((n) => n.id === id);
    if (!item) return;
    setDrawerOpen(false);
    if (id !== active) navigation.navigate(item.screen);
  }

  return (
    <View style={styles.root}>
      <View style={[styles.header, { paddingTop: insets.top }]}>
        <Pressable
          onPress={() => setDrawerOpen(true)}
          style={styles.menuBtn}
          hitSlop={8}
        >
          <Text style={styles.menuIcon}>☰</Text>
        </Pressable>
        <View style={styles.headerText}>
          <Text style={styles.headerEyebrow}>INTEFAI</Text>
          <Text style={styles.headerTitle}>SaaS Console</Text>
        </View>
      </View>

      <View style={styles.main}>{children}</View>

      <Modal visible={drawerOpen} transparent animationType="fade">
        <Pressable
          style={styles.backdrop}
          onPress={() => setDrawerOpen(false)}
        />
        <View
          style={[
            styles.drawer,
            { paddingTop: insets.top, paddingBottom: insets.bottom },
          ]}
        >
          <View style={styles.drawerHead}>
            <View>
              <Text style={styles.drawerEyebrow}>INTEFAI</Text>
              <Text style={styles.drawerTitle}>SaaS Console</Text>
              <Text style={styles.drawerSub}>Platform super admin</Text>
            </View>
            <Pressable onPress={() => setDrawerOpen(false)} hitSlop={8}>
              <Text style={styles.close}>✕</Text>
            </Pressable>
          </View>
          <ScrollView style={styles.navScroll} showsVerticalScrollIndicator={false}>
            {PLATFORM_NAV.map((item) => {
              const isActive = item.id === active;
              return (
                <Pressable
                  key={item.id}
                  onPress={() => goTo(item.id)}
                  style={[styles.navItem, isActive && styles.navItemActive]}
                >
                  <Text
                    style={[styles.navLabel, isActive && styles.navLabelActive]}
                  >
                    {item.label}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
          <View style={styles.drawerFoot}>
            <Text style={styles.userName} numberOfLines={1}>
              {user?.fullName}
            </Text>
            <Text style={styles.userEmail} numberOfLines={1}>
              {user?.email}
            </Text>
            <Text style={styles.userRole}>Platform Owner</Text>
            <Pressable style={styles.signOut} onPress={onSignOut}>
              <Text style={styles.signOutText}>Sign out</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.sidebar,
    paddingHorizontal: 12,
    paddingBottom: 12,
    gap: 8,
  },
  menuBtn: {
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuIcon: { color: colors.white, fontSize: 20 },
  headerText: { flex: 1 },
  headerEyebrow: {
    fontSize: 10,
    fontWeight: '600',
    letterSpacing: 2,
    color: colors.accentSoft,
  },
  headerTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.white,
    marginTop: 2,
  },
  main: { flex: 1 },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  drawer: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: '82%',
    maxWidth: 300,
    backgroundColor: colors.sidebar,
  },
  drawerHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingHorizontal: 20,
    paddingVertical: 20,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.1)',
  },
  drawerEyebrow: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 2,
    color: colors.accentSoft,
  },
  drawerTitle: {
    marginTop: 4,
    fontSize: 18,
    fontWeight: '600',
    color: colors.white,
  },
  drawerSub: { marginTop: 6, fontSize: 12, color: 'rgba(255,255,255,0.55)' },
  close: { color: 'rgba(255,255,255,0.7)', fontSize: 18, padding: 4 },
  navScroll: { flex: 1, paddingHorizontal: 12, paddingVertical: 8 },
  navItem: {
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 12,
    marginBottom: 4,
  },
  navItemActive: { backgroundColor: colors.sidebarHover },
  navLabel: { fontSize: 14, fontWeight: '500', color: 'rgba(255,255,255,0.75)' },
  navLabelActive: { color: colors.white, fontWeight: '600' },
  drawerFoot: {
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.1)',
  },
  userName: { fontSize: 14, fontWeight: '600', color: colors.white },
  userEmail: { marginTop: 4, fontSize: 12, color: 'rgba(255,255,255,0.55)' },
  userRole: { marginTop: 4, fontSize: 12, color: colors.accentSoft },
  signOut: {
    marginTop: 12,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
  },
  signOutText: { color: colors.white, fontSize: 13, fontWeight: '600' },
});
