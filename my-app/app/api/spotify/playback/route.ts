/**
 * Spotify Playback API
 * Get current playback state
 */

import { NextResponse } from 'next/server'
import { errorResponse, getSessionWithToken } from '@/lib/api/helpers'

export const dynamic = 'force-dynamic'

/**
 * GET /api/spotify/playback
 * Get current playback state (currently playing track)
 */
export async function GET() {
  try {
    const session = await getSessionWithToken()
    if (!session) {
      return errorResponse('UNAUTHORIZED', '로그인이 필요합니다', 401)
    }

    const accessToken = session.accessToken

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
      throw new Error(`Spotify API error: ${response.status}`)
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
    console.error('[Playback API] Error:', error)

    // Handle specific Spotify errors
    if (error.status === 204) {
      // No active device
      return NextResponse.json({
        isPlaying: false,
        track: null,
      })
    }

    return NextResponse.json(
      { error: 'Failed to get playback state' },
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
