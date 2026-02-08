# Phase 0: Research & Technology Decisions

**Feature**: Session Management & Guest Access
**Date**: 2026-01-14
**Status**: Complete

## Overview

This document consolidates research findings for implementing session management and guest access features. The implementation builds on 001-host-auth-spotify and uses the existing stack (Next.js 16.1.1, React 19.2.3, TypeScript 5.x, Supabase, NextAuth.js).

---

## 1. Session Code Generation

### Decision: Custom 6-Character Alphanumeric Generator

**Rationale**:
- 6 characters provide sufficient uniqueness (~544 million combinations with restricted charset)
- Excludes confusing characters (0/O, 1/I/L) for better voice/verbal sharing
- Easy to type on mobile keyboards
- Human-memorable length

**Character Set**:
```typescript
// Valid characters: A-Z (excluding I, L, O) + 2-9
const CHARSET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
// 23 letters + 8 numbers = 31 characters
// 31^6 = 887,503,681 combinations
```

**Alternatives Considered**:
1. **UUID (truncated)**: Rejected - harder to type/read, includes confusing characters
2. **nanoid**: Rejected - adds dependency for simple use case
3. **4-character codes**: Rejected - only ~923k combinations, collision risk too high

**Implementation**:
```typescript
function generateSessionCode(): string {
  const CHARSET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
  let code = ''
  const randomValues = crypto.getRandomValues(new Uint8Array(6))
  for (let i = 0; i < 6; i++) {
    code += CHARSET[randomValues[i] % CHARSET.length]
  }
  return code
}

// Collision check: verify uniqueness against active sessions
async function generateUniqueCode(): Promise<string> {
  let code: string
  let attempts = 0
  const MAX_ATTEMPTS = 10

  do {
    code = generateSessionCode()
    const existing = await supabase
      .from('sessions')
      .select('id')
      .eq('code', code)
      .eq('status', 'active')
      .single()

    if (!existing.data) break
    attempts++
  } while (attempts < MAX_ATTEMPTS)

  if (attempts >= MAX_ATTEMPTS) {
    throw new Error('Failed to generate unique session code')
  }

  return code
}
```

---

## 2. Guest Identity Management

### Decision: Browser-Based Anonymous UUID with LocalStorage

**Rationale**:
- No authentication required (constitution requirement)
- Persistent across page refreshes (spec requirement FR-014)
- Unique per browser/device
- Privacy-friendly (no tracking across sites)

**Implementation Strategy**:

```typescript
// lib/session/guest-id.ts
const GUEST_ID_KEY = 'spotifysync_guest_id'

export function getOrCreateGuestId(): string {
  if (typeof window === 'undefined') {
    throw new Error('Guest ID can only be accessed in browser')
  }

  let guestId = localStorage.getItem(GUEST_ID_KEY)

  if (!guestId) {
    guestId = crypto.randomUUID()
    localStorage.setItem(GUEST_ID_KEY, guestId)
  }

  return guestId
}

export function clearGuestId(): void {
  localStorage.removeItem(GUEST_ID_KEY)
}
```

**Session Restoration Flow**:
1. Guest opens page → Check localStorage for guest ID
2. If ID exists → Check for active participation in any session
3. If participation found → Restore session state
4. If no participation → Show join form

**Alternatives Considered**:
1. **Session Storage**: Rejected - doesn't persist across tab close
2. **Cookies**: Rejected - adds complexity, doesn't provide advantages
3. **IP-based**: Rejected - unreliable for mobile networks, shared IPs

---

## 3. Real-time Updates with Supabase Realtime

### Decision: Supabase Realtime with Postgres Changes

**Rationale**:
- Already using Supabase for database
- Native WebSocket support with automatic reconnection
- Row-level subscriptions for efficient updates
- Built-in presence features for participant tracking

**Subscription Architecture**:

```typescript
// Real-time subscription for participant updates
const channel = supabase
  .channel(`session:${sessionId}`)
  .on(
    'postgres_changes',
    {
      event: '*',
      schema: 'public',
      table: 'participants',
      filter: `session_id=eq.${sessionId}`
    },
    (payload) => {
      switch (payload.eventType) {
        case 'INSERT':
          handleParticipantJoin(payload.new)
          break
        case 'DELETE':
          handleParticipantLeave(payload.old)
          break
        case 'UPDATE':
          handleParticipantUpdate(payload.new)
          break
      }
    }
  )
  .subscribe()
```

