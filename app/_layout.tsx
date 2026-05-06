import React, { useEffect } from 'react';
import { Stack } from 'expo-router';
import { StripeProvider } from '@stripe/stripe-react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { StyleSheet } from 'react-native';
import Constants from 'expo-constants';
import { useNotificationSetup } from '../src/hooks/useNotifications';
import { socketService } from '../src/services/socket/socketService';
import { useAuthStore } from '../src/store/authStore';

const STRIPE_PUBLISHABLE_KEY = Constants.expoConfig?.extra?.STRIPE_PUBLISHABLE_KEY ?? '';

function AppInit() {
  // Mounts notification listeners + registers push token
  useNotificationSetup();

  const { user } = useAuthStore();

  // Connect WebSocket when user is authenticated
  useEffect(() => {
    if (user) {
      socketService.connect().catch(console.error);
    } else {
      socketService.disconnect();
    }
    return () => socketService.disconnect();
  }, [user]);

  return null;
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={styles.root}>
      <StripeProvider
        publishableKey={STRIPE_PUBLISHABLE_KEY}
        merchantIdentifier="merchant.com.pawwalk.app"
        urlScheme="pawwalk" // for 3DS redirect back to app
      >
        <AppInit />
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="(auth)" />
          <Stack.Screen name="(owner)" />
          <Stack.Screen name="(walker)" />
        </Stack>
      </StripeProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({ root: { flex: 1 } });
