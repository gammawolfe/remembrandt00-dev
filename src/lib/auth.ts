import * as AuthSession from 'expo-auth-session';
import * as WebBrowser from 'expo-web-browser';
import { supabase } from './supabase';

// Required for proper OAuth redirect handling on web
WebBrowser.maybeCompleteAuthSession();

// Build redirect URI for OAuth callback
// Uses the app scheme from app.json: "remembrandt0"
const redirectUri = AuthSession.makeRedirectUri({
  scheme: 'remembrandt0',
  path: 'auth/callback',
});

/**
 * Initiates Google OAuth sign-in flow using Supabase Auth
 *
 * Flow:
 * 1. Request OAuth URL from Supabase
 * 2. Open system browser for Google authentication
 * 3. Handle redirect back to app with tokens
 * 4. Set session in Supabase client
 *
 * @returns AuthSession result with success/cancel/error status
 * @throws Error if Supabase OAuth URL generation fails
 */
export async function signInWithGoogle(): Promise<WebBrowser.WebBrowserAuthSessionResult> {
  console.log('[AUTH] Starting Google sign-in...');
  console.log('[AUTH] Redirect URI:', redirectUri);

  // Get OAuth URL from Supabase
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: redirectUri,
      // Must skip browser redirect for mobile - we handle it manually
      skipBrowserRedirect: true,
    },
  });

  if (error) {
    console.error('[AUTH] Supabase OAuth error:', error);
    throw error;
  }

  if (!data.url) {
    console.error('[AUTH] No OAuth URL returned');
    throw new Error('No OAuth URL returned from Supabase');
  }

  console.log('[AUTH] Got OAuth URL, opening browser...');

  // Open browser for authentication
  const result = await WebBrowser.openAuthSessionAsync(data.url, redirectUri);

  console.log('[AUTH] Browser result type:', result.type);

  if (result.type === 'success') {
    console.log('[AUTH] Success! Parsing callback URL...');
    // CRITICAL: Supabase returns tokens in hash fragment, NOT query params!
    // The URL looks like: remembrandt0://auth/callback#access_token=xxx&refresh_token=yyy
    const url = new URL(result.url);
    const hashParams = new URLSearchParams(url.hash.substring(1));
    const access_token = hashParams.get('access_token');
    const refresh_token = hashParams.get('refresh_token');

    console.log('[AUTH] Access token present:', !!access_token);
    console.log('[AUTH] Refresh token present:', !!refresh_token);

    if (access_token && refresh_token) {
      console.log('[AUTH] Setting session in Supabase...');
      // Set the session in Supabase client
      const { error: sessionError } = await supabase.auth.setSession({
        access_token,
        refresh_token,
      });

      if (sessionError) {
        console.error('[AUTH] Session error:', sessionError);
        throw sessionError;
      }
      console.log('[AUTH] Session set successfully!');
    } else {
      console.warn('[AUTH] Missing tokens in callback URL');
      console.log('[AUTH] Full callback URL:', result.url);
    }
  } else if (result.type === 'cancel') {
    console.log('[AUTH] User cancelled sign-in');
  } else if (result.type === 'dismiss') {
    console.log('[AUTH] Browser dismissed');
  }

  return result;
}

/**
 * Signs out the current user
 *
 * Clears session from Supabase Auth and secure storage
 */
export async function signOut(): Promise<void> {
  const { error } = await supabase.auth.signOut();
  if (error) {
    throw error;
  }
}

/**
 * Gets the current session if it exists
 *
 * @returns Current session or null
 */
export async function getSession() {
  const {
    data: { session },
    error,
  } = await supabase.auth.getSession();
  if (error) {
    throw error;
  }
  return session;
}

/**
 * Gets the current authenticated user if signed in
 *
 * @returns Current user or null
 */
export async function getUser() {
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();
  if (error) {
    // getUser throws on invalid session - return null instead
    return null;
  }
  return user;
}

// Export redirect URI for debugging purposes
export { redirectUri };
