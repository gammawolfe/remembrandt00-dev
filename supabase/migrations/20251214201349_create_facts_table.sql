-- Migration: create_facts_table
-- Description: Creates the facts table for Fact-First Architecture
-- Story: 2-4-facts-database-schema

-- ============================================================
-- FACTS TABLE (The core of Fact-First Architecture)
-- ============================================================
CREATE TABLE facts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  world_id UUID NOT NULL REFERENCES worlds(id) ON DELETE CASCADE,

  -- Fact classification
  fact_type TEXT NOT NULL CHECK (fact_type IN ('identity', 'relationship', 'event', 'state', 'flavor')),
  priority INT NOT NULL CHECK (priority BETWEEN 1 AND 3), -- 1=CORE, 2=IMPORTANT, 3=FLAVOR

  -- Fact content (Subject-Predicate-Object triple)
  subject TEXT NOT NULL,
  predicate TEXT NOT NULL,
  object JSONB NOT NULL,

  -- Temporal boundaries
  valid_from TIMESTAMPTZ NOT NULL DEFAULT now(),
  valid_to TIMESTAMPTZ, -- NULL = currently valid

  -- Provenance
  source_session UUID, -- References sessions(id) when that table exists
  source_choice_id UUID, -- References choices(id) when that table exists

  created_at TIMESTAMPTZ DEFAULT now()
);

-- ============================================================
-- TEMPORAL INDEXES (Critical for performance)
-- ============================================================

-- Primary temporal query: "What facts are valid at time T?"
CREATE INDEX idx_facts_world_temporal ON facts(world_id, valid_from, valid_to);

-- Subject-based queries: "What do we know about Lira?"
CREATE INDEX idx_facts_subject ON facts(world_id, subject, valid_to);

-- Priority-based queries for prompt construction: "Get all CORE facts"
CREATE INDEX idx_facts_priority ON facts(world_id, priority, valid_from)
  WHERE valid_to IS NULL;

-- Type-based queries: "Get all relationship facts"
CREATE INDEX idx_facts_type ON facts(world_id, fact_type, valid_to);

-- ============================================================
-- ROW-LEVEL SECURITY
-- ============================================================
ALTER TABLE facts ENABLE ROW LEVEL SECURITY;

-- Policy: Players can view facts in their own worlds
CREATE POLICY "Players can view own world facts" ON facts
  FOR SELECT
  USING (world_id IN (
    SELECT w.id FROM worlds w
    JOIN players p ON w.player_id = p.id
    WHERE p.auth_id = auth.uid()
  ));

-- Policy: Players can insert facts in their own worlds
CREATE POLICY "Players can insert own world facts" ON facts
  FOR INSERT
  WITH CHECK (world_id IN (
    SELECT w.id FROM worlds w
    JOIN players p ON w.player_id = p.id
    WHERE p.auth_id = auth.uid()
  ));

-- Policy: Players can update facts in their own worlds (for invalidation only)
CREATE POLICY "Players can update own world facts" ON facts
  FOR UPDATE
  USING (world_id IN (
    SELECT w.id FROM worlds w
    JOIN players p ON w.player_id = p.id
    WHERE p.auth_id = auth.uid()
  ))
  WITH CHECK (world_id IN (
    SELECT w.id FROM worlds w
    JOIN players p ON w.player_id = p.id
    WHERE p.auth_id = auth.uid()
  ));

-- NOTE: NO DELETE POLICY — Facts are NEVER deleted, only invalidated!
-- This is intentional and critical for the Fact-First Architecture.

-- ============================================================
-- COMMENTS
-- ============================================================
COMMENT ON TABLE facts IS 'Immutable facts - the foundation of Fact-First Architecture. Never delete, only invalidate.';
COMMENT ON COLUMN facts.id IS 'Fact UUID';
COMMENT ON COLUMN facts.world_id IS 'World this fact belongs to';
COMMENT ON COLUMN facts.fact_type IS 'Category: identity, relationship, event, state, flavor';
COMMENT ON COLUMN facts.priority IS '1=CORE (never truncate), 2=IMPORTANT, 3=FLAVOR';
COMMENT ON COLUMN facts.subject IS 'What/who the fact is about: player, npc_name, location, etc.';
COMMENT ON COLUMN facts.predicate IS 'The relationship or attribute: has_name, killed, trusts, etc.';
COMMENT ON COLUMN facts.object IS 'The value - JSONB for flexibility (string, number, complex)';
COMMENT ON COLUMN facts.valid_from IS 'When this fact became true (never NULL)';
COMMENT ON COLUMN facts.valid_to IS 'When this fact stopped being true (NULL = still valid)';
COMMENT ON COLUMN facts.source_session IS 'Session that created this fact (for debugging/audit)';
COMMENT ON COLUMN facts.source_choice_id IS 'Choice that triggered this fact (for debugging/audit)';
