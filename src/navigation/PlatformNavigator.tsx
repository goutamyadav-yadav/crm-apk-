import { useEffect, type ReactNode } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useAuth } from '../context/AuthContext';
import type { RootStackParamList } from './types';
import type { PlatformStackParamList } from './platform-types';
import { PlatformCompaniesScreen } from '../screens/platform/PlatformCompaniesScreen';
import { PlatformLandingScreen } from '../screens/platform/PlatformLandingScreen';
import { PlatformOverviewScreen } from '../screens/platform/PlatformOverviewScreen';
import { PlatformPaymentsScreen } from '../screens/platform/PlatformPaymentsScreen';
import { PlatformPlansScreen } from '../screens/platform/PlatformPlansScreen';
import { PlatformReferralScreen } from '../screens/platform/PlatformReferralScreen';
import { PlatformPromoCodesScreen } from '../screens/platform/PlatformPromoCodesScreen';
import { colors } from '../theme/colors';

const Stack = createNativeStackNavigator<PlatformStackParamList>();

function PlatformAccessGate({ children }: { children: ReactNode }) {
  const { loading, isPlatformOwner } = useAuth();
  const rootNav = useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  useEffect(() => {
    if (loading || isPlatformOwner) return;
    rootNav.reset({ index: 0, routes: [{ name: 'Login' }] });
  }, [loading, isPlatformOwner, rootNav]);

  if (loading) {
    return (
      <View style={styles.boot}>
        <ActivityIndicator size="large" color={colors.accent} />
      </View>
    );
  }

  if (!isPlatformOwner) return null;

  return children;
}

export function PlatformNavigator() {
  return (
    <PlatformAccessGate>
      <Stack.Navigator
        initialRouteName="Overview"
        screenOptions={{ headerShown: false, animation: 'slide_from_right' }}
      >
        <Stack.Screen name="Overview" component={PlatformOverviewScreen} />
        <Stack.Screen name="Companies" component={PlatformCompaniesScreen} />
        <Stack.Screen name="Plans" component={PlatformPlansScreen} />
        <Stack.Screen name="Landing" component={PlatformLandingScreen} />
        <Stack.Screen name="Payments" component={PlatformPaymentsScreen} />
        <Stack.Screen name="Referral" component={PlatformReferralScreen} />
        <Stack.Screen name="PromoCodes" component={PlatformPromoCodesScreen} />
      </Stack.Navigator>
    </PlatformAccessGate>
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
