/**
 * Queue Validation Logic
 * Feature: 003-song-search-queue (T200)
 *
 * Validates song additions to the queue:
 * - Queue capacity (max 50 songs by default)
 * - Songs per guest limit (max 3 by default)
 * - Track duration limit (max 10 minutes by default)
 * - Duplicate track detection
 */

import { supabaseAdmin } from '@/lib/supabase/client'
import type { SpotifyTrack } from '@/types/spotify'

// Validation error codes
export type QueueValidationError =
  | 'QUEUE_FULL'
  | 'GUEST_LIMIT_REACHED'
  | 'TRACK_TOO_LONG'
  | 'DUPLICATE_TRACK'
  | 'SESSION_NOT_FOUND'
  | 'SESSION_ENDED'
  | 'INVALID_TRACK'
  | 'PARTICIPANT_REMOVED'
  | 'PARTICIPANT_NOT_FOUND'

export interface ValidationResult {
  valid: boolean
  error?: QueueValidationError
  message?: string
  data?: {
    queuePosition?: number
    currentQueueLength?: number
    guestSongCount?: number
  }
}

export interface SessionSettings {
  id: string
  status: string
  max_queue_length: number
  max_songs_per_guest: number
  max_track_duration_minutes: number
  explicit_filter_enabled: boolean
}

export interface QueueValidationParams {
  sessionId: string
  guestId: string | null
  isHost?: boolean
  track: SpotifyTrack
}

/**
 * Fetches session settings from database
 */
export async function getSessionSettings(sessionId: string): Promise<SessionSettings | null> {
  const supabase = supabaseAdmin()

  const { data, error } = await supabase
    .from('sessions')
    .select(`
      id,
      status,
      max_queue_length,
      max_songs_per_guest,
      max_track_duration_minutes,
      explicit_filter_enabled
    `)
    .eq('id', sessionId)
    .single()

  if (error || !data) {
    return null
  }

  return {
    id: data.id,
    status: data.status,
    max_queue_length: data.max_queue_length ?? 50,
    max_songs_per_guest: data.max_songs_per_guest ?? 3,
    max_track_duration_minutes: data.max_track_duration_minutes ?? 10,
    explicit_filter_enabled: data.explicit_filter_enabled ?? false
  }
}

/**
 * Gets current queue length for a session
 */
export async function getQueueLength(sessionId: string): Promise<number> {
  const supabase = supabaseAdmin()

  const { count, error } = await supabase
    .from('song_requests')
    .select('*', { count: 'exact', head: true })
    .eq('session_id', sessionId)
    .eq('status', 'pending')

  if (error) {
    console.error('Failed to get queue length:', error)
    return 0
  }

  return count ?? 0
}

/**
 * Gets number of pending songs for a specific guest
 */
export async function getGuestSongCount(sessionId: string, guestId: string): Promise<number> {
  const supabase = supabaseAdmin()

  const { count, error } = await supabase
    .from('song_requests')
    .select('*', { count: 'exact', head: true })
    .eq('session_id', sessionId)
    .eq('guest_id', guestId)
    .eq('status', 'pending')

  if (error) {
    console.error('Failed to get guest song count:', error)
    return 0
  }

  return count ?? 0
}

/**
 * Checks if a track already exists in the queue
 */
export async function isDuplicateTrack(sessionId: string, trackUri: string): Promise<boolean> {
  const supabase = supabaseAdmin()

  const { data, error } = await supabase
    .from('song_requests')
    .select('id')
    .eq('session_id', sessionId)
    .eq('track_uri', trackUri)
    .eq('status', 'pending')
    .limit(1)
    .single()

  if (error && error.code !== 'PGRST116') {
    // PGRST116 = no rows returned (not an error for our check)
    console.error('Failed to check duplicate track:', error)
  }

  return !!data
}

/**
 * Main validation function for queue additions
 *
 * Implements tasks.md T200.1:
 * - Check session settings
 * - Check queue capacity
 * - Check guest song count
 * - Check track duration
 * - Check duplicate Track URI
 */
