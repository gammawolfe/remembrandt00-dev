import { useState } from 'react';
import { View, Text, Pressable, ActivityIndicator } from 'react-native';
import { signInWithGoogle } from '@/lib/auth';
import { useScreenTracking } from '@/hooks/useAnalytics';

/**
 * Login Screen (AC-1, AC-5)
 *
 * Displays "Sign in with Google" button and handles:
 * - OAuth flow initiation (AC-1)
 * - Loading states during authentication
 * - Error messages for failed auth (AC-5)
 * - Retry capability (AC-5)
 */
export default function LoginScreen() {
  // Track screen view for analytics (Story 1.9: AC-4)
  useScreenTracking('login');

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGoogleSignIn = async () => {
    try {
      setIsLoading(true);
      setError(null);

      const result = await signInWithGoogle();

      if (result.type === 'cancel') {
        setError('Sign in was cancelled. Please try again.');
      } else if (result.type === 'dismiss') {
        // User dismissed the browser - not necessarily an error
        setError(null);
      }
      // Success case is handled by auth state listener in root layout
    } catch (err) {
      console.error('Google sign in error:', err);
      const message =
        err instanceof Error ? err.message : 'An unexpected error occurred';
      setError(message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <View className="flex-1 bg-slate-900 items-center justify-center p-6">
      {/* Logo/Brand */}
      <View className="mb-12 items-center">
        <Text className="text-4xl font-bold text-white mb-2">Remembrandt</Text>
        <Text className="text-slate-400 text-center">
          Your AI-powered narrative adventure
        </Text>
      </View>

      {/* Sign In Button */}
      <Pressable
        onPress={handleGoogleSignIn}
        disabled={isLoading}
        className={`flex-row items-center justify-center bg-white px-6 py-4 rounded-lg w-full max-w-sm ${
          isLoading ? 'opacity-50' : 'active:opacity-80'
        }`}
      >
        {isLoading ? (
          <ActivityIndicator color="#0f172a" />
        ) : (
          <>
            {/* Google Icon - using text placeholder since we don't have the actual icon */}
            <View className="w-6 h-6 mr-3 items-center justify-center">
              <Text className="text-lg font-bold text-blue-500">G</Text>
            </View>
            <Text className="text-slate-900 font-semibold text-base">
              Sign in with Google
            </Text>
          </>
        )}
      </Pressable>

      {/* Error Message (AC-5) */}
      {error && (
        <View className="mt-4 p-4 bg-red-900/30 rounded-lg w-full max-w-sm">
          <Text className="text-red-400 text-center">{error}</Text>
          <Pressable onPress={handleGoogleSignIn} className="mt-2">
            <Text className="text-red-300 text-center underline">
              Tap to retry
            </Text>
          </Pressable>
        </View>
      )}

      {/* Footer */}
      <View className="absolute bottom-8">
        <Text className="text-slate-500 text-xs text-center">
          By signing in, you agree to our Terms of Service
        </Text>
      </View>
    </View>
  );
}
