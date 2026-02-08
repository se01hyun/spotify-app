/**
 * Lyrics Types
 * Feature: Real-time Sing-along
 */

export interface LyricsLine {
  time: number // Time in seconds
  text: string
}

export interface LyricsData {
  plainLyrics: string | null
  syncedLyrics: LyricsLine[] | null
  trackName: string
  artistName: string
  albumName?: string
  duration: number
}

export interface LRCLibResponse {
  id: number
  trackName: string
  artistName: string
  albumName: string
  duration: number
  instrumental: boolean
  plainLyrics: string | null
  syncedLyrics: string | null // LRC format
}
