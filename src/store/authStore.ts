import { create } from 'zustand';
import { User, Session } from '@supabase/supabase-js';

interface AuthState {
  user: User | null;
  session: Session | null;
  isLoading: boolean;
  isInitialized: boolean;
  setUser: (user: User | null) => void;
  setSession: (session: Session | null) => void;
  setLoading: (loading: boolean) => void;
  setInitialized: (initialized: boolean) => void;
  reset: () => void;
}

/**
 * Global auth state store using Zustand
 *
 * Manages authentication state across the app:
 * - user: Current authenticated user from Supabase
 * - session: Current session with tokens
 * - isLoading: Loading state during auth operations
 * - isInitialized: Whether initial session check has completed
 *
 * Used by:
 * - Root layout for auth state listener
 * - Protected routes for access control
 * - Components that need user info
 */
export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  session: null,
  isLoading: true,
  isInitialized: false,
  setUser: (user) => set({ user }),
  setSession: (session) => set({ session, user: session?.user ?? null }),
  setLoading: (isLoading) => set({ isLoading }),
  setInitialized: (isInitialized) => set({ isInitialized }),
  reset: () => set({ user: null, session: null, isLoading: false }),
}));
