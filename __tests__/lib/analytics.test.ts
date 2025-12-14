/**
 * Analytics Module Tests
 *
 * Story 1.9: Basic Analytics Event Tracking
 * Tests for the analytics abstraction layer
 */

// Set __DEV__ to true before importing analytics module
// @ts-expect-error - __DEV__ is a React Native global
globalThis.__DEV__ = true;

import { analytics, track, identify, reset, trackError } from '@/lib/analytics';

// Mock console methods
const mockConsoleLog = jest.spyOn(console, 'log').mockImplementation();
const mockConsoleError = jest.spyOn(console, 'error').mockImplementation();

describe('Analytics Module', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    // Reset analytics state between tests
    reset();
  });

  describe('track()', () => {
    it('should log events with [Analytics] prefix in dev mode', () => {
      track('user_signed_in', { auth_provider: 'google' });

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

    it('should include timestamp in event properties', () => {
      track('screen_viewed', { screen: 'world_selection' });

      expect(mockConsoleLog).toHaveBeenCalledWith(
        '[Analytics] Track:',
        expect.objectContaining({
          properties: expect.objectContaining({
            timestamp: expect.any(String),
          }),
        })
      );
    });

    it('should track user_signed_up event with auth_provider', () => {
      track('user_signed_up', { auth_provider: 'google' });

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

    it('should track screen_viewed event with screen name', () => {
      track('screen_viewed', { screen: 'settings' });

      expect(mockConsoleLog).toHaveBeenCalledWith(
        '[Analytics] Track:',
        expect.objectContaining({
          event: 'screen_viewed',
          properties: expect.objectContaining({
            screen: 'settings',
          }),
        })
      );
    });

    it('should include user_id in properties after identify is called', () => {
      identify('user-123');
      track('user_signed_in', { auth_provider: 'google' });

      expect(mockConsoleLog).toHaveBeenLastCalledWith(
        '[Analytics] Track:',
        expect.objectContaining({
          properties: expect.objectContaining({
            user_id: 'user-123',
          }),
        })
      );
    });
  });

  describe('identify()', () => {
    it('should log identify call with user ID', () => {
      identify('user-456');

      expect(mockConsoleLog).toHaveBeenCalledWith(
        '[Analytics] Identify:',
        expect.objectContaining({
          id: 'user-456',
        })
      );
    });

    it('should include traits when provided', () => {
      identify('user-789', { email: 'test@example.com', created_at: '2025-01-01' });

      expect(mockConsoleLog).toHaveBeenCalledWith(
        '[Analytics] Identify:',
        expect.objectContaining({
          id: 'user-789',
          traits: expect.objectContaining({
            email: 'test@example.com',
            created_at: '2025-01-01',
          }),
        })
      );
    });
  });

  describe('reset()', () => {
    it('should log reset call', () => {
      reset();

      expect(mockConsoleLog).toHaveBeenCalledWith('[Analytics] Reset');
    });

    it('should clear user_id from subsequent track calls', () => {
      identify('user-to-clear');
      reset();
      track('screen_viewed', { screen: 'login' });

      expect(mockConsoleLog).toHaveBeenLastCalledWith(
        '[Analytics] Track:',
        expect.objectContaining({
          properties: expect.objectContaining({
            user_id: null,
          }),
        })
      );
    });
  });

  describe('trackError()', () => {
    it('should log error with message and context', () => {
      const error = new Error('Test error');
      trackError(error, { component: 'TestComponent' });

      expect(mockConsoleError).toHaveBeenCalledWith(
        '[Analytics] Error:',
        'Test error',
        expect.objectContaining({
          component: 'TestComponent',
        })
      );
    });
  });

  describe('analytics object export', () => {
    it('should export track function', () => {
      expect(analytics.track).toBeDefined();
      expect(typeof analytics.track).toBe('function');
    });

    it('should export identify function', () => {
      expect(analytics.identify).toBeDefined();
      expect(typeof analytics.identify).toBe('function');
    });

    it('should export reset function', () => {
      expect(analytics.reset).toBeDefined();
      expect(typeof analytics.reset).toBe('function');
    });
  });
});

describe('Type Safety', () => {
  it('should enforce correct properties for user_signed_up event', () => {
    // This test ensures TypeScript compilation catches wrong property types
    track('user_signed_up', { auth_provider: 'google' });
    expect(mockConsoleLog).toHaveBeenCalled();
  });

  it('should enforce correct properties for screen_viewed event', () => {
    track('screen_viewed', { screen: 'world_selection' });
    expect(mockConsoleLog).toHaveBeenCalled();
  });

  it('should enforce correct properties for user_signed_out event', () => {
    track('user_signed_out', {});
    expect(mockConsoleLog).toHaveBeenCalled();
  });
});
