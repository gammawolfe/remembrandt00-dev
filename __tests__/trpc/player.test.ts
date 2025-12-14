/**
 * Player tRPC Router Tests
 *
 * Story 1.11: App-Side Player Creation
 * Tests for the player.getOrCreate tRPC procedure logic
 *
 * AC-2: Unit Tests for getOrCreate
 * - Creates new player when none exists
 * - Returns existing player when already exists
 * - Handles race condition (duplicate insert attempt)
 *
 * Note: The actual tRPC router runs in Deno (Edge Functions).
 * These tests verify the logic pattern with a mocked Supabase client.
 */

// Mock Supabase client types and behavior
interface MockPlayer {
  id: string;
  auth_id: string;
  email: string | null;
  display_name: string | null;
  created_at: string;
}

interface MockSupabaseResponse<T> {
  data: T | null;
  error: { code: string; message: string } | null;
}

/**
 * Creates a mock Supabase client for testing
 */
function createMockSupabaseClient() {
  const mockSelect = jest.fn();
  const mockInsert = jest.fn();
  const mockEq = jest.fn();
  const mockSingle = jest.fn();
  const mockSelectAfterInsert = jest.fn();

  const client = {
    from: jest.fn(() => ({
      select: mockSelect.mockReturnValue({
        eq: mockEq.mockReturnValue({
          single: mockSingle,
        }),
      }),
      insert: mockInsert.mockReturnValue({
        select: mockSelectAfterInsert.mockReturnValue({
          single: mockSingle,
        }),
      }),
    })),
    _mocks: {
      select: mockSelect,
      insert: mockInsert,
      eq: mockEq,
      single: mockSingle,
      selectAfterInsert: mockSelectAfterInsert,
    },
  };

  return client;
}

/**
 * Implementation of getOrCreate logic (mirrors Edge Function)
 * This is the logic being tested - same as supabase/functions/trpc/routers/player.ts
 */
async function getOrCreatePlayer(
  supabase: ReturnType<typeof createMockSupabaseClient>,
  userId: string,
  input: { email?: string; display_name?: string }
): Promise<MockPlayer> {
  // Check if player exists
  const { data: existing } = await supabase
    .from('players')
    .select('*')
    .eq('auth_id', userId)
    .single();

  if (existing) {
    return existing as MockPlayer;
  }

  // Create new player
  const { data: created, error } = await supabase
    .from('players')
    .insert({
      auth_id: userId,
      email: input.email,
      display_name: input.display_name,
    })
    .select()
    .single();

  if (error) {
    // Handle race condition - another request may have created the player
    if (error.code === '23505') {
      const { data: raceWinner } = await supabase
        .from('players')
        .select('*')
        .eq('auth_id', userId)
        .single();
      return raceWinner as MockPlayer;
    }
    throw error;
  }

  return created as MockPlayer;
}

