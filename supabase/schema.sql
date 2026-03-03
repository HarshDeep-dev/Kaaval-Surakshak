-- ─────────────────────────────────────────────────────────────
--  KAAVAL — PostgreSQL Schema
--  Paste this into the Supabase SQL Editor (supabase.com/dashboard).
--  Requires: pgcrypto extension (for gen_random_uuid)
-- ─────────────────────────────────────────────────────────────

-- 1️⃣ Enable required extensions
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ─────────────────────────────────────────────────────────────
--  Table: users_profile
-- ─────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS users_profile (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  auth_id          UUID UNIQUE NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name        TEXT NOT NULL DEFAULT '',
  college_id       TEXT UNIQUE,
  phone            TEXT,
  emergency_contacts JSONB DEFAULT '[]'::jsonb,
  verified_student BOOLEAN DEFAULT FALSE,
  created_at       TIMESTAMPTZ DEFAULT now(),
  updated_at       TIMESTAMPTZ DEFAULT now()
);

-- Index for fast auth lookups
CREATE INDEX IF NOT EXISTS idx_users_profile_auth_id ON users_profile(auth_id);

-- ── RLS: Users can only read/update their OWN profile ──

ALTER TABLE users_profile ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own profile"
  ON users_profile FOR SELECT
  USING (auth.uid() = auth_id);

CREATE POLICY "Users can update own profile"
  ON users_profile FOR UPDATE
  USING (auth.uid() = auth_id);

CREATE POLICY "Users can insert own profile"
  ON users_profile FOR INSERT
  WITH CHECK (auth.uid() = auth_id);

-- ─────────────────────────────────────────────────────────────
--  Table: sos_logs
-- ─────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS sos_logs (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID NOT NULL REFERENCES users_profile(id) ON DELETE CASCADE,
  threat_level    TEXT NOT NULL CHECK (threat_level IN ('SAFE', 'ELEVATED', 'CRITICAL')),
  sos_type        TEXT NOT NULL CHECK (sos_type IN ('PANIC', 'MEDICAL', 'ACCIDENT', 'HARASSMENT')),
  ai_transcript   TEXT,
  location_lat    DOUBLE PRECISION,
  location_lng    DOUBLE PRECISION,
  location_text   TEXT,
  timestamp       TIMESTAMPTZ DEFAULT now(),
  resolved        BOOLEAN DEFAULT FALSE
);

-- Indexes for common queries
CREATE INDEX IF NOT EXISTS idx_sos_logs_user_id ON sos_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_sos_logs_timestamp ON sos_logs(timestamp DESC);

-- ── RLS: Insert own, read peers during emergencies ──

ALTER TABLE sos_logs ENABLE ROW LEVEL SECURITY;

-- Users can insert their own SOS logs
CREATE POLICY "Users can insert own SOS"
  ON sos_logs FOR INSERT
  WITH CHECK (
    user_id IN (
      SELECT id FROM users_profile WHERE auth_id = auth.uid()
    )
  );

-- Users can always read their own SOS logs
CREATE POLICY "Users can read own SOS"
  ON sos_logs FOR SELECT
  USING (
    user_id IN (
      SELECT id FROM users_profile WHERE auth_id = auth.uid()
    )
  );

-- Verified peers in the same college can read active (unresolved) SOS logs
CREATE POLICY "Verified peers can read active SOS"
  ON sos_logs FOR SELECT
  USING (
    resolved = FALSE
    AND threat_level = 'CRITICAL'
    AND EXISTS (
      SELECT 1 FROM users_profile p_self
      JOIN users_profile p_victim ON p_victim.id = sos_logs.user_id
      WHERE p_self.auth_id = auth.uid()
        AND p_self.verified_student = TRUE
        AND p_self.college_id = p_victim.college_id
        AND p_self.id != p_victim.id
    )
  );

-- ─────────────────────────────────────────────────────────────
--  Auto-update timestamp trigger
-- ─────────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_users_profile_updated_at
  BEFORE UPDATE ON users_profile
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at();
