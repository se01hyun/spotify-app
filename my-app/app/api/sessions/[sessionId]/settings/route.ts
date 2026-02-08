/**
 * Session Settings API
 * GET /api/sessions/{sessionId}/settings - Get settings
 * PUT /api/sessions/{sessionId}/settings - Update settings
 * Feature: 003-song-search-queue (T401)
 */

import { NextRequest } from 'next/server'
import { errorResponse, successResponse, requireAuth } from '@/lib/api/helpers'
import { supabaseAdmin } from '@/lib/supabase/client'

interface RouteParams {
  params: Promise<{
    sessionId: string
  }>
}

interface SessionSettings {
  explicit_filter_enabled: boolean
  max_queue_length: number
  max_songs_per_guest: number
  max_track_duration_minutes: number
}

/**
 * GET /api/sessions/{sessionId}/settings
 * Get session settings (anyone in session can read)
 */
export async function GET(
  request: NextRequest,
  { params }: RouteParams
) {
  try {
    const { sessionId } = await params
    const supabase = supabaseAdmin()

    const { data: session, error } = await supabase
      .from('sessions')
      .select(`
        id,
        status,
        explicit_filter_enabled,
        max_queue_length,
        max_songs_per_guest,
        max_track_duration_minutes
      `)
      .eq('id', sessionId)
      .single()

    if (error || !session) {
      return errorResponse('SESSION_NOT_FOUND', '세션을 찾을 수 없습니다', 404)
    }

    return successResponse({
      settings: {
        explicit_filter_enabled: session.explicit_filter_enabled ?? false,
        max_queue_length: session.max_queue_length ?? 50,
        max_songs_per_guest: session.max_songs_per_guest ?? 3,
        max_track_duration_minutes: session.max_track_duration_minutes ?? 10
      }
    })

  } catch (error: any) {
    console.error('Get settings error:', error)
    return errorResponse('INTERNAL_ERROR', '설정 조회에 실패했습니다', 500)
  }
}

/**
 * PUT /api/sessions/{sessionId}/settings
 * Update session settings (host only)
 */
export async function PUT(
  request: NextRequest,
  { params }: RouteParams
) {
  // Require authentication (host only)
  const { user, error: authError } = await requireAuth()
  if (authError) return authError

  try {
    const { sessionId } = await params
    const body: Partial<SessionSettings> = await request.json()

    const supabase = supabaseAdmin()

    // Verify user is the host
    const { data: session, error: sessionError } = await supabase
      .from('sessions')
      .select('id, host_id, status')
      .eq('id', sessionId)
      .single()

    if (sessionError || !session) {
      return errorResponse('SESSION_NOT_FOUND', '세션을 찾을 수 없습니다', 404)
    }

    if (session.host_id !== user!.id) {
      return errorResponse('NOT_HOST', '호스트만 설정을 변경할 수 있습니다', 403)
    }

    if (session.status === 'ended') {
      return errorResponse('SESSION_ENDED', '종료된 세션입니다', 410)
    }

    // Validate settings
    const updates: Partial<SessionSettings> = {}

    if (typeof body.explicit_filter_enabled === 'boolean') {
      updates.explicit_filter_enabled = body.explicit_filter_enabled
    }

    if (typeof body.max_queue_length === 'number') {
      if (body.max_queue_length < 10 || body.max_queue_length > 100) {
        return errorResponse(
          'INVALID_SETTING',
          '대기열 최대 길이는 10-100 사이여야 합니다',
          400
        )
      }
      updates.max_queue_length = body.max_queue_length
    }

    if (typeof body.max_songs_per_guest === 'number') {
      if (body.max_songs_per_guest < 1 || body.max_songs_per_guest > 10) {
        return errorResponse(
          'INVALID_SETTING',
          '게스트당 최대 곡 수는 1-10 사이여야 합니다',
          400
        )
      }
      updates.max_songs_per_guest = body.max_songs_per_guest
    }

    if (typeof body.max_track_duration_minutes === 'number') {
      if (body.max_track_duration_minutes < 1 || body.max_track_duration_minutes > 30) {
        return errorResponse(
          'INVALID_SETTING',
          '최대 트랙 길이는 1-30분 사이여야 합니다',
          400
        )
      }
      updates.max_track_duration_minutes = body.max_track_duration_minutes
    }

    // Update settings
    const { data: updated, error: updateError } = await supabase
      .from('sessions')
      .update(updates)
      .eq('id', sessionId)
      .select(`
        explicit_filter_enabled,
        max_queue_length,
        max_songs_per_guest,
        max_track_duration_minutes
      `)
      .single()

    if (updateError) {
      throw updateError
    }

    return successResponse({
      settings: {
        explicit_filter_enabled: updated.explicit_filter_enabled ?? false,
        max_queue_length: updated.max_queue_length ?? 50,
        max_songs_per_guest: updated.max_songs_per_guest ?? 3,
        max_track_duration_minutes: updated.max_track_duration_minutes ?? 10
      }
    })

  } catch (error: any) {
    console.error('Update settings error:', error)
    return errorResponse('INTERNAL_ERROR', '설정 변경에 실패했습니다', 500)
  }
}
