import { router } from "../trpc.ts";
import { healthRouter } from "./health.ts";
import { playerRouter } from "./player.ts";
import { worldRouter } from "./world.ts";
import { sessionRouter } from "./session.ts";

export const appRouter = router({
  health: healthRouter,
  player: playerRouter,
  world: worldRouter,
  session: sessionRouter,
});

export type AppRouter = typeof appRouter;
