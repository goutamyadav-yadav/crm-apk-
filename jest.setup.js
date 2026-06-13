jest.mock('@react-navigation/native', () => {
  const React = require('react');
  const actual = jest.requireActual('@react-navigation/native');
  return {
    ...actual,
    NavigationContainer: ({ children }) => children,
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

jest.mock('@react-native-async-storage/async-storage', () => {
  const store = new Map();
  return {
    setItem: jest.fn(async (key, value) => {
      store.set(key, value);
    }),
    getItem: jest.fn(async (key) => (store.has(key) ? store.get(key) : null)),
    removeItem: jest.fn(async (key) => {
      store.delete(key);
    }),
    clear: jest.fn(async () => {
      store.clear();
    }),
    getAllKeys: jest.fn(async () => Array.from(store.keys())),
    multiGet: jest.fn(async (keys) =>
      keys.map((key) => [key, store.has(key) ? store.get(key) : null]),
    ),
    multiSet: jest.fn(async (pairs) => {
      pairs.forEach(([key, value]) => store.set(key, value));
    }),
    multiRemove: jest.fn(async (keys) => {
      keys.forEach((key) => store.delete(key));
    }),
  };
});

jest.mock('react-native-screens', () => ({
  enableScreens: jest.fn(),
}));

jest.mock('react-native-razorpay', () => ({
  __esModule: true,
  default: { open: jest.fn(() => Promise.resolve({})) },
}));

jest.mock('@react-native-documents/picker', () => ({
  pick: jest.fn(() => Promise.resolve([])),
  types: { video: 'video' },
  errorCodes: { OPERATION_CANCELED: 'OPERATION_CANCELED' },
  isErrorWithCode: () => false,
}));

jest.mock('@react-native-clipboard/clipboard', () => ({
  setString: jest.fn(),
  getString: jest.fn(() => Promise.resolve('')),
}));

jest.mock('react-native-svg', () => {
  const React = require('react');
  const { View } = require('react-native');
  return {
    __esModule: true,
    default: View,
    Svg: View,
    Circle: View,
    Path: View,
    G: View,
    Text: View,
    Rect: View,
  };
});

jest.mock('react-native-gifted-charts', () => {
  const React = require('react');
  const { View } = require('react-native');
  return {
    PieChart: () => React.createElement(View, { testID: 'pie-chart' }),
    BarChart: () => React.createElement(View, { testID: 'bar-chart' }),
  };
});

jest.mock('@react-native-community/datetimepicker', () => {
  const React = require('react');
  const { View } = require('react-native');
  return {
    __esModule: true,
    default: () => React.createElement(View, { testID: 'date-time-picker' }),
  };
});
