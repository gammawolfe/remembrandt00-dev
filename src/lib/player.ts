import type { User } from "@supabase/supabase-js";
import { trpcClient } from "./trpc";

// Type for the player.getOrCreate procedure
// (trpcClient uses AnyRouter to avoid Deno/Node type conflicts)
type PlayerGetOrCreate = {
  mutate: (input: { email?: string; display_name?: string }) => Promise<unknown>;
};

/**
 * Ensures a player record exists in the database for the given user.
 * Called automatically after OAuth sign-in.
 *
 * This is idempotent - safe to call multiple times.
 * If the player already exists, returns the existing record.
 */
export async function ensurePlayerExists(user: User): Promise<void> {
  try {
    const getOrCreate = (trpcClient as unknown as { player: { getOrCreate: PlayerGetOrCreate } }).player.getOrCreate;
    await getOrCreate.mutate({
      email: user.email,
      display_name:
        user.user_metadata?.full_name ??
        user.user_metadata?.name ??
        user.email,
    });
  } catch (error) {
    // Log but don't throw - we don't want to block the auth flow
    console.error("[player] Failed to ensure player exists:", error);
  }
}
