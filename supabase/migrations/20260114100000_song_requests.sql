-- =====================================================
-- Song Search & Queue Management Schema
-- Feature: 003-song-search-queue
-- Date: 2026-01-14
-- =====================================================

BEGIN;

-- =====================================================
-- Update session_events to support song events
-- =====================================================

-- Drop existing constraint
ALTER TABLE session_events
  DROP CONSTRAINT IF EXISTS session_events_event_type_check;

-- Add updated constraint with song events
ALTER TABLE session_events
  ADD CONSTRAINT session_events_event_type_check
    CHECK (event_type IN (
      'session_created',
      'session_ended',
      'session_auto_expired',
      'participant_joined',
      'participant_left',
      'participant_removed',
      'song_requested',
      'song_playing',
      'song_played',
      'song_deleted',
      'song_skipped',
      'song_status_changed'
    ));

-- =====================================================
-- T002.3: Add session settings columns
-- =====================================================

ALTER TABLE sessions
  ADD COLUMN IF NOT EXISTS explicit_filter_enabled BOOLEAN DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS max_queue_length INTEGER DEFAULT 50,
  ADD COLUMN IF NOT EXISTS max_songs_per_guest INTEGER DEFAULT 3,
  ADD COLUMN IF NOT EXISTS max_track_duration_minutes INTEGER DEFAULT 10;

-- Drop existing constraints if they exist
ALTER TABLE sessions
  DROP CONSTRAINT IF EXISTS chk_max_queue_length,
  DROP CONSTRAINT IF EXISTS chk_max_songs_per_guest,
  DROP CONSTRAINT IF EXISTS chk_max_track_duration;

-- Add constraints for settings
ALTER TABLE sessions
  ADD CONSTRAINT chk_max_queue_length
    CHECK (max_queue_length >= 10 AND max_queue_length <= 100),
  ADD CONSTRAINT chk_max_songs_per_guest
    CHECK (max_songs_per_guest >= 1 AND max_songs_per_guest <= 10),
  ADD CONSTRAINT chk_max_track_duration
    CHECK (max_track_duration_minutes >= 1 AND max_track_duration_minutes <= 30);


-- =====================================================
-- T002.1: song_requests table
-- =====================================================

CREATE TABLE IF NOT EXISTS song_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,

  -- Requester info
  guest_id VARCHAR(36),  -- Browser UUID for guests
  participant_id UUID REFERENCES participants(id) ON DELETE SET NULL,

  -- Spotify track metadata (cached to avoid extra API calls)
  track_uri VARCHAR(255) NOT NULL,  -- spotify:track:xxxxx
  track_name VARCHAR(500) NOT NULL,
  track_artist VARCHAR(500) NOT NULL,
  track_album VARCHAR(500),
  track_album_cover_url TEXT,
  track_duration_ms INTEGER NOT NULL,
  track_explicit BOOLEAN DEFAULT FALSE,
  track_preview_url TEXT,
  track_popularity INTEGER,

  -- Queue position (1-based, nullable for deleted items)
  queue_position INTEGER,

  -- Status tracking
  status VARCHAR(20) NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'playing', 'played', 'deleted', 'skipped')),

  -- Timestamps
  requested_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  added_to_spotify_at TIMESTAMP WITH TIME ZONE,  -- When actually added to Spotify queue
  played_at TIMESTAMP WITH TIME ZONE,
  deleted_at TIMESTAMP WITH TIME ZONE,

  -- Ensure track_uri format
  CONSTRAINT chk_track_uri_format
    CHECK (track_uri ~ '^spotify:track:[a-zA-Z0-9]+$')
);

-- Indexes for song_requests
CREATE INDEX idx_song_requests_session_pending
  ON song_requests(session_id, queue_position)
  WHERE status = 'pending';

CREATE INDEX idx_song_requests_session_status
  ON song_requests(session_id, status);

CREATE INDEX idx_song_requests_guest
  ON song_requests(session_id, guest_id)
  WHERE status = 'pending';

CREATE INDEX idx_song_requests_track_uri
  ON song_requests(session_id, track_uri)
  WHERE status = 'pending';

