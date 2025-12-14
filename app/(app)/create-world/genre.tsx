import { useState } from 'react';
import { View, Text, Pressable, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { useAnalytics } from '@/hooks/useAnalytics';

/**
 * Genre Data Constant
 *
 * Story 2.2: Genre Selection Screen
 * AC-2: Genre options with name, icon, description
 * AC-3: Specific narrative tone descriptions
 *
 * CRITICAL: Genre IDs must match CHECK constraint in worlds table migration (Story 2.1)
 * Values: 'fantasy', 'scifi', 'mystery'
 */
export const GENRES = [
  {
    id: 'fantasy',
    name: 'Fantasy',
    icon: '🗡️',
    description: 'Ancient powers, forgotten prophecies, and kingdoms in peril',
  },
  {
    id: 'scifi',
    name: 'Sci-Fi',
    icon: '🚀',
    description: "Distant stars, impossible technology, and humanity's edge",
  },
  {
    id: 'mystery',
    name: 'Mystery',
    icon: '🔍',
    description: 'Dark secrets, hidden motives, and dangerous truths',
  },
] as const;

export type Genre = (typeof GENRES)[number];
export type GenreId = Genre['id'];

/**
 * GenreCard Component
 *
 * Displays a single genre option with icon, name, and description.
 * Visual selection state via border highlight.
 */
interface GenreCardProps {
  genre: Genre;
  selected: boolean;
  onSelect: () => void;
}

export function GenreCard({ genre, selected, onSelect }: GenreCardProps) {
  return (
    <Pressable
      onPress={onSelect}
      accessibilityLabel={`${genre.name} genre: ${genre.description}`}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      className={`mb-4 p-5 rounded-2xl border-2 ${
        selected
          ? 'border-amber-500 bg-slate-800'
          : 'border-slate-700 bg-slate-800/50'
      }`}
    >
      <View className="flex-row items-center mb-2">
        <Text className="text-3xl mr-3">{genre.icon}</Text>
        <Text className="text-xl font-bold text-white">{genre.name}</Text>
      </View>
      <Text className="text-slate-300 text-base leading-relaxed">
        {genre.description}
      </Text>
    </Pressable>
  );
}

/**
 * Genre Selection Screen
 *
 * Story 2.2: Genre Selection Screen
 * AC-1: Navigation from World Selection (via router)
 * AC-2: Display 3 genre options with name, icon, description
 * AC-3: Genre descriptions convey narrative tone
 * AC-4: Visual selection state and Continue button activation
 * AC-5: Navigation to Character Creation with genre param
 */
export default function GenreSelectionScreen() {
  const [selectedGenre, setSelectedGenre] = useState<GenreId | null>(null);
  const { track } = useAnalytics();

  const handleBack = () => {
    track('button_tapped', { button: 'back', screen: 'genre_selection' });
    router.back();
  };

  const handleContinue = () => {
    if (selectedGenre) {
      track('genre_selected', { genre: selectedGenre });
      router.push({
        pathname: '/create-world/character',
        params: { genre: selectedGenre },
      });
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-slate-900">
      <View className="flex-1 p-6">
        {/* Header with Back Button */}
        <View className="flex-row items-center mb-6">
          <Pressable
            onPress={handleBack}
            accessibilityLabel="Go back to World Selection"
            accessibilityRole="button"
            className="w-10 h-10 rounded-full bg-slate-800 items-center justify-center mr-4 active:bg-slate-700"
          >
            <Text className="text-white text-lg">←</Text>
          </Pressable>
          <Text className="text-2xl font-bold text-white">
            Choose Your Genre
          </Text>
        </View>

        {/* Genre Cards */}
        <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
          {GENRES.map((genre) => (
            <GenreCard
              key={genre.id}
              genre={genre}
              selected={selectedGenre === genre.id}
              onSelect={() => setSelectedGenre(genre.id)}
            />
          ))}
        </ScrollView>

        {/* Continue Button */}
        <Pressable
          onPress={handleContinue}
          disabled={!selectedGenre}
          accessibilityLabel="Continue to character creation"
          accessibilityRole="button"
          accessibilityState={{ disabled: !selectedGenre }}
          className={`mt-4 p-4 rounded-xl ${
            selectedGenre
              ? 'bg-amber-600 active:bg-amber-700'
              : 'bg-slate-700 opacity-50'
          }`}
        >
          <Text className="text-white text-center font-semibold text-lg">
            Continue
          </Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}
