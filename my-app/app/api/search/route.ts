/**
 * Search API Route
 * GET /api/search - Search for tracks on Spotify
 * Feature: 003-song-search-queue
 */

import { NextRequest } from 'next/server'
import { errorResponse, successResponse, getGuestIdFromHeaders } from '@/lib/api/helpers'
import { searchTracksWithToken, applySessionFilters, validateSearchQuery } from '@/lib/spotify/search'
import { supabaseAdmin } from '@/lib/supabase/client'
import { getHostAccessToken } from '@/lib/spotify/host-token'
import { getSessionWithToken } from '@/lib/api/helpers'

interface SessionSettings {
  explicit_filter_enabled: boolean
  max_track_duration_minutes: number
}

/**
 * GET /api/search
 * Query params:
 * - q: Search query (required)
 * - session_id: Session ID for filtering settings (optional)
 * - limit: Results per page (1-50, default: 20)
 * - offset: Pagination offset (default: 0)
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)

    // Parse query parameters
    const query = searchParams.get('q')
    const sessionId = searchParams.get('session_id')
    const limit = Math.min(Math.max(parseInt(searchParams.get('limit') || '20'), 1), 50)
    const offset = Math.max(parseInt(searchParams.get('offset') || '0'), 0)

    // Validate query
    if (!query) {
      return errorResponse('QUERY_REQUIRED', '검색어를 입력해주세요', 400)
    }

    const validation = validateSearchQuery(query)
    if (!validation.valid) {
      return errorResponse('INVALID_QUERY', validation.error!, 400)
    }

    // Get session settings for filtering (if session_id provided)
    let sessionSettings: SessionSettings = {
      explicit_filter_enabled: false,
      max_track_duration_minutes: 10
    }

    if (sessionId) {
      const supabase = supabaseAdmin()
      const { data: session, error: sessionError } = await supabase
        .from('sessions')
        .select('explicit_filter_enabled, max_track_duration_minutes')
        .eq('id', sessionId)
        .eq('status', 'active')
        .single()

      if (sessionError) {
        console.warn('Failed to fetch session settings:', sessionError.message)
        // Continue with default settings
      } else if (session) {
        sessionSettings = {
          explicit_filter_enabled: session.explicit_filter_enabled ?? false,
          max_track_duration_minutes: session.max_track_duration_minutes ?? 10
        }
      }
    }

    // Get access token (host token if session_id provided, current user token otherwise)
    let accessToken: string
    
    if (sessionId) {
      // For guest requests, use host's token
      try {
        accessToken = await getHostAccessToken(sessionId)
      } catch (error) {
        console.error('Failed to get host token:', error)
        return errorResponse(
          'HOST_TOKEN_ERROR',
          '호스트 토큰을 가져올 수 없습니다. 세션이 활성화되어 있는지 확인해주세요.',
          500
        )
      }
    } else {
      // For host requests, use current session token
      const session = await getSessionWithToken()
      if (!session) {
        return errorResponse('UNAUTHORIZED', '인증이 필요합니다. 로그인해주세요.', 401)
      }
      accessToken = session.accessToken
    }

    // Search tracks via Spotify API
    const searchResult = await searchTracksWithToken(query, accessToken, {
      limit,
      offset,
      market: 'KR'  // Korean market for regional content
    })

    // Apply session filters (explicit content, duration)
    const filteredTracks = applySessionFilters(searchResult.tracks, {
      explicitFilterEnabled: sessionSettings.explicit_filter_enabled,
      maxDurationMinutes: sessionSettings.max_track_duration_minutes
    })

    return successResponse({
      tracks: filteredTracks,
      total: searchResult.total,
      limit: searchResult.limit,
      offset: searchResult.offset,
      hasMore: searchResult.hasMore,
      filters_applied: {
        explicit_filter: sessionSettings.explicit_filter_enabled,
        max_duration_minutes: sessionSettings.max_track_duration_minutes
      }
    })

  } catch (error: any) {
    console.error('Search API error:', error)

    // Handle specific error types
    if (error.status === 401) {
      return errorResponse('UNAUTHORIZED', '인증이 만료되었습니다. 다시 로그인해주세요.', 401)
    }

    if (error.status === 429) {
      return errorResponse('RATE_LIMITED', '너무 많은 요청을 보냈습니다. 잠시 후 다시 시도해주세요.', 429)
    }

    if (error.status === 503) {
      return errorResponse('SERVICE_UNAVAILABLE', 'Spotify 서비스가 일시적으로 사용할 수 없습니다.', 503)
    }

    return errorResponse(
      'SEARCH_FAILED',
      error.message || '검색에 실패했습니다',
      500
    )
  }
}