**Connection State Handling**:
```typescript
// Connection states: SUBSCRIBED, TIMED_OUT, CLOSED, CHANNEL_ERROR
channel.subscribe((status) => {
  if (status === 'SUBSCRIBED') {
    setConnectionStatus('connected')
  } else if (status === 'TIMED_OUT') {
    setConnectionStatus('reconnecting')
    // Auto-retry handled by Supabase
  } else if (status === 'CLOSED') {
    setConnectionStatus('disconnected')
  }
})
```

**Reconnection Strategy** (per clarification):
- Automatic reconnection for 30 seconds
- Show "연결 중..." status during reconnection
- After 30 seconds, show rejoin prompt

**Alternatives Considered**:
1. **Socket.io**: Rejected - adds complexity, separate server needed
2. **Polling**: Rejected - higher latency, more server load
3. **Server-Sent Events**: Rejected - one-way only, less suitable for bidirectional updates

---

## 4. Database Schema Design

### Decision: Three-Table Schema with Soft Delete

**Schema**:

```sql
-- Sessions table
CREATE TABLE sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code VARCHAR(6) UNIQUE NOT NULL,
  host_id UUID NOT NULL REFERENCES users(id),
  status VARCHAR(20) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'ended')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  ended_at TIMESTAMP WITH TIME ZONE,
  last_activity_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  CONSTRAINT unique_active_host EXCLUDE USING btree (host_id WITH =) WHERE (status = 'active')
);

-- Participants table
CREATE TABLE participants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
  guest_id VARCHAR(36), -- Browser UUID for guests, NULL for host
  user_id UUID REFERENCES users(id), -- Only for host
  nickname VARCHAR(20) NOT NULL,
  role VARCHAR(10) NOT NULL CHECK (role IN ('host', 'guest')),
  joined_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  left_at TIMESTAMP WITH TIME ZONE, -- NULL if still active
  removed_by_host BOOLEAN DEFAULT FALSE,
  UNIQUE (session_id, guest_id),
  UNIQUE (session_id, user_id)
);

-- Session events (for analytics)
CREATE TABLE session_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
  event_type VARCHAR(50) NOT NULL, -- 'participant_joined', 'participant_left', 'session_ended', etc.
  actor_id UUID, -- participant who triggered the event
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX idx_sessions_code ON sessions(code) WHERE status = 'active';
CREATE INDEX idx_sessions_host ON sessions(host_id) WHERE status = 'active';
CREATE INDEX idx_participants_session ON participants(session_id) WHERE left_at IS NULL;
CREATE INDEX idx_participants_guest ON participants(guest_id);
CREATE INDEX idx_session_events_session ON session_events(session_id);
CREATE INDEX idx_sessions_last_activity ON sessions(last_activity_at) WHERE status = 'active';
```

**Key Design Decisions**:

1. **EXCLUDE constraint** on sessions: Ensures one active session per host at database level
2. **Soft delete for participants**: `left_at` timestamp instead of hard delete for analytics
3. **Separate guest_id and user_id**: Distinguishes between anonymous guests and authenticated hosts
4. **Event logging**: All session events recorded for future analytics (DJ of the Day)

**Data Retention** (per clarification):
- All session data permanently stored
- Supports future analytics features

---

## 5. Session Lifecycle Management

### Decision: State Machine with Database Constraints

**Session States**:
```
created ──────► active ──────► ended
                  │
                  └──► auto_expired (after 2h inactivity)
```

**State Transitions**:

| From | To | Trigger | Action |
|------|-----|---------|--------|
| - | active | Host creates session | Generate code, add host as participant |
| active | ended | Host ends session | Set ended_at, notify all participants |
| active | ended | Auto-expiry (2h) | Background job sets ended_at |

**Auto-Expiry Implementation**:
```typescript
// Option 1: Supabase Edge Function (scheduled)
// Runs every 15 minutes
export async function expireInactiveSessions() {
  const twoHoursAgo = new Date(Date.now() - 2 * 60 * 60 * 1000)

  const { data: expired } = await supabase
    .from('sessions')
    .update({
      status: 'ended',
      ended_at: new Date().toISOString()
    })
    .eq('status', 'active')
    .lt('last_activity_at', twoHoursAgo.toISOString())
    .select()

  // Log expiry events
  for (const session of expired ?? []) {
    await supabase.from('session_events').insert({
      session_id: session.id,
      event_type: 'session_auto_expired',
      metadata: { last_activity_at: session.last_activity_at }
    })
  }
}
```

**Activity Tracking**:
```typescript
// Update last_activity_at on significant actions
async function updateSessionActivity(sessionId: string) {
  await supabase
    .from('sessions')
    .update({ last_activity_at: new Date().toISOString() })
    .eq('id', sessionId)
}
```

---

## 6. Participant Count Enforcement

### Decision: Database-Level Check with API Validation

**Implementation** (per clarification - 20 max participants, reject with message):

