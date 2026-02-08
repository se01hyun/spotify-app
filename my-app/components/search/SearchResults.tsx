/**
 * SearchResults Component
 * Displays list of search results with loading/empty states
 * Feature: 003-song-search-queue (T102.4)
 */

'use client'

import { useRef, useCallback, useEffect } from 'react'
import type { SpotifyTrack } from '@/types/spotify'
import { TrackCard } from './TrackCard'

interface SearchResultsProps {
  tracks: SpotifyTrack[]
  isLoading?: boolean
  isLoadingMore?: boolean
  hasMore?: boolean
  error?: string | null
  emptyMessage?: string
  onLoadMore?: () => void
  onAddTrack?: (track: SpotifyTrack) => void
  addingTrackId?: string | null
  addedTrackIds?: Set<string>
}

export function SearchResults({
  tracks,
  isLoading = false,
  isLoadingMore = false,
  hasMore = false,
  error = null,
  emptyMessage = '검색 결과가 없습니다',
  onLoadMore,
  onAddTrack,
  addingTrackId = null,
  addedTrackIds = new Set()
}: SearchResultsProps) {
  const observerRef = useRef<IntersectionObserver | null>(null)
  const loadMoreRef = useRef<HTMLDivElement | null>(null)

  // Infinite scroll with Intersection Observer
  const handleObserver = useCallback(
    (entries: IntersectionObserverEntry[]) => {
      const [entry] = entries
      if (entry.isIntersecting && hasMore && !isLoadingMore && onLoadMore) {
        onLoadMore()
      }
    },
    [hasMore, isLoadingMore, onLoadMore]
  )

  useEffect(() => {
    if (observerRef.current) {
      observerRef.current.disconnect()
    }

    observerRef.current = new IntersectionObserver(handleObserver, {
      rootMargin: '100px'
    })

    if (loadMoreRef.current) {
      observerRef.current.observe(loadMoreRef.current)
    }

    return () => {
      if (observerRef.current) {
        observerRef.current.disconnect()
      }
    }
  }, [handleObserver])

  // Initial loading state
  if (isLoading && tracks.length === 0) {
    return (
      <div className="py-12 text-center">
        <div className="inline-block animate-spin h-8 w-8 border-3 border-spotify-green border-t-transparent rounded-full" />
        <p className="mt-4 text-spotify-gray">검색 중...</p>
      </div>
    )
  }

  // Error state
  if (error) {
    return (
      <div className="py-12 text-center">
        <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-red-500/10 mb-4">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="h-6 w-6 text-red-500"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
            />
          </svg>
        </div>
        <p className="text-red-400">{error}</p>
      </div>
    )
  }

  // Empty state
  if (tracks.length === 0) {
    return (
      <div className="py-12 text-center">
        <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-spotify-gray/10 mb-4">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="h-6 w-6 text-spotify-gray"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M9 19V6l12-3v13M9 19c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zm12-3c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zM9 10l12-3"
            />
          </svg>
        </div>
        <p className="text-spotify-gray">{emptyMessage}</p>
      </div>
    )
  }

  return (
    <div className="space-y-2">
      {/* Track List */}
      {tracks.map((track) => (
        <TrackCard
          key={track.id}
          track={track}
          onAdd={onAddTrack}
          isAdding={addingTrackId === track.id}
          isAdded={addedTrackIds.has(track.id)}
        />
      ))}

      {/* Load More Trigger */}
      <div ref={loadMoreRef} className="h-4" />

      {/* Loading More Indicator */}
      {isLoadingMore && (
        <div className="py-4 text-center">
          <div className="inline-block animate-spin h-6 w-6 border-2 border-spotify-green border-t-transparent rounded-full" />
        </div>
      )}

      {/* End of Results */}
      {!hasMore && tracks.length > 0 && (
        <p className="py-4 text-center text-spotify-gray text-sm">
          모든 검색 결과를 불러왔습니다
        </p>
      )}
    </div>
  )
}

export default SearchResults
