import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import App from '../src/App';

jest.mock('@react-navigation/native', () => {
  const React = require('react');
  return {
    NavigationContainer: ({ children }: { children: React.ReactNode }) => children,
    createNavigationContainerRef: () => ({
      isReady: jest.fn(() => true),
      getRootState: jest.fn(() => ({
        index: 0,
        routes: [{ name: 'Login' }],
      })),
      reset: jest.fn(),
      navigate: jest.fn(),
    }),
    useNavigation: () => ({
      navigate: jest.fn(),
      replace: jest.fn(),
      reset: jest.fn(),
      getParent: jest.fn(),
      getState: jest.fn(() => ({
        index: 0,
        routes: [{ name: 'Login' }],
      })),
    }),
  };
});

jest.mock('@react-navigation/native-stack', () => ({
  createNativeStackNavigator: () => ({
    Navigator: ({ children }: { children: React.ReactNode }) => children,
    Screen: () => null,
  }),
}));

jest.mock('react-native-safe-area-context', () => {
  const React = require('react');
  return {
    SafeAreaProvider: ({ children }: { children: React.ReactNode }) => children,
    useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
  };
});

test('renders app without crashing', async () => {
  await ReactTestRenderer.act(() => {
    ReactTestRenderer.create(<App />);
  });
});
