/**
 * Character Creation Screen Tests
 *
 * Story 2.3: Character Creation Screen
 * AC-1: Navigation with Genre - genre param available
 * AC-2: Character Name Input - 2-30 character limit with counter
 * AC-3: Origin Input - 200 character limit with helpful prompt
 * AC-4: Create World Button Activation - valid input enables button
 * AC-5: World Creation Flow - tRPC call and navigation
 *
 * Tests for the Character Creation screen component.
 */

import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

// Mock expo-router - define mock inline since jest.mock is hoisted
jest.mock('expo-router', () => {
  const mockRouter = {
    back: jest.fn(),
    replace: jest.fn(),
    push: jest.fn(),
    canGoBack: jest.fn(() => false),
  };
  return {
    router: mockRouter,
    useRouter: () => mockRouter,
    useLocalSearchParams: jest.fn(() => ({ genre: 'fantasy' })),
    useSegments: () => [],
    usePathname: () => '/create-world/character',
    Link: ({ children }: { children: React.ReactNode }) => children,
    Redirect: () => null,
    Stack: { Screen: () => null },
    Tabs: { Screen: () => null },
  };
});

// Import the mocked router for test assertions
import { router as mockRouter, useLocalSearchParams } from 'expo-router';

// Mock useAnalytics hook
const mockTrack = jest.fn();
jest.mock('@/hooks/useAnalytics', () => ({
  useAnalytics: () => ({
    track: mockTrack,
  }),
  useScreenTracking: jest.fn(),
}));

// Mock trpcClient
const mockMutate = jest.fn();
jest.mock('@/lib/trpc', () => ({
  trpcClient: {
    world: {
      create: {
        mutate: (...args: unknown[]) => mockMutate(...args),
      },
    },
  },
}));

import CharacterCreationScreen from '../../../app/(app)/create-world/character';

// Test wrapper with QueryClient
function TestWrapper({ children }: { children: React.ReactNode }) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}

