/**
 * Session Detail API Routes
 * GET /api/sessions/{sessionId} - Get session details
 * DELETE /api/sessions/{sessionId} - End session
 */

import { NextRequest } from 'next/server'
import { getSessionWithParticipants, endSession } from '@/lib/session'
import { errorResponse, successResponse, requireAuth, getGuestIdFromHeaders } from '@/lib/api/helpers'

interface RouteParams {
  params: Promise<{
    sessionId: string
  }>
}

/**
 * GET /api/sessions/{sessionId}
 * Get session details with participants
 */
export async function GET(
  request: NextRequest,
  { params }: RouteParams
) {
  try {
    const { sessionId } = await params

    // Get session with participants
    const { session, error: sessionError } = await getSessionWithParticipants(sessionId)

    if (sessionError === 'SESSION_NOT_FOUND') {
      return errorResponse(
        'SESSION_NOT_FOUND',
        '세션을 찾을 수 없습니다',
        404
      )
    }

    if (sessionError || !session) {
      throw new Error(sessionError || 'Failed to get session')
    }

    // Check if session has ended
    if (session.status === 'ended') {
      return errorResponse(
        'SESSION_ENDED',
        '세션이 종료되었습니다',
        410
      )
    }

    // Get current user context (either authenticated user or guest)
    const user = await requireAuth().then(r => r.user)
    const guestId = getGuestIdFromHeaders(request)

    // Mark current user in participant list
    const participantsWithCurrentUser = session.participants.map(p => ({
      ...p,
      is_current_user: 
        (user && p.user_id === user.id) || 
        (guestId && p.guest_id === guestId)
    }))

    return successResponse({
      ...session,
      participants: participantsWithCurrentUser
    })
  } catch (error: any) {
    console.error('Failed to get session:', error)
    return errorResponse(
      'INTERNAL_ERROR',
      '세션 조회에 실패했습니다',
      500
    )
  }
}

/**
 * DELETE /api/sessions/{sessionId}
 * End session (host only)
 */
export async function DELETE(
  request: NextRequest,
  { params }: RouteParams
) {
  // Require authentication
  const { user, error: authError } = await requireAuth()
  if (authError) return authError

  try {
    const { sessionId } = await params

    // End session
    const result = await endSession(sessionId, user!.id)

    if (result.error === 'SESSION_NOT_FOUND') {
      return errorResponse(
        'SESSION_NOT_FOUND',
        '세션을 찾을 수 없습니다',
        404
      )
    }

    if (result.error === 'NOT_HOST') {
      return errorResponse(
        'NOT_HOST',
        '호스트만 세션을 종료할 수 있습니다',
        403
      )
    }

    if (result.error === 'SESSION_ALREADY_ENDED') {
      return errorResponse(
        'SESSION_ALREADY_ENDED',
        '이미 종료된 세션입니다',
        400
      )
    }

    if (result.error) {
      throw new Error(result.error)
    }

    return successResponse({ success: true })
  } catch (error: any) {
    console.error('Failed to end session:', error)
    return errorResponse(
      'INTERNAL_ERROR',
      '세션 종료에 실패했습니다',
      500
    )
  }
}
