import { useState } from 'react';
import { StatusBar } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider } from './context/AuthContext';
import { navigationRef } from './navigation/navigation-ref';
import { RootNavigator, SessionRedirect } from './navigation/RootNavigator';

export default function App() {
  const [navReady, setNavReady] = useState(false);

  return (
    <SafeAreaProvider>
      <AuthProvider>
        <NavigationContainer
          ref={navigationRef}
          onReady={() => setNavReady(true)}
        >
          <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent />
          <RootNavigator />
          <SessionRedirect navReady={navReady} />
        </NavigationContainer>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
