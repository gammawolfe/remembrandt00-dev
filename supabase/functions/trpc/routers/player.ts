import { z } from "npm:zod@3.23.8";
import { router, protectedProcedure } from "../trpc.ts";

export const playerRouter = router({
  // Get or create player record on sign-in
  getOrCreate: protectedProcedure
    .input(
      z.object({
        email: z.string().optional(),
        display_name: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      // Check if player exists
      const { data: existing } = await ctx.supabase
        .from("players")
        .select("*")
        .eq("auth_id", ctx.userId)
        .single();

      if (existing) {
        return existing;
      }

      // Create new player
      const { data: created, error } = await ctx.supabase
        .from("players")
        .insert({
          auth_id: ctx.userId,
          email: input.email,
          display_name: input.display_name,
        })
        .select()
        .single();

      if (error) {
        // Handle race condition - another request may have created the player
        if (error.code === "23505") {
          const { data: raceWinner } = await ctx.supabase
            .from("players")
            .select("*")
            .eq("auth_id", ctx.userId)
            .single();
          return raceWinner;
        }
        throw error;
      }

      return created;
    }),

  // Get current player profile
  getProfile: protectedProcedure.query(async ({ ctx }) => {
    const { data, error } = await ctx.supabase
      .from("players")
      .select("*")
      .eq("auth_id", ctx.userId)
      .single();

    if (error) throw error;
    return data;
  }),
});
