import { Redirect } from 'expo-router';

/**
 * The root "/" route.
 * AuthGate in _layout.tsx handles the real routing logic,
 * but we need this file so Expo Router doesn't 404 on "/".
 * It immediately redirects to login; AuthGate will forward
 * authenticated users to the right dashboard.
 */
export default function Index() {
  return <Redirect href="/(auth)/login" />;
}
