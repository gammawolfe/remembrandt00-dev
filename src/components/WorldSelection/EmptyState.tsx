import { View, Text } from 'react-native';

/**
 * Empty State Component for World Selection
 *
 * Displayed when user has no worlds yet.
 * Encourages world creation with friendly message.
 *
 * AC-2: Shows empty state message with icon
 * AC-4: Responsive design for different screen sizes
 */
export function EmptyState() {
  return (
    <View className="flex-1 items-center justify-center px-8 sm:px-12 md:px-16">
      <Text className="text-6xl mb-4 sm:text-7xl md:text-8xl">🌍</Text>
      <Text className="text-xl font-semibold text-white text-center mb-2 sm:text-2xl">
        No worlds yet
      </Text>
      <Text className="text-slate-400 text-center sm:text-lg md:max-w-md">
        Create your first world and begin your adventure!
      </Text>
    </View>
  );
}
