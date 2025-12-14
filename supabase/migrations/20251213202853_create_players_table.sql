-- Migration: create_players_table
-- Description: Creates the players table with RLS policies
-- Story: 1-3-core-database-schema-players

-- ============================================================
-- PLAYERS TABLE
-- ============================================================
CREATE TABLE players (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  auth_id UUID UNIQUE NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT,
  display_name TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  last_session_at TIMESTAMPTZ,
  premium_status TEXT DEFAULT 'free' CHECK (premium_status IN ('free', 'premium', 'infinite')),
  premium_purchased_at TIMESTAMPTZ,
  subscription_expires_at TIMESTAMPTZ,
  settings JSONB DEFAULT '{}'
);

-- Create index on auth_id for fast lookups
CREATE INDEX idx_players_auth_id ON players(auth_id);

-- Create index on premium_status for tier-based queries (monetization, rate limiting)
CREATE INDEX idx_players_premium_status ON players(premium_status);

-- ============================================================
-- ROW-LEVEL SECURITY
-- ============================================================
ALTER TABLE players ENABLE ROW LEVEL SECURITY;

-- Policy: Players can view their own data
CREATE POLICY "Players can view own data" ON players
  FOR SELECT
  USING (auth_id = auth.uid());

-- Policy: Players can insert their own data (on signup)
CREATE POLICY "Players can insert own data" ON players
  FOR INSERT
  WITH CHECK (auth_id = auth.uid());

-- Policy: Players can update their own data
CREATE POLICY "Players can update own data" ON players
  FOR UPDATE
  USING (auth_id = auth.uid())
  WITH CHECK (auth_id = auth.uid());

-- Policy: Players can delete their own data (account deletion)
CREATE POLICY "Players can delete own data" ON players
  FOR DELETE
  USING (auth_id = auth.uid());

-- ============================================================
-- COMMENTS
-- ============================================================
COMMENT ON TABLE players IS 'Player accounts linked to Supabase Auth';
COMMENT ON COLUMN players.id IS 'Internal player ID - use this for all game data references';
COMMENT ON COLUMN players.auth_id IS 'References auth.users(id) - the Supabase Auth user. ON DELETE CASCADE means player data is deleted when auth user is deleted (GDPR compliance)';
COMMENT ON COLUMN players.email IS 'Cached from auth.users for display purposes';
COMMENT ON COLUMN players.display_name IS 'Player display name from OAuth provider or manually set';
COMMENT ON COLUMN players.created_at IS 'Account creation timestamp';
COMMENT ON COLUMN players.last_session_at IS 'Last gameplay session timestamp for retention tracking';
COMMENT ON COLUMN players.premium_status IS 'free = default, premium = one-time purchase ($9.99), infinite = subscription ($4.99/mo)';
COMMENT ON COLUMN players.premium_purchased_at IS 'Timestamp of premium purchase for analytics';
COMMENT ON COLUMN players.subscription_expires_at IS 'NULL for non-subscribers, checked for Infinite Pass access';
COMMENT ON COLUMN players.settings IS 'JSONB for user preferences (theme, notifications, guardian_mode, etc.)';
