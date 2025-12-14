/**
 * Fact Engine Module
 *
 * Story 2.5: Fact Engine — Create Fact
 * Story 2.6: Fact Engine — Query Facts with Temporal Filtering
 *
 * The Fact Engine is the core module for managing immutable facts
 * in the Fact-First Architecture. Facts are never deleted, only invalidated.
 *
 * Module exports:
 * - Types: Fact, CreateFactInput, QueryFactsOptions, GetPromptContextOptions, PromptContext, FactType, FactPriority
 * - Create: createFact, createFacts, validateFactInput
 * - Query: queryFacts, getPromptContext, formatFactsForPrompt
 * - Invalidate: (Story 2.7) invalidateFact
 */

// Types
export type {
  Fact,
  CreateFactInput,
  QueryFactsOptions,
  GetPromptContextOptions,
  PromptContext,
  FactType,
  FactPriority,
  FactRow,
  FactInsert,
  FactUpdate,
} from "./types.ts";

export { rowToFact } from "./types.ts";

// Create operations (Story 2.5)
export { createFact, createFacts, validateFactInput } from "./create.ts";

// Query operations (Story 2.6)
export {
  queryFacts,
  getPromptContext,
  formatFactsForPrompt,
  estimateTokens,
  estimateTotalTokens,
} from "./query.ts";

// Invalidate operations (Story 2.7 - placeholder)
// export { invalidateFact } from './invalidate.ts';
