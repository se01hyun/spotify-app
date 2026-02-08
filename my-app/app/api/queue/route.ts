/**
 * Queue API Routes
 * POST /api/queue - Add song to queue
 * GET /api/queue - Get current queue
 * Feature: 003-song-search-queue (T201, T202)
 */

import { NextRequest } from 'next/server'
import { errorResponse, successResponse, requireGuestId, requireAuth } from '@/lib/api/helpers'
import { supabaseAdmin } from '@/lib/supabase/client'
import {
  validateQueueAdd,
  logDuplicateRequest,
  getOriginalRequestId,
  getSessionSettings
} from '@/lib/queue/validation'
import { SpotifyAPIError } from '@/lib/spotify/client'
import { getSessionWithParticipants } from '@/lib/session'
import type { SpotifyTrack } from '@/types/spotify'

const SPOTIFY_API_BASE = 'https://api.spotify.com/v1'

interface QueueAddRequest {
  session_id: string
  track: SpotifyTrack
}

/**
 * Get access token for a user ID, refreshing if expired
 */
async function getAccessTokenForUser(userId: string): Promise<string | null> {
  const admin = supabaseAdmin()

  // Get account with tokens
  const { data: account, error: accountError } = await admin
    .from('accounts')
    .select('access_token, refresh_token, expires_at')
    .eq('user_id', userId)
    .eq('provider', 'spotify')
    .single()

  if (accountError) {
    console.error('[Queue API] Failed to get account:', {
      error: accountError,
      code: accountError.code,
      message: accountError.message,
      details: accountError.details,
      hint: accountError.hint,
      userId
    })
    return null
  }

  if (!account) {
    console.error('[Queue API] No account found for user:', userId)
    return null
  }

  const expiresAt = account.expires_at ? account.expires_at * 1000 : 0 // Convert to milliseconds
  const now = Date.now()

  // Check if token is expired or expires in less than 5 minutes
  if (expiresAt > now + 5 * 60 * 1000 && account.access_token) {
    return account.access_token
  }

  // Token expired or about to expire, refresh it
  if (!account.refresh_token) {
    console.error('[Queue API] No refresh token available for user:', userId)
    return null
  }

  try {
    const url = 'https://accounts.spotify.com/api/token'
    const params = new URLSearchParams({
      grant_type: 'refresh_token',
      refresh_token: account.refresh_token,
      client_id: process.env.SPOTIFY_CLIENT_ID!,
      client_secret: process.env.SPOTIFY_CLIENT_SECRET!,
    })

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: params.toString(),
    })

    if (!response.ok) {
      const errorText = await response.text()
      console.error('[Queue API] Failed to refresh token:', {
        status: response.status,
        statusText: response.statusText,
        error: errorText
      })
      return null
    }

    const refreshedTokens = await response.json()

    // Update account with new token
    const newExpiresAt = Math.floor(Date.now() / 1000) + refreshedTokens.expires_in
    const { error: updateError } = await admin
      .from('accounts')
      .update({
        access_token: refreshedTokens.access_token,
        expires_at: newExpiresAt,
        refresh_token: refreshedTokens.refresh_token ?? account.refresh_token,
      })
      .eq('user_id', userId)
      .eq('provider', 'spotify')

    if (updateError) {
      console.error('[Queue API] Failed to update account with new token:', updateError)
      // Still return the token even if update fails
    }

    return refreshedTokens.access_token
  } catch (error) {
    console.error('[Queue API] Error refreshing token:', error)
    return null
  }
}

/**
 * Get active device ID for a user, or first available device
 */
async function getActiveDeviceId(accessToken: string): Promise<string | null> {
  try {
    const response = await fetch(`${SPOTIFY_API_BASE}/me/player/devices`, {
      headers: {
        'Authorization': `Bearer ${accessToken}`,
      },
    })

    if (!response.ok) {
      console.warn('[Queue API] Failed to get devices:', response.status)
      return null
    }

    const data = await response.json()
    const devices = data.devices || []

    // First, try to find active device
    const activeDevice = devices.find((d: any) => d.is_active)
    if (activeDevice?.id) {
      return activeDevice.id
    }

    // If no active device, try to find any available device (not restricted)
    const availableDevice = devices.find((d: any) => !d.is_restricted && d.id)
    if (availableDevice?.id) {
      // Try to transfer playback to this device
      try {
        await fetch(`${SPOTIFY_API_BASE}/me/player`, {
          method: 'PUT',
          headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            device_ids: [availableDevice.id],
            play: false, // Don't start playing, just transfer
          }),
        })
        return availableDevice.id
      } catch (transferError) {
        console.warn('[Queue API] Failed to transfer playback to device:', transferError)
        return null
      }
    }

    return null
  } catch (error) {
    console.error('[Queue API] Error getting devices:', error)
    return null
  }
}

/**
 * POST /api/queue
 * Add a song to the queue
 * Supports both host (authenticated) and guest (guest_id) requests
 */
