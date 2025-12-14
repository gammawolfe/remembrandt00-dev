import { Stack } from 'expo-router';

/**
 * App Layout - For authenticated users
 *
 * This layout wraps all authenticated screens.
 * Requires user to be signed in (enforced by root layout).
 *
 * Routes:
 * - / (index) - World Selection screen
 * - /settings - App settings with sign out
 */
export default function AppLayout() {
  return (
    <Stack
      screenOptions={{
        headerStyle: {
          backgroundColor: '#0f172a',
        },
        headerTintColor: '#fff',
        headerTitleStyle: {
          fontWeight: 'bold',
        },
      }}
    />
  );
}
