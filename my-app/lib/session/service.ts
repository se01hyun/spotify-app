/**
 * Session Service
 * Feature: 002-session-guest
 * 
 * Business logic for session management:
 * - Create sessions with unique codes
 * - End sessions
 * - Find sessions by code
 * - Manage session lifecycle
 */

import { supabase } from '../supabase/client'
import { generateUniqueCode } from './code-generator'
import type { Session, SessionWithParticipants, SessionPublicInfo } from './types'

interface CreateSessionOptions {
  hostId: string
  hostNickname?: string
}

interface CreateSessionResult {
  session: SessionWithParticipants
  error?: string
}

/**
 * Creates a new session for the host
 * - Generates unique 6-character code
 * - Creates session record
 * - Adds host as first participant
 */
export async function createSession(
  options: CreateSessionOptions
): Promise<CreateSessionResult> {
  const { hostId, hostNickname = 'Host' } = options

  try {
    // Check if host already has an active session
    const { data: existingSession, error: checkError } = await supabase
      .from('sessions')
      .select('id, code')
      .eq('host_id', hostId)
      .eq('status', 'active')
      .single()

    if (existingSession) {
      return {
        session: existingSession as unknown as SessionWithParticipants,
        error: 'ACTIVE_SESSION_EXISTS'
      }
    }

    // Generate unique session code
    const code = await generateUniqueCode()

    // Create session
    const { data: session, error: sessionError } = await supabase
      .from('sessions')
      .insert({
        code,
        host_id: hostId,
        status: 'active'
      })
      .select()
      .single()

    if (sessionError) {
      throw sessionError
    }

    // Add host as participant
    const { data: hostParticipant, error: participantError } = await supabase
      .from('participants')
      .insert({
        session_id: session.id,
        user_id: hostId,
        nickname: hostNickname,
        role: 'host'
      })
      .select()
      .single()

    if (participantError) {
      // Rollback: delete session if participant creation fails
      await supabase.from('sessions').delete().eq('id', session.id)
      throw participantError
    }

    // Log session creation event
    await supabase.from('session_events').insert({
      session_id: session.id,
      event_type: 'session_created',
      actor_id: hostParticipant.id,
      metadata: {}
    })

    return {
      session: {
        ...session,
        participants: [hostParticipant]
      }
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to create session'
    return {
      session: null as unknown as SessionWithParticipants,
      error: message
    }
  }
}

/**
 * Ends a session
 * - Updates session status to 'ended'
 * - Sets ended_at timestamp
 * - Logs session_ended event
 */
export async function endSession(
  sessionId: string,
  hostId: string
): Promise<{ success: boolean; error?: string }> {
  try {
    // Verify host ownership
    const { data: session, error: fetchError } = await supabase
      .from('sessions')
      .select('id, host_id, status')
      .eq('id', sessionId)
      .single()

    if (fetchError || !session) {
      return { success: false, error: 'SESSION_NOT_FOUND' }
    }

    if (session.host_id !== hostId) {
      return { success: false, error: 'NOT_HOST' }
    }

    if (session.status === 'ended') {
      return { success: false, error: 'SESSION_ALREADY_ENDED' }
    }

    const now = new Date().toISOString()

    // End session
    const { error: updateError } = await supabase
      .from('sessions')
      .update({
        status: 'ended',
        ended_at: now
      })
      .eq('id', sessionId)

    if (updateError) {
      throw updateError
    }

    // Mark all participants as left
    await supabase
      .from('participants')
      .update({ left_at: now })
      .eq('session_id', sessionId)
      .is('left_at', null)

    // Log session end event
    await supabase.from('session_events').insert({
      session_id: sessionId,
      event_type: 'session_ended',
      metadata: {}
    })

    return { success: true }
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to end session'
    return {
      success: false,
      error: message
    }
  }
}

/**
 * Finds a session by its code
 * Returns session with basic info if found and active
 */
export async function findSessionByCode(
  code: string
): Promise<{ session: Session | null; error?: string }> {
  try {
    const normalizedCode = code.toUpperCase().trim()

    const { data: session, error } = await supabase
      .from('sessions')
      .select('*')
      .eq('code', normalizedCode)
      .eq('status', 'active')
      .single()

    if (error) {
      if (error.code === 'PGRST116') {
        return { session: null, error: 'SESSION_NOT_FOUND' }
      }
      throw error
    }

    return { session }
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to find session'
    return {
      session: null,
      error: message
    }
  }
}

/**
 * Gets session details with participants
 */
export async function getSessionWithParticipants(
  sessionId: string
): Promise<{ session: SessionWithParticipants | null; error?: string }> {
  try {
    const { data: session, error: sessionError } = await supabase
      .from('sessions')
      .select('*')
      .eq('id', sessionId)
      .single()

    if (sessionError || !session) {
      return { session: null, error: 'SESSION_NOT_FOUND' }
    }

    const { data: participants, error: participantsError } = await supabase
      .from('participants')
      .select('*')
      .eq('session_id', sessionId)
      .is('left_at', null)
      .order('joined_at', { ascending: true })

    if (participantsError) {
      throw participantsError
    }

    return {
      session: {
        ...session,
        participants: participants || []
      }
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to get session'
    return {
      session: null,
      error: message
    }
  }
}

/**
 * Gets public session info (for guests before joining)
 */
export async function getSessionPublicInfo(
  sessionId: string
): Promise<{ info: SessionPublicInfo | null; error?: string }> {
  try {
    const { data: session, error: sessionError } = await supabase
      .from('sessions')
      .select('id, code, status')
      .eq('id', sessionId)
      .eq('status', 'active')
      .single()

    if (sessionError || !session) {
      return { info: null, error: 'SESSION_NOT_FOUND' }
    }

    // Get active participant count
    const { count, error: countError } = await supabase
      .from('participants')
      .select('*', { count: 'exact', head: true })
      .eq('session_id', sessionId)
      .is('left_at', null)

    if (countError) {
      throw countError
    }

    // Get host nickname
    const { data: hostParticipant, error: hostError } = await supabase
      .from('participants')
      .select('nickname')
      .eq('session_id', sessionId)
      .eq('role', 'host')
      .is('left_at', null)
      .single()

    if (hostError) {
      throw hostError
    }

    return {
      info: {
        id: session.id,
        code: session.code,
        status: session.status,
        participant_count: count || 0,
        max_participants: 20,
        host_nickname: hostParticipant?.nickname || 'Host'
      }
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to get session info'
    return {
      info: null,
      error: message
    }
  }
}

/**
 * Updates session activity timestamp
 * Used to track last activity for auto-expiry
 */
export async function updateSessionActivity(sessionId: string): Promise<void> {
  try {
    await supabase
      .from('sessions')
      .update({ last_activity_at: new Date().toISOString() })
      .eq('id', sessionId)
  } catch {
    // Non-critical error, don't throw
  }
}
