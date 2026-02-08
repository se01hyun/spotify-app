/**
 * Spotify Search API Client
 * Feature: 003-song-search-queue
 * 
 * Implements song search functionality with:
 * - Query sanitization and validation
 * - Search result parsing
 * - Error handling
 */

import { spotifyClient } from './client'
import type {
  SpotifySearchResponse,
  SpotifySearchParams,
  SearchResult,
  SpotifyTrack,
} from '@/types/spotify'

/**
 * Sanitizes search query
 * - Trims whitespace
 * - Limits length to 1-100 characters
 * - Escapes special characters for Spotify API
 * 
 * @param query - Raw search query
 * @returns Sanitized query string
 */
export function sanitizeSearchQuery(query: string): string {
  // Trim whitespace
  let sanitized = query.trim()

  // Limit length (Spotify API constraint)
  if (sanitized.length > 100) {
    sanitized = sanitized.slice(0, 100)
  }

  // Escape special characters for Spotify search syntax
  // Special chars: + - && || ! ( ) { } [ ] ^ " ~ * ? : \ /
  // We'll keep basic chars and escape others
  sanitized = sanitized.replace(/[+\-&|!(){}[\]^"~*?:\\\/]/g, ' ')

  // Remove multiple spaces
  sanitized = sanitized.replace(/\s+/g, ' ').trim()

  return sanitized
}

/**
 * Validates search query
 * 
 * @param query - Search query to validate
 * @returns Validation result with error message if invalid
 */
export function validateSearchQuery(query: string): { valid: boolean; error?: string } {
  const sanitized = sanitizeSearchQuery(query)

  if (sanitized.length === 0) {
    return { valid: false, error: '검색어를 입력해주세요' }
  }

  if (sanitized.length < 2) {
    return { valid: false, error: '검색어는 최소 2자 이상이어야 합니다' }
  }

  return { valid: true }
}

/**
 * Search tracks on Spotify with provided access token
 * 
 * @param query - Search query string
 * @param accessToken - Spotify access token
 * @param options - Search options (limit, offset, market)
 * @returns Search results with tracks
 */
export async function searchTracksWithToken(
  query: string,
  accessToken: string,
  options?: Partial<SpotifySearchParams>
): Promise<SearchResult> {
  // Validate query
  const validation = validateSearchQuery(query)
  if (!validation.valid) {
    throw new Error(validation.error)
  }

  // Sanitize query
  const sanitizedQuery = sanitizeSearchQuery(query)

  // Build search parameters
  const params = new URLSearchParams({
    q: sanitizedQuery,
    type: options?.type || 'track',
    limit: String(options?.limit || 20),
    offset: String(options?.offset || 0),
  })

  // Add market if provided (for regional content filtering)
  if (options?.market) {
    params.append('market', options.market)
  }

  const SPOTIFY_API_BASE = 'https://api.spotify.com/v1'
  
  try {
    // Call Spotify Search API directly
    const response = await fetch(`${SPOTIFY_API_BASE}/search?${params.toString()}`, {
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
    })

    if (!response.ok) {
      if (response.status === 401) {
        throw new Error('인증이 만료되었습니다. 다시 로그인해주세요.')
      }
      if (response.status === 429) {
        throw new Error('너무 많은 요청을 보냈습니다. 잠시 후 다시 시도해주세요.')
      }
      if (response.status === 503) {
        throw new Error('Spotify 서비스가 일시적으로 사용할 수 없습니다.')
      }
      
      const errorBody = await response.json().catch(() => ({}))
      throw new Error(`Spotify API error: ${response.status} ${JSON.stringify(errorBody)}`)
    }

    const data: SpotifySearchResponse = await response.json()

    // Parse response into client-friendly format
    return {
      tracks: data.tracks.items,
      total: data.tracks.total,
      limit: data.tracks.limit,
      offset: data.tracks.offset,
      hasMore: data.tracks.next !== null,
    }
  } catch (error) {
    // Enhanced error messages
    if (error && typeof error === 'object' && 'status' in error) {
      const apiError = error as { status: number }
      if (apiError.status === 401) {
        throw new Error('인증이 만료되었습니다. 다시 로그인해주세요.')
      }
      if (apiError.status === 429) {
        throw new Error('너무 많은 요청을 보냈습니다. 잠시 후 다시 시도해주세요.')
      }
      if (apiError.status === 503) {
        throw new Error('Spotify 서비스가 일시적으로 사용할 수 없습니다.')
      }
    }

    throw error
  }
}

/**
 * Search tracks on Spotify
 * 
 * Implements tasks.md T100.2
 * - Uses getServerSession for token
 * - Applies query sanitization
 * - Handles rate limits and network errors
 * 
 * @param query - Search query string
 * @param options - Search options (limit, offset, market)
 * @returns Search results with tracks
 */
export async function searchTracks(
  query: string,
  options?: Partial<SpotifySearchParams>
): Promise<SearchResult> {
  // This function is kept for backward compatibility
  // It uses spotifyClient which gets token from current session
  const validation = validateSearchQuery(query)
  if (!validation.valid) {
    throw new Error(validation.error)
  }

  const sanitizedQuery = sanitizeSearchQuery(query)
  const params = new URLSearchParams({
    q: sanitizedQuery,
    type: options?.type || 'track',
    limit: String(options?.limit || 20),
    offset: String(options?.offset || 0),
  })

  if (options?.market) {
    params.append('market', options.market)
  }

  try {
    const response = await spotifyClient.request<SpotifySearchResponse>(
      `/search?${params.toString()}`
    )

    return {
      tracks: response.tracks.items,
      total: response.tracks.total,
      limit: response.tracks.limit,
      offset: response.tracks.offset,
      hasMore: response.tracks.next !== null,
    }
  } catch (error) {
    if (error && typeof error === 'object' && 'status' in error) {
      const apiError = error as { status: number }
      if (apiError.status === 401) {
        throw new Error('인증이 만료되었습니다. 다시 로그인해주세요.')
      }
      if (apiError.status === 429) {
        throw new Error('너무 많은 요청을 보냈습니다. 잠시 후 다시 시도해주세요.')
      }
      if (apiError.status === 503) {
        throw new Error('Spotify 서비스가 일시적으로 사용할 수 없습니다.')
      }
    }

    throw error
  }
}

/**
 * Filter tracks by duration
 * 
 * Implements tasks.md T101.3
 * - Filters out tracks longer than specified duration
 * - Default: 10 minutes (600,000 ms)
 * 
 * @param tracks - Array of Spotify tracks
 * @param maxDurationMs - Maximum track duration in milliseconds
 * @returns Filtered tracks
 */
export function filterTracksByDuration(
  tracks: SpotifyTrack[],
  maxDurationMs: number = 10 * 60 * 1000  // 10 minutes
): SpotifyTrack[] {
  return tracks.filter(track => track.duration_ms <= maxDurationMs)
}

/**
 * Filter explicit tracks
 * 
 * Implements tasks.md T101.2
 * - Filters out tracks marked as explicit
 * - Used when session's explicit_filter_enabled = true
 * 
 * @param tracks - Array of Spotify tracks
 * @returns Tracks without explicit content
 */
export function filterExplicitTracks(tracks: SpotifyTrack[]): SpotifyTrack[] {
  return tracks.filter(track => !track.explicit)
}

/**
 * Apply session filters to search results
 * 
 * Convenience function combining duration and explicit filters
 * 
 * @param tracks - Array of Spotify tracks
 * @param options - Filter options
 * @returns Filtered tracks
 */
export function applySessionFilters(
  tracks: SpotifyTrack[],
  options: {
    explicitFilterEnabled?: boolean
    maxDurationMinutes?: number
  } = {}
): SpotifyTrack[] {
  let filtered = tracks

  // Apply explicit content filter
  if (options.explicitFilterEnabled) {
    filtered = filterExplicitTracks(filtered)
  }

  // Apply duration filter
  if (options.maxDurationMinutes) {
    const maxDurationMs = options.maxDurationMinutes * 60 * 1000
    filtered = filterTracksByDuration(filtered, maxDurationMs)
  }

  return filtered
}

/**
 * Format track duration for display
 * 
 * @param durationMs - Duration in milliseconds
 * @returns Formatted duration string (e.g., "3:45")
 */
export function formatTrackDuration(durationMs: number): string {
  const totalSeconds = Math.floor(durationMs / 1000)
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  
  return `${minutes}:${seconds.toString().padStart(2, '0')}`
}
