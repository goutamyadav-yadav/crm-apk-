import { useEffect } from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useAuth } from '../context/AuthContext';
import {
  PUBLIC_ROOT_ROUTES,
  resolveSessionRedirect,
} from '../lib/nav-access';
import { navigationRef } from './navigation-ref';
import { ForgotPasswordScreen } from '../screens/ForgotPasswordScreen';
import { PrivacyScreen, TermsScreen } from '../screens/LegalScreen';
import { LoginScreen } from '../screens/LoginScreen';
import { RegisterScreen } from '../screens/RegisterScreen';
import { PlatformNavigator } from './PlatformNavigator';
import { WorkspaceNavigator } from './WorkspaceNavigator';
import type { RootStackParamList } from './types';

const Stack = createNativeStackNavigator<RootStackParamList>();

/** After session loads on public routes, open Platform or Workspace (web-style). */
export function SessionRedirect({ navReady }: { navReady: boolean }) {
  const { loading, user, isPlatformOwner, effectiveNav } = useAuth();

  useEffect(() => {
    if (loading || !user || !navReady) return;
    if (!navigationRef.isReady()) return;

    const state = navigationRef.getRootState();
    const routeName = state?.routes[state.index ?? 0]?.name;
    if (!routeName || !PUBLIC_ROOT_ROUTES.has(routeName)) return;

    const redirect = resolveSessionRedirect(isPlatformOwner, effectiveNav);
    if (redirect.screen === 'Workspace') {
      navigationRef.reset({
        index: 0,
        routes: [
          {
            name: 'Workspace',
            params: { initialScreen: redirect.workspaceInitial },
          },
        ],
      });
      return;
    }
    navigationRef.reset({ index: 0, routes: [{ name: 'Platform' }] });
  }, [loading, user, isPlatformOwner, effectiveNav, navReady]);

  return null;
}

export function RootNavigator() {
  return (
    <Stack.Navigator
      initialRouteName="Login"
      screenOptions={{ headerShown: false, animation: 'slide_from_right' }}
    >
      <Stack.Screen name="Privacy" component={PrivacyScreen} />
      <Stack.Screen name="Terms" component={TermsScreen} />
      <Stack.Screen name="Login" component={LoginScreen} />
      <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} />
      <Stack.Screen name="Register" component={RegisterScreen} />
      <Stack.Screen name="Platform" component={PlatformNavigator} />
      <Stack.Screen name="Workspace" component={WorkspaceNavigator} />
    </Stack.Navigator>
  );
}