```sql
-- Function to check participant count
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
    RAISE EXCEPTION 'Session is full (maximum 20 participants)';
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER enforce_participant_limit
  BEFORE INSERT ON participants
  FOR EACH ROW
  EXECUTE FUNCTION check_participant_limit();
```

**API Validation**:
```typescript
// Pre-check before attempting join
async function canJoinSession(sessionId: string): Promise<{
  canJoin: boolean
  reason?: string
}> {
  const { count } = await supabase
    .from('participants')
    .select('*', { count: 'exact', head: true })
    .eq('session_id', sessionId)
    .is('left_at', null)

  if (count >= 20) {
    return {
      canJoin: false,
      reason: '세션이 가득 찼습니다'
    }
  }

  return { canJoin: true }
}
```

---

## 7. Row Level Security (RLS) Policies

### Decision: Role-Based Access Control

**Policies**:

```sql
-- Enable RLS
ALTER TABLE sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE session_events ENABLE ROW LEVEL SECURITY;

-- Sessions: Anyone can read active sessions (for join flow)
CREATE POLICY "Anyone can view active sessions"
  ON sessions FOR SELECT
  USING (status = 'active');

-- Sessions: Only authenticated users can create
CREATE POLICY "Authenticated users can create sessions"
  ON sessions FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = host_id);

-- Sessions: Only host can update/end their session
CREATE POLICY "Host can update own session"
  ON sessions FOR UPDATE
  TO authenticated
  USING (auth.uid() = host_id);

-- Participants: Anyone can view participants of active sessions
CREATE POLICY "Anyone can view session participants"
  ON participants FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM sessions
    WHERE sessions.id = participants.session_id
    AND sessions.status = 'active'
  ));

-- Participants: Anyone can insert (join) - API validates
CREATE POLICY "Anyone can join sessions"
  ON participants FOR INSERT
  WITH CHECK (true);  -- API handles validation

-- Participants: Host can delete (remove) guests
CREATE POLICY "Host can remove participants"
  ON participants FOR UPDATE
  TO authenticated
  USING (EXISTS (
    SELECT 1 FROM sessions
    WHERE sessions.id = participants.session_id
    AND sessions.host_id = auth.uid()
  ));

-- Guest can leave (update own record)
CREATE POLICY "Participants can leave"
  ON participants FOR UPDATE
  USING (
    guest_id IS NOT NULL  -- Only guests (not host)
  );
```

---

## 8. API Endpoint Design

### Decision: RESTful API with Next.js App Router

**Endpoint Summary**:

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | /api/sessions | Host | Create new session |
| GET | /api/sessions | Host | List host's sessions (history) |
| GET | /api/sessions/validate?code=XXXXXX | - | Validate join code |
| GET | /api/sessions/[id] | Host/Guest | Get session details |
| DELETE | /api/sessions/[id] | Host | End session |
| POST | /api/sessions/[id]/join | Guest | Join session |
| POST | /api/sessions/[id]/leave | Guest | Leave session |
| GET | /api/sessions/[id]/participants | Host/Guest | Get participant list |
| DELETE | /api/sessions/[id]/participants/[participantId] | Host | Remove guest |

**Request/Response Examples**:

```typescript
// POST /api/sessions - Create session
// Request: (no body - host determined from session)
// Response:
{
  id: "uuid",
  code: "ABC123",
  status: "active",
  created_at: "2026-01-14T12:00:00Z",
  participants: [{
    id: "uuid",
    nickname: "호스트",
    role: "host",
    joined_at: "2026-01-14T12:00:00Z"
  }]
}

// POST /api/sessions/[id]/join - Join session
// Request:
{
  nickname: "게스트닉네임",
  guest_id: "browser-uuid"
}
// Response:
{
  id: "participant-uuid",
  session_id: "session-uuid",
  nickname: "게스트닉네임",
  role: "guest",
  joined_at: "2026-01-14T12:00:00Z"
}

// Error Response (session full):
{
  error: "SESSION_FULL",
  message: "세션이 가득 찼습니다"
}
```

---

## 9. React Hooks for State Management

### Decision: Custom Hooks with Supabase Realtime

**Hook Architecture**:

```typescript
// hooks/useSession.ts - Host session management
export function useSession(sessionId: string) {
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<Error | null>(null)

  // Fetch initial session
  useEffect(() => {
    fetchSession()
  }, [sessionId])

  // Real-time updates
  useEffect(() => {
    const channel = supabase
      .channel(`session:${sessionId}`)
      .on('postgres_changes', { ... })
      .subscribe()

    return () => { channel.unsubscribe() }
  }, [sessionId])

  return { session, loading, error, endSession, removeParticipant }
}

// hooks/useParticipants.ts - Real-time participant list
export function useParticipants(sessionId: string) {
  const [participants, setParticipants] = useState<Participant[]>([])
  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>('connecting')

  // Subscribe to participant changes
  // Handle reconnection with 30s timeout
  // ...

  return { participants, connectionStatus }
}

// hooks/useGuestSession.ts - Guest session state
export function useGuestSession() {
  const [currentSession, setCurrentSession] = useState<Session | null>(null)
  const [participant, setParticipant] = useState<Participant | null>(null)

  // Check for existing session on mount
  // Handle session restoration
  // Provide join/leave methods

  return { currentSession, participant, joinSession, leaveSession }
}
```

---

## 10. Error Handling Strategy

### Decision: Typed Error Codes with User-Friendly Messages

**Error Codes**:

| Code | HTTP | Korean Message | Recovery Action |
|------|------|----------------|-----------------|
| SESSION_NOT_FOUND | 404 | 세션을 찾을 수 없습니다 | Show join form |
| SESSION_ENDED | 410 | 세션이 종료되었습니다 | Redirect to home |
| SESSION_FULL | 403 | 세션이 가득 찼습니다 | Show full message |
| INVALID_CODE | 400 | 유효하지 않은 코드입니다 | Show error, retry |
| ALREADY_IN_SESSION | 409 | 이미 다른 세션에 참여 중입니다 | Offer to switch |
| NICKNAME_REQUIRED | 400 | 닉네임을 입력해주세요 | Show form error |
| NICKNAME_TOO_LONG | 400 | 닉네임은 20자 이하여야 합니다 | Show form error |
| NOT_HOST | 403 | 호스트만 가능한 작업입니다 | Show error |
| CONNECTION_LOST | - | 연결이 끊어졌습니다. 재연결 중... | Auto-reconnect |
| RECONNECT_FAILED | - | 연결 실패. 다시 참여해주세요 | Show rejoin button |

**Implementation**:
```typescript
class SessionError extends Error {
  constructor(
    public code: string,
    public message: string,
    public httpStatus: number = 400
  ) {
    super(message)
  }
}

// API error handling
export function handleSessionError(error: unknown): NextResponse {
  if (error instanceof SessionError) {
    return NextResponse.json(
      { error: error.code, message: error.message },
      { status: error.httpStatus }
    )
  }

  console.error('Unexpected error:', error)
  return NextResponse.json(
    { error: 'UNKNOWN_ERROR', message: '오류가 발생했습니다' },
    { status: 500 }
  )
}
```

---

## 11. Testing Strategy

### 11.1 Unit Tests (Vitest)

**Coverage**:
- Session code generation (uniqueness, format)
- Guest ID management
- Nickname validation
- Error handling utilities

**Example**:
```typescript
// tests/unit/lib/session/code-generator.test.ts
describe('generateSessionCode', () => {
  it('should generate 6-character code', () => {
    const code = generateSessionCode()
    expect(code).toHaveLength(6)
  })

  it('should only contain valid characters', () => {
    const code = generateSessionCode()
    expect(code).toMatch(/^[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{6}$/)
  })

  it('should not contain confusing characters', () => {
    const code = generateSessionCode()
    expect(code).not.toMatch(/[0O1IL]/)
  })
})
```

### 11.2 Integration Tests

**Coverage**:
- Session CRUD operations
- Participant join/leave flows
- Real-time subscription handling
- Error scenarios

### 11.3 E2E Tests (Playwright)

**Coverage**:
- Host creates session → displays code
- Guest joins with code → enters nickname → sees session
- Host sees participant list update
- Host ends session → guests redirected
- Session full scenario
- Connection loss and recovery

---

## 12. Performance Considerations

### 12.1 Database Optimization
- Partial indexes on active sessions/participants
- Efficient queries with proper WHERE clauses
- Connection pooling via Supabase

### 12.2 Real-time Optimization
- Subscribe only to relevant session channel
- Unsubscribe on component unmount
- Batch participant updates if needed

### 12.3 Client-Side Optimization
- Debounce nickname input validation
- Optimistic UI updates for join/leave
- Loading states for all async operations

---

## Appendix: External Resources

### Supabase Documentation
- [Realtime Guide](https://supabase.com/docs/guides/realtime)
- [Postgres Changes](https://supabase.com/docs/guides/realtime/postgres-changes)
- [Row Level Security](https://supabase.com/docs/guides/auth/row-level-security)

### Related Features
- [001-host-auth-spotify](../001-host-auth-spotify/research.md) - Authentication foundation

---

**Status**: All research complete. Ready for Phase 1 (Design & Contracts).
