/**
 * Fact Engine - Create Operations
 *
 * Story 2.5: Fact Engine — Create Fact
 * AC-1: Basic Fact Creation
 * AC-2: CORE Fact Creation (priority 1)
 * AC-3: Source Tracking
 * AC-5: Batch Creation
 */

import type { SupabaseClient } from "npm:@supabase/supabase-js@^2.0.0";
import type { Database } from "../../../../../src/types/database.types.ts";
import type { CreateFactInput, Fact, FactPriority, FactType } from "./types.ts";
import { rowToFact } from "./types.ts";

// Valid fact types per database CHECK constraint
const VALID_FACT_TYPES: FactType[] = [
  "identity",
  "relationship",
  "event",
  "state",
  "flavor",
];

// Valid priorities per database CHECK constraint
const VALID_PRIORITIES: FactPriority[] = [1, 2, 3];

/**
 * Validate fact input before database insertion
 *
 * Task 4: Add validation
 * - AC-4.1: Validate priority is 1, 2, or 3
 * - AC-4.2: Validate fact_type is valid enum value
 * - AC-4.3: Validate subject is non-empty
 * - AC-4.4: Validate predicate is non-empty
 */
export function validateFactInput(input: CreateFactInput): void {
  if (!input.worldId) {
    throw new Error("worldId is required");
  }

  if (!input.subject?.trim()) {
    throw new Error("subject is required and cannot be empty");
  }

  if (!input.predicate?.trim()) {
    throw new Error("predicate is required and cannot be empty");
  }

  if (!VALID_FACT_TYPES.includes(input.factType)) {
    throw new Error(
      `Invalid factType: ${input.factType}. Must be one of: ${VALID_FACT_TYPES.join(", ")}`
    );
  }

  if (!VALID_PRIORITIES.includes(input.priority)) {
    throw new Error(
      `Invalid priority: ${input.priority}. Must be 1 (CORE), 2 (IMPORTANT), or 3 (FLAVOR)`
    );
  }
}

/**
 * Create a single fact
 *
 * AC-1: Basic Fact Creation
 * - Inserts with valid_from = now() (database default)
 * - valid_to = NULL (fact is currently valid)
 *
 * AC-2: CORE Fact Creation
 * - Priority 1 facts are stored as-is
 * - They will never be truncated from prompt context
 *
 * AC-3: Source Tracking
 * - Optional sourceSession and sourceChoiceId for audit/debugging
 *
 * @param supabase - Typed Supabase client
 * @param input - Fact creation input
 * @returns Created fact with all fields
 */
export async function createFact(
  supabase: SupabaseClient<Database>,
  input: CreateFactInput
): Promise<Fact> {
  validateFactInput(input);

  const { data, error } = await supabase
    .from("facts")
    .insert({
      world_id: input.worldId,
      fact_type: input.factType,
      priority: input.priority,
      subject: input.subject,
      predicate: input.predicate,
      object: input.object,
      source_session: input.sourceSession ?? null,
      source_choice_id: input.sourceChoiceId ?? null,
      // valid_from defaults to now() in database
      // valid_to defaults to NULL in database
    })
    .select()
    .single();

  if (error) {
    throw error;
  }

  return rowToFact(data);
}

/**
 * Create multiple facts in a single transaction
 *
 * AC-5: Batch Creation
 * - All facts are inserted in a single transaction
 * - Either all succeed or all fail (atomicity)
 *
 * @param supabase - Typed Supabase client
 * @param inputs - Array of fact creation inputs
 * @returns Array of created facts
 */
export async function createFacts(
  supabase: SupabaseClient<Database>,
  inputs: CreateFactInput[]
): Promise<Fact[]> {
  if (inputs.length === 0) {
    return [];
  }

  // Validate all inputs first (fail-fast)
  for (const input of inputs) {
    validateFactInput(input);
  }

  const rows = inputs.map((input) => ({
    world_id: input.worldId,
    fact_type: input.factType,
    priority: input.priority,
    subject: input.subject,
    predicate: input.predicate,
    object: input.object,
    source_session: input.sourceSession ?? null,
    source_choice_id: input.sourceChoiceId ?? null,
  }));

  const { data, error } = await supabase.from("facts").insert(rows).select();

  if (error) {
    throw error;
  }

  return data.map(rowToFact);
}
