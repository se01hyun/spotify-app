/**
 * useLyrics Hook
 * Feature: Real-time Sing-along
 * 
 * Fetches and manages lyrics for the currently playing track
 */

'use client'

import { useQuery } from '@tanstack/react-query'
import type { LyricsData } from '@/types/lyrics'

interface UseLyricsOptions {
  trackName?: string
  artistName?: string
  albumName?: string
  duration?: number
  enabled?: boolean
}

interface UseLyricsReturn {
  lyrics: LyricsData | null
  isLoading: boolean
  error: Error | null
  hasLyrics: boolean
}

/**
 * Fetch lyrics from API
 */
async function fetchLyrics(
  trackName: string,
  artistName: string,
  albumName?: string,
  duration?: number
): Promise<LyricsData> {
  const params = new URLSearchParams({
    track_name: trackName,
    artist_name: artistName,
  })

  if (albumName) params.append('album_name', albumName)
  if (duration) params.append('duration', duration.toString())

  const response = await fetch(`/api/lyrics?${params.toString()}`)

  if (!response.ok) {
    throw new Error('Failed to fetch lyrics')
  }

  return response.json()
}

/**
 * Hook to fetch and manage lyrics for current track
 */
export function useLyrics(options: UseLyricsOptions): UseLyricsReturn {
  const {
    trackName,
    artistName,
    albumName,
    duration,
    enabled = true,
  } = options

  const { data, isLoading, error } = useQuery<LyricsData>({
    queryKey: ['lyrics', trackName, artistName, albumName],
    queryFn: () => fetchLyrics(trackName!, artistName!, albumName, duration),
    enabled: enabled && !!trackName && !!artistName,
    staleTime: 1000 * 60 * 60, // Cache for 1 hour
    retry: 1, // Only retry once
  })

  const hasLyrics = !!(data?.syncedLyrics || data?.plainLyrics)

  return {
    lyrics: data || null,
    isLoading,
    error: error as Error | null,
    hasLyrics,
  }
}
