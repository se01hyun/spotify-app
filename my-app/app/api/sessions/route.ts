/**
 * Session API Routes
 * POST /api/sessions - Create session
 * GET /api/sessions - List host's sessions
 */

import { NextRequest } from 'next/server'
import { createSession } from '@/lib/session'
import { errorResponse, successResponse, requireAuth, validateNickname } from '@/lib/api/helpers'
import { supabaseAdmin } from '@/lib/supabase/client'

/**
 * POST /api/sessions
 * Create a new session
 */
export async function POST(request: NextRequest) {
  // Require authentication
  const { user, error: authError } = await requireAuth()
  if (authError) return authError

  try {
    // Parse request body
    const body = await request.json()
    const { nickname } = body

    // Validate nickname if provided
    let hostNickname = nickname || user!.name || 'Host'
    if (nickname) {
      const validation = validateNickname(nickname)
      if (!validation.valid) {
        return errorResponse(validation.error!, validation.message!, 400)
      }
      hostNickname = nickname.trim()
    }

    // Create session
    const result = await createSession({
      hostId: user!.id,
      hostNickname
    })

    if (result.error) {
      // Handle specific errors
      if (result.error === 'ACTIVE_SESSION_EXISTS') {
        return errorResponse(
          'ACTIVE_SESSION_EXISTS',
          '이미 활성 세션이 있습니다',
          409,
          { session: result.session }
        )
      }

      return errorResponse('SESSION_CREATE_FAILED', result.error, 500)
    }

    return successResponse(result.session, 201)
  } catch (error: any) {
    console.error('Failed to create session:', error)
    return errorResponse(
      'INTERNAL_ERROR',
      '세션 생성에 실패했습니다',
      500
    )
  }
}

/**
 * GET /api/sessions
 * List host's sessions
 */
export async function GET(request: NextRequest) {
  // Require authentication
  const { user, error: authError } = await requireAuth()
  if (authError) return authError

  try {
    const { searchParams } = new URL(request.url)
    const status = searchParams.get('status') || 'all'
    const limit = parseInt(searchParams.get('limit') || '20')
    const offset = parseInt(searchParams.get('offset') || '0')

    // Build query
    const supabase = supabaseAdmin()
    let query = supabase
      .from('sessions')
      .select('id, code, status, created_at, ended_at, participants!inner(id)', { count: 'exact' })
      .eq('host_id', user!.id)
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1)

    // Filter by status
    if (status === 'active') {
      query = query.eq('status', 'active')
    } else if (status === 'ended') {
      query = query.eq('status', 'ended')
    }

    const { data: sessions, error: queryError, count } = await query

    if (queryError) {
      throw queryError
    }

    // Format response with participant counts
    const sessionsWithCounts = sessions?.map((session: any) => {
      // Count active participants
      const participantCount = session.participants?.filter(
        (p: any) => p.left_at === null
      ).length || 0

      return {
        id: session.id,
        code: session.code,
        status: session.status,
        created_at: session.created_at,
        ended_at: session.ended_at,
        participant_count: participantCount
      }
    }) || []

    return successResponse({
      sessions: sessionsWithCounts,
      total: count || 0,
      limit,
      offset
    })
  } catch (error: any) {
    console.error('Failed to list sessions:', error)
    return errorResponse(
      'INTERNAL_ERROR',
      '세션 목록 조회에 실패했습니다',
      500
    )
  }
}
