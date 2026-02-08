/**
 * Lyrics API
 * Fetches lyrics from LRCLib API
 */

import { NextRequest, NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'

interface LRCLibResponse {
  id: number
  trackName: string
  artistName: string
  albumName: string
  duration: number
  instrumental: boolean
  plainLyrics: string | null
  syncedLyrics: string | null
}

/**
 * Parse LRC format lyrics to array of timed lines
 * Example: "[00:12.00]Hello world" -> { time: 12, text: "Hello world" }
 */
function parseLRC(lrcString: string | null): Array<{ time: number; text: string }> | null {
  if (!lrcString) return null

  const lines = lrcString.split('\n')
  const parsed: Array<{ time: number; text: string }> = []

  for (const line of lines) {
    // Match [mm:ss.xx] or [mm:ss]
    const match = line.match(/\[(\d{2}):(\d{2})(?:\.(\d{2}))?\](.*)/)
    if (match) {
      const minutes = parseInt(match[1], 10)
      const seconds = parseInt(match[2], 10)
      const centiseconds = match[3] ? parseInt(match[3], 10) : 0
      const text = match[4].trim()

      const time = minutes * 60 + seconds + centiseconds / 100

      if (text) {
        parsed.push({ time, text })
      }
    }
  }

  return parsed.length > 0 ? parsed : null
}

/**
 * GET /api/lyrics
 * Query params: track_name, artist_name, album_name (optional), duration (optional)
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const trackName = searchParams.get('track_name')
    const artistName = searchParams.get('artist_name')
    const albumName = searchParams.get('album_name')
    const duration = searchParams.get('duration')

    if (!trackName || !artistName) {
      return NextResponse.json(
        { error: 'track_name and artist_name are required' },
        { status: 400 }
      )
    }

    // Build LRCLib API URL
    const params = new URLSearchParams({
      track_name: trackName,
      artist_name: artistName,
    })

    if (albumName) params.append('album_name', albumName)
    if (duration) params.append('duration', duration)

    const lrcLibUrl = `https://lrclib.net/api/get?${params.toString()}`

    const response = await fetch(lrcLibUrl, {
      headers: {
        'User-Agent': 'SpotifySync/1.0',
      },
    })

    if (response.status === 404) {
      return NextResponse.json({
        plainLyrics: null,
        syncedLyrics: null,
        trackName,
        artistName,
        albumName: albumName || null,
        duration: duration ? parseInt(duration) : 0,
        message: 'Lyrics not found',
      })
    }

    if (!response.ok) {
      throw new Error(`LRCLib API error: ${response.status}`)
    }

    const data: LRCLibResponse = await response.json()

    // Parse synced lyrics from LRC format
    const syncedLyrics = parseLRC(data.syncedLyrics)

    return NextResponse.json({
      plainLyrics: data.plainLyrics,
      syncedLyrics,
      trackName: data.trackName,
      artistName: data.artistName,
      albumName: data.albumName,
      duration: data.duration,
      instrumental: data.instrumental,
    })
  } catch (error) {
    console.error('[Lyrics API] Error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch lyrics' },
      { status: 500 }
    )
  }
}
