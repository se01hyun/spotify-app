# Data Model: Session Management & Guest Access

**Feature**: 002-session-guest
**Date**: 2026-01-14
**Status**: Complete

## Overview

This document defines the database schema, entity relationships, and data access patterns for session management and guest access functionality.

---

## Entity Relationship Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                         DATABASE SCHEMA                          │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  ┌──────────────┐          ┌──────────────────┐                 │
│  │    users     │          │     sessions     │                 │
│  │  (from 001)  │◄────────┤                  │                 │
│  ├──────────────┤  host_id ├──────────────────┤                 │
│  │ id (PK)      │          │ id (PK)          │                 │
│  │ spotify_id   │          │ code (UNIQUE)    │                 │
│  │ email        │          │ host_id (FK)     │                 │
│  │ created_at   │          │ status           │                 │
│  └──────────────┘          │ created_at       │                 │
│                            │ ended_at         │                 │
│                            │ last_activity_at │                 │
│                            └────────┬─────────┘                 │
│                                     │                           │
│                                     │ 1:N                       │
│                                     ▼                           │
│                            ┌──────────────────┐                 │
│                            │   participants   │                 │
│                            ├──────────────────┤                 │
│                            │ id (PK)          │                 │
│                            │ session_id (FK)  │                 │
│                            │ guest_id         │                 │
│                            │ user_id (FK)     │                 │
│                            │ nickname         │                 │
│                            │ role             │                 │
│                            │ joined_at        │                 │
│                            │ left_at          │                 │
│                            │ removed_by_host  │                 │
│                            └────────┬─────────┘                 │
│                                     │                           │
│                                     │ 1:N (events per session)  │
│                                     ▼                           │
│                            ┌──────────────────┐                 │
│                            │  session_events  │                 │
│                            ├──────────────────┤                 │
│                            │ id (PK)          │                 │
│                            │ session_id (FK)  │                 │
│                            │ event_type       │                 │
│                            │ actor_id (FK)    │                 │
│                            │ metadata         │                 │
│                            │ created_at       │                 │
│                            └──────────────────┘                 │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

---

## Entities

### 1. Sessions

Represents a music sharing session created by an authenticated host.

| Field | Type | Constraints | Description |
|-------|------|-------------|-------------|
| id | UUID | PK, DEFAULT gen_random_uuid() | Unique session identifier |
| code | VARCHAR(6) | UNIQUE, NOT NULL | 6-character join code (A-Z excluding I,L,O + 2-9) |
| host_id | UUID | FK → users(id), NOT NULL | Host user reference |
| status | VARCHAR(20) | NOT NULL, DEFAULT 'active', CHECK IN ('active', 'ended') | Session lifecycle state |
| created_at | TIMESTAMPTZ | DEFAULT NOW() | Session creation time |
| ended_at | TIMESTAMPTZ | NULL | Session end time (NULL if active) |
| last_activity_at | TIMESTAMPTZ | DEFAULT NOW() | Last activity for auto-expiry |

**Constraints**:
- `unique_active_host`: EXCLUDE constraint ensuring one active session per host
- `code` is unique only among active sessions (partial unique index)

**Indexes**:
```sql
CREATE INDEX idx_sessions_code ON sessions(code) WHERE status = 'active';
CREATE INDEX idx_sessions_host ON sessions(host_id) WHERE status = 'active';
CREATE INDEX idx_sessions_last_activity ON sessions(last_activity_at) WHERE status = 'active';
```

---

### 2. Participants

Represents participants in a session (both host and guests).

| Field | Type | Constraints | Description |
|-------|------|-------------|-------------|
| id | UUID | PK, DEFAULT gen_random_uuid() | Unique participant identifier |
| session_id | UUID | FK → sessions(id) ON DELETE CASCADE, NOT NULL | Session reference |
| guest_id | VARCHAR(36) | NULL | Browser UUID for guests (NULL for host) |
| user_id | UUID | FK → users(id), NULL | User reference for host (NULL for guests) |
| nickname | VARCHAR(20) | NOT NULL | Display name (2-20 characters) |
| role | VARCHAR(10) | NOT NULL, CHECK IN ('host', 'guest') | Participant role |
| joined_at | TIMESTAMPTZ | DEFAULT NOW() | Join timestamp |
| left_at | TIMESTAMPTZ | NULL | Leave timestamp (NULL if active) |
| removed_by_host | BOOLEAN | DEFAULT FALSE | Whether removed by host |

**Constraints**:
- `UNIQUE (session_id, guest_id)`: One entry per guest per session
- `UNIQUE (session_id, user_id)`: One entry per user per session (for host)
- Nickname length: 2-20 characters (enforced at API level)

**Indexes**:
```sql
CREATE INDEX idx_participants_session ON participants(session_id) WHERE left_at IS NULL;
CREATE INDEX idx_participants_guest ON participants(guest_id);
```

---

### 3. Session Events

Logs all significant events for analytics and history.

