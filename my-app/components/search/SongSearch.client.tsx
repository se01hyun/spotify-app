/**
 * SongSearch Component
 * Complete song search experience with search bar and results
 * Feature: 003-song-search-queue
 */

'use client'

import { useState, useCallback } from 'react'
import { useDebounce } from '@/hooks/useDebounce'
import { useInfiniteSearchTracks } from '@/hooks/useSearchTracks'
import { SearchBar } from './SearchBar.client'
import { SearchResults } from './SearchResults'
import type { SpotifyTrack } from '@/types/spotify'
import toast from 'react-hot-toast'

interface SongSearchProps {
  sessionId?: string
  onAddSong?: (track: SpotifyTrack) => Promise<void>
  className?: string
}

export function SongSearch({
  sessionId,
  onAddSong,
  className = ''
}: SongSearchProps) {
  const [searchQuery, setSearchQuery] = useState('')
  const [addingTrackId, setAddingTrackId] = useState<string | null>(null)
  const [addedTrackIds, setAddedTrackIds] = useState<Set<string>>(new Set())

  const debouncedQuery = useDebounce(searchQuery, 300)

  const {
    data,
    isLoading,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
    error
  } = useInfiniteSearchTracks(debouncedQuery, {
    sessionId,
    enabled: debouncedQuery.length >= 2
  })

  // Flatten pages into single array of tracks
  const tracks = data?.pages.flatMap(page => page.tracks) ?? []

  // Handle search input change
  const handleSearch = useCallback((query: string) => {
    setSearchQuery(query)
  }, [])

  // Handle load more
  const handleLoadMore = useCallback(() => {
    if (hasNextPage && !isFetchingNextPage) {
      fetchNextPage()
    }
  }, [hasNextPage, isFetchingNextPage, fetchNextPage])

  // Handle add track
  const handleAddTrack = useCallback(async (track: SpotifyTrack) => {
    if (!onAddSong) return

    setAddingTrackId(track.id)

    try {
      await onAddSong(track)
      setAddedTrackIds(prev => new Set(prev).add(track.id))
      toast.success('곡이 추가되었습니다!')
    } catch (err: any) {
      toast.error(err.message || '곡 추가에 실패했습니다')
    } finally {
      setAddingTrackId(null)
    }
  }, [onAddSong])


  return (
    <div className={`flex flex-col gap-4 ${className}`}>
      {/* Search Bar */}
      <SearchBar
        onSearch={handleSearch}
        isLoading={isLoading && debouncedQuery.length >= 2}
        placeholder="곡명, 아티스트 검색..."
      />

      {/* Results */}
      {debouncedQuery.length >= 2 ? (
        <SearchResults
          tracks={tracks}
          isLoading={isLoading}
          isLoadingMore={isFetchingNextPage}
          hasMore={hasNextPage ?? false}
          error={error?.message}
          onLoadMore={handleLoadMore}
          onAddTrack={onAddSong ? handleAddTrack : undefined}
          addingTrackId={addingTrackId}
          addedTrackIds={addedTrackIds}
        />
      ) : debouncedQuery.length > 0 ? (
        <p className="py-8 text-center text-spotify-gray text-sm">
          2자 이상 입력해주세요
        </p>
      ) : (
        <div className="py-12 text-center">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-spotify-gray/10 mb-4">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-8 w-8 text-spotify-gray"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.5}
                d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
              />
            </svg>
          </div>
          <p className="text-spotify-gray">
            듣고 싶은 곡을 검색해보세요
          </p>
        </div>
      )}
    </div>
  )
}

export default SongSearch
