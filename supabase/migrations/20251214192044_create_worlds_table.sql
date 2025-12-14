-- Migration: create_worlds_table
-- Description: Creates the worlds table with RLS policies for multi-world support
-- Story: 2-1-worlds-database-schema

-- ============================================================
-- WORLDS TABLE (Player's game saves)
-- ============================================================
CREATE TABLE worlds (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  player_id UUID NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  genre TEXT NOT NULL CHECK (genre IN ('fantasy', 'scifi', 'mystery')),
  created_at TIMESTAMPTZ DEFAULT now(),
  last_played_at TIMESTAMPTZ,
  last_tick_at TIMESTAMPTZ DEFAULT now(),
  session_count INT DEFAULT 0,
  is_active BOOLEAN DEFAULT true,
  world_state JSONB DEFAULT '{}'
);

-- Index for efficient world lookups by player
CREATE INDEX idx_worlds_player ON worlds(player_id, is_active);

-- Index for finding active worlds (for world limit checks)
CREATE INDEX idx_worlds_active ON worlds(player_id) WHERE is_active = true;

-- ============================================================
-- ROW-LEVEL SECURITY
-- ============================================================
ALTER TABLE worlds ENABLE ROW LEVEL SECURITY;

-- Policy: Players can view their own worlds
CREATE POLICY "Players can view own worlds" ON worlds
  FOR SELECT
  USING (player_id IN (SELECT id FROM players WHERE auth_id = auth.uid()));

-- Policy: Players can create worlds for themselves
CREATE POLICY "Players can insert own worlds" ON worlds
  FOR INSERT
  WITH CHECK (player_id IN (SELECT id FROM players WHERE auth_id = auth.uid()));

-- Policy: Players can update their own worlds
CREATE POLICY "Players can update own worlds" ON worlds
  FOR UPDATE
  USING (player_id IN (SELECT id FROM players WHERE auth_id = auth.uid()))
  WITH CHECK (player_id IN (SELECT id FROM players WHERE auth_id = auth.uid()));

-- Policy: Players can delete (archive) their own worlds
CREATE POLICY "Players can delete own worlds" ON worlds
  FOR DELETE
  USING (player_id IN (SELECT id FROM players WHERE auth_id = auth.uid()));

-- ============================================================
-- COMMENTS
-- ============================================================
COMMENT ON TABLE worlds IS 'Player game saves - each world is an independent game';
COMMENT ON COLUMN worlds.id IS 'World UUID - used for all world-scoped data references';
COMMENT ON COLUMN worlds.player_id IS 'Owner player - cascades delete for GDPR';
COMMENT ON COLUMN worlds.name IS 'World name chosen by player at creation';
COMMENT ON COLUMN worlds.genre IS 'Narrative genre: fantasy, scifi, mystery';
COMMENT ON COLUMN worlds.created_at IS 'World creation timestamp';
COMMENT ON COLUMN worlds.last_played_at IS 'Last session start for retention tracking';
COMMENT ON COLUMN worlds.last_tick_at IS 'Last world simulation tick for catch-up calculation';
COMMENT ON COLUMN worlds.session_count IS 'Total sessions played in this world';
COMMENT ON COLUMN worlds.is_active IS 'false = archived (soft delete for world limit)';
COMMENT ON COLUMN worlds.world_state IS 'JSONB for flexible world-level state';
