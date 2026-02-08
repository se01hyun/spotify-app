/**
 * QueueItem Component
 * Displays a single queue item with track info and actions
 * Feature: 003-song-search-queue (T203.2)
 */

'use client'

import { useState } from 'react'
import Image from 'next/image'
import type { QueueItem as QueueItemType } from '@/hooks/useQueue'
import { formatTrackDuration } from '@/lib/spotify/search'

interface QueueItemProps {
  item: QueueItemType
  isOwn?: boolean
  isHost?: boolean
  onDelete?: (id: string) => void
  isDeleting?: boolean
  showPosition?: boolean
  isCurrentlyPlaying?: boolean
}

export function QueueItem({
  item,
  isOwn = false,
  isHost = false,
  onDelete,
  isDeleting = false,
  showPosition = true,
  isCurrentlyPlaying = false
}: QueueItemProps) {
  const [imageError, setImageError] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)

  const canDelete = isHost || isOwn

  const handleDeleteClick = () => {
    if (showConfirm) {
      onDelete?.(item.id)
      setShowConfirm(false)
    } else {
      setShowConfirm(true)
    }
  }

  const handleCancelDelete = () => {
    setShowConfirm(false)
  }

  // Calculate estimated wait time (4 min average per song)
  const estimatedWaitMinutes = (item.queuePosition - 1) * 4

  return (
    <div className={`
      flex items-center gap-3 p-3 rounded-lg
      ${isCurrentlyPlaying 
        ? 'bg-spotify-green/20 border-2 border-spotify-green' 
        : 'bg-spotify-dark-gray/30 hover:bg-spotify-dark-gray/50'
      }
      transition-all duration-200
      group
    `}>
      {/* Queue Position */}
      {showPosition && (
        <div className="
          w-8 h-8 flex-shrink-0
          flex items-center justify-center
          text-spotify-gray text-sm font-medium
          relative
        ">
          {isCurrentlyPlaying && (
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="w-2 h-2 bg-spotify-green rounded-full animate-pulse" />
            </div>
          )}
          <span className={isCurrentlyPlaying ? 'text-spotify-green font-bold relative z-10' : ''}>
            {item.queuePosition}
          </span>
        </div>
      )}

      {/* Album Cover */}
      <div className="relative w-12 h-12 flex-shrink-0 rounded overflow-hidden bg-spotify-gray/20">
        {item.track.albumCover && !imageError ? (
          <Image
            src={item.track.albumCover}
            alt={`${item.track.album} cover`}
            fill
            sizes="48px"
            className="object-cover"
            onError={() => setImageError(true)}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-spotify-gray">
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
          <h4 className="text-spotify-white font-medium truncate text-sm">
            {item.track.name}
          </h4>
          {item.track.explicit && (
            <span className="
              flex-shrink-0 px-1 py-0.5 rounded text-[9px]
              bg-spotify-gray/30 text-spotify-gray
              font-medium uppercase
            ">
              E
            </span>
          )}
        </div>
        <p className="text-spotify-gray text-xs truncate">
          {item.track.artist}
        </p>
        <div className="flex items-center gap-2 mt-0.5">
          <span className="text-spotify-gray/60 text-xs">
            {formatTrackDuration(item.track.durationMs)}
          </span>
          <span className="text-spotify-gray/40 text-xs">•</span>
          <span className={`text-xs ${isOwn ? 'text-spotify-green' : 'text-spotify-gray/60'}`}>
            {item.requester.nickname}
          </span>
        </div>
      </div>

      {/* Estimated Wait Time */}
      {item.queuePosition > 1 && !isCurrentlyPlaying && (
        <div className="hidden sm:flex flex-col items-end mr-2">
          <span className="text-spotify-gray/60 text-xs">약</span>
          <span className="text-spotify-gray text-sm">
            {estimatedWaitMinutes}분
          </span>
        </div>
      )}

      {/* Currently Playing Badge */}
      {isCurrentlyPlaying && (
        <div className="flex-shrink-0 px-2 py-1 rounded-full bg-spotify-green/20 text-spotify-green text-xs font-medium">
          재생 중
        </div>
      )}

      {/* Delete Button */}
      {canDelete && onDelete && (
        <div className="flex-shrink-0">
          {showConfirm ? (
            <div className="flex items-center gap-1">
              <button
                onClick={handleDeleteClick}
                disabled={isDeleting}
                className="
                  px-2 py-1 rounded text-xs
                  bg-red-500/20 text-red-400
                  hover:bg-red-500/30
                  disabled:opacity-50
                "
              >
                {isDeleting ? '삭제 중...' : '확인'}
              </button>
              <button
                onClick={handleCancelDelete}
                className="
                  px-2 py-1 rounded text-xs
                  bg-spotify-gray/20 text-spotify-gray
                  hover:bg-spotify-gray/30
                "
              >
                취소
              </button>
            </div>
          ) : (
            <button
              onClick={handleDeleteClick}
              className="
                w-8 h-8 rounded-full
                flex items-center justify-center
                text-spotify-gray
                hover:text-red-400 hover:bg-red-500/10
                opacity-0 group-hover:opacity-100
                transition-all duration-200
              "
              aria-label="삭제"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-4 w-4"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                />
              </svg>
            </button>
          )}
        </div>
      )}
    </div>
  )
}

export default QueueItem
