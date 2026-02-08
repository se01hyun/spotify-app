/**
 * TrackCard Component
 * Displays a single track with album cover, info, and add button
 * Feature: 003-song-search-queue (T102.5)
 */

'use client'

import { useState } from 'react'
import Image from 'next/image'
import type { SpotifyTrack } from '@/types/spotify'
import { formatTrackDuration } from '@/lib/spotify/search'

interface TrackCardProps {
  track: SpotifyTrack
  onAdd?: (track: SpotifyTrack) => void
  isAdding?: boolean
  isAdded?: boolean
  disabled?: boolean
}

export function TrackCard({
  track,
  onAdd,
  isAdding = false,
  isAdded = false,
  disabled = false
}: TrackCardProps) {
  const [imageError, setImageError] = useState(false)

  // Get album cover URL (prefer 300x300 for mobile, 640x640 for desktop)
  const albumCover = track.album.images[1]?.url || track.album.images[0]?.url
  const artistNames = track.artists.map(a => a.name).join(', ')

  const handleAdd = () => {
    if (onAdd && !isAdding && !isAdded && !disabled) {
      onAdd(track)
    }
  }

  return (
    <div className="
      flex items-center gap-3 p-3 rounded-lg
      bg-spotify-dark-gray/30
      hover:bg-spotify-dark-gray/60
      transition-all duration-200
      group
    ">
      {/* Album Cover */}
      <div className="relative w-14 h-14 flex-shrink-0 rounded overflow-hidden bg-spotify-gray/20">
        {albumCover && !imageError ? (
          <Image
            src={albumCover}
            alt={`${track.album.name} cover`}
            fill
            sizes="56px"
            className="object-cover"
            onError={() => setImageError(true)}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-spotify-gray">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-6 w-6"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.5}
                d="M9 19V6l12-3v13M9 19c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zm12-3c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zM9 10l12-3"
              />
            </svg>
          </div>
        )}
      </div>

      {/* Track Info */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <h3 className="text-spotify-white font-medium truncate text-sm">
            {track.name}
          </h3>
          {track.explicit && (
            <span className="
              flex-shrink-0 px-1.5 py-0.5 rounded text-[10px]
              bg-spotify-gray/30 text-spotify-gray
              font-medium uppercase
            ">
              E
            </span>
          )}
        </div>
        <p className="text-spotify-gray text-xs truncate mt-0.5">
          {artistNames}
        </p>
        <p className="text-spotify-gray/60 text-xs mt-0.5">
          {formatTrackDuration(track.duration_ms)}
        </p>
      </div>

      {/* Add Button */}
      <button
        onClick={handleAdd}
        disabled={isAdding || isAdded || disabled}
        className={`
          flex-shrink-0 w-11 h-11 rounded-full
          flex items-center justify-center
          transition-all duration-200
          ${isAdded
            ? 'bg-spotify-green/20 text-spotify-green cursor-default'
            : disabled
              ? 'bg-spotify-gray/20 text-spotify-gray cursor-not-allowed'
              : 'bg-spotify-green hover:bg-spotify-green-bright text-black hover:scale-105 active:scale-95'
          }
        `}
        aria-label={isAdded ? '추가됨' : '곡 추가'}
      >
        {isAdding ? (
          <div className="animate-spin h-5 w-5 border-2 border-current border-t-transparent rounded-full" />
        ) : isAdded ? (
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="h-5 w-5"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2.5}
              d="M5 13l4 4L19 7"
            />
          </svg>
        ) : (
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="h-5 w-5"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2.5}
              d="M12 4v16m8-8H4"
            />
          </svg>
        )}
      </button>
    </div>
  )
}

export default TrackCard
