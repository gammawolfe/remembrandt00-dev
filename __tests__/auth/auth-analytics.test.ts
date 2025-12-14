/**
 * Auth Flow Analytics Tests
 *
 * Story 1.9: Basic Analytics Event Tracking
 * Tests for analytics integration in authentication flow
 *
 * AC-2: Track user_signed_up on first login with auth_provider
 * AC-3: Track user_signed_in on returning user login
 */

// Set __DEV__ to true before importing analytics module
// @ts-expect-error - __DEV__ is a React Native global
globalThis.__DEV__ = true;

import { track, identify, reset } from '@/lib/analytics';

// Mock console methods
const mockConsoleLog = jest.spyOn(console, 'log').mockImplementation();

describe('Auth Flow Analytics Integration', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    reset();
  });

  describe('handleAuthSuccess (simulated)', () => {
    /**
     * Simulates the auth success handler that should be called
     * when a user successfully authenticates
     */
    function handleAuthSuccess(
      user: { id: string; email: string; created_at: string },
      isNewUser: boolean
    ) {
      // Identify user
      identify(user.id, {
        email: user.email,
        created_at: user.created_at,
      });

      // Track appropriate event based on whether user is new
      if (isNewUser) {
        track('user_signed_up', { auth_provider: 'google' });
      } else {
        track('user_signed_in', { auth_provider: 'google' });
      }
    }

    it('should identify user with ID and traits on auth success', () => {
      const user = {
        id: 'user-123',
        email: 'test@example.com',
        created_at: '2025-01-01T00:00:00Z',
      };

      handleAuthSuccess(user, false);

      expect(mockConsoleLog).toHaveBeenCalledWith(
        '[Analytics] Identify:',
        expect.objectContaining({
          id: 'user-123',
          traits: expect.objectContaining({
            email: 'test@example.com',
            created_at: '2025-01-01T00:00:00Z',
          }),
        })
      );
    });

    it('should track user_signed_up for new users (AC-2)', () => {
      const user = {
        id: 'new-user-456',
        email: 'new@example.com',
        created_at: '2025-01-15T00:00:00Z',
      };

      handleAuthSuccess(user, true);

      expect(mockConsoleLog).toHaveBeenCalledWith(
        '[Analytics] Track:',
        expect.objectContaining({
          event: 'user_signed_up',
          properties: expect.objectContaining({
            auth_provider: 'google',
          }),
        })
      );
    });

    it('should track user_signed_in for returning users (AC-3)', () => {
      const user = {
        id: 'returning-user-789',
        email: 'returning@example.com',
        created_at: '2024-06-01T00:00:00Z',
      };

      handleAuthSuccess(user, false);

      expect(mockConsoleLog).toHaveBeenCalledWith(
        '[Analytics] Track:',
        expect.objectContaining({
          event: 'user_signed_in',
          properties: expect.objectContaining({
            auth_provider: 'google',
          }),
        })
      );
    });

    it('should NOT track user_signed_up for returning users', () => {
      const user = {
        id: 'user-returning',
        email: 'old@example.com',
        created_at: '2024-01-01T00:00:00Z',
      };

      handleAuthSuccess(user, false);

      // Check that user_signed_up was NOT called
      const trackCalls = mockConsoleLog.mock.calls.filter(
        (call) =>
          call[0] === '[Analytics] Track:' &&
          call[1]?.event === 'user_signed_up'
      );
      expect(trackCalls).toHaveLength(0);
    });

    it('should include user_id in track events after identify', () => {
      const user = {
        id: 'user-with-id',
        email: 'withid@example.com',
        created_at: '2025-01-01T00:00:00Z',
      };

      handleAuthSuccess(user, true);

      // Find the track call
      const trackCall = mockConsoleLog.mock.calls.find(
        (call) => call[0] === '[Analytics] Track:'
      );

      expect(trackCall?.[1]?.properties?.user_id).toBe('user-with-id');
    });
  });

  describe('Sign Out Analytics', () => {
    it('should call reset on sign out', () => {
      // Simulate sign in first
      identify('user-to-sign-out');

      // Clear mocks to isolate reset call
      mockConsoleLog.mockClear();

      // Sign out
      reset();

      expect(mockConsoleLog).toHaveBeenCalledWith('[Analytics] Reset');
    });

    it('should clear user_id after reset', () => {
      identify('user-before-reset');
      reset();

      // Track an event after reset
      track('screen_viewed', { screen: 'login' });

      // The user_id should be null
      const trackCall = mockConsoleLog.mock.calls.find(
        (call) => call[0] === '[Analytics] Track:'
      );
      expect(trackCall?.[1]?.properties?.user_id).toBeNull();
    });
  });
});
