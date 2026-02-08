/**
 * useNowPlaying Hook
 * Fetches current playback state from Spotify
 */

import { useQuery } from '@tanstack/react-query'
import type { NowPlayingResponse } from '@/types/playback'

/**
 * Fetch current playback state
 * @param sessionId - Optional session ID for guest mode
 */
async function fetchNowPlaying(sessionId?: string): Promise<NowPlayingResponse> {
  // Use session-based endpoint for guests, regular endpoint for hosts
  const endpoint = sessionId
    ? `/api/sessions/${sessionId}/playback`
    : '/api/spotify/playback'

  const response = await fetch(endpoint, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
    },
  })

  if (!response.ok) {
    if (response.status === 401) {
      throw new Error('Unauthorized')
    }
    throw new Error('Failed to fetch playback state')
  }

  return response.json()
}

interface UseNowPlayingOptions {
  enabled?: boolean
  refetchInterval?: number | false
  sessionId?: string // Session ID for guest mode
}

/**
 * Hook to get current playback state
 * @param options - Query options
 * @returns Query result with current playback state
 */
export function useNowPlaying(options: UseNowPlayingOptions = {}) {
  const {
    enabled = true,
    refetchInterval = 3000, // Poll every 3 seconds
    sessionId,
  } = options

  return useQuery({
    queryKey: ['nowPlaying', sessionId],
    queryFn: () => fetchNowPlaying(sessionId),
    enabled,
    refetchInterval,
    refetchIntervalInBackground: false,
    staleTime: 2000,
    retry: 1,
  })
}

/**
 * Format time in ms to MM:SS
 */
export function formatPlaybackTime(ms: number): string {
  const totalSeconds = Math.floor(ms / 1000)
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return `${minutes}:${seconds.toString().padStart(2, '0')}`
}
