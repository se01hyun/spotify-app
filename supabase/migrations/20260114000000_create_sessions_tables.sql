-- =====================================================
-- Session Management & Guest Access Schema
-- Feature: 002-session-guest
-- Date: 2026-01-14
-- =====================================================

-- Sessions table
CREATE TABLE IF NOT EXISTS sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code VARCHAR(6) NOT NULL,
  host_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status VARCHAR(20) NOT NULL DEFAULT 'active'
    CHECK (status IN ('active', 'ended')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  ended_at TIMESTAMP WITH TIME ZONE,
  last_activity_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),

  -- Ensure one active session per host
  CONSTRAINT unique_active_host EXCLUDE USING btree (host_id WITH =)
    WHERE (status = 'active')
);

-- Unique code among active sessions only
CREATE UNIQUE INDEX idx_sessions_active_code
  ON sessions(code) WHERE status = 'active';

-- Index for finding host's active session
CREATE INDEX idx_sessions_host_active
  ON sessions(host_id) WHERE status = 'active';

-- Index for auto-expiry job
CREATE INDEX idx_sessions_last_activity
  ON sessions(last_activity_at) WHERE status = 'active';


-- Participants table
CREATE TABLE IF NOT EXISTS participants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
  guest_id VARCHAR(36),  -- Browser UUID for guests
  user_id UUID REFERENCES users(id) ON DELETE SET NULL,  -- For host only
  nickname VARCHAR(20) NOT NULL,
  role VARCHAR(10) NOT NULL CHECK (role IN ('host', 'guest')),
  joined_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  left_at TIMESTAMP WITH TIME ZONE,
  removed_by_host BOOLEAN DEFAULT FALSE,

  -- One guest_id per session
  CONSTRAINT unique_guest_per_session UNIQUE (session_id, guest_id),
  -- One user_id per session (for host)
  CONSTRAINT unique_user_per_session UNIQUE (session_id, user_id),

  -- Ensure nickname length
  CONSTRAINT nickname_length CHECK (
    char_length(nickname) >= 2 AND char_length(nickname) <= 20
  )
);

-- Index for active participants in a session
CREATE INDEX idx_participants_session_active
  ON participants(session_id) WHERE left_at IS NULL;

-- Index for finding guest's current session
CREATE INDEX idx_participants_guest
  ON participants(guest_id) WHERE left_at IS NULL;


-- Session events table (for analytics)
CREATE TABLE IF NOT EXISTS session_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
  event_type VARCHAR(50) NOT NULL,
  actor_id UUID REFERENCES participants(id) ON DELETE SET NULL,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Index for querying session history
CREATE INDEX idx_session_events_session
  ON session_events(session_id);

-- Index for filtering by event type
CREATE INDEX idx_session_events_type
  ON session_events(event_type);


-- =====================================================
-- Functions & Triggers
-- =====================================================

-- Function to enforce 20 participant limit
CREATE OR REPLACE FUNCTION check_participant_limit()
RETURNS TRIGGER AS $$
DECLARE
  participant_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO participant_count
  FROM participants
  WHERE session_id = NEW.session_id
    AND left_at IS NULL;

  IF participant_count >= 20 THEN
    RAISE EXCEPTION 'Session is full (maximum 20 participants)'
      USING ERRCODE = 'P0001';
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to enforce participant limit
CREATE TRIGGER enforce_participant_limit
  BEFORE INSERT ON participants
  FOR EACH ROW
  EXECUTE FUNCTION check_participant_limit();


-- Function to log participant join event
CREATE OR REPLACE FUNCTION log_participant_join()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO session_events (session_id, event_type, actor_id, metadata)
  VALUES (
    NEW.session_id,
    'participant_joined',
    NEW.id,
    jsonb_build_object('nickname', NEW.nickname, 'role', NEW.role)
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER on_participant_join
  AFTER INSERT ON participants
  FOR EACH ROW
  EXECUTE FUNCTION log_participant_join();


-- Function to log participant leave event
CREATE OR REPLACE FUNCTION log_participant_leave()
RETURNS TRIGGER AS $$
BEGIN
  IF OLD.left_at IS NULL AND NEW.left_at IS NOT NULL THEN
    INSERT INTO session_events (session_id, event_type, actor_id, metadata)
    VALUES (
      NEW.session_id,
      CASE WHEN NEW.removed_by_host THEN 'participant_removed' ELSE 'participant_left' END,
      NEW.id,
      jsonb_build_object('nickname', NEW.nickname)
    );
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER on_participant_leave
  AFTER UPDATE ON participants
  FOR EACH ROW
  EXECUTE FUNCTION log_participant_leave();


-- =====================================================
-- Row Level Security (RLS)
-- =====================================================

ALTER TABLE sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE session_events ENABLE ROW LEVEL SECURITY;

-- Sessions policies
CREATE POLICY "Anyone can view active sessions"
  ON sessions FOR SELECT
  USING (status = 'active');

CREATE POLICY "Authenticated users can create sessions"
  ON sessions FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid()::text = host_id::text);

CREATE POLICY "Host can update own session"
  ON sessions FOR UPDATE
  TO authenticated
  USING (auth.uid()::text = host_id::text);

CREATE POLICY "Host can view own session history"
  ON sessions FOR SELECT
  TO authenticated
  USING (auth.uid()::text = host_id::text);


-- Participants policies
CREATE POLICY "Anyone can view active session participants"
  ON participants FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM sessions
      WHERE sessions.id = participants.session_id
      AND sessions.status = 'active'
    )
  );

CREATE POLICY "Anyone can join sessions"
  ON participants FOR INSERT
  WITH CHECK (true);  -- API handles validation

CREATE POLICY "Host can update participants in own session"
  ON participants FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM sessions
      WHERE sessions.id = participants.session_id
      AND sessions.host_id::text = auth.uid()::text
    )
  );

CREATE POLICY "Guests can leave (update own record)"
  ON participants FOR UPDATE
  USING (guest_id IS NOT NULL);  -- API validates guest_id match


-- Session events policies
CREATE POLICY "Host can view session events"
  ON session_events FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM sessions
      WHERE sessions.id = session_events.session_id
      AND sessions.host_id::text = auth.uid()::text
    )
  );

CREATE POLICY "System can insert events"
  ON session_events FOR INSERT
  WITH CHECK (true);  -- Events inserted by triggers/API


-- =====================================================
-- Enable Realtime
-- =====================================================

-- Enable realtime for participants table
ALTER PUBLICATION supabase_realtime ADD TABLE participants;

-- Note: sessions table changes are less frequent,
-- but can be added if needed for session status updates
-- ALTER PUBLICATION supabase_realtime ADD TABLE sessions;
