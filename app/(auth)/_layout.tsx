import { Stack } from 'expo-router';

/**
 * Auth Layout - For unauthenticated users
 *
 * This layout wraps auth screens (login, register, etc.)
 * No navigation header since these are standalone screens.
 *
 * Routes:
 * - /login - Google OAuth sign-in
 */
export default function AuthLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: '#0f172a' },
      }}
    />
  );
}
