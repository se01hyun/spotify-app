-- Music Sessions Migration
-- Feature 002: Session Management & Guest Join
-- This creates session management tables separately from NextAuth sessions

BEGIN;

-- Create sessions table (music sessions, NOT NextAuth sessions)
CREATE TABLE IF NOT EXISTS sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code VARCHAR(6) UNIQUE NOT NULL,
  host_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status VARCHAR(20) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'ended')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
  ended_at TIMESTAMP WITH TIME ZONE,
  last_activity_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

-- Create participants table
CREATE TABLE IF NOT EXISTS participants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
  guest_id VARCHAR(255),
  user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  nickname VARCHAR(100) NOT NULL,
  role VARCHAR(20) NOT NULL CHECK (role IN ('host', 'guest')),
  joined_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
  left_at TIMESTAMP WITH TIME ZONE,
  removed_by_host BOOLEAN DEFAULT FALSE NOT NULL,
  CONSTRAINT participant_identity CHECK (
    (guest_id IS NOT NULL AND user_id IS NULL) OR
    (guest_id IS NULL AND user_id IS NOT NULL)
  )
);

-- Create session_events table for audit trail
CREATE TABLE IF NOT EXISTS session_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
  event_type VARCHAR(50) NOT NULL CHECK (event_type IN (
    'session_created',
    'session_ended',
    'session_auto_expired',
    'participant_joined',
    'participant_left',
    'participant_removed'
  )),
  actor_id UUID REFERENCES participants(id) ON DELETE SET NULL,
  metadata JSONB DEFAULT '{}' NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_sessions_code ON sessions(code);
CREATE INDEX IF NOT EXISTS idx_sessions_host_id ON sessions(host_id);
CREATE INDEX IF NOT EXISTS idx_sessions_status ON sessions(status);
CREATE INDEX IF NOT EXISTS idx_sessions_last_activity ON sessions(last_activity_at);

CREATE INDEX IF NOT EXISTS idx_participants_session_id ON participants(session_id);
CREATE INDEX IF NOT EXISTS idx_participants_user_id ON participants(user_id);
CREATE INDEX IF NOT EXISTS idx_participants_guest_id ON participants(guest_id);
CREATE INDEX IF NOT EXISTS idx_participants_role ON participants(role);

CREATE INDEX IF NOT EXISTS idx_session_events_session_id ON session_events(session_id);
CREATE INDEX IF NOT EXISTS idx_session_events_event_type ON session_events(event_type);
CREATE INDEX IF NOT EXISTS idx_session_events_created_at ON session_events(created_at);

-- Create updated_at trigger for sessions
CREATE OR REPLACE FUNCTION update_sessions_activity()
RETURNS TRIGGER AS $$
BEGIN
   NEW.last_activity_at = NOW();
   RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_update_sessions_activity ON sessions;
CREATE TRIGGER trigger_update_sessions_activity 
  BEFORE UPDATE ON sessions
  FOR EACH ROW 
  EXECUTE FUNCTION update_sessions_activity();

-- Add comments for documentation
COMMENT ON TABLE sessions IS 'Music sharing sessions (not NextAuth sessions)';
COMMENT ON COLUMN sessions.code IS '6-character unique session join code';
COMMENT ON COLUMN sessions.host_id IS 'User ID of the session host';
COMMENT ON COLUMN sessions.status IS 'Session status: active or ended';
COMMENT ON COLUMN sessions.last_activity_at IS 'Last activity timestamp for auto-expiry';

COMMENT ON TABLE participants IS 'Session participants (both authenticated users and guests)';
COMMENT ON COLUMN participants.guest_id IS 'Anonymous guest identifier (mutually exclusive with user_id)';
COMMENT ON COLUMN participants.user_id IS 'Authenticated user ID (mutually exclusive with guest_id)';
COMMENT ON COLUMN participants.role IS 'Participant role: host or guest';

COMMENT ON TABLE session_events IS 'Audit log of session events';

COMMIT;
