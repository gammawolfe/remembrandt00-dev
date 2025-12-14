import { useState } from 'react';
import { View, Text, Pressable, ActivityIndicator, Alert } from 'react-native';
import { Stack } from 'expo-router';
import { signOut } from '@/lib/auth';
import { useAuthStore } from '@/store/authStore';
import { useScreenTracking } from '@/hooks/useAnalytics';

/**
 * Settings Screen
 *
 * Provides app settings and sign out functionality.
 *
 * Story 1.7 AC-3: Settings Access
 * - Profile section shows display name and email
 * - Sign Out button clears session and redirects to login
 *
 * Sign Out Flow (from Story 1.6):
 * - User taps "Sign Out"
 * - Session is cleared from Supabase Auth
 * - Secure storage tokens are removed
 * - User is returned to login screen (via root layout redirect)
 */
export default function SettingsScreen() {
  // Track screen view for analytics (Story 1.9: AC-4)
  useScreenTracking('settings');

  const [isSigningOut, setIsSigningOut] = useState(false);
  const user = useAuthStore((state) => state.user);

  const handleSignOut = async () => {
    try {
      setIsSigningOut(true);
      await signOut();
      // Navigation to login is handled automatically by root layout
      // when auth state changes to null
    } catch (error) {
      console.error('Sign out error:', error);
      Alert.alert(
        'Sign Out Failed',
        'Unable to sign out. Please try again.',
        [{ text: 'OK' }]
      );
    } finally {
      setIsSigningOut(false);
    }
  };

  const confirmSignOut = () => {
    Alert.alert(
      'Sign Out',
      'Are you sure you want to sign out?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Sign Out', style: 'destructive', onPress: handleSignOut },
      ]
    );
  };

  return (
    <>
      <Stack.Screen
        options={{
          title: 'Settings',
        }}
      />
      <View className="flex-1 bg-slate-900 p-6 sm:p-8 md:p-10">
        {/* Centered container for larger screens */}
        <View className="w-full sm:max-w-lg sm:mx-auto">
          {/* Profile Section (AC-3) */}
          <View className="mb-8">
            <Text className="text-slate-400 text-sm font-semibold uppercase mb-4">
              Profile
            </Text>

            <View className="bg-slate-800 rounded-lg p-4">
              <Text className="text-white font-semibold text-lg mb-1">
                {user?.user_metadata?.full_name || 'Player'}
              </Text>
              <Text className="text-slate-400">{user?.email ?? 'Not available'}</Text>
            </View>
          </View>

          {/* App Info Section */}
          <View className="mb-8">
            <Text className="text-slate-400 text-sm font-semibold uppercase mb-4">
              App Info
            </Text>

            <View className="bg-slate-800 rounded-lg p-4">
              <View className="flex-row justify-between mb-2">
                <Text className="text-white">Version</Text>
                <Text className="text-slate-400">1.0.0</Text>
              </View>
              <View className="flex-row justify-between">
                <Text className="text-white">Build</Text>
                <Text className="text-slate-400">Dev</Text>
              </View>
            </View>
          </View>

          {/* Sign Out Button */}
          <Pressable
            onPress={confirmSignOut}
            disabled={isSigningOut}
            className={`bg-red-600 px-6 py-4 rounded-lg ${
              isSigningOut ? 'opacity-50' : 'active:opacity-80'
            }`}
          >
            {isSigningOut ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text className="text-white font-semibold text-center">
                Sign Out
              </Text>
            )}
          </Pressable>
        </View>
      </View>
    </>
  );
}
