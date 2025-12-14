/**
 * Fact Engine Types
 *
 * Story 2.5: Fact Engine — Create Fact
 * AC-4: Type Safety - TypeScript types match the database schema
 */

import type { Database } from "../../../../../src/types/database.types.ts";

// Database row types
export type FactRow = Database["public"]["Tables"]["facts"]["Row"];
export type FactInsert = Database["public"]["Tables"]["facts"]["Insert"];
export type FactUpdate = Database["public"]["Tables"]["facts"]["Update"];

// Fact type enum values from database CHECK constraint
export type FactType =
  | "identity"
  | "relationship"
  | "event"
  | "state"
  | "flavor";

// Priority levels: 1=CORE, 2=IMPORTANT, 3=FLAVOR
export type FactPriority = 1 | 2 | 3;

/**
 * Input for creating a single fact
 *
 * AC-1: Basic Fact Creation
 * AC-2: CORE Fact Creation (priority 1)
 * AC-3: Source Tracking (sourceSession, sourceChoiceId)
 */
export interface CreateFactInput {
  worldId: string;
  factType: FactType;
  priority: FactPriority;
  subject: string;
  predicate: string;
  object: unknown; // JSONB can be any JSON value
  sourceSession?: string;
  sourceChoiceId?: string;
}

/**
 * Fact with all database fields
 */
export interface Fact {
  id: string;
  worldId: string;
  factType: FactType;
  priority: FactPriority;
  subject: string;
  predicate: string;
  object: unknown;
  validFrom: string;
  validTo: string | null;
  sourceSession: string | null;
  sourceChoiceId: string | null;
  createdAt: string | null;
}

/**
 * Convert database row to Fact interface (camelCase)
 */
export function rowToFact(row: FactRow): Fact {
  return {
    id: row.id,
    worldId: row.world_id,
    factType: row.fact_type as FactType,
    priority: row.priority as FactPriority,
    subject: row.subject,
    predicate: row.predicate,
    object: row.object,
    validFrom: row.valid_from,
    validTo: row.valid_to,
    sourceSession: row.source_session,
    sourceChoiceId: row.source_choice_id,
    createdAt: row.created_at,
  };
}

/**
 * Options for querying facts
 *
 * Story 2.6: Fact Engine — Query Facts
 * AC-1: Current Facts Query
 * AC-2: Priority Filtering
 * AC-3: Subject Filtering
 * AC-5: Historical Query
 */
export interface QueryFactsOptions {
  worldId: string;
  asOf?: Date; // Defaults to now
  priority?: FactPriority;
  subject?: string;
  factType?: FactType;
  predicate?: string;
  limit?: number;
}

/**
 * Options for getting prompt context
 *
 * Story 2.6: Fact Engine — Query Facts
 * AC-4: Prompt Context Generation
 */
export interface GetPromptContextOptions {
  worldId: string;
  tokenBudget: number;
  asOf?: Date;
}

/**
 * Result of prompt context generation
 *
 * Includes facts prioritized by importance and token estimation
 */
export interface PromptContext {
  facts: Fact[];
  estimatedTokens: number;
  truncated: boolean;
  breakdown: {
    core: number;
    important: number;
    flavor: number;
  };
}
