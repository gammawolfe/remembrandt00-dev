import { createClient } from '@supabase/supabase-js';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import { Database } from '@/types/database.types';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    'Missing Supabase environment variables. ' +
      'Ensure EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY are set in .env.local'
  );
}

/**
 * Secure storage adapter for Supabase Auth
 *
 * Uses expo-secure-store on native platforms for encrypted storage.
 * Falls back to localStorage on web (less secure but functional).
 *
 * This ensures session tokens are stored securely on device,
 * persisting across app restarts (AC-3: Session Persistence).
 */
const ExpoSecureStoreAdapter = {
  getItem: async (key: string): Promise<string | null> => {
    if (Platform.OS === 'web') {
      return localStorage.getItem(key);
    }
    return SecureStore.getItemAsync(key);
  },
  setItem: async (key: string, value: string): Promise<void> => {
    if (Platform.OS === 'web') {
      localStorage.setItem(key, value);
      return;
    }
    await SecureStore.setItemAsync(key, value);
  },
  removeItem: async (key: string): Promise<void> => {
    if (Platform.OS === 'web') {
      localStorage.removeItem(key);
      return;
    }
    await SecureStore.deleteItemAsync(key);
  },
};

// Typed Supabase client with secure storage
export const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: ExpoSecureStoreAdapter,
    autoRefreshToken: true,
    persistSession: true,
    // CRITICAL: Must be false for React Native!
    // Setting to true makes the web SDK try to parse URL fragments,
    // which breaks mobile OAuth callbacks.
    detectSessionInUrl: false,
  },
});

// Re-export Database type for external use
export type { Database };

// Convenience types for table operations
export type Tables<T extends keyof Database['public']['Tables']> =
  Database['public']['Tables'][T]['Row'];

export type InsertTables<T extends keyof Database['public']['Tables']> =
  Database['public']['Tables'][T]['Insert'];

export type UpdateTables<T extends keyof Database['public']['Tables']> =
  Database['public']['Tables'][T]['Update'];

// Specific table type aliases for common use
export type Player = Tables<'players'>;
export type PlayerInsert = InsertTables<'players'>;
export type PlayerUpdate = UpdateTables<'players'>;

export type World = Tables<'worlds'>;
export type WorldInsert = InsertTables<'worlds'>;
export type WorldUpdate = UpdateTables<'worlds'>;
