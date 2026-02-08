/**
 * Queue Item API Routes
 * DELETE /api/queue/{id} - Delete song from queue
 * Feature: 003-song-search-queue (T300)
 */

import { NextRequest } from 'next/server'
import { errorResponse, successResponse, requireGuestId, requireAuth } from '@/lib/api/helpers'
import { supabaseAdmin } from '@/lib/supabase/client'

interface RouteParams {
  params: Promise<{
    id: string
  }>
}

/**
 * DELETE /api/queue/{id}
 * Delete a song from the queue (soft delete)
 * - Host can delete any song
 * - Guest can only delete their own songs
 */
export async function DELETE(
  request: NextRequest,
  { params }: RouteParams
) {
  try {
    const { id: songId } = await params

    // Try to get authenticated user (host)
    const { user } = await requireAuth()

    // If not authenticated, require guest ID
    let guestId: string | null = null
    if (!user) {
      const { guestId: gId, error: guestError } = requireGuestId(request)
      if (guestError) return guestError
      guestId = gId
    }

    const supabase = supabaseAdmin()

    // Get the song request
    const { data: songRequest, error: fetchError } = await supabase
      .from('song_requests')
      .select(`
        id,
        session_id,
        guest_id,
        status,
        sessions!inner (
          host_id
        )
      `)
      .eq('id', songId)
      .single()

    if (fetchError || !songRequest) {
      return errorResponse('SONG_NOT_FOUND', '곡을 찾을 수 없습니다', 404)
    }

    // Check if song is currently playing
    if (songRequest.status === 'playing') {
      return errorResponse(
        'CANNOT_DELETE_PLAYING',
        '재생 중인 곡은 삭제할 수 없습니다',
        400
      )
    }

    // Check if already deleted
    if (songRequest.status === 'deleted') {
      return errorResponse('ALREADY_DELETED', '이미 삭제된 곡입니다', 400)
    }

    // Permission check
    const sessionHost = (songRequest.sessions as any)?.host_id
    const isHost = user && sessionHost === user.id
    const isOwner = guestId && songRequest.guest_id === guestId

    if (!isHost && !isOwner) {
      return errorResponse(
        'PERMISSION_DENIED',
        '이 곡을 삭제할 권한이 없습니다',
        403
      )
    }

    // Soft delete - update status and deleted_at
    const { error: updateError } = await supabase
      .from('song_requests')
      .update({
        status: 'deleted',
        deleted_at: new Date().toISOString()
      })
      .eq('id', songId)

    if (updateError) {
      throw updateError
    }

    return successResponse({ success: true })

  } catch (error: any) {
    console.error('Queue delete error:', error)
    return errorResponse('INTERNAL_ERROR', '곡 삭제에 실패했습니다', 500)
  }
}
