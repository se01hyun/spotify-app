/**
 * useSearchTracks Hook
 * React Query hook for searching Spotify tracks
 * Feature: 003-song-search-queue (T102.1)
 */

'use client'

import { useQuery, useInfiniteQuery } from '@tanstack/react-query'
import type { SpotifyTrack } from '@/types/spotify'

interface SearchResponse {
  tracks: SpotifyTrack[]
  total: number
  limit: number
  offset: number
  hasMore: boolean
  filters_applied: {
    explicit_filter: boolean
    max_duration_minutes: number
  }
}

interface UseSearchTracksOptions {
  sessionId?: string
  limit?: number
  enabled?: boolean
}

/**
 * Fetches search results from /api/search
 */
async function fetchSearchResults(
  query: string,
  sessionId?: string,
  limit: number = 20,
  offset: number = 0
): Promise<SearchResponse> {
  const params = new URLSearchParams({
    q: query,
    limit: String(limit),
    offset: String(offset)
  })

  if (sessionId) {
    params.set('session_id', sessionId)
  }

  const response = await fetch(`/api/search?${params.toString()}`)

  if (!response.ok) {
    const error = await response.json()
    throw new Error(error.message || '검색에 실패했습니다')
  }

  return response.json()
}

/**
 * Hook for searching tracks with pagination
 *
 * @param query - Search query string
 * @param options - Search options (sessionId, limit, enabled)
 * @returns Query result with tracks data
 *
 * @example
 * const debouncedQuery = useDebounce(searchInput, 300)
 * const { data, isLoading, error } = useSearchTracks(debouncedQuery, {
 *   sessionId: 'xxx',
 *   enabled: debouncedQuery.length >= 2
 * })
 */
export function useSearchTracks(
  query: string,
  options: UseSearchTracksOptions = {}
) {
  const { sessionId, limit = 20, enabled = true } = options

  return useQuery({
    queryKey: ['search', query, sessionId, limit],
    queryFn: () => fetchSearchResults(query, sessionId, limit),
    enabled: enabled && query.trim().length >= 2,
    staleTime: 5 * 60 * 1000, // 5 minutes (matches Providers.tsx config)
    gcTime: 10 * 60 * 1000,   // 10 minutes garbage collection
  })
}

/**
 * Hook for infinite scroll search results
 *
 * @param query - Search query string
 * @param options - Search options (sessionId, limit, enabled)
 * @returns Infinite query result with pagination support
 *
 * @example
 * const {
 *   data,
 *   fetchNextPage,
 *   hasNextPage,
 *   isFetchingNextPage
 * } = useInfiniteSearchTracks(debouncedQuery, { sessionId: 'xxx' })
 */
export function useInfiniteSearchTracks(
  query: string,
  options: UseSearchTracksOptions = {}
) {
  const { sessionId, limit = 20, enabled = true } = options

  return useInfiniteQuery({
    queryKey: ['search-infinite', query, sessionId, limit],
    queryFn: ({ pageParam = 0 }) =>
      fetchSearchResults(query, sessionId, limit, pageParam),
    initialPageParam: 0,
    getNextPageParam: (lastPage) => {
      if (!lastPage.hasMore) return undefined
      return lastPage.offset + lastPage.limit
    },
    enabled: enabled && query.trim().length >= 2,
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
  })
}

export default useSearchTracks
