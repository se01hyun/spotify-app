/**
 * Remove Participant API
 * DELETE /api/sessions/{sessionId}/participants/{participantId}
 */

import { NextRequest } from 'next/server'
import { supabase } from '@/lib/supabase/client'
import { errorResponse, successResponse, requireAuth } from '@/lib/api/helpers'

interface RouteParams {
  params: Promise<{
    sessionId: string
    participantId: string
  }>
}

/**
 * DELETE /api/sessions/{sessionId}/participants/{participantId}
 * Remove participant (host only)
 */
export async function DELETE(
  request: NextRequest,
  { params }: RouteParams
) {
  // Require authentication
  const { user, error: authError } = await requireAuth()
  if (authError) return authError

  try {
    const { sessionId, participantId } = await params

    // Verify session exists and user is host
    const { data: session, error: sessionError } = await supabase
      .from('sessions')
      .select('id, host_id')
      .eq('id', sessionId)
      .single()

    if (sessionError || !session) {
      return errorResponse(
        'SESSION_NOT_FOUND',
        '세션을 찾을 수 없습니다',
        404
      )
    }

    if (session.host_id !== user!.id) {
      return errorResponse(
        'NOT_HOST',
        '호스트만 참여자를 내보낼 수 있습니다',
        403
      )
    }

    // Get participant info
    const { data: participant, error: participantError } = await supabase
      .from('participants')
      .select('id, role, session_id')
      .eq('id', participantId)
      .eq('session_id', sessionId)
      .single()

    if (participantError || !participant) {
      return errorResponse(
        'PARTICIPANT_NOT_FOUND',
        '참여자를 찾을 수 없습니다',
        404
      )
    }

    // Cannot remove host
    if (participant.role === 'host') {
      return errorResponse(
        'CANNOT_REMOVE_HOST',
        '호스트는 내보낼 수 없습니다',
        403
      )
    }

    // Remove participant (set left_at and removed_by_host flag)
    const { error: removeError } = await supabase
      .from('participants')
      .update({
        left_at: new Date().toISOString(),
        removed_by_host: true
      })
      .eq('id', participantId)

    if (removeError) {
      throw removeError
    }

    return successResponse({ success: true })
  } catch (error: any) {
    console.error('Failed to remove participant:', error)
    return errorResponse(
      'INTERNAL_ERROR',
      '참여자 제거에 실패했습니다',
      500
    )
  }
}
