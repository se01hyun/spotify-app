/**
 * Session Report API
 * GET /api/sessions/[sessionId]/report
 *
 * Generate comprehensive session statistics
 */

import { NextRequest } from 'next/server'
import { errorResponse, requireAuth, successResponse } from '@/lib/api/helpers'
import { supabaseServer } from '@/lib/supabase/server'
import type { SessionReport } from '@/types/report'

export const dynamic = 'force-dynamic'

interface RouteContext {
  params: Promise<{
    sessionId: string
  }>
}

export async function GET(
  _request: NextRequest,
  context: RouteContext
) {
  try {
    const { user, error: authError } = await requireAuth()
    if (authError) return authError

    const { sessionId } = await context.params

    // Fetch session info
    const { data: sessionData, error: sessionError } = await supabaseServer
      .from('sessions')
      .select('*')
      .eq('id', sessionId)
      .single()

    if (sessionError || !sessionData) {
      return errorResponse('SESSION_NOT_FOUND', '세션을 찾을 수 없습니다', 404)
    }

    // Verify user is the host
    if (sessionData.host_id !== user!.id) {
      return errorResponse('FORBIDDEN', '호스트만 세션 리포트를 볼 수 있습니다', 403)
    }

    // Fetch all song requests for this session
    const { data: songs, error: songsError } = await supabaseServer
      .from('song_requests')
      .select(`
        id,
        track_uri,
        track_name,
        track_artist,
        track_album,
        track_duration_ms,
        status,
        requested_at,
        participants!inner(id, nickname)
      `)
      .eq('session_id', sessionId)
      .order('requested_at', { ascending: true })

    if (songsError) {
      return errorResponse('INTERNAL_ERROR', '곡 목록을 불러오지 못했습니다', 500)
    }

    // Fetch all participants
    const { data: participants, error: participantsError } = await supabaseServer
      .from('participants')
      .select('id, nickname, joined_at')
      .eq('session_id', sessionId)
      .order('joined_at', { ascending: true })

    if (participantsError) {
      return errorResponse('INTERNAL_ERROR', '참여자 목록을 불러오지 못했습니다', 500)
    }

    // Calculate statistics
    const totalSongs = songs?.length || 0
    const totalParticipants = participants?.length || 0
    const totalPlaytime = songs?.reduce((sum, song) => sum + (song.track_duration_ms || 0), 0) || 0

    // Calculate song counts per participant
    interface ParticipantSongCount {
      nickname: string
      count: number
      guestId: string
    }
    const songCountsByParticipant = new Map<string, ParticipantSongCount>()

    // Supabase inner join returns participants as array
    type SongRecord = typeof songs extends (infer T)[] | null ? T : never
    songs?.forEach((song: SongRecord) => {
      // participants is an array from inner join, get first element
      const participant = Array.isArray(song.participants) ? song.participants[0] : song.participants
      const participantId = participant?.id
      const nickname = participant?.nickname || 'Unknown'

      if (participantId) {
        const existing = songCountsByParticipant.get(participantId)
        if (existing) {
          existing.count++
        } else {
          songCountsByParticipant.set(participantId, {
            guestId: participantId,
            nickname,
            count: 1,
          })
        }
      }
    })

    // Find top DJ
    let topDJ: ParticipantSongCount | null = null
    let maxSongs = 0
    songCountsByParticipant.forEach((value) => {
      if (value.count > maxSongs) {
        maxSongs = value.count
        topDJ = value
      }
    })

    // Calculate session duration
    const startedAt = sessionData.created_at
    const endedAt = sessionData.ended_at || new Date().toISOString()
    const duration = Math.floor(
      (new Date(endedAt).getTime() - new Date(startedAt).getTime()) / 1000
    )

    // Format songs data
    const formattedSongs = songs?.map((song: SongRecord) => {
      const participant = Array.isArray(song.participants) ? song.participants[0] : song.participants
      return {
        id: song.id,
        trackUri: song.track_uri,
        trackName: song.track_name,
        artistName: song.track_artist,
        albumName: song.track_album,
        duration: Math.floor((song.track_duration_ms || 0) / 1000),
        addedBy: participant?.nickname || 'Unknown',
        addedAt: song.requested_at,
        status: song.status as 'pending' | 'playing' | 'played' | 'skipped' | 'deleted',
      }
    }) || []

    // Format participants data
    type ParticipantRecord = typeof participants extends (infer T)[] | null ? T : never
    const formattedParticipants = participants?.map((p: ParticipantRecord) => ({
      id: p.id,
      nickname: p.nickname,
      songCount: songCountsByParticipant.get(p.id)?.count || 0,
      joinedAt: p.joined_at,
    })) || []

    // Build report
    const report: SessionReport = {
      sessionId: sessionData.id,
      sessionCode: sessionData.code,
      hostNickname: sessionData.host_nickname,
      startedAt,
      endedAt,
      duration,
      totalSongs,
      totalParticipants,
      totalPlaytime: Math.floor(totalPlaytime / 1000), // Convert to seconds
      topDJ,
      topGenres: [], // Genre analysis requires Spotify Audio Features API
      songs: formattedSongs,
      participants: formattedParticipants,
    }

    return successResponse(report)
  } catch {
    return errorResponse('INTERNAL_ERROR', '세션 리포트 생성에 실패했습니다', 500)
  }
}
