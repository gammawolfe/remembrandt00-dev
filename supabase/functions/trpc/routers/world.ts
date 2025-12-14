import { z } from "npm:zod@3.23.8";
import { TRPCError } from "npm:@trpc/server@11.0.0-rc.682";
import { router, protectedProcedure } from "../trpc.ts";

/**
 * World Router
 *
 * Story 2.3: Character Creation Screen (world.create)
 * Handles world creation and management operations.
 */
export const worldRouter = router({
  /**
   * Create a new world
   *
   * Story 2.3: AC-5 - World creation via tRPC
   * Task 4: Create tRPC router endpoint
   *
   * @param name - World name (auto-generated from character name)
   * @param genre - Selected genre (fantasy, scifi, mystery)
   * @param characterName - Player's character name (stored in facts by Story 2.8)
   * @param origin - Character backstory (stored in facts by Story 2.8)
   * @returns worldId - UUID of created world
   */
  create: protectedProcedure
    .input(
      z.object({
        name: z.string().min(1).max(100),
        genre: z.enum(["fantasy", "scifi", "mystery"]),
        characterName: z.string().min(2).max(30),
        origin: z.string().min(10).max(200),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const { supabase, userId } = ctx;

      // Get player ID from auth ID (ctx.userId is auth.users.id)
      const { data: player, error: playerError } = await supabase
        .from("players")
        .select("id")
        .eq("auth_id", userId)
        .single();

      if (playerError || !player) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Player not found. Please sign in again.",
        });
      }

      const playerId = player.id;

      // Check world limit (max 3 active worlds per Story 2.10)
      const { count, error: countError } = await supabase
        .from("worlds")
        .select("*", { count: "exact", head: true })
        .eq("player_id", playerId)
        .eq("is_active", true);

      if (countError) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to check world limit",
        });
      }

      if (count !== null && count >= 3) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Maximum 3 active worlds allowed. Archive a world to continue.",
        });
      }

      // Create world
      // Note: characterName and origin are stored as facts in Story 2.8
      const { data: world, error: insertError } = await supabase
        .from("worlds")
        .insert({
          player_id: playerId,
          name: input.name,
          genre: input.genre,
        })
        .select("id")
        .single();

      if (insertError) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to create world. Please try again.",
        });
      }

      // Character facts (name, origin) will be created in Story 2.8
      // after portrait generation completes

      return { worldId: world.id };
    }),
});
