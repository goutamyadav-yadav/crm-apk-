import { useEffect, useMemo, type ReactNode } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import {
  useNavigation,
  useRoute,
  type RouteProp,
} from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useAuth } from '../context/AuthContext';
import {
  needsBillingRedirect,
  workspaceLandingScreen,
} from '../lib/nav-access';
import type { WorkspaceScreenName } from '../lib/workspace-nav';
import { SupportWorkspaceScreen } from '../screens/workspace/SupportWorkspaceScreen';
import { BillingWorkspaceScreen } from '../screens/workspace/BillingWorkspaceScreen';
import { DashboardWorkspaceScreen } from '../screens/workspace/DashboardWorkspaceScreen';
import { CallsWorkspaceScreen } from '../screens/workspace/CallsWorkspaceScreen';
import { FollowUpsWorkspaceScreen } from '../screens/workspace/FollowUpsWorkspaceScreen';
import { ReportsWorkspaceScreen } from '../screens/workspace/ReportsWorkspaceScreen';
import { ActivityWorkspaceScreen } from '../screens/workspace/ActivityWorkspaceScreen';
import { IntegrationsWorkspaceScreen } from '../screens/workspace/IntegrationsWorkspaceScreen';
import { LiveCallsWorkspaceScreen } from '../screens/workspace/LiveCallsWorkspaceScreen';
import { TeamWorkspaceScreen } from '../screens/workspace/TeamWorkspaceScreen';
import { LeadDetailWorkspaceScreen } from '../screens/workspace/LeadDetailWorkspaceScreen';
import { LeadsWorkspaceScreen } from '../screens/workspace/LeadsWorkspaceScreen';
import { ProfileWorkspaceScreen } from '../screens/workspace/ProfileWorkspaceScreen';
import type { RootStackParamList } from './types';
import type { WorkspaceStackParamList } from './workspace-types';
import { colors } from '../theme/colors';

const Stack = createNativeStackNavigator<WorkspaceStackParamList>();

function WorkspaceAccessGate({ children }: { children: ReactNode }) {
  const { loading, isPlatformOwner, user } = useAuth();
  const rootNav = useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  useEffect(() => {
    if (loading || !user) return;
    if (isPlatformOwner) {
      rootNav.reset({ index: 0, routes: [{ name: 'Platform' }] });
    }
  }, [loading, isPlatformOwner, user, rootNav]);

  if (loading) {
    return (
      <View style={styles.boot}>
        <ActivityIndicator size="large" color={colors.accent} />
      </View>
    );
  }

  if (!user || isPlatformOwner) return null;

  return children;
}

function WorkspaceBillingGuard() {
  const { user, company, subscription, effectiveNav } = useAuth();
  const navigation =
    useNavigation<NativeStackNavigationProp<WorkspaceStackParamList>>();
  const route = useRoute<RouteProp<RootStackParamList, 'Workspace'>>();

  useEffect(() => {
    if (!user) return;
    if (!needsBillingRedirect(user, company, subscription, effectiveNav)) return;
    const current = route.params?.initialScreen;
    if (current === 'Billing') return;
    navigation.navigate('Billing');
  }, [
    user,
    company,
    subscription,
    effectiveNav,
    navigation,
    route.params?.initialScreen,
  ]);

  return null;
}

export function WorkspaceNavigator() {
  const { effectiveNav, user, company, subscription } = useAuth();
  const route = useRoute<RouteProp<RootStackParamList, 'Workspace'>>();

  const initialRouteName = useMemo((): WorkspaceScreenName => {
    const fromParams = route.params?.initialScreen;
    if (fromParams) return fromParams;
    if (user && needsBillingRedirect(user, company, subscription, effectiveNav)) {
      return 'Billing';
    }
    return workspaceLandingScreen(effectiveNav);
  }, [
    route.params?.initialScreen,
    user,
    company,
    subscription,
    effectiveNav,
  ]);

  return (
    <WorkspaceAccessGate>
      <Stack.Navigator
        initialRouteName={initialRouteName}
        screenOptions={{ headerShown: false, animation: 'slide_from_right' }}
      >
        <Stack.Screen name="Dashboard" component={DashboardWorkspaceScreen} />
        <Stack.Screen name="Leads" component={LeadsWorkspaceScreen} />
        <Stack.Screen name="LeadDetail" component={LeadDetailWorkspaceScreen} />
        <Stack.Screen name="Calls" component={CallsWorkspaceScreen} />
        <Stack.Screen name="FollowUps" component={FollowUpsWorkspaceScreen} />
        <Stack.Screen name="Reports" component={ReportsWorkspaceScreen} />
        <Stack.Screen name="Team" component={TeamWorkspaceScreen} />
        <Stack.Screen name="LiveCalls" component={LiveCallsWorkspaceScreen} />
        <Stack.Screen name="Integrations" component={IntegrationsWorkspaceScreen} />
        <Stack.Screen name="Activity" component={ActivityWorkspaceScreen} />
        <Stack.Screen name="Billing" component={BillingWorkspaceScreen} />
        <Stack.Screen name="Support" component={SupportWorkspaceScreen} />
        <Stack.Screen name="Profile" component={ProfileWorkspaceScreen} />
      </Stack.Navigator>
      <WorkspaceBillingGuard />
    </WorkspaceAccessGate>
  );
}

const styles = StyleSheet.create({
  boot: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
});
