/**
 * Participants API
 * GET /api/sessions/{sessionId}/participants - Get participant list
 */

import { NextRequest } from 'next/server'
import { supabase } from '@/lib/supabase/client'
import { errorResponse, successResponse } from '@/lib/api/helpers'

interface RouteParams {
  params: Promise<{
    sessionId: string
  }>
}

/**
 * GET /api/sessions/{sessionId}/participants
 * Get active participants in session
 */
export async function GET(
  request: NextRequest,
  { params }: RouteParams
) {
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

    // Get active participants (left_at IS NULL)
    const { data: participants, error: participantsError } = await supabase
      .from('participants')
      .select('id, session_id, nickname, role, joined_at, guest_id, user_id, left_at')
      .eq('session_id', sessionId)
      .is('left_at', null)
      .order('joined_at', { ascending: true })

    if (participantsError) {
      throw participantsError
    }

    return successResponse({
      participants: participants || [],
      count: participants?.length || 0,
      maxParticipants: 20
    })
  } catch (error: any) {
    console.error('Failed to get participants:', error)
    return errorResponse(
      'INTERNAL_ERROR',
      '참여자 목록 조회에 실패했습니다',
      500
    )
  }
}
