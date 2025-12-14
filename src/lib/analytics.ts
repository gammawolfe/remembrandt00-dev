/**
 * Analytics Abstraction Layer
 *
 * Story 1.9: Basic Analytics Event Tracking
 *
 * AC-1: analytics.track('event_name', { properties }) logs to console in dev
 * AC-5: Single module for all analytics - switching providers requires only this file
 *
 * Design:
 * - Type-safe event names and properties
 * - Console logging in development mode
 * - Provider-agnostic interface ready for Mixpanel/Amplitude
 *
 * =============================================================================
 * PROVIDER SWITCH INSTRUCTIONS (AC-5)
 * =============================================================================
 *
 * To integrate a production analytics provider (Mixpanel, Amplitude, etc.):
 *
 * 1. Install the SDK:
 *    npm install mixpanel-react-native
 *    # or: npm install @amplitude/analytics-react-native
 *
 * 2. Set environment variables in .env.local:
 *    EXPO_PUBLIC_ANALYTICS_ENABLED=true
 *    EXPO_PUBLIC_MIXPANEL_TOKEN=your-token-here
 *
 * 3. Initialize provider in this file (after imports):
 *    import { Mixpanel } from 'mixpanel-react-native';
 *    const mixpanel = new Mixpanel(process.env.EXPO_PUBLIC_MIXPANEL_TOKEN!);
 *    mixpanel.init();
 *
 * 4. Update identify(), track(), and reset() functions:
 *    Replace the TODO comments with actual provider calls.
 *
 * Example Mixpanel integration:
 * ```typescript
 * export function identify(id: string, traits?: Record<string, unknown>): void {
 *   userId = id;
 *   if (isDev()) {
 *     console.log('[Analytics] Identify:', { id, traits });
 *     return;
 *   }
 *   mixpanel.identify(id);
 *   if (traits) mixpanel.getPeople().set(traits);
 * }
 *
 * export const track: TrackEvent = (event, properties) => {
 *   const payload = { ...properties, user_id: userId };
 *   if (isDev()) {
 *     console.log('[Analytics] Track:', { event, properties: payload });
 *     return;
 *   }
 *   mixpanel.track(event, payload);
 * };
 * ```
 *
 * References:
 * - Mixpanel React Native: https://developer.mixpanel.com/docs/react-native
 * - Amplitude React Native: https://www.docs.developers.amplitude.com/data/sdks/react-native/
 */

// ============================================================================
// Event Type Definitions (AC-5: Type Safety)
// ============================================================================

/**
 * Known analytics event names with type-safe properties
 */
export type AnalyticsEventName =
  | 'user_signed_up'
  | 'user_signed_in'
  | 'user_signed_out'
  | 'screen_viewed'
  | 'button_tapped'
  | 'genre_selected'
  | 'world_created'
  | 'world_creation_error'
  | 'session_started'
  | 'session_ended'
  | 'choice_made';

/**
 * Type-safe event properties mapped to each event name
 */
export interface AnalyticsEventProperties {
  user_signed_up: { auth_provider: string };
  user_signed_in: { auth_provider?: string };
  user_signed_out: Record<string, never>;
  screen_viewed: { screen: string };
  button_tapped: { button: string; screen: string };
  genre_selected: { genre: string };
  world_created: { genre: string | undefined; worldId: string };
  world_creation_error: { genre: string | undefined; error: string };
  session_started: { world_id: string; session_number: number };
  session_ended: { world_id: string; session_number: number; duration_ms: number };
  choice_made: { choice_id: string; choice_tier: string };
}

/**
 * Type-safe track function signature
 */
type TrackEvent = <T extends AnalyticsEventName>(
  event: T,
  properties: AnalyticsEventProperties[T]
) => void;

// ============================================================================
// Environment Configuration (AC-1: Dev vs Prod behavior)
// ============================================================================

/**
 * Check if running in development mode
 * Uses React Native's __DEV__ global or falls back to NODE_ENV
 * Must be a function to check at call time (for testing)
 */
function isDev(): boolean {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return typeof (globalThis as any).__DEV__ !== 'undefined'
    ? (globalThis as any).__DEV__
    : process.env.NODE_ENV !== 'production';
}

/**
 * Check if analytics is enabled
 * Returns true in dev mode (for console logging) or when explicitly enabled
 */
function isEnabled(): boolean {
  return isDev() || process.env.EXPO_PUBLIC_ANALYTICS_ENABLED === 'true';
}

// ============================================================================
// Internal State
// ============================================================================

/**
 * Current identified user ID
 * Set via identify(), cleared via reset()
 */
let userId: string | null = null;

// ============================================================================
// Core Analytics Functions
// ============================================================================

/**
 * Identify the current user for analytics
 *
 * Should be called after successful authentication.
 * Associates all subsequent events with this user ID.
 *
 * @param id - User's unique identifier (e.g., Supabase user.id)
 * @param traits - Optional user traits (email, created_at, etc.)
 */
export function identify(id: string, traits?: Record<string, unknown>): void {
  userId = id;

  if (isDev()) {
    console.log('[Analytics] Identify:', { id, traits });
    return;
  }

  if (!isEnabled()) return;

  // TODO: Add production provider integration
  // Example: mixpanel.identify(id);
  // Example: mixpanel.people.set(traits);
}

/**
 * Track an analytics event (AC-1)
 *
 * Type-safe tracking function that enforces correct properties for each event.
 * In development, logs to console with [Analytics] prefix.
 *
 * @param event - Event name (type-safe)
 * @param properties - Event properties (type-safe based on event name)
 *
 * @example
 * track('user_signed_up', { auth_provider: 'google' });
 * track('screen_viewed', { screen: 'world_selection' });
 */
export const track: TrackEvent = (event, properties) => {
  const payload = {
    event,
    properties: {
      ...properties,
      user_id: userId,
      timestamp: new Date().toISOString(),
    },
  };

  if (isDev()) {
    console.log('[Analytics] Track:', payload);
    return;
  }

  if (!isEnabled()) return;

  // TODO: Add production provider integration
  // Example: mixpanel.track(event, payload.properties);
};

/**
 * Reset analytics state (call on sign out)
 *
 * Clears the identified user and resets analytics state.
 * Should be called when user signs out.
 */
export function reset(): void {
  userId = null;

  if (isDev()) {
    console.log('[Analytics] Reset');
    return;
  }

  // TODO: Add production provider integration
  // Example: mixpanel.reset();
}

/**
 * Track an error for analytics/monitoring
 *
 * Used by error boundaries and catch blocks to log errors.
 * In development, logs to console.error with [Analytics] prefix.
 *
 * @param error - The error object
 * @param context - Additional context (component name, user action, etc.)
 */
export function trackError(error: Error, context?: Record<string, unknown>): void {
  if (isDev()) {
    console.error('[Analytics] Error:', error.message, context);
    return;
  }

  if (!isEnabled()) return;

  // TODO: Add production error tracking (Sentry, etc.)
  // Example: sentry.captureException(error, { extra: context });
}

// ============================================================================
// Convenience Export (AC-5: Single module interface)
// ============================================================================

/**
 * Analytics object export for convenient usage
 *
 * @example
 * import { analytics } from '@/lib/analytics';
 * analytics.track('user_signed_in', { auth_provider: 'google' });
 * analytics.identify('user-123');
 */
export const analytics = {
  identify,
  track,
  reset,
};

export default analytics;