-- Unique constraint: one track per session (among pending songs)
CREATE UNIQUE INDEX idx_song_requests_unique_track
  ON song_requests(session_id, track_uri)
  WHERE status = 'pending';


-- =====================================================
-- T002.2: duplicate_requests table (for analytics)
-- =====================================================

CREATE TABLE IF NOT EXISTS duplicate_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
  original_request_id UUID NOT NULL REFERENCES song_requests(id) ON DELETE CASCADE,
  guest_id VARCHAR(36) NOT NULL,
  track_uri VARCHAR(255) NOT NULL,
  requested_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Index for duplicate analytics
CREATE INDEX idx_duplicate_requests_session
  ON duplicate_requests(session_id);

CREATE INDEX idx_duplicate_requests_original
  ON duplicate_requests(original_request_id);


-- =====================================================
-- Functions & Triggers
-- =====================================================

-- Function to calculate next queue position
CREATE OR REPLACE FUNCTION get_next_queue_position(p_session_id UUID)
RETURNS INTEGER AS $$
DECLARE
  next_pos INTEGER;
BEGIN
  SELECT COALESCE(MAX(queue_position), 0) + 1 INTO next_pos
  FROM song_requests
  WHERE session_id = p_session_id
    AND status = 'pending';
  RETURN next_pos;
END;
$$ LANGUAGE plpgsql;


-- Function to auto-assign queue position on insert
CREATE OR REPLACE FUNCTION assign_queue_position()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.queue_position IS NULL AND NEW.status = 'pending' THEN
    NEW.queue_position := get_next_queue_position(NEW.session_id);
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_assign_queue_position
  BEFORE INSERT ON song_requests
  FOR EACH ROW
  EXECUTE FUNCTION assign_queue_position();


-- Function to enforce queue length limit
CREATE OR REPLACE FUNCTION check_queue_length()
RETURNS TRIGGER AS $$
DECLARE
  current_count INTEGER;
  max_length INTEGER;
BEGIN
  -- Get current pending count
  SELECT COUNT(*) INTO current_count
  FROM song_requests
  WHERE session_id = NEW.session_id
    AND status = 'pending';

  -- Get session's max queue length
  SELECT COALESCE(s.max_queue_length, 50) INTO max_length
  FROM sessions s
  WHERE s.id = NEW.session_id;

  IF current_count >= max_length THEN
    RAISE EXCEPTION 'Queue is full (maximum % songs)', max_length
      USING ERRCODE = 'P0002';
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_check_queue_length
  BEFORE INSERT ON song_requests
  FOR EACH ROW
  EXECUTE FUNCTION check_queue_length();


-- Function to enforce songs per guest limit
CREATE OR REPLACE FUNCTION check_songs_per_guest()
RETURNS TRIGGER AS $$
DECLARE
  guest_count INTEGER;
  max_songs INTEGER;
BEGIN
  -- Skip if no guest_id (e.g., host adding)
  IF NEW.guest_id IS NULL THEN
    RETURN NEW;
  END IF;

  -- Get current pending count for this guest
  SELECT COUNT(*) INTO guest_count
  FROM song_requests
  WHERE session_id = NEW.session_id
    AND guest_id = NEW.guest_id
    AND status = 'pending';

  -- Get session's max songs per guest
  SELECT COALESCE(s.max_songs_per_guest, 3) INTO max_songs
  FROM sessions s
  WHERE s.id = NEW.session_id;

  IF guest_count >= max_songs THEN
    RAISE EXCEPTION 'Maximum % songs per guest reached', max_songs
      USING ERRCODE = 'P0003';
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_check_songs_per_guest
  BEFORE INSERT ON song_requests
  FOR EACH ROW
  EXECUTE FUNCTION check_songs_per_guest();