describe('CharacterCreationScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (useLocalSearchParams as jest.Mock).mockReturnValue({ genre: 'fantasy' });
    mockMutate.mockResolvedValue({ worldId: 'test-world-id' });
  });

  describe('AC-1: Navigation with Genre', () => {
    it('renders the screen header "Create Your Character"', () => {
      render(
        <TestWrapper>
          <CharacterCreationScreen />
        </TestWrapper>
      );
      expect(screen.getByText('Create Your Character')).toBeTruthy();
    });

    it('displays the selected genre from navigation params', () => {
      render(
        <TestWrapper>
          <CharacterCreationScreen />
        </TestWrapper>
      );
      expect(screen.getByText(/Genre: Fantasy/)).toBeTruthy();
    });

    it('capitalizes the genre name correctly', () => {
      (useLocalSearchParams as jest.Mock).mockReturnValue({ genre: 'scifi' });
      render(
        <TestWrapper>
          <CharacterCreationScreen />
        </TestWrapper>
      );
      expect(screen.getByText(/Genre: Scifi/)).toBeTruthy();
    });
  });

  describe('AC-2: Character Name Input', () => {
    it('renders the character name input field', () => {
      render(
        <TestWrapper>
          <CharacterCreationScreen />
        </TestWrapper>
      );
      expect(screen.getByPlaceholderText('Enter your name...')).toBeTruthy();
    });

    it('renders the "Character Name" label', () => {
      render(
        <TestWrapper>
          <CharacterCreationScreen />
        </TestWrapper>
      );
      expect(screen.getByText('Character Name')).toBeTruthy();
    });

    it('shows character count indicator', () => {
      render(
        <TestWrapper>
          <CharacterCreationScreen />
        </TestWrapper>
      );
      expect(screen.getByText('0/30')).toBeTruthy();
    });

    it('updates character count when typing', () => {
      render(
        <TestWrapper>
          <CharacterCreationScreen />
        </TestWrapper>
      );
      const input = screen.getByPlaceholderText('Enter your name...');
      fireEvent.changeText(input, 'Aragorn');
      expect(screen.getByText('7/30')).toBeTruthy();
    });

    it('limits input to 30 characters', () => {
      render(
        <TestWrapper>
          <CharacterCreationScreen />
        </TestWrapper>
      );
      const input = screen.getByPlaceholderText('Enter your name...');
      expect(input.props.maxLength).toBe(30);
    });
  });

  describe('AC-3: Origin Input', () => {
    it('renders the origin input field', () => {
      render(
        <TestWrapper>
          <CharacterCreationScreen />
        </TestWrapper>
      );
      expect(screen.getByPlaceholderText('A brief backstory...')).toBeTruthy();
    });

    it('renders the "Your Origin" label', () => {
      render(
        <TestWrapper>
          <CharacterCreationScreen />
        </TestWrapper>
      );
      expect(screen.getByText('Your Origin')).toBeTruthy();
    });

    it('shows the helpful prompt text', () => {
      render(
        <TestWrapper>
          <CharacterCreationScreen />
        </TestWrapper>
      );
      expect(screen.getByText('Where do you come from? What drives you?')).toBeTruthy();
    });

    it('shows character count indicator for origin', () => {
      render(
        <TestWrapper>
          <CharacterCreationScreen />
        </TestWrapper>
      );
      expect(screen.getByText('0/200')).toBeTruthy();
    });

    it('limits origin input to 200 characters', () => {
      render(
        <TestWrapper>
          <CharacterCreationScreen />
        </TestWrapper>
      );
      const input = screen.getByPlaceholderText('A brief backstory...');
      expect(input.props.maxLength).toBe(200);
    });
  });

  describe('AC-4: Create World Button Activation', () => {
    it('renders the "Create World" button', () => {
      render(
        <TestWrapper>
          <CharacterCreationScreen />
        </TestWrapper>
      );
      expect(screen.getByText('Create World')).toBeTruthy();
    });

    it('button is disabled when form is empty', () => {
      render(
        <TestWrapper>
          <CharacterCreationScreen />
        </TestWrapper>
      );
      const button = screen.getByText('Create World').parent;
      expect(button?.props.accessibilityState?.disabled).toBe(true);
    });

    it('button is disabled when name is too short (< 2 chars)', () => {
      render(
        <TestWrapper>
          <CharacterCreationScreen />
        </TestWrapper>
      );
      const nameInput = screen.getByPlaceholderText('Enter your name...');
      const originInput = screen.getByPlaceholderText('A brief backstory...');

      fireEvent.changeText(nameInput, 'A'); // Only 1 char
      fireEvent.changeText(originInput, 'A long enough origin story for validation');

      const button = screen.getByText('Create World').parent;
      expect(button?.props.accessibilityState?.disabled).toBe(true);
    });

    it('button is disabled when origin is too short (< 10 chars)', () => {
      render(
        <TestWrapper>
          <CharacterCreationScreen />
        </TestWrapper>
      );
      const nameInput = screen.getByPlaceholderText('Enter your name...');
      const originInput = screen.getByPlaceholderText('A brief backstory...');

      fireEvent.changeText(nameInput, 'Aragorn');
      fireEvent.changeText(originInput, 'Short'); // Only 5 chars

      const button = screen.getByText('Create World').parent;
      expect(button?.props.accessibilityState?.disabled).toBe(true);
    });

    it('button is enabled when both fields are valid', () => {
      render(
        <TestWrapper>
          <CharacterCreationScreen />
        </TestWrapper>
      );
      const nameInput = screen.getByPlaceholderText('Enter your name...');
      const originInput = screen.getByPlaceholderText('A brief backstory...');

      fireEvent.changeText(nameInput, 'Aragorn');
      fireEvent.changeText(originInput, 'A ranger from the North, heir to the throne of Gondor');

      const button = screen.getByText('Create World').parent;
      expect(button?.props.accessibilityState?.disabled).toBe(false);
    });

    it('shows minimum character warning for name', () => {
      render(
        <TestWrapper>
          <CharacterCreationScreen />
        </TestWrapper>
      );
      const nameInput = screen.getByPlaceholderText('Enter your name...');
      fireEvent.changeText(nameInput, 'A'); // Only 1 char

      expect(screen.getByText(/\(min 2\)/)).toBeTruthy();
    });

    it('shows minimum character warning for origin', () => {
      render(
        <TestWrapper>
          <CharacterCreationScreen />
        </TestWrapper>
      );
      const originInput = screen.getByPlaceholderText('A brief backstory...');
      fireEvent.changeText(originInput, 'Short'); // Only 5 chars

      expect(screen.getByText(/\(min 10\)/)).toBeTruthy();
    });
  });

  describe('AC-5: World Creation Flow', () => {
    it('calls tRPC mutation when Create World is pressed with valid input', async () => {
      render(
        <TestWrapper>
          <CharacterCreationScreen />
        </TestWrapper>
      );
      const nameInput = screen.getByPlaceholderText('Enter your name...');
      const originInput = screen.getByPlaceholderText('A brief backstory...');

      fireEvent.changeText(nameInput, 'Aragorn');
      fireEvent.changeText(originInput, 'A ranger from the North, heir to the throne of Gondor');

      const button = screen.getByText('Create World');
      fireEvent.press(button);

      await waitFor(() => {
        expect(mockMutate).toHaveBeenCalledWith({
          name: "Aragorn's World",
          genre: 'fantasy',
          characterName: 'Aragorn',
          origin: 'A ranger from the North, heir to the throne of Gondor',
        });
      });
    });

    it('tracks button tap when Create World is pressed', async () => {
      render(
        <TestWrapper>
          <CharacterCreationScreen />
        </TestWrapper>
      );
      const nameInput = screen.getByPlaceholderText('Enter your name...');
      const originInput = screen.getByPlaceholderText('A brief backstory...');

      fireEvent.changeText(nameInput, 'Aragorn');
      fireEvent.changeText(originInput, 'A ranger from the North, heir to the throne of Gondor');

      const button = screen.getByText('Create World');
      fireEvent.press(button);

      expect(mockTrack).toHaveBeenCalledWith('button_tapped', {
        button: 'create_world',
        screen: 'character_creation',
      });
    });

    it('navigates to portrait screen on successful creation', async () => {
      render(
        <TestWrapper>
          <CharacterCreationScreen />
        </TestWrapper>
      );
      const nameInput = screen.getByPlaceholderText('Enter your name...');
      const originInput = screen.getByPlaceholderText('A brief backstory...');

      fireEvent.changeText(nameInput, 'Aragorn');
      fireEvent.changeText(originInput, 'A ranger from the North, heir to the throne of Gondor');

      const button = screen.getByText('Create World');
      fireEvent.press(button);

      await waitFor(() => {
        expect(mockRouter.replace).toHaveBeenCalledWith({
          pathname: '/create-world/portrait',
          params: { worldId: 'test-world-id' },
        });
      });
    });

    it('tracks world_created event on success', async () => {
      render(
        <TestWrapper>
          <CharacterCreationScreen />
        </TestWrapper>
      );
      const nameInput = screen.getByPlaceholderText('Enter your name...');
      const originInput = screen.getByPlaceholderText('A brief backstory...');

      fireEvent.changeText(nameInput, 'Aragorn');
      fireEvent.changeText(originInput, 'A ranger from the North, heir to the throne of Gondor');

      const button = screen.getByText('Create World');
      fireEvent.press(button);

      await waitFor(() => {
        expect(mockTrack).toHaveBeenCalledWith('world_created', {
          genre: 'fantasy',
          worldId: 'test-world-id',
        });
      });
    });

    it('shows loading state during API call', async () => {
      // Make mutation take longer
      mockMutate.mockImplementation(
        () => new Promise((resolve) => setTimeout(() => resolve({ worldId: 'test-id' }), 100))
      );

      render(
        <TestWrapper>
          <CharacterCreationScreen />
        </TestWrapper>
      );
      const nameInput = screen.getByPlaceholderText('Enter your name...');
      const originInput = screen.getByPlaceholderText('A brief backstory...');

      fireEvent.changeText(nameInput, 'Aragorn');
      fireEvent.changeText(originInput, 'A ranger from the North, heir to the throne of Gondor');

      const button = screen.getByText('Create World');
      fireEvent.press(button);

      await waitFor(() => {
        expect(screen.getByText('Creating...')).toBeTruthy();
      });
    });

    it('shows error message on API failure', async () => {
      mockMutate.mockRejectedValue(new Error('Network error'));

      render(
        <TestWrapper>
          <CharacterCreationScreen />
        </TestWrapper>
      );
      const nameInput = screen.getByPlaceholderText('Enter your name...');
      const originInput = screen.getByPlaceholderText('A brief backstory...');

      fireEvent.changeText(nameInput, 'Aragorn');
      fireEvent.changeText(originInput, 'A ranger from the North, heir to the throne of Gondor');

      const button = screen.getByText('Create World');
      fireEvent.press(button);

      await waitFor(() => {
        expect(screen.getByText('Network error')).toBeTruthy();
      });
    });

    it('shows retry button on error', async () => {
      mockMutate.mockRejectedValue(new Error('Network error'));

      render(
        <TestWrapper>
          <CharacterCreationScreen />
        </TestWrapper>
      );
      const nameInput = screen.getByPlaceholderText('Enter your name...');
      const originInput = screen.getByPlaceholderText('A brief backstory...');

      fireEvent.changeText(nameInput, 'Aragorn');
      fireEvent.changeText(originInput, 'A ranger from the North, heir to the throne of Gondor');

      const button = screen.getByText('Create World');
      fireEvent.press(button);

      await waitFor(() => {
        expect(screen.getByText('Retry')).toBeTruthy();
      });
    });
  });

  describe('Navigation', () => {
    it('back button navigates to previous screen', () => {
      render(
        <TestWrapper>
          <CharacterCreationScreen />
        </TestWrapper>
      );
      const backButton = screen.getByText('←');
      fireEvent.press(backButton);

      expect(mockRouter.back).toHaveBeenCalled();
    });

    it('tracks back button tap', () => {
      render(
        <TestWrapper>
          <CharacterCreationScreen />
        </TestWrapper>
      );
      const backButton = screen.getByText('←');
      fireEvent.press(backButton);

      expect(mockTrack).toHaveBeenCalledWith('button_tapped', {
        button: 'back',
        screen: 'character_creation',
      });
    });
  });

  describe('Accessibility', () => {
    it('name input has accessibility label', () => {
      render(
        <TestWrapper>
          <CharacterCreationScreen />
        </TestWrapper>
      );
      const input = screen.getByPlaceholderText('Enter your name...');
      expect(input.props.accessibilityLabel).toBe('Character name input');
    });

    it('origin input has accessibility label', () => {
      render(
        <TestWrapper>
          <CharacterCreationScreen />
        </TestWrapper>
      );
      const input = screen.getByPlaceholderText('A brief backstory...');
      expect(input.props.accessibilityLabel).toBe('Character origin input');
    });

    it('back button has accessibility label', () => {
      render(
        <TestWrapper>
          <CharacterCreationScreen />
        </TestWrapper>
      );
      const backButton = screen.getByText('←').parent;
      expect(backButton?.props.accessibilityLabel).toBe('Go back to Genre Selection');
    });

    it('create button has accessibility role', () => {
      render(
        <TestWrapper>
          <CharacterCreationScreen />
        </TestWrapper>
      );
      const button = screen.getByText('Create World').parent;
      expect(button?.props.accessibilityRole).toBe('button');
    });
  });
});
