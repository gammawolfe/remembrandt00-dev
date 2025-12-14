import { createTRPCClient, httpBatchLink } from "@trpc/client";
import type { AnyRouter } from "@trpc/server/unstable-core-do-not-import";
import { supabase } from "./supabase";

/**
 * tRPC Client Configuration
 *
 * Story 1.5: tRPC Router Scaffolding
 *
 * Uses the vanilla tRPC client instead of React Query integration
 * to avoid type complexity issues with Deno/Node type sharing.
 *
 * For React Query integration, wrap calls with useQuery/useMutation manually.
 */

// Create vanilla tRPC client
export const trpcClient = createTRPCClient<AnyRouter>({
  links: [
    httpBatchLink({
      url: `${process.env.EXPO_PUBLIC_SUPABASE_URL}/functions/v1/trpc`,
      async headers() {
        const {
          data: { session },
        } = await supabase.auth.getSession();
        return {
          Authorization: session?.access_token
            ? `Bearer ${session.access_token}`
            : "",
        };
      },
    }),
  ],
});

/**
 * Usage Example:
 *
 * ```typescript
 * import { trpcClient } from "@/lib/trpc";
 * import { useQuery } from "@tanstack/react-query";
 *
 * function HealthCheck() {
 *   const { data } = useQuery({
 *     queryKey: ['health', 'check'],
 *     queryFn: () => trpcClient.health.check.query(),
 *   });
 *   return <Text>Status: {data?.status}</Text>;
 * }
 * ```
 */
