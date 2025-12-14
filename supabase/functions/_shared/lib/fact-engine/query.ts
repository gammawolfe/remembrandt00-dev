/**
 * Fact Engine - Query Operations
 *
 * Story 2.6: Fact Engine — Query Facts with Temporal Filtering
 * AC-1: Current Facts Query
 * AC-2: Priority Filtering
 * AC-3: Subject Filtering
 * AC-4: Prompt Context Generation
 * AC-5: Historical Query
 */

import type { SupabaseClient } from "npm:@supabase/supabase-js@^2.0.0";
import type { Database } from "../../../../../src/types/database.types.ts";
import type {
  Fact,
  QueryFactsOptions,
  GetPromptContextOptions,
  PromptContext,
} from "./types.ts";
import { rowToFact } from "./types.ts";

/**
 * Query facts with temporal filtering
 *
 * AC-1: Current Facts Query
 * - Returns facts where valid_from <= asOf AND (valid_to IS NULL OR valid_to > asOf)
 *
 * AC-5: Historical Query
 * - asOf parameter allows querying facts as they were at any point in time
 *
 * @param supabase - Typed Supabase client
 * @param options - Query options including worldId, asOf, and filters
 * @returns Array of facts matching the criteria
 */
export async function queryFacts(
  supabase: SupabaseClient<Database>,
  options: QueryFactsOptions
): Promise<Fact[]> {
  const {
    worldId,
    asOf = new Date(),
    priority,
    subject,
    factType,
    predicate,
    limit,
  } = options;

  const asOfIso = asOf.toISOString();

  // Build base query with temporal filtering
  // Query logic: (valid_from <= asOf) AND (valid_to IS NULL OR valid_to > asOf)
  // This returns facts that were valid at the specified point in time
  let query = supabase
    .from("facts")
    .select("*")
    .eq("world_id", worldId)
    .lte("valid_from", asOfIso)
    .or(`valid_to.is.null,valid_to.gt.${asOfIso}`);

  // Apply optional filters (AC-2, AC-3)
  if (priority !== undefined) {
    query = query.eq("priority", priority);
  }
  if (subject) {
    query = query.eq("subject", subject);
  }
  if (factType) {
    query = query.eq("fact_type", factType);
  }
  if (predicate) {
    query = query.eq("predicate", predicate);
  }

  // Order by priority (CORE first), then by creation time (newest first)
  query = query
    .order("priority", { ascending: true })
    .order("created_at", { ascending: false });

  if (limit) {
    query = query.limit(limit);
  }

  const { data, error } = await query;

  if (error) {
    throw error;
  }

  return data.map(rowToFact);
}

// Token estimation constants
// Roughly 4 chars per token for English text (+/- 25%)
const CHARS_PER_TOKEN = 4;

/**
 * Estimate token count for a single fact
 *
 * Simple estimation based on ~4 chars per token.
 * For safety, request 75% of actual budget per Dev Notes.
 */
function estimateTokens(fact: Fact): number {
  const content = JSON.stringify({
    subject: fact.subject,
    predicate: fact.predicate,
    object: fact.object,
  });
  return Math.ceil(content.length / CHARS_PER_TOKEN);
}

/**
 * Estimate total tokens for an array of facts
 */
function estimateTotalTokens(facts: Fact[]): number {
  return facts.reduce((total, fact) => total + estimateTokens(fact), 0);
}

/**
 * Get facts formatted for LLM prompt context with token budget
 *
 * AC-4: Prompt Context Generation
 * - All CORE facts (priority 1) are ALWAYS included (never truncated)
 * - IMPORTANT facts (priority 2) are added until budget depleted
 * - FLAVOR facts (priority 3) are added if space permits
 *
 * @param supabase - Typed Supabase client
 * @param options - Options including worldId, tokenBudget, and optional asOf
 * @returns PromptContext with facts, token estimate, and breakdown
 */
export async function getPromptContext(
  supabase: SupabaseClient<Database>,
  options: GetPromptContextOptions
): Promise<PromptContext> {
  const { worldId, tokenBudget, asOf = new Date() } = options;

  // Get all active facts ordered by priority
  const allFacts = await queryFacts(supabase, { worldId, asOf });

  const result: PromptContext = {
    facts: [],
    estimatedTokens: 0,
    truncated: false,
    breakdown: { core: 0, important: 0, flavor: 0 },
  };

  // Phase 1: Add ALL CORE facts (priority 1) - NEVER truncate per Fact-First Architecture
  const coreFacts = allFacts.filter((f) => f.priority === 1);
  let coreTokens = 0;
  for (const fact of coreFacts) {
    const tokens = estimateTokens(fact);
    result.facts.push(fact);
    result.estimatedTokens += tokens;
    result.breakdown.core++;
    coreTokens += tokens;
  }

  // WARNING: If CORE facts exceed budget, log warning but continue
  // CORE facts are NEVER truncated per Fact-First Architecture
  if (coreTokens > tokenBudget) {
    console.warn(
      `CORE facts (${coreTokens} tokens) exceed budget (${tokenBudget}). All CORE facts included anyway.`
    );
  }

  let remainingBudget = Math.max(0, tokenBudget - coreTokens);

  // Phase 2: Add IMPORTANT facts (priority 2) until budget depleted
  const importantFacts = allFacts.filter((f) => f.priority === 2);
  for (const fact of importantFacts) {
    const tokens = estimateTokens(fact);
    if (remainingBudget >= tokens) {
      result.facts.push(fact);
      result.estimatedTokens += tokens;
      result.breakdown.important++;
      remainingBudget -= tokens;
    } else {
      result.truncated = true;
      break;
    }
  }

  // Phase 3: Add FLAVOR facts (priority 3) if space permits
  if (!result.truncated) {
    const flavorFacts = allFacts.filter((f) => f.priority === 3);
    for (const fact of flavorFacts) {
      const tokens = estimateTokens(fact);
      if (remainingBudget >= tokens) {
        result.facts.push(fact);
        result.estimatedTokens += tokens;
        result.breakdown.flavor++;
        remainingBudget -= tokens;
      } else {
        result.truncated = true;
        break;
      }
    }
  }

  return result;
}

/**
 * Format facts for inclusion in LLM prompts
 *
 * Converts facts to a readable string format:
 * - subject predicate: object
 *
 * @param facts - Array of facts to format
 * @returns Formatted string for prompt inclusion
 */
export function formatFactsForPrompt(facts: Fact[]): string {
  return facts
    .map((f) => {
      const obj = typeof f.object === "string" ? f.object : JSON.stringify(f.object);
      return `- ${f.subject} ${f.predicate}: ${obj}`;
    })
    .join("\n");
}

// Export token estimation utilities for testing
export { estimateTokens, estimateTotalTokens };
