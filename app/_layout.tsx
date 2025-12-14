import '../global.css';

import { useEffect, useRef } from 'react';
import { View, ActivityIndicator } from 'react-native';
import { Slot, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { useAuthStore } from '@/store/authStore';
import { analytics } from '@/lib/analytics';
import { ensurePlayerExists } from '@/lib/player';

// Create QueryClient outside component to prevent recreation on re-renders
const queryClient = new QueryClient();

/**
 * Auth Guard Component
 *
 * Handles routing based on authentication state:
 * - If authenticated: Allow access to (app) routes
 * - If not authenticated: Redirect to (auth)/login
 * - Shows loading spinner during initial session check
 *
 * Implements AC-2 (redirect to World Selection after auth)
 * and AC-4 (return to login after sign out)
 */
function AuthGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const segments = useSegments();
  const { session, isLoading, isInitialized } = useAuthStore();

  useEffect(() => {
    // Don't redirect until we've checked the session
    if (!isInitialized) return;

    const inAuthGroup = segments[0] === '(auth)';
    const inAppGroup = segments[0] === '(app)';

    if (session && inAuthGroup) {
      // User is authenticated but on auth screen - redirect to app
      router.replace('/(app)');
    } else if (!session && inAppGroup) {
      // User is not authenticated but on app screen - redirect to login
      router.replace('/(auth)/login');
    } else if (!session && !inAuthGroup) {
      // User is not authenticated and not on auth screen - redirect to login
      router.replace('/(auth)/login');
    }
  }, [session, isInitialized, segments, router]);

  // Show loading spinner during initial session check
  if (!isInitialized || isLoading) {
    return (
      <View className="flex-1 bg-slate-900 items-center justify-center">
        <ActivityIndicator size="large" color="#fff" />
      </View>
    );
  }

  return <>{children}</>;
}

/**
 * Root Layout
 *
 * Sets up:
 * - Global providers (tRPC, React Query)
 * - Auth state listener (AC-3: Session Persistence)
 * - Auth guard for protected routes
 */
/**
 * Check if user was created within the last 60 seconds (new signup)
 */
function isNewUser(createdAt: string | undefined): boolean {
  if (!createdAt) return false;
  const createdTime = new Date(createdAt).getTime();
  const now = Date.now();
  const sixtySeconds = 60 * 1000;
  return now - createdTime < sixtySeconds;
}

export default function RootLayout() {
  const { setSession, setLoading, setInitialized } = useAuthStore();
  // Track if we've already identified/tracked this session to prevent duplicates
  const hasTrackedSession = useRef<string | null>(null);

  // Set up auth state listener on mount (AC-3: Session Persistence, Task 7.2)
  useEffect(() => {
    // Check for existing session on app start
    const initSession = async () => {
      try {
        const {
          data: { session },
        } = await supabase.auth.getSession();
        setSession(session);

        // Identify returning user on app start (Story 1.9: AC-3)
        if (session?.user) {
          analytics.identify(session.user.id, {
            email: session.user.email,
            created_at: session.user.created_at,
          });
          hasTrackedSession.current = session.user.id;
        }
      } catch (error) {
        console.error('Error getting session:', error);
        setSession(null);
      } finally {
        setLoading(false);
        setInitialized(true);
      }
    };

    initSession();

    // Listen for auth state changes
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      console.log('Auth state changed:', event, session?.user?.email);
      setSession(session);

      // Story 1.9: Analytics tracking for auth events
      if (event === 'SIGNED_IN' && session?.user) {
        // Only track if we haven't already tracked this user session
        if (hasTrackedSession.current !== session.user.id) {
          // Identify the user (AC-2, AC-3)
          analytics.identify(session.user.id, {
            email: session.user.email,
            created_at: session.user.created_at,
          });

          // Track sign up or sign in based on creation time
          if (isNewUser(session.user.created_at)) {
            // AC-2: Track user_signed_up for new users
            analytics.track('user_signed_up', { auth_provider: 'google' });
          } else {
            // AC-3: Track user_signed_in for returning users
            analytics.track('user_signed_in', { auth_provider: 'google' });
          }

          hasTrackedSession.current = session.user.id;

          // Ensure player record exists in database
          ensurePlayerExists(session.user);
        }
      }

      if (event === 'SIGNED_OUT') {
        // Reset analytics on sign out
        analytics.reset();
        hasTrackedSession.current = null;
      }
    });

    // Cleanup subscription on unmount
    return () => {
      subscription.unsubscribe();
    };
  }, [setSession, setLoading, setInitialized]);

  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <StatusBar style="light" />
        <AuthGuard>
          <Slot />
        </AuthGuard>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}
