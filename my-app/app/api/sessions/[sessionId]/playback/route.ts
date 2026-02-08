/**
 * Session Playback API
 * GET /api/sessions/{sessionId}/playback - Get playback state for guests
 * 
 * This endpoint allows guests to view the host's playback state
 * by using the host's access token stored in the database.
 */

import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase/client'
import { getSessionWithParticipants } from '@/lib/session'

export const dynamic = 'force-dynamic'

interface RouteParams {
  params: Promise<{
    sessionId: string
  }>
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

  if (accountError || !account) {
    console.error('[Session Playback] Failed to get account:', accountError)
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
    console.error('[Session Playback] No refresh token available')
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
      console.error('[Session Playback] Failed to refresh token:', response.status)
      return null
    }

    const refreshedTokens = await response.json()

    // Update account with new token
    const newExpiresAt = Math.floor(Date.now() / 1000) + refreshedTokens.expires_in
    await admin
      .from('accounts')
      .update({
        access_token: refreshedTokens.access_token,
        expires_at: newExpiresAt,
        refresh_token: refreshedTokens.refresh_token ?? account.refresh_token,
      })
      .eq('user_id', userId)
      .eq('provider', 'spotify')

    return refreshedTokens.access_token
  } catch (error) {
    console.error('[Session Playback] Error refreshing token:', error)
    return null
  }
}

/**
 * GET /api/sessions/{sessionId}/playback
 * Get playback state for guests
 */
export async function GET(
  request: NextRequest,
  { params }: RouteParams
) {
  try {
    const { sessionId } = await params

    // Get session with host info
    const { session, error: sessionError } = await getSessionWithParticipants(sessionId)

    if (sessionError === 'SESSION_NOT_FOUND') {
      return NextResponse.json(
        { error: 'SESSION_NOT_FOUND', message: '세션을 찾을 수 없습니다' },
        { status: 404 }
      )
    }

    if (sessionError || !session) {
      throw new Error(sessionError || 'Failed to get session')
    }

    // Check if session has ended
    if (session.status === 'ended') {
      return NextResponse.json(
        { error: 'SESSION_ENDED', message: '세션이 종료되었습니다' },
        { status: 410 }
      )
    }

    // Get host's access token
    const accessToken = await getAccessTokenForUser(session.host_id)

    if (!accessToken) {
      return NextResponse.json(
        { error: 'NO_ACCESS_TOKEN', message: '재생 상태를 불러올 수 없습니다' },
        { status: 503 }
      )
    }

    // Get current playback state from Spotify
    const response = await fetch('https://api.spotify.com/v1/me/player', {
      headers: {
        'Authorization': `Bearer ${accessToken}`,
      },
    })

    // 204 No Content means nothing is playing
    if (response.status === 204) {
      return NextResponse.json({
        isPlaying: false,
        track: null,
      })
    }

    if (!response.ok) {
      // Return error without exposing internal details
      return NextResponse.json(
        { error: 'PLAYBACK_FETCH_FAILED', message: '재생 상태를 불러올 수 없습니다' },
        { status: response.status === 401 ? 503 : 500 }
      )
    }

    const playback: SpotifyPlaybackState = await response.json()

    // If nothing is playing, return null
    if (!playback || !playback.item) {
      return NextResponse.json({ 
        isPlaying: false,
        track: null 
      })
    }

    // Extract relevant info
    const data = {
      isPlaying: playback.is_playing,
      progress_ms: playback.progress_ms,
      track: {
        id: playback.item.id,
        name: playback.item.name,
        artists: playback.item.artists.map((a: any) => ({
          name: a.name,
          id: a.id,
        })),
        album: {
          name: playback.item.album.name,
          images: playback.item.album.images,
        },
        duration_ms: playback.item.duration_ms,
        uri: playback.item.uri,
      },
      device: {
        name: playback.device?.name || 'Unknown Device',
        type: playback.device?.type || 'Unknown',
      },
    }

    return NextResponse.json(data)
  } catch (error: any) {
    console.error('[Session Playback API] Error:', error)
    return NextResponse.json(
      { error: 'INTERNAL_ERROR', message: '재생 상태를 불러올 수 없습니다' },
      { status: 500 }
    )
  }
}

// Spotify API Types
interface SpotifyPlaybackState {
  is_playing: boolean
  progress_ms: number
  item: {
    id: string
    name: string
    artists: Array<{
      name: string
      id: string
    }>
    album: {
      name: string
      images: Array<{
        url: string
        height: number
        width: number
      }>
    }
    duration_ms: number
    uri: string
  }
  device?: {
    name: string
    type: string
  }
}
