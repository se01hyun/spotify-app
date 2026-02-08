/**
 * Get Current Participant API
 * GET /api/sessions/{sessionId}/participants/me
 * 
 * Returns the current guest's participant status
 */

import { NextRequest } from 'next/server'
import { supabase } from '@/lib/supabase/client'
import { errorResponse, successResponse, requireGuestId } from '@/lib/api/helpers'

interface RouteParams {
  params: Promise<{
    sessionId: string
  }>
}

/**
 * GET /api/sessions/{sessionId}/participants/me
 * Get current guest's participant status
 */
export async function GET(
  request: NextRequest,
  { params }: RouteParams
) {
  // Require guest ID
  const { guestId, error: guestIdError } = requireGuestId(request)
  if (guestIdError) return guestIdError

  try {
    const { sessionId } = await params

    // Verify session exists
    const { data: session, error: sessionError } = await supabase
      .from('sessions')
      .select('id, status')
      .eq('id', sessionId)
      .single()

    if (sessionError || !session) {
      return errorResponse(
        'SESSION_NOT_FOUND',
        '세션을 찾을 수 없습니다',
        404
      )
    }

    // Get active participant for this guest (left_at IS NULL)
    // If multiple exist (shouldn't happen, but handle it), get the most recent active one
    const { data: participants, error: participantError } = await supabase
      .from('participants')
      .select('id, session_id, nickname, role, joined_at, left_at, removed_by_host, guest_id')
      .eq('session_id', sessionId)
      .eq('guest_id', guestId!)
      .is('left_at', null) // Only get active participants
      .order('joined_at', { ascending: false })
      .limit(1)

    if (participantError || !participants || participants.length === 0) {
      return errorResponse(
        'PARTICIPANT_NOT_FOUND',
        '참여 정보를 찾을 수 없습니다',
        404
      )
    }

    const participant = participants[0]

    if (participantError || !participant) {
      return errorResponse(
        'PARTICIPANT_NOT_FOUND',
        '참여 정보를 찾을 수 없습니다',
        404
      )
    }

    return successResponse({
      participant: {
        id: participant.id,
        session_id: participant.session_id,
        nickname: participant.nickname,
        role: participant.role,
        joined_at: participant.joined_at,
        left_at: participant.left_at,
        removed_by_host: participant.removed_by_host,
        guest_id: participant.guest_id
      }
    })
  } catch (error: any) {
    console.error('Failed to get participant status:', error)
    return errorResponse(
      'INTERNAL_ERROR',
      '참여 상태 조회에 실패했습니다',
      500
    )
  }
}
