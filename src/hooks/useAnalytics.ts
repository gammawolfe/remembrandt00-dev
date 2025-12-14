import { useCallback, useEffect, useRef } from 'react';
import {
  analytics,
  track as analyticsTrack,
  AnalyticsEventName,
  AnalyticsEventProperties,
} from '@/lib/analytics';

/**
 * Analytics hooks for tracking events and screen views
 *
 * Story 1.9: Full analytics integration with type-safe events
 *
 * Uses the centralized analytics module from @/lib/analytics
 * which provides:
 * - Type-safe event names and properties
 * - Console logging in dev mode
 * - Provider abstraction for production
 */

/**
 * Hook to track screen views automatically when component mounts (AC-4)
 *
 * Tracks 'screen_viewed' event with the provided screen name.
 * Only tracks once per mount (uses ref to prevent duplicate tracking).
 *
 * @param screenName - Name of the screen to track (e.g., 'world_selection', 'settings')
 *
 * @example
 * function WorldSelectionScreen() {
 *   useScreenTracking('world_selection');
 *   return <View>...</View>;
 * }
 */
export function useScreenTracking(screenName: string): void {
  const hasTracked = useRef(false);

  useEffect(() => {
    if (!hasTracked.current) {
      analyticsTrack('screen_viewed', { screen: screenName });
      hasTracked.current = true;
    }
  }, [screenName]);
}

/**
 * Hook that returns analytics functions for component use
 *
 * Provides memoized track function and direct access to analytics module.
 *
 * @returns Object with track function and analytics module
 *
 * @example
 * function MyComponent() {
 *   const { track } = useAnalytics();
 *   const handlePress = () => track('button_tapped', { button: 'save', screen: 'settings' });
 *   return <Button onPress={handlePress} />;
 * }
 */
export function useAnalytics() {
  const track = useCallback(
    <T extends AnalyticsEventName>(
      event: T,
      properties: AnalyticsEventProperties[T]
    ) => {
      analyticsTrack(event, properties);
    },
    []
  );

  return {
    track,
    identify: analytics.identify,
    reset: analytics.reset,
  };
}

/**
 * Legacy trackEvent function for backward compatibility
 *
 * @deprecated Use analytics.track() or useAnalytics().track() instead
 */
export function trackEvent(
  eventName: AnalyticsEventName,
  properties: AnalyticsEventProperties[typeof eventName]
): void {
  analyticsTrack(eventName, properties);
}
