/**
 * NowPlaying Component
 * Displays currently playing track with progress bar and inline lyrics
 */

'use client'

import { useState, useEffect } from 'react'
import Image from 'next/image'
import { useNowPlaying, formatPlaybackTime } from '@/hooks/useNowPlaying'
import { useLyrics } from '@/hooks/useLyrics'

interface NowPlayingProps {
  sessionId?: string // Not used, but kept for consistency
  className?: string
  showLyrics?: boolean
}

export function NowPlaying({ sessionId, className = '', showLyrics = true }: NowPlayingProps) {
  const { data, isLoading, error } = useNowPlaying({ sessionId })
  const [localProgress, setLocalProgress] = useState(0)
  
  // Fetch lyrics for current track
  const { lyrics } = useLyrics({
    trackName: data?.track?.name,
    artistName: data?.track?.artists.map(a => a.name).join(', '),
    albumName: data?.track?.album.name,
    duration: data?.track?.duration_ms ? Math.floor(data.track.duration_ms / 1000) : undefined,
    enabled: !!data?.track && showLyrics,
  })
  
  // Find current or next lyrics line
  const currentLyricsLine = (() => {
    if (!lyrics?.syncedLyrics || !data?.progress_ms) {
      console.log('[NowPlaying] No synced lyrics:', {
        hasLyrics: !!lyrics,
        hasSyncedLyrics: !!lyrics?.syncedLyrics,
        hasProgressMs: !!data?.progress_ms,
        plainLyrics: lyrics?.plainLyrics ? 'available' : 'none',
      })
      return null
    }
    
    const currentTimeInSeconds = localProgress / 1000
    let currentLine = null
    
    // Find current line (last line that has passed)
    for (let i = lyrics.syncedLyrics.length - 1; i >= 0; i--) {
      if (lyrics.syncedLyrics[i].time <= currentTimeInSeconds) {
        currentLine = lyrics.syncedLyrics[i].text
        break
      }
    }
    
    // If no current line (intro/instrumental), show next line with "곧" prefix
    if (!currentLine && lyrics.syncedLyrics.length > 0) {
      // Find the first upcoming line
      const nextLine = lyrics.syncedLyrics.find(line => line.time > currentTimeInSeconds)
      if (nextLine) {
        currentLine = `🎵 곧: ${nextLine.text}`
      }
    }
    
    console.log('[NowPlaying] Current lyrics:', {
      currentTimeInSeconds,
      currentLine,
      totalLines: lyrics.syncedLyrics.length,
    })
    
    return currentLine
  })()

  // Animate progress bar smoothly between API polls
  useEffect(() => {
    if (!data?.isPlaying || !data?.progress_ms || !data?.track) return

    setLocalProgress(data.progress_ms)

    const interval = setInterval(() => {
      setLocalProgress((prev) => {
        const next = prev + 100 // Add 100ms every 100ms
        if (data.track && next >= data.track.duration_ms) {
          return data.track.duration_ms
        }
        return next
      })
    }, 100)

    return () => clearInterval(interval)
  }, [data?.progress_ms, data?.track, data?.isPlaying])

  // Loading state
  if (isLoading) {
    return (
      <div className={`rounded-xl bg-spotify-dark-gray/50 p-6 ${className}`}>
        <div className="flex gap-4 items-center">
          <div className="w-24 h-24 bg-spotify-gray/20 rounded-lg animate-pulse" />
          <div className="flex-1 space-y-3">
            <div className="h-6 bg-spotify-gray/20 rounded w-3/4 animate-pulse" />
            <div className="h-4 bg-spotify-gray/20 rounded w-1/2 animate-pulse" />
            <div className="h-2 bg-spotify-gray/20 rounded w-full animate-pulse" />
          </div>
        </div>
      </div>
    )
  }

  // Error state
  if (error) {
    return (
      <div className={`rounded-xl bg-spotify-dark-gray/50 p-6 ${className}`}>
        <div className="text-center text-spotify-gray">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="h-12 w-12 mx-auto mb-2 opacity-50"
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
          <p className="text-sm">재생 상태를 불러올 수 없습니다</p>
        </div>
      </div>
    )
  }

  // No track playing
  if (!data?.track || !data.isPlaying) {
    return (
      <div className={`rounded-xl bg-spotify-dark-gray/50 p-6 ${className}`}>
        <div className="text-center text-spotify-gray">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="h-12 w-12 mx-auto mb-2 opacity-50"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M10 9v6m4-6v6m7-3a9 9 0 11-18 0 9 9 0 0118 0z"
            />
          </svg>
          <p className="text-sm">재생 중인 곡이 없습니다</p>
          <p className="text-xs mt-1 opacity-70">Spotify에서 음악을 재생해주세요</p>
        </div>
      </div>
    )
  }

  const { track } = data
  const albumCover = track.album.images[0]?.url || track.album.images[1]?.url
  const artistNames = track.artists.map((a) => a.name).join(', ')
  const progressPercent = track.duration_ms
    ? (localProgress / track.duration_ms) * 100
    : 0

  return (
    <div
      className={`
        rounded-xl bg-gradient-to-br from-spotify-dark-gray/80 to-spotify-dark-gray/50
        backdrop-blur-sm border border-white/10
        p-6
        ${className}
      `}
    >
      {/* Top Section: Album Cover + Track Info + Lyrics */}
      <div className="flex gap-4 items-start mb-4">
        {/* Album Cover */}
        <div className="relative w-24 h-24 flex-shrink-0 rounded-lg overflow-hidden bg-spotify-gray/20 shadow-lg">
          {albumCover ? (
            <Image
              src={albumCover}
              alt={`${track.album.name} cover`}
              fill
              sizes="96px"
              className="object-cover"
              priority
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-spotify-gray">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-10 w-10"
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

          {/* Playing Animation */}
          {data.isPlaying && (
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
          )}
        </div>

        {/* Track Info (Left) */}
        <div className="flex-1 min-w-0">
          {/* Now Playing Label */}
          <div className="flex items-center gap-2 mb-2">
            <div className="flex items-center gap-1">
              {data.isPlaying && (
                <>
                  <div className="w-1 h-3 bg-spotify-green animate-pulse" />
                  <div
                    className="w-1 h-4 bg-spotify-green animate-pulse"
                    style={{ animationDelay: '0.2s' }}
                  />
                  <div
                    className="w-1 h-3 bg-spotify-green animate-pulse"
                    style={{ animationDelay: '0.4s' }}
                  />
                </>
              )}
            </div>
            <span className="text-xs text-spotify-green font-medium uppercase tracking-wider">
              Now Playing
            </span>
          </div>

          {/* Track Name & Artist */}
          <div>
            <h3 className="text-spotify-white font-bold text-lg truncate mb-0.5">
              {track.name}
            </h3>
            <p className="text-spotify-gray text-sm truncate">{artistNames}</p>
          </div>

          {/* Device Info */}
          {data.device && (
            <div className="mt-2 flex items-center gap-1.5 text-xs text-spotify-gray/70">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-3.5 w-3.5"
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
              <span>{data.device.name}</span>
            </div>
          )}
        </div>

        {/* Current Lyrics (Right) */}
        {showLyrics && currentLyricsLine && (
          <div className="flex-1 flex items-center justify-end self-center min-w-0">
            <p className="text-spotify-green font-semibold text-lg leading-relaxed text-right whitespace-nowrap">
              {currentLyricsLine}
            </p>
          </div>
        )}
      </div>

      {/* Bottom Section: Progress Bar */}
      <div className="space-y-1">
        <div className="relative h-1.5 bg-spotify-gray/30 rounded-full overflow-hidden">
          <div
            className="absolute h-full bg-spotify-green rounded-full transition-all duration-100 ease-linear"
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        {/* Time Display */}
        <div className="flex justify-between text-xs text-spotify-gray">
          <span>{formatPlaybackTime(localProgress)}</span>
          <span>{formatPlaybackTime(track.duration_ms)}</span>
        </div>
      </div>
    </div>
  )
}

export default NowPlaying