export async function validateQueueAdd(
  params: QueueValidationParams
): Promise<ValidationResult> {
  const { sessionId, guestId, track } = params

  // 1. Get session settings
  const settings = await getSessionSettings(sessionId)

  if (!settings) {
    return {
      valid: false,
      error: 'SESSION_NOT_FOUND',
      message: '세션을 찾을 수 없습니다'
    }
  }

  if (settings.status === 'ended') {
    return {
      valid: false,
      error: 'SESSION_ENDED',
      message: '세션이 종료되었습니다'
    }
  }

  // 2. Check if participant is active in session (skip for host)
  if (!params.isHost && params.guestId) {
    // Get active participant only (left_at IS NULL) to handle rejoin cases
    const { data: participants, error: participantError } = await supabaseAdmin()
      .from('participants')
      .select('id, removed_by_host, left_at')
      .eq('session_id', sessionId)
      .eq('guest_id', params.guestId)
      .is('left_at', null) // Only get active participants
      .order('joined_at', { ascending: false }) // Get most recent if multiple exist
      .limit(1)

    if (participantError || !participants || participants.length === 0) {
      return {
        valid: false,
        error: 'PARTICIPANT_NOT_FOUND',
        message: '세션에 참여 중이 아닙니다'
      }
    }

    const participant = participants[0]

    // Check if participant was removed by host
    if (participant.removed_by_host) {
      return {
        valid: false,
        error: 'PARTICIPANT_REMOVED',
        message: '호스트에 의해 세션에서 내보내졌습니다'
      }
    }
  } else if (!params.isHost && !params.guestId) {
    // Guest request but no guestId provided
    return {
      valid: false,
      error: 'PARTICIPANT_NOT_FOUND',
      message: '세션에 참여 중이 아닙니다'
    }
  }

  // 3. Validate track
  if (!track || !track.uri) {
    return {
      valid: false,
      error: 'INVALID_TRACK',
      message: '유효하지 않은 트랙입니다'
    }
  }

  // 4. Check track duration
  const maxDurationMs = settings.max_track_duration_minutes * 60 * 1000
  if (track.duration_ms > maxDurationMs) {
    return {
      valid: false,
      error: 'TRACK_TOO_LONG',
      message: `${settings.max_track_duration_minutes}분을 초과하는 곡은 추가할 수 없습니다`
    }
  }

  // 5. Check queue capacity
  const currentQueueLength = await getQueueLength(sessionId)
  if (currentQueueLength >= settings.max_queue_length) {
    return {
      valid: false,
      error: 'QUEUE_FULL',
      message: `대기열이 가득 찼습니다 (최대 ${settings.max_queue_length}곡)`
    }
  }

  // 6. Check guest song limit (skip for host)
  if (!params.isHost && params.guestId) {
    const guestSongCount = await getGuestSongCount(sessionId, params.guestId)
    if (guestSongCount >= settings.max_songs_per_guest) {
      return {
        valid: false,
        error: 'GUEST_LIMIT_REACHED',
        message: `최대 ${settings.max_songs_per_guest}곡까지만 신청할 수 있습니다`
      }
    }
  }

  // 7. Check duplicate track
  const isDuplicate = await isDuplicateTrack(sessionId, track.uri)
  if (isDuplicate) {
    return {
      valid: false,
      error: 'DUPLICATE_TRACK',
      message: '이 곡은 이미 대기열에 있습니다'
    }
  }

  // All validations passed
  return {
    valid: true,
    data: {
      queuePosition: currentQueueLength + 1,
      currentQueueLength,
      guestSongCount: params.isHost || !params.guestId ? 0 : await getGuestSongCount(sessionId, params.guestId)
    }
  }
}

/**
 * Records a duplicate request attempt (for analytics)
 */
export async function logDuplicateRequest(
  sessionId: string,
  originalRequestId: string,
  guestId: string,
  trackUri: string
): Promise<void> {
  const supabase = supabaseAdmin()

  const { error } = await supabase
    .from('duplicate_requests')
    .insert({
      session_id: sessionId,
      original_request_id: originalRequestId,
      guest_id: guestId,
      track_uri: trackUri
    })

  if (error) {
    console.error('Failed to log duplicate request:', error)
  }
}

/**
 * Gets the original request ID for a duplicate track
 */
export async function getOriginalRequestId(
  sessionId: string,
  trackUri: string
): Promise<string | null> {
  const supabase = supabaseAdmin()

  const { data, error } = await supabase
    .from('song_requests')
    .select('id')
    .eq('session_id', sessionId)
    .eq('track_uri', trackUri)
    .eq('status', 'pending')
    .limit(1)
    .single()

  if (error || !data) {
    return null
  }

  return data.id
}