| Field | Type | Constraints | Description |
|-------|------|-------------|-------------|
| id | UUID | PK, DEFAULT gen_random_uuid() | Unique event identifier |
| session_id | UUID | FK → sessions(id) ON DELETE CASCADE, NOT NULL | Session reference |
| event_type | VARCHAR(50) | NOT NULL | Event type code |
| actor_id | UUID | FK → participants(id), NULL | Participant who triggered event |
| metadata | JSONB | DEFAULT '{}' | Additional event data |
| created_at | TIMESTAMPTZ | DEFAULT NOW() | Event timestamp |

**Event Types**:
| Type | Description | Metadata |
|------|-------------|----------|
| session_created | Session was created | {} |
| session_ended | Session ended by host | {} |
| session_auto_expired | Session expired due to inactivity | { last_activity_at } |
| participant_joined | Participant joined session | { nickname, role } |
| participant_left | Participant left voluntarily | { nickname } |
| participant_removed | Participant removed by host | { nickname, removed_by } |

**Indexes**:
```sql
CREATE INDEX idx_session_events_session ON session_events(session_id);
CREATE INDEX idx_session_events_type ON session_events(event_type);
```

---

## SQL Schema

```sql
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
```

---

## TypeScript Types

```typescript
// types/session.ts

export type SessionStatus = 'active' | 'ended'
export type ParticipantRole = 'host' | 'guest'

export interface Session {
  id: string
  code: string
  host_id: string
  status: SessionStatus
  created_at: string
  ended_at: string | null
  last_activity_at: string
}

export interface Participant {
  id: string
  session_id: string
  guest_id: string | null
  user_id: string | null
  nickname: string
  role: ParticipantRole
  joined_at: string
  left_at: string | null
  removed_by_host: boolean
}

export type SessionEventType =
  | 'session_created'
  | 'session_ended'
  | 'session_auto_expired'
  | 'participant_joined'
  | 'participant_left'
  | 'participant_removed'

export interface SessionEvent {
  id: string
  session_id: string
  event_type: SessionEventType
  actor_id: string | null
  metadata: Record<string, unknown>
  created_at: string
}

// API Response types
export interface SessionWithParticipants extends Session {
  participants: Participant[]
}

export interface JoinSessionRequest {
  nickname: string
  guest_id: string
}

export interface JoinSessionResponse {
  participant: Participant
  session: Session
}

export interface SessionError {
  error: string
  message: string
}
```

---

## Data Access Patterns

### Common Queries

```typescript
// 1. Create session
const { data: session } = await supabase
  .from('sessions')
  .insert({
    code: generateUniqueCode(),
    host_id: userId
  })
  .select()
  .single()

// Add host as participant
await supabase.from('participants').insert({
  session_id: session.id,
  user_id: userId,
  nickname: hostNickname,
  role: 'host'
})

// 2. Find session by code
const { data: session } = await supabase
  .from('sessions')
  .select('*')
  .eq('code', code.toUpperCase())
  .eq('status', 'active')
  .single()

// 3. Get active participants
const { data: participants } = await supabase
  .from('participants')
  .select('*')
  .eq('session_id', sessionId)
  .is('left_at', null)
  .order('joined_at', { ascending: true })

// 4. Join session
const { data: participant, error } = await supabase
  .from('participants')
  .insert({
    session_id: sessionId,
    guest_id: guestId,
    nickname: nickname,
    role: 'guest'
  })
  .select()
  .single()

// Error P0001 = session full

// 5. Leave session
await supabase
  .from('participants')
  .update({ left_at: new Date().toISOString() })
  .eq('session_id', sessionId)
  .eq('guest_id', guestId)

// 6. End session
await supabase
  .from('sessions')
  .update({
    status: 'ended',
    ended_at: new Date().toISOString()
  })
  .eq('id', sessionId)
  .eq('host_id', userId)

// 7. Get host's session history
const { data: sessions } = await supabase
  .from('sessions')
  .select(`
    *,
    participants(*)
  `)
  .eq('host_id', userId)
  .order('created_at', { ascending: false })

// 8. Check if guest is in any session
const { data: participation } = await supabase
  .from('participants')
  .select('*, sessions(*)')
  .eq('guest_id', guestId)
  .is('left_at', null)
  .eq('sessions.status', 'active')
  .single()
```

---

## Migration Notes

### From 001-host-auth-spotify

This schema extends the existing database:
- Uses `users` table from 001 for host references
- No modifications needed to existing tables
- New tables: `sessions`, `participants`, `session_events`

### Rollback Script

```sql
-- Rollback 002-session-guest schema
DROP TABLE IF EXISTS session_events CASCADE;
DROP TABLE IF EXISTS participants CASCADE;
DROP TABLE IF EXISTS sessions CASCADE;

DROP FUNCTION IF EXISTS check_participant_limit CASCADE;
DROP FUNCTION IF EXISTS log_participant_join CASCADE;
DROP FUNCTION IF EXISTS log_participant_leave CASCADE;
```

---

**Status**: Data model complete. Ready for API contracts.