describe('player.getOrCreate', () => {
  const TEST_USER_ID = 'test-user-uuid-12345';
  const TEST_EMAIL = 'test@example.com';
  const TEST_DISPLAY_NAME = 'Test User';

  describe('Task 2.1: Creates new player when none exists', () => {
    it('should create a new player when no existing player found', async () => {
      const mockClient = createMockSupabaseClient();

      // First call: check existing player - returns null
      const selectCallCount = { value: 0 };
      mockClient._mocks.single
        .mockImplementationOnce(() =>
          Promise.resolve({
            data: null,
            error: null,
          })
        )
        // Second call: after insert - returns created player
        .mockImplementationOnce(() =>
          Promise.resolve({
            data: {
              id: 'new-player-uuid',
              auth_id: TEST_USER_ID,
              email: TEST_EMAIL,
              display_name: TEST_DISPLAY_NAME,
              created_at: '2025-01-01T00:00:00Z',
            },
            error: null,
          })
        );

      const result = await getOrCreatePlayer(mockClient, TEST_USER_ID, {
        email: TEST_EMAIL,
        display_name: TEST_DISPLAY_NAME,
      });

      // Verify player was created
      expect(result).toEqual({
        id: 'new-player-uuid',
        auth_id: TEST_USER_ID,
        email: TEST_EMAIL,
        display_name: TEST_DISPLAY_NAME,
        created_at: '2025-01-01T00:00:00Z',
      });

      // Verify Supabase was called correctly
      expect(mockClient.from).toHaveBeenCalledWith('players');
    });

    it('should include auth_id, email, and display_name in insert', async () => {
      const mockClient = createMockSupabaseClient();

      // No existing player
      mockClient._mocks.single
        .mockImplementationOnce(() =>
          Promise.resolve({ data: null, error: null })
        )
        .mockImplementationOnce(() =>
          Promise.resolve({
            data: {
              id: 'new-player',
              auth_id: TEST_USER_ID,
              email: TEST_EMAIL,
              display_name: TEST_DISPLAY_NAME,
              created_at: '2025-01-01T00:00:00Z',
            },
            error: null,
          })
        );

      await getOrCreatePlayer(mockClient, TEST_USER_ID, {
        email: TEST_EMAIL,
        display_name: TEST_DISPLAY_NAME,
      });

      // Verify insert was called with correct data
      expect(mockClient._mocks.insert).toHaveBeenCalledWith({
        auth_id: TEST_USER_ID,
        email: TEST_EMAIL,
        display_name: TEST_DISPLAY_NAME,
      });
    });
  });

  describe('Task 2.2: Returns existing player when already exists', () => {
    it('should return existing player without creating new one', async () => {
      const mockClient = createMockSupabaseClient();

      const existingPlayer = {
        id: 'existing-player-uuid',
        auth_id: TEST_USER_ID,
        email: 'existing@example.com',
        display_name: 'Existing User',
        created_at: '2024-06-01T00:00:00Z',
      };

      // First call: check existing player - returns existing
      mockClient._mocks.single.mockImplementationOnce(() =>
        Promise.resolve({
          data: existingPlayer,
          error: null,
        })
      );

      const result = await getOrCreatePlayer(mockClient, TEST_USER_ID, {
        email: TEST_EMAIL,
        display_name: TEST_DISPLAY_NAME,
      });

      // Verify existing player was returned
      expect(result).toEqual(existingPlayer);

      // Verify insert was NOT called (existing player found)
      expect(mockClient._mocks.insert).not.toHaveBeenCalled();
    });

    it('should be idempotent - multiple calls return same player', async () => {
      const mockClient = createMockSupabaseClient();

      const existingPlayer = {
        id: 'idempotent-player-uuid',
        auth_id: TEST_USER_ID,
        email: TEST_EMAIL,
        display_name: TEST_DISPLAY_NAME,
        created_at: '2025-01-01T00:00:00Z',
      };

      // All calls return existing player
      mockClient._mocks.single.mockImplementation(() =>
        Promise.resolve({
          data: existingPlayer,
          error: null,
        })
      );

      // Call multiple times
      const result1 = await getOrCreatePlayer(mockClient, TEST_USER_ID, {
        email: TEST_EMAIL,
        display_name: TEST_DISPLAY_NAME,
      });
      const result2 = await getOrCreatePlayer(mockClient, TEST_USER_ID, {
        email: TEST_EMAIL,
        display_name: TEST_DISPLAY_NAME,
      });

      // Both calls should return same player
      expect(result1.id).toBe(result2.id);
      expect(result1).toEqual(existingPlayer);
      expect(result2).toEqual(existingPlayer);
    });
  });

  describe('Task 2.3: Handles race condition (duplicate insert attempt)', () => {
    it('should handle 23505 unique constraint violation by re-fetching', async () => {
      const mockClient = createMockSupabaseClient();

      const raceWinnerPlayer = {
        id: 'race-winner-uuid',
        auth_id: TEST_USER_ID,
        email: TEST_EMAIL,
        display_name: TEST_DISPLAY_NAME,
        created_at: '2025-01-01T00:00:00Z',
      };

      let callCount = 0;
      mockClient._mocks.single.mockImplementation(() => {
        callCount++;
        if (callCount === 1) {
          // First call: no existing player
          return Promise.resolve({ data: null, error: null });
        } else if (callCount === 2) {
          // Second call: insert fails with unique constraint violation
          return Promise.resolve({
            data: null,
            error: { code: '23505', message: 'duplicate key value violates unique constraint' },
          });
        } else {
          // Third call: re-fetch returns the player created by race winner
          return Promise.resolve({ data: raceWinnerPlayer, error: null });
        }
      });

      const result = await getOrCreatePlayer(mockClient, TEST_USER_ID, {
        email: TEST_EMAIL,
        display_name: TEST_DISPLAY_NAME,
      });

      // Verify race winner player was returned
      expect(result).toEqual(raceWinnerPlayer);

      // Verify the sequence: select (no result) -> insert (23505) -> select (race winner)
      expect(callCount).toBe(3);
    });

    it('should throw non-23505 errors', async () => {
      const mockClient = createMockSupabaseClient();

      // No existing player, then insert fails with different error
      mockClient._mocks.single
        .mockImplementationOnce(() =>
          Promise.resolve({ data: null, error: null })
        )
        .mockImplementationOnce(() =>
          Promise.resolve({
            data: null,
            error: { code: '42501', message: 'permission denied' },
          })
        );

      // Should throw the error, not handle it like race condition
      await expect(
        getOrCreatePlayer(mockClient, TEST_USER_ID, {
          email: TEST_EMAIL,
          display_name: TEST_DISPLAY_NAME,
        })
      ).rejects.toEqual({ code: '42501', message: 'permission denied' });
    });
  });

  describe('Edge cases', () => {
    it('should handle optional email and display_name', async () => {
      const mockClient = createMockSupabaseClient();

      // No existing player
      mockClient._mocks.single
        .mockImplementationOnce(() =>
          Promise.resolve({ data: null, error: null })
        )
        .mockImplementationOnce(() =>
          Promise.resolve({
            data: {
              id: 'player-no-optional',
              auth_id: TEST_USER_ID,
              email: null,
              display_name: null,
              created_at: '2025-01-01T00:00:00Z',
            },
            error: null,
          })
        );

      const result = await getOrCreatePlayer(mockClient, TEST_USER_ID, {});

      expect(result.email).toBeNull();
      expect(result.display_name).toBeNull();
      expect(mockClient._mocks.insert).toHaveBeenCalledWith({
        auth_id: TEST_USER_ID,
        email: undefined,
        display_name: undefined,
      });
    });
  });
});
