/**
 * Session Leave API
 * POST /api/sessions/{sessionId}/leave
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
 * POST /api/sessions/{sessionId}/leave
 * Leave session as guest
 * Supports guestId from header (X-Guest-ID) or body (for sendBeacon)
 */
export async function POST(
  request: NextRequest,
  { params }: RouteParams
) {
  try {
    const { sessionId } = await params

    // Get guestId from header or body (sendBeacon can't set headers)
    let guestId = request.headers.get('X-Guest-ID')

    if (!guestId) {
      try {
        const body = await request.json()
        guestId = body.guestId
      } catch {
        // Body might be empty or not JSON
      }
    }

    if (!guestId) {
      return errorResponse(
        'GUEST_ID_REQUIRED',
        '게스트 ID가 필요합니다',
        400
      )
    }

    // Find active participation
    const { data: participant, error: findError } = await supabase
      .from('participants')
      .select('id, session_id')
      .eq('session_id', sessionId)
      .eq('guest_id', guestId)
      .is('left_at', null)
      .single()

    if (findError || !participant) {
      return errorResponse(
        'PARTICIPATION_NOT_FOUND',
        '세션 참여 정보를 찾을 수 없습니다',
        404
      )
    }

    // Leave session (set left_at)
    const now = new Date().toISOString()
    const { error: leaveError } = await supabase
      .from('participants')
      .update({ left_at: now })
      .eq('id', participant.id)

    if (leaveError) {
      throw leaveError
    }


    return successResponse({ success: true })
  } catch {
    return errorResponse(
      'INTERNAL_ERROR',
      '세션 퇴장에 실패했습니다',
      500
    )
  }
}
