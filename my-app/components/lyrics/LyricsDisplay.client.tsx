/**
 * LyricsDisplay Component
 * Feature: Real-time Sing-along
 * 
 * Displays synchronized lyrics with real-time highlighting
 */

'use client'

import { useEffect, useState, useRef } from 'react'
import { useLyrics } from '@/hooks/useLyrics'
import type { LyricsLine } from '@/types/lyrics'

interface LyricsDisplayProps {
  trackName?: string
  artistName?: string
  albumName?: string
  duration?: number
  currentProgress: number // Current playback position in milliseconds
  isPlaying: boolean
}

export function LyricsDisplay({
  trackName,
  artistName,
  albumName,
  duration,
  currentProgress,
  isPlaying,
}: LyricsDisplayProps) {
  const { lyrics, isLoading, hasLyrics } = useLyrics({
    trackName,
    artistName,
    albumName,
    duration: duration ? Math.floor(duration / 1000) : undefined,
    enabled: !!trackName && !!artistName,
  })

  const [currentLineIndex, setCurrentLineIndex] = useState<number>(-1)
  const lyricsContainerRef = useRef<HTMLDivElement>(null)

  // Find current line based on playback position
  useEffect(() => {
    if (!lyrics?.syncedLyrics || !isPlaying) return

    const currentTimeInSeconds = currentProgress / 1000

    // Find the last line that has passed
    let newIndex = -1
    for (let i = lyrics.syncedLyrics.length - 1; i >= 0; i--) {
      if (lyrics.syncedLyrics[i].time <= currentTimeInSeconds) {
        newIndex = i
        break
      }
    }

    setCurrentLineIndex(newIndex)
  }, [currentProgress, lyrics?.syncedLyrics, isPlaying])

  // Auto-scroll to current line
  useEffect(() => {
    if (currentLineIndex < 0 || !lyricsContainerRef.current) return

    const container = lyricsContainerRef.current
    const currentLineElement = container.querySelector(
      `[data-line-index="${currentLineIndex}"]`
    ) as HTMLElement

    if (currentLineElement) {
      const containerHeight = container.clientHeight
      const lineTop = currentLineElement.offsetTop
      const lineHeight = currentLineElement.clientHeight

      // Scroll to center the current line
      container.scrollTo({
        top: lineTop - containerHeight / 2 + lineHeight / 2,
        behavior: 'smooth',
      })
    }
  }, [currentLineIndex])

  // Loading state
  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full py-12">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-2 border-spotify-green border-t-transparent rounded-full animate-spin" />
          <p className="text-sm text-spotify-gray">가사를 불러오는 중...</p>
        </div>
      </div>
    )
  }

  // No lyrics available
  if (!hasLyrics) {
    return (
      <div className="flex items-center justify-center h-full py-12">
        <div className="text-center">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="currentColor"
            className="w-12 h-12 text-spotify-gray/30 mx-auto mb-3"
          >
            <path
              fillRule="evenodd"
              d="M19.952 1.651a.75.75 0 01.298.599V16.303a3 3 0 01-2.176 2.884l-1.32.377a2.553 2.553 0 11-1.403-4.909l2.311-.66a1.5 1.5 0 001.088-1.442V6.994l-9 2.572v9.737a3 3 0 01-2.176 2.884l-1.32.377a2.553 2.553 0 11-1.402-4.909l2.31-.66a1.5 1.5 0 001.088-1.442V5.25a.75.75 0 01.544-.721l10.5-3a.75.75 0 01.658.122z"
              clipRule="evenodd"
            />
          </svg>
          <p className="text-sm text-spotify-gray">
            이 곡의 가사를 찾을 수 없습니다
          </p>
          <p className="text-xs text-spotify-gray/60 mt-1">
            {trackName && artistName && `${trackName} - ${artistName}`}
          </p>
        </div>
      </div>
    )
  }

  // Display synced lyrics if available
  if (lyrics?.syncedLyrics) {
    return (
      <div
        ref={lyricsContainerRef}
        className="h-full overflow-y-auto py-8 px-4 scrollbar-thin scrollbar-thumb-spotify-gray/30 scrollbar-track-transparent"
      >
        <div className="max-w-2xl mx-auto space-y-4">
          {lyrics.syncedLyrics.map((line: LyricsLine, index: number) => (
            <div
              key={index}
              data-line-index={index}
              className={`
                text-center transition-all duration-300 ease-in-out py-2
                ${
                  index === currentLineIndex
                    ? 'text-spotify-green text-2xl font-bold scale-105'
                    : index < currentLineIndex
                    ? 'text-spotify-gray/50 text-lg'
                    : 'text-spotify-gray text-lg'
                }
              `}
            >
              {line.text}
            </div>
          ))}
        </div>
      </div>
    )
  }

  // Fallback to plain lyrics
  if (lyrics?.plainLyrics) {
    return (
      <div className="h-full overflow-y-auto py-8 px-4 scrollbar-thin scrollbar-thumb-spotify-gray/30 scrollbar-track-transparent">
        <div className="max-w-2xl mx-auto">
          <p className="text-spotify-gray text-center whitespace-pre-line leading-relaxed">
            {lyrics.plainLyrics}
          </p>
        </div>
      </div>
    )
  }

  return null
}
