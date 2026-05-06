/**
 * nativeModules.ts
 * Mocks all native modules that can't run in a Node/Jest environment.
 * This file runs via `setupFiles` — before Jest and React are initialised.
 */

// ─── expo-secure-store ────────────────────────────────────────────────────────
jest.mock('expo-secure-store', () => {
  const store: Record<string, string> = {};
  return {
    setItemAsync: jest.fn(async (key: string, value: string) => {
      store[key] = value;
    }),
    getItemAsync: jest.fn(async (key: string) => store[key] ?? null),
    deleteItemAsync: jest.fn(async (key: string) => {
      delete store[key];
    }),
  };
});

// ─── expo-location ────────────────────────────────────────────────────────────
jest.mock('expo-location', () => ({
  requestForegroundPermissionsAsync: jest.fn(async () => ({ status: 'granted' })),
  requestBackgroundPermissionsAsync: jest.fn(async () => ({ status: 'granted' })),
  getCurrentPositionAsync: jest.fn(async () => ({
    coords: { latitude: -26.2041, longitude: 28.0473 },
  })),
  watchPositionAsync: jest.fn(async () => ({ remove: jest.fn() })),
  Accuracy: {
    High: 4,
    BestForNavigation: 6,
  },
}));

// ─── expo-notifications ───────────────────────────────────────────────────────
jest.mock('expo-notifications', () => ({
  setNotificationHandler: jest.fn(),
  getPermissionsAsync: jest.fn(async () => ({ status: 'granted' })),
  requestPermissionsAsync: jest.fn(async () => ({ status: 'granted' })),
  getExpoPushTokenAsync: jest.fn(async () => ({ data: 'ExponentPushToken[test-token]' })),
  setNotificationChannelAsync: jest.fn(async () => null),
  addNotificationReceivedListener: jest.fn(() => ({ remove: jest.fn() })),
  addNotificationResponseReceivedListener: jest.fn(() => ({ remove: jest.fn() })),
  getLastNotificationResponseAsync: jest.fn(async () => null),
  getBadgeCountAsync: jest.fn(async () => 0),
  setBadgeCountAsync: jest.fn(async () => true),
  scheduleNotificationAsync: jest.fn(async () => 'notification-id'),
  AndroidImportance: { MAX: 5, HIGH: 4, DEFAULT: 3 },
}));

// ─── expo-device ─────────────────────────────────────────────────────────────
jest.mock('expo-device', () => ({
  isDevice: true,
  modelName: 'Jest Test Device',
}));

// ─── expo-constants ───────────────────────────────────────────────────────────
jest.mock('expo-constants', () => ({
  default: {
    expoConfig: {
      extra: {
        API_URL: 'http://localhost:3000',
        WS_URL: 'ws://localhost:3001',
        STRIPE_PUBLISHABLE_KEY: 'pk_test_mock',
        eas: { projectId: 'test-project-id' },
      },
    },
  },
}));

// ─── @stripe/stripe-react-native ──────────────────────────────────────────────
jest.mock('@stripe/stripe-react-native', () => ({
  StripeProvider: ({ children }: any) => children,
  useStripe: jest.fn(() => ({
    initPaymentSheet: jest.fn(async () => ({ error: null })),
    presentPaymentSheet: jest.fn(async () => ({ error: null })),
  })),
}));

// ─── socket.io-client ─────────────────────────────────────────────────────────
jest.mock('socket.io-client', () => {
  const emit = jest.fn();
  const on = jest.fn();
  const off = jest.fn();
  const join = jest.fn();
  return {
    io: jest.fn(() => ({
      emit,
      on,
      off,
      join,
      disconnect: jest.fn(),
      id: 'mock-socket-id',
    })),
  };
});

// ─── react-native-maps ────────────────────────────────────────────────────────
jest.mock('react-native-maps', () => {
  const React = require('react');
  const { View } = require('react-native');
  const MockMapView = (props: any) => React.createElement(View, props);
  const MockMarker = (props: any) => React.createElement(View, props);
  const MockPolyline = (props: any) => React.createElement(View, props);
  MockMapView.PROVIDER_GOOGLE = 'google';
  return {
    __esModule: true,
    default: MockMapView,
    Marker: MockMarker,
    Polyline: MockPolyline,
    PROVIDER_GOOGLE: 'google',
  };
});

// ─── expo-web-browser ─────────────────────────────────────────────────────────
jest.mock('expo-web-browser', () => ({
  openBrowserAsync: jest.fn(async () => ({ type: 'cancel' })),
  WebBrowserPresentationStyle: { FULL_SCREEN: 'fullScreen' },
}));

// ─── @react-native-async-storage/async-storage ────────────────────────────────
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

// ─── React Navigation (expo-router internals) ─────────────────────────────────
jest.mock('expo-router', () => ({
  useRouter: jest.fn(() => ({
    push: jest.fn(),
    replace: jest.fn(),
    back: jest.fn(),
  })),
  useSegments: jest.fn(() => ['(auth)']),
  useLocalSearchParams: jest.fn(() => ({})),
  Link: ({ children }: any) => children,
  Redirect: () => null,
  Stack: { Screen: () => null },
  Tabs: { Screen: () => null },
}));
