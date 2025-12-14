import { Stack } from 'expo-router';

/**
 * Create World Layout
 *
 * Story 2.2: Genre Selection Screen
 * Story 2.3: Character Creation Screen
 *
 * Nested layout for world creation flow.
 * Inherits dark theme from parent (app) layout.
 * Back button provided automatically by Stack.
 */
export default function CreateWorldLayout() {
  return (
    <Stack
      screenOptions={{
        headerStyle: {
          backgroundColor: '#0f172a', // slate-900
        },
        headerTintColor: '#fff',
        headerTitleStyle: {
          fontWeight: 'bold',
        },
      }}
    >
      <Stack.Screen
        name="genre"
        options={{
          title: 'Choose Genre',
          headerShown: false, // Genre screen has its own header
        }}
      />
      <Stack.Screen
        name="character"
        options={{
          title: 'Create Character',
          headerShown: false, // Character screen will have its own header
        }}
      />
    </Stack>
  );
}
