/**
 * QueueList Component
 * Displays the song request queue with real-time updates
 * Feature: 003-song-search-queue (T203.1)
 */

'use client'

import { useMemo, useState, useEffect, useRef } from 'react'
import { useQueue, useDeleteSong, type QueueItem as QueueItemType } from '@/hooks/useQueue'
import { useNowPlaying } from '@/hooks/useNowPlaying'
import { QueueItem } from './QueueItem'

interface QueueListProps {
  sessionId: string
  guestId: string
  isHost?: boolean
  className?: string
}

export function QueueList({
  sessionId,
  guestId,
  isHost = false,
  className = ''
}: QueueListProps) {
  const { data, isLoading, error, connectionStatus } = useQueue(sessionId)
  const { deleteSong, isDeleting, deletingId } = useDeleteSong(sessionId, guestId)
  const { data: nowPlaying } = useNowPlaying({ sessionId })
  const [currentParticipantId, setCurrentParticipantId] = useState<string | null>(null)
  const currentItemRef = useRef<HTMLDivElement>(null)

  // Get current active participant ID for guest
  useEffect(() => {
    if (isHost || !guestId) {
      setCurrentParticipantId(null)
      return
    }

    const fetchCurrentParticipant = async () => {
      try {
        const response = await fetch(`/api/sessions/${sessionId}/participants/me`, {
          headers: {
            'X-Guest-ID': guestId
          }
        })

        if (response.ok) {
          const data = await response.json()
          const participant = data.participant
          // Only set if participant is active (not left)
          if (participant && !participant.left_at && !participant.removed_by_host) {
            setCurrentParticipantId(participant.id)
          } else {
            setCurrentParticipantId(null)
          }
        } else {
          setCurrentParticipantId(null)
        }
      } catch (error) {
        console.error('[QueueList] Failed to fetch current participant:', error)
        setCurrentParticipantId(null)
      }
    }

    fetchCurrentParticipant()
  }, [sessionId, guestId, isHost])

  // Find currently playing item
  const currentPlayingItem = useMemo(() => {
    if (!data?.queue.length || !nowPlaying?.track?.uri) return null
    return data.queue.find(item => item.track.uri === nowPlaying.track?.uri) || null
  }, [data?.queue, nowPlaying?.track?.uri])

  // Auto-scroll to currently playing item
  useEffect(() => {
    if (currentItemRef.current && currentPlayingItem) {
      // Small delay to ensure DOM is updated
      const timeoutId = setTimeout(() => {
        currentItemRef.current?.scrollIntoView({
          behavior: 'smooth',
          block: 'center'
        })
      }, 100)

      return () => clearTimeout(timeoutId)
    }
  }, [currentPlayingItem?.id])

  // Calculate total estimated time
  const totalEstimatedMinutes = useMemo(() => {
    if (!data?.queue.length) return 0
    // Average 4 minutes per song
    return data.queue.length * 4
  }, [data?.queue.length])

  // Loading state
  if (isLoading) {
    return (
      <div className={`${className}`}>
        <div className="py-8 text-center">
          <div className="inline-block animate-spin h-6 w-6 border-2 border-spotify-green border-t-transparent rounded-full" />
          <p className="mt-2 text-spotify-gray text-sm">대기열 불러오는 중...</p>
        </div>
      </div>
    )
  }

  // Error state
  if (error) {
    return (
      <div className={`${className}`}>
        <div className="py-8 text-center">
          <div className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-red-500/10 mb-2">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-5 w-5 text-red-400"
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
          <p className="text-red-400 text-sm">{error.message}</p>
        </div>
      </div>
    )
  }

  // Empty state
  if (!data?.queue.length) {
    return (
      <div className={`${className}`}>
        <div className="py-12 text-center">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-spotify-gray/10 mb-4">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-7 w-7 text-spotify-gray"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.5}
                d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"
              />
            </svg>
          </div>
          <p className="text-spotify-gray">아직 추가된 곡이 없습니다</p>
          <p className="text-spotify-gray/60 text-sm mt-1">
            검색해서 곡을 추가해보세요!
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className={`${className}`}>
      {/* Queue Header */}
      <div className="flex items-center justify-between mb-4 px-1">
        <div className="flex items-center gap-2">
          <h3 className="text-spotify-white font-semibold">대기열</h3>
          <span className="
            px-2 py-0.5 rounded-full text-xs
            bg-spotify-green/20 text-spotify-green
          ">
            {data.count}곡
          </span>
          {/* Connection status indicator */}
          <span
            className={`
              w-2 h-2 rounded-full
              ${connectionStatus === 'realtime' ? 'bg-green-500' : ''}
              ${connectionStatus === 'polling' ? 'bg-yellow-500' : ''}
              ${connectionStatus === 'connecting' ? 'bg-gray-500 animate-pulse' : ''}
            `}
            title={
              connectionStatus === 'realtime' ? '실시간 연결됨' :
              connectionStatus === 'polling' ? '폴링 모드' : '연결 중...'
            }
          />
        </div>
        <div className="text-spotify-gray text-xs">
          약 {totalEstimatedMinutes}분
        </div>
      </div>

      {/* Queue Items - Scrollable container with max height */}
      <div className="space-y-2 max-h-[600px] overflow-y-auto pr-2">
        {data.queue.map((item) => {
          // Check if this item belongs to current active participant
          // Use participant_id for accurate comparison (handles rejoin cases)
          const isOwn = isHost 
            ? false // Host doesn't highlight their own songs
            : currentParticipantId !== null && item.requester.participantId === currentParticipantId
          
          const isCurrentlyPlaying = item.track.uri === nowPlaying?.track?.uri
          
          return (
            <div
              key={item.id}
              ref={isCurrentlyPlaying ? currentItemRef : null}
            >
              <QueueItem
                item={item}
                isOwn={isOwn}
                isHost={isHost}
                isCurrentlyPlaying={isCurrentlyPlaying}
                onDelete={deleteSong}
                isDeleting={isDeleting && deletingId === item.id}
              />
            </div>
          )
        })}
      </div>

      {/* Queue Capacity Indicator */}
      <div className="mt-4 px-1">
        <div className="flex items-center justify-between text-xs text-spotify-gray mb-1">
          <span>대기열 현황</span>
          <span>{data.count} / {data.maxLength}</span>
        </div>
        <div className="h-1.5 bg-spotify-gray/20 rounded-full overflow-hidden">
          <div
            className="h-full bg-spotify-green rounded-full transition-all duration-300"
            style={{ width: `${(data.count / data.maxLength) * 100}%` }}
          />
        </div>
      </div>
    </div>
  )
}

export default QueueList
