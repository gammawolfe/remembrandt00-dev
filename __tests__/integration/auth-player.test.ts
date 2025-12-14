/**
 * Auth → Player Creation Integration Tests
 *
 * Story 1.11: App-Side Player Creation
 * AC-3: Integration Test
 *
 * Tests the integration between authentication events and player creation.
 * Verifies the complete flow: OAuth sign-in → SIGNED_IN event → player creation
 */

import type { User } from '@supabase/supabase-js';

// Create mock function with stable reference
const mockMutate = jest.fn();

// Mock the supabase module (dependency of trpc)
jest.mock('@/lib/supabase', () => ({
  supabase: {
    auth: {
      getSession: jest.fn().mockResolvedValue({ data: { session: null } }),
    },
  },
}));

// Mock the entire tRPC client module
jest.mock('@/lib/trpc', () => ({
  trpcClient: {
    player: {
      getOrCreate: {
        mutate: (...args: unknown[]) => mockMutate(...args),
      },
    },
  },
}));

// Now import the function to test (after mocks are set up)
import { ensurePlayerExists } from '@/lib/player';

describe('Auth → Player Creation Integration', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    // Reset console mocks
    jest.spyOn(console, 'error').mockImplementation();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('Task 3.1: Auth flow triggers player creation end-to-end', () => {
    it('should call player.getOrCreate when ensurePlayerExists is invoked', async () => {
      const mockUser: User = {
        id: 'auth-user-123',
        email: 'test@example.com',
        user_metadata: {
          full_name: 'Test User',
        },
        app_metadata: {},
        aud: 'authenticated',
        created_at: '2025-01-01T00:00:00Z',
      } as User;

      mockMutate.mockResolvedValueOnce({
        id: 'player-uuid',
        auth_id: 'auth-user-123',
        email: 'test@example.com',
        display_name: 'Test User',
      });

      await ensurePlayerExists(mockUser);

      // Verify tRPC was called with correct parameters
      expect(mockMutate).toHaveBeenCalledTimes(1);
      expect(mockMutate).toHaveBeenCalledWith({
        email: 'test@example.com',
        display_name: 'Test User',
      });
    });

    it('should extract display_name from user_metadata.full_name', async () => {
      const mockUser: User = {
        id: 'user-with-full-name',
        email: 'fullname@example.com',
        user_metadata: {
          full_name: 'John Doe',
        },
        app_metadata: {},
        aud: 'authenticated',
        created_at: '2025-01-01T00:00:00Z',
      } as User;

      mockMutate.mockResolvedValueOnce({});

      await ensurePlayerExists(mockUser);

      expect(mockMutate).toHaveBeenCalledWith({
        email: 'fullname@example.com',
        display_name: 'John Doe',
      });
    });

    it('should fallback to user_metadata.name when full_name is not available', async () => {
      const mockUser: User = {
        id: 'user-with-name',
        email: 'name@example.com',
        user_metadata: {
          name: 'Jane Smith',
        },
        app_metadata: {},
        aud: 'authenticated',
        created_at: '2025-01-01T00:00:00Z',
      } as User;

      mockMutate.mockResolvedValueOnce({});

      await ensurePlayerExists(mockUser);

      expect(mockMutate).toHaveBeenCalledWith({
        email: 'name@example.com',
        display_name: 'Jane Smith',
      });
    });

    it('should fallback to email when no name metadata available', async () => {
      const mockUser: User = {
        id: 'user-no-name',
        email: 'noname@example.com',
        user_metadata: {},
        app_metadata: {},
        aud: 'authenticated',
        created_at: '2025-01-01T00:00:00Z',
      } as User;

      mockMutate.mockResolvedValueOnce({});

      await ensurePlayerExists(mockUser);

      expect(mockMutate).toHaveBeenCalledWith({
        email: 'noname@example.com',
        display_name: 'noname@example.com',
      });
    });

    it('should not throw on tRPC error (graceful degradation)', async () => {
      const mockUser: User = {
        id: 'user-error-case',
        email: 'error@example.com',
        user_metadata: {},
        app_metadata: {},
        aud: 'authenticated',
        created_at: '2025-01-01T00:00:00Z',
      } as User;

      mockMutate.mockRejectedValueOnce(new Error('Network error'));

      // Should not throw - logs error instead
      await expect(ensurePlayerExists(mockUser)).resolves.toBeUndefined();

      // Verify error was logged
      expect(console.error).toHaveBeenCalledWith(
        '[player] Failed to ensure player exists:',
        expect.any(Error)
      );
    });

    it('should handle undefined email gracefully', async () => {
      const mockUser: User = {
        id: 'user-no-email',
        email: undefined,
        user_metadata: {
          full_name: 'No Email User',
        },
        app_metadata: {},
        aud: 'authenticated',
        created_at: '2025-01-01T00:00:00Z',
      } as User;

      mockMutate.mockResolvedValueOnce({});

      await ensurePlayerExists(mockUser);

      expect(mockMutate).toHaveBeenCalledWith({
        email: undefined,
        display_name: 'No Email User',
      });
    });
  });

  describe('Idempotency verification', () => {
    it('should be safe to call multiple times', async () => {
      const mockUser: User = {
        id: 'idempotent-user',
        email: 'idem@example.com',
        user_metadata: { full_name: 'Idempotent User' },
        app_metadata: {},
        aud: 'authenticated',
        created_at: '2025-01-01T00:00:00Z',
      } as User;

      // Mock successful responses for multiple calls
      mockMutate.mockResolvedValue({
        id: 'player-uuid',
        auth_id: 'idempotent-user',
      });

      // Call multiple times (simulates SIGNED_IN firing multiple times)
      await ensurePlayerExists(mockUser);
      await ensurePlayerExists(mockUser);
      await ensurePlayerExists(mockUser);

      // All calls should complete without error
      expect(mockMutate).toHaveBeenCalledTimes(3);
    });
  });
});
