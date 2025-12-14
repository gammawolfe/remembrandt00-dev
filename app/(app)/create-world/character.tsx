import { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { useMutation } from '@tanstack/react-query';
import { trpcClient } from '@/lib/trpc';
import { useAnalytics } from '@/hooks/useAnalytics';

/**
 * Character Creation Screen
 *
 * Story 2.3: Character Creation Screen
 * AC-1: Navigation with genre from Genre Selection
 * AC-2: Character name input with 2-30 character limit
 * AC-3: Origin input with 200 character limit
 * AC-4: Create World button activation on valid input
 * AC-5: World creation via tRPC and navigation to Portrait screen
 */
export default function CharacterCreationScreen() {
  const { genre } = useLocalSearchParams<{ genre: string }>();
  const { track } = useAnalytics();

  // Form state (Task 1.3, 1.4 - Subtask 2.1)
  const [name, setName] = useState('');
  const [origin, setOrigin] = useState('');

  // Validation (Task 2 - AC-4)
  const isNameValid = name.length >= 2 && name.length <= 30;
  const isOriginValid = origin.length >= 10 && origin.length <= 200;
  const isFormValid = isNameValid && isOriginValid && !!genre;

  // World creation mutation (Task 3 - AC-5)
  // Note: trpcClient uses AnyRouter type, so we cast the response
  const createWorldMutation = useMutation({
    mutationFn: async (): Promise<{ worldId: string }> => {
      // Cast needed: trpcClient uses AnyRouter, lacks typed route access
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      return (trpcClient as any).world.create.mutate({
        name: `${name}'s World`,
        genre: genre as 'fantasy' | 'scifi' | 'mystery',
        characterName: name,
        origin,
      });
    },
    onSuccess: (data) => {
      track('world_created', { genre, worldId: data.worldId });
      router.replace({
        pathname: '/create-world/portrait',
        params: { worldId: data.worldId },
      });
    },
    onError: (error: Error) => {
      track('world_creation_error', { genre, error: error.message });
    },
  });

  const handleBack = () => {
    track('button_tapped', { button: 'back', screen: 'character_creation' });
    router.back();
  };

  const handleCreateWorld = () => {
    if (!isFormValid) return;
    track('button_tapped', { button: 'create_world', screen: 'character_creation' });
    createWorldMutation.mutate();
  };

  const isLoading = createWorldMutation.isPending;

  return (
    <SafeAreaView className="flex-1 bg-slate-900">
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        className="flex-1"
      >
        <ScrollView
          className="flex-1"
          contentContainerClassName="p-6"
          keyboardShouldPersistTaps="handled"
        >
          {/* Header with Back Button (Task 5.1, 5.3) */}
          <View className="flex-row items-center mb-2">
            <Pressable
              onPress={handleBack}
              disabled={isLoading}
              accessibilityLabel="Go back to Genre Selection"
              accessibilityRole="button"
              className="w-10 h-10 rounded-full bg-slate-800 items-center justify-center mr-4 active:bg-slate-700"
            >
              <Text className="text-white text-lg">←</Text>
            </Pressable>
            <Text className="text-2xl font-bold text-white">
              Create Your Character
            </Text>
          </View>

          {/* Genre Display (Task 5.1 - AC-1) */}
          <Text className="text-slate-400 mb-6 ml-14">
            Genre: {genre ? genre.charAt(0).toUpperCase() + genre.slice(1) : 'Unknown'}
          </Text>

          {/* Character Name Input (Task 1.3 - AC-2) */}
          <View className="mb-6">
            <Text className="text-white font-medium mb-2">Character Name</Text>
            <TextInput
              value={name}
              onChangeText={setName}
              maxLength={30}
              placeholder="Enter your name..."
              placeholderTextColor="#64748b"
              autoCapitalize="words"
              autoCorrect={false}
              editable={!isLoading}
              accessibilityLabel="Character name input"
              accessibilityHint="Enter 2 to 30 characters"
              className="bg-slate-800 text-white p-4 rounded-xl border border-slate-700"
            />
            {/* Character count indicator (Task 2.4) */}
            <Text
              className={`text-sm mt-1 text-right ${
                name.length > 0 && name.length < 2 ? 'text-red-400' : 'text-slate-500'
              }`}
            >
              {name.length}/30 {name.length > 0 && name.length < 2 && '(min 2)'}
            </Text>
          </View>

          {/* Origin Input (Task 1.4, 1.5 - AC-3) */}
          <View className="mb-6">
            <Text className="text-white font-medium mb-2">Your Origin</Text>
            {/* Helpful prompt (Task 1.5) */}
            <Text className="text-slate-400 text-sm mb-2">
              Where do you come from? What drives you?
            </Text>
            <TextInput
              value={origin}
              onChangeText={setOrigin}
              maxLength={200}
              multiline
              numberOfLines={4}
              placeholder="A brief backstory..."
              placeholderTextColor="#64748b"
              editable={!isLoading}
              textAlignVertical="top"
              accessibilityLabel="Character origin input"
              accessibilityHint="Enter 10 to 200 characters describing your backstory"
              className="bg-slate-800 text-white p-4 rounded-xl border border-slate-700 min-h-[120px]"
            />
            {/* Character count indicator (Task 2.4) */}
            <Text
              className={`text-sm mt-1 text-right ${
                origin.length > 0 && origin.length < 10 ? 'text-red-400' : 'text-slate-500'
              }`}
            >
              {origin.length}/200 {origin.length > 0 && origin.length < 10 && '(min 10)'}
            </Text>
          </View>

          {/* Create World Button (Task 2.3 - AC-4, AC-5) */}
          <Pressable
            onPress={handleCreateWorld}
            disabled={!isFormValid || isLoading}
            accessibilityLabel={isLoading ? 'Creating world' : 'Create World'}
            accessibilityRole="button"
            accessibilityState={{ disabled: !isFormValid || isLoading }}
            className={`p-4 rounded-xl ${
              isFormValid && !isLoading
                ? 'bg-amber-600 active:bg-amber-700'
                : 'bg-slate-700 opacity-50'
            }`}
          >
            <Text className="text-white text-center font-semibold text-lg">
              {isLoading ? 'Creating...' : 'Create World'}
            </Text>
          </Pressable>

          {/* Error Display (Task 3.5) */}
          {createWorldMutation.error && (
            <View className="mt-4 p-3 bg-red-900/30 rounded-xl border border-red-700">
              <Text className="text-red-400 text-center">
                {createWorldMutation.error.message || 'Failed to create world. Please try again.'}
              </Text>
              <Pressable
                onPress={handleCreateWorld}
                className="mt-2 p-2 rounded-lg bg-red-800/50 active:bg-red-700/50"
              >
                <Text className="text-red-300 text-center text-sm">Retry</Text>
              </Pressable>
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
