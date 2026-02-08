/**
 * HostQueueWithSearch Component
 * Integrated search and queue management for host
 * Feature: 003-song-search-queue
 */

'use client'

import { useState, useCallback } from 'react'
import { SongSearch } from '@/components/search'
import { QueueList } from './QueueList'
import { useAddSong } from '@/hooks/useQueue'
import toast from 'react-hot-toast'
import type { SpotifyTrack } from '@/types/spotify'

interface HostQueueWithSearchProps {
  sessionId: string
  hostId: string
  className?: string
}

export function HostQueueWithSearch({
  sessionId,
  hostId,
  className = ''
}: HostQueueWithSearchProps) {
  const [isSearchExpanded, setIsSearchExpanded] = useState(false)

  const { addSong } = useAddSong(sessionId, hostId, {
    onSuccess: () => {
      toast.success('곡이 대기열에 추가되었습니다!')
      // Keep search expanded so host can add more songs
    }
  })

  // Handle song addition
  const handleAddSong = async (track: SpotifyTrack) => {
    addSong(track)
  }

  return (
    <div className={className}>
      {/* Search Section */}
      <div className="mb-6">
        <button
          onClick={() => setIsSearchExpanded(!isSearchExpanded)}
          className="
            w-full flex items-center justify-between
            px-4 py-3 rounded-lg
            bg-spotify-gray/10 hover:bg-spotify-gray/20
            text-spotify-white
            transition-colors
            border border-white/10
          "
        >
          <div className="flex items-center gap-2">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-5 w-5 text-spotify-green"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
              />
            </svg>
            <span className="font-medium">
              {isSearchExpanded ? '곡 검색 중...' : '곡 검색 및 추가'}
            </span>
          </div>
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className={`h-5 w-5 text-spotify-gray transition-transform ${
              isSearchExpanded ? 'rotate-180' : ''
            }`}
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M19 9l-7 7-7-7"
            />
          </svg>
        </button>

        {/* Expanded Search */}
        {isSearchExpanded && (
          <div className="mt-4 p-4 rounded-lg bg-spotify-gray/5 border border-white/10">
            <SongSearch
              sessionId={sessionId}
              onAddSong={handleAddSong}
            />
          </div>
        )}
      </div>

      {/* Queue Section */}
      <QueueList 
        sessionId={sessionId} 
        guestId={hostId}
        isHost={true}
      />
    </div>
  )
}

export default HostQueueWithSearch