export async function POST(request: NextRequest) {
  try {
    const body: QueueAddRequest = await request.json()
    const { session_id, track } = body

    // Validate required fields
    if (!session_id) {
      return errorResponse('SESSION_ID_REQUIRED', '세션 ID가 필요합니다', 400)
    }

    if (!track || !track.uri) {
      return errorResponse('TRACK_REQUIRED', '트랙 정보가 필요합니다', 400)
    }

    // Get session to check host
    const { session, error: sessionError } = await getSessionWithParticipants(session_id)
    if (sessionError || !session) {
      return errorResponse('SESSION_NOT_FOUND', '세션을 찾을 수 없습니다', 404)
    }

    // Check if request is from host or guest
    const { user } = await requireAuth()
    let guestId: string | null = null
    let isHost = false

    if (user && user.id === session.host_id) {
      // Host is adding song
      isHost = true
    } else {
      // Guest is adding song - require guest ID
      const { guestId: gId, error: guestIdError } = requireGuestId(request)
      if (guestIdError) return guestIdError
      guestId = gId!
    }

    // Validate queue add
    const validation = await validateQueueAdd({
      sessionId: session_id,
      guestId: guestId,
      isHost,
      track
    })

    if (!validation.valid) {
      // Handle duplicate track specially - log for analytics
      if (validation.error === 'DUPLICATE_TRACK') {
        const originalId = await getOriginalRequestId(session_id, track.uri)
        if (originalId && guestId) {
          await logDuplicateRequest(session_id, originalId, guestId, track.uri)
        }
        return errorResponse('DUPLICATE_TRACK', validation.message!, 409)
      }

      // Map error codes to HTTP status
      const statusMap: Record<string, number> = {
        'SESSION_NOT_FOUND': 404,
        'SESSION_ENDED': 410,
        'QUEUE_FULL': 403,
        'GUEST_LIMIT_REACHED': 403,
        'TRACK_TOO_LONG': 400,
        'INVALID_TRACK': 400,
        'PARTICIPANT_REMOVED': 403,
        'PARTICIPANT_NOT_FOUND': 403
      }

      const status = statusMap[validation.error!] || 400
      return errorResponse(validation.error!, validation.message!, status)
    }

    // Get participant ID (for guest) or use null for host
    const supabase = supabaseAdmin()
    let participantId: string | null = null
    
    if (!isHost && guestId) {
      const { data: participant } = await supabase
        .from('participants')
        .select('id')
        .eq('session_id', session_id)
        .eq('guest_id', guestId)
        .is('left_at', null)
        .eq('removed_by_host', false)
        .single()
      
      participantId = participant?.id || null
    } else if (isHost) {
      // For host, get participant by user_id
      const { data: hostParticipant } = await supabase
        .from('participants')
        .select('id')
        .eq('session_id', session_id)
        .eq('user_id', user!.id)
        .eq('role', 'host')
        .is('left_at', null)
        .single()
      
      participantId = hostParticipant?.id || null
    }

    // Insert into song_requests table FIRST to ensure real-time sync works
    const { data: songRequest, error: insertError } = await supabase
      .from('song_requests')
      .insert({
        session_id: session_id,
        guest_id: isHost ? null : guestId,
        participant_id: participantId,
        track_uri: track.uri,
        track_name: track.name,
        track_artist: track.artists.map(a => a.name).join(', '),
        track_album: track.album.name,
        track_album_cover_url: track.album.images[0]?.url || null,
        track_duration_ms: track.duration_ms,
        track_explicit: track.explicit,
        track_preview_url: track.preview_url,
        track_popularity: track.popularity,
        added_to_spotify_at: null // Will be updated after Spotify API call
      })
      .select()
      .single()

    if (insertError) {
      console.error('[Queue API] Failed to insert song request:', insertError)

      // Handle specific database errors
      if (insertError.code === 'P0002') {
        return errorResponse('QUEUE_FULL', '대기열이 가득 찼습니다', 403)
      }
      if (insertError.code === 'P0003') {
        return errorResponse('GUEST_LIMIT_REACHED', '최대 곡 수에 도달했습니다', 403)
      }

      return errorResponse('INSERT_FAILED', '곡 추가에 실패했습니다', 500)
    }

    // Add to Spotify queue (with timeout to avoid blocking)
    let addedToSpotify = false
    let spotifyError: string | null = null

    try {
    // Get host's access token
    const hostAccessToken = await getAccessTokenForUser(session.host_id)
    if (!hostAccessToken) {
      spotifyError = '호스트의 액세스 토큰을 가져올 수 없습니다. 호스트가 다시 로그인해야 할 수 있습니다.'
      console.warn('[Queue API] Failed to get host access token for session:', session_id)
    } else {
        // Get active device ID
        const activeDeviceId = await getActiveDeviceId(hostAccessToken)

        // Build query string with device_id if available
        const queryParams = new URLSearchParams({
          uri: track.uri,
        })
        if (activeDeviceId) {
          queryParams.append('device_id', activeDeviceId)
        }

        const spotifyUrl = `${SPOTIFY_API_BASE}/me/player/queue?${queryParams.toString()}`

        // Use AbortController for timeout (10 seconds to allow enough time)
        const controller = new AbortController()
        const timeoutId = setTimeout(() => controller.abort(), 10000)

        try {
          const response = await fetch(spotifyUrl, {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${hostAccessToken}`,
            },
            signal: controller.signal,
          })

          clearTimeout(timeoutId)

          if (!response.ok) {
            let errorMessage = `HTTP ${response.status}`
            let errorData: any = null
            try {
              errorData = await response.json()
              errorMessage = errorData.error?.message || errorMessage
              console.error('[Queue API] Spotify API error response:', JSON.stringify(errorData, null, 2))
            } catch {
              // Try to get error text if not JSON
              const errorText = await response.text()
              console.error('[Queue API] Spotify API error (non-JSON):', errorText)
              errorMessage = errorText || errorMessage
            }

            // 404 = No active device
            if (response.status === 404) {
              spotifyError = '활성 디바이스가 없습니다'
              console.warn('[Queue API] 404 - No active device. Device ID was:', activeDeviceId)
              console.warn('[Queue API] Error details:', errorData)
            } else if (response.status === 403) {
              spotifyError = 'Spotify API 권한이 없습니다'
              console.error('[Queue API] 403 - Forbidden. Error:', errorData)
            } else if (response.status === 401) {
              spotifyError = '인증 토큰이 만료되었습니다'
              console.error('[Queue API] 401 - Unauthorized. Error:', errorData)
            } else {
              spotifyError = errorMessage
              console.error('[Queue API] Failed to add to Spotify queue:', errorMessage, 'Status:', response.status)
              console.error('[Queue API] Full error:', errorData)
            }
          } else {
            addedToSpotify = true

            // Update song_request with added_to_spotify_at timestamp
            await supabase
              .from('song_requests')
              .update({ added_to_spotify_at: new Date().toISOString() })
              .eq('id', songRequest.id)
          }
        } catch (fetchError) {
          clearTimeout(timeoutId)
          if (fetchError instanceof Error && fetchError.name === 'AbortError') {
            spotifyError = '요청 시간 초과'
            console.warn('[Queue API] Spotify API call timed out after 10 seconds')
          } else {
            spotifyError = fetchError instanceof Error ? fetchError.message : '알 수 없는 오류'
            console.error('[Queue API] Error in Spotify API fetch:', fetchError)
          }
        }
      }
    } catch (err) {
      spotifyError = err instanceof Error ? err.message : '알 수 없는 오류'
      console.error('[Queue API] Error adding to Spotify queue:', err)
    }

    return successResponse({
      song_request: songRequest,
      queue_position: validation.data?.queuePosition,
      added_to_spotify: addedToSpotify,
      spotify_error: spotifyError
    }, 201)

  } catch {
    return errorResponse('INTERNAL_ERROR', '곡 추가에 실패했습니다', 500)
  }
}

/**
 * GET /api/queue
 * Get current queue for a session
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const sessionId = searchParams.get('session_id')

    if (!sessionId) {
      return errorResponse('SESSION_ID_REQUIRED', '세션 ID가 필요합니다', 400)
    }

    // Verify session exists
    const settings = await getSessionSettings(sessionId)
    if (!settings) {
      return errorResponse('SESSION_NOT_FOUND', '세션을 찾을 수 없습니다', 404)
    }

    // Get queue items
    const supabase = supabaseAdmin()
    const { data: queue, error: queryError } = await supabase
      .from('song_requests')
      .select(`
        id,
        session_id,
        guest_id,
        participant_id,
        track_uri,
        track_name,
        track_artist,
        track_album,
        track_album_cover_url,
        track_duration_ms,
        track_explicit,
        track_preview_url,
        queue_position,
        status,
        requested_at,
        participants (
          id,
          nickname
        )
      `)
      .eq('session_id', sessionId)
      .eq('status', 'pending')
      .order('queue_position', { ascending: true })

    if (queryError) {
      throw queryError
    }

    // Format response
    const formattedQueue = (queue || []).map(item => ({
      id: item.id,
      track: {
        uri: item.track_uri,
        name: item.track_name,
        artist: item.track_artist,
        album: item.track_album,
        albumCover: item.track_album_cover_url,
        durationMs: item.track_duration_ms,
        explicit: item.track_explicit,
        previewUrl: item.track_preview_url
      },
      queuePosition: item.queue_position,
      requestedAt: item.requested_at,
      requester: {
        guestId: item.guest_id,
        participantId: item.participant_id,
        nickname: (item.participants as { nickname?: string } | null)?.nickname || '익명'
      }
    }))

    return successResponse({
      queue: formattedQueue,
      count: formattedQueue.length,
      maxLength: settings.max_queue_length
    })

  } catch {
    return errorResponse('INTERNAL_ERROR', '대기열 조회에 실패했습니다', 500)
  }
}
