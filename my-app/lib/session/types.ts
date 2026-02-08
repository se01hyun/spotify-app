// Session Management Types
// Feature: 002-session-guest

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

export interface CreateSessionRequest {
  nickname?: string
}

export interface SessionPublicInfo {
  id: string
  code: string
  status: SessionStatus
  participant_count: number
  max_participants: number
  host_nickname: string
}