-- Function to log song request events
CREATE OR REPLACE FUNCTION log_song_request_event()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO session_events (session_id, event_type, actor_id, metadata)
    VALUES (
      NEW.session_id,
      'song_requested',
      NEW.participant_id,
      jsonb_build_object(
        'track_name', NEW.track_name,
        'track_artist', NEW.track_artist,
        'track_uri', NEW.track_uri,
        'queue_position', NEW.queue_position
      )
    );
  ELSIF TG_OP = 'UPDATE' THEN
    -- Log status changes
    IF OLD.status != NEW.status THEN
      INSERT INTO session_events (session_id, event_type, actor_id, metadata)
      VALUES (
        NEW.session_id,
        CASE NEW.status
          WHEN 'playing' THEN 'song_playing'
          WHEN 'played' THEN 'song_played'
          WHEN 'deleted' THEN 'song_deleted'
          WHEN 'skipped' THEN 'song_skipped'
          ELSE 'song_status_changed'
        END,
        NEW.participant_id,
        jsonb_build_object(
          'track_name', NEW.track_name,
          'track_uri', NEW.track_uri,
          'old_status', OLD.status,
          'new_status', NEW.status
        )
      );
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_log_song_request
  AFTER INSERT OR UPDATE ON song_requests
  FOR EACH ROW
  EXECUTE FUNCTION log_song_request_event();


-- =====================================================
-- T002.4: Row Level Security (RLS)
-- =====================================================

ALTER TABLE song_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE duplicate_requests ENABLE ROW LEVEL SECURITY;

-- song_requests policies

-- Anyone in active session can view song requests
CREATE POLICY "Session participants can view song requests"
  ON song_requests FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM sessions
      WHERE sessions.id = song_requests.session_id
      AND sessions.status = 'active'
    )
  );

-- Anyone can insert song requests (API validates session/guest)
CREATE POLICY "Anyone can request songs"
  ON song_requests FOR INSERT
  WITH CHECK (true);  -- API handles validation

-- Host can update any song in their session
CREATE POLICY "Host can update song requests"
  ON song_requests FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM sessions
      WHERE sessions.id = song_requests.session_id
      AND sessions.host_id::text = auth.uid()::text
    )
  );

-- Guest can update own song requests (for deletion)
CREATE POLICY "Guest can update own song requests"
  ON song_requests FOR UPDATE
  USING (guest_id IS NOT NULL);  -- API validates guest_id match


-- duplicate_requests policies

-- Only host can view duplicate requests (analytics)
CREATE POLICY "Host can view duplicate requests"
  ON duplicate_requests FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM sessions
      WHERE sessions.id = duplicate_requests.session_id
      AND sessions.host_id::text = auth.uid()::text
    )
  );

-- System can insert duplicate requests
CREATE POLICY "System can log duplicate requests"
  ON duplicate_requests FOR INSERT
  WITH CHECK (true);


-- =====================================================
-- Enable Realtime for song_requests
-- =====================================================

ALTER PUBLICATION supabase_realtime ADD TABLE song_requests;


-- =====================================================
-- Rollback statements (for reference)
-- =====================================================
/*
-- To rollback this migration:

DROP TRIGGER IF EXISTS trg_log_song_request ON song_requests;
DROP TRIGGER IF EXISTS trg_check_songs_per_guest ON song_requests;
DROP TRIGGER IF EXISTS trg_check_queue_length ON song_requests;
DROP TRIGGER IF EXISTS trg_assign_queue_position ON song_requests;

DROP FUNCTION IF EXISTS log_song_request_event();
DROP FUNCTION IF EXISTS check_songs_per_guest();
DROP FUNCTION IF EXISTS check_queue_length();
DROP FUNCTION IF EXISTS assign_queue_position();
DROP FUNCTION IF EXISTS get_next_queue_position(UUID);

DROP TABLE IF EXISTS duplicate_requests;
DROP TABLE IF EXISTS song_requests;

ALTER TABLE sessions
  DROP COLUMN IF EXISTS explicit_filter_enabled,
  DROP COLUMN IF EXISTS max_queue_length,
  DROP COLUMN IF EXISTS max_songs_per_guest,
  DROP COLUMN IF EXISTS max_track_duration_minutes;

ALTER TABLE sessions
  DROP CONSTRAINT IF EXISTS chk_max_queue_length,
  DROP CONSTRAINT IF EXISTS chk_max_songs_per_guest,
  DROP CONSTRAINT IF EXISTS chk_max_track_duration;
*/

COMMIT;
