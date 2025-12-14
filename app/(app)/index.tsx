import { View, Text, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Link, router } from 'expo-router';
import { EmptyState } from '@/components/WorldSelection/EmptyState';
import { useScreenTracking, useAnalytics } from '@/hooks/useAnalytics';

/**
 * World Selection Screen (Home)
 *
 * Landing page after authentication.
 * Displays list of user's worlds or empty state.
 *
 * AC-1: Navigation after login lands here
 * AC-2: Shows "Your Worlds" header, empty state, Create World button
 */
export default function WorldSelectionScreen() {
  // Track screen view for analytics (Task 5.1)
  useScreenTracking('world_selection');

  const { track } = useAnalytics();

  const handleCreateWorld = () => {
    track('button_tapped', { button: 'create_world', screen: 'world_selection' });
    // Navigate to Genre Selection screen (Story 2.2, AC-1)
    router.push('/create-world/genre');
  };

  return (
    <SafeAreaView className="flex-1 bg-slate-900">
      {/* Header - responsive padding for tablets */}
      <View className="flex-row items-center justify-between px-4 py-4 sm:px-6 md:px-8 lg:px-12">
        <Text className="text-2xl font-bold text-white sm:text-3xl">Your Worlds</Text>
        <Link href="/(app)/settings" asChild>
          <Pressable
            className="w-11 h-11 rounded-full bg-slate-700 items-center justify-center active:opacity-80"
            accessibilityLabel="Settings"
            accessibilityRole="button"
          >
            <Text className="text-lg">👤</Text>
          </Pressable>
        </Link>
      </View>

      {/* Content - Empty State */}
      <EmptyState />

      {/* Create World Button - centered with max-width on larger screens */}
      <View className="px-4 pb-8 sm:px-6 md:px-8 lg:px-12">
        <View className="w-full sm:max-w-md sm:mx-auto">
          <Pressable
            className="bg-indigo-600 py-4 rounded-xl items-center active:opacity-80"
            onPress={handleCreateWorld}
            accessibilityLabel="Create World"
            accessibilityRole="button"
          >
            <Text className="text-white font-semibold text-lg">+ Create World</Text>
          </Pressable>
        </View>
      </View>
    </SafeAreaView>
  );
}
