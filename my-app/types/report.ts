/**
 * Session Report Types
 * Feature: Session Report
 */

export interface SessionReport {
  sessionId: string
  sessionCode: string
  hostNickname: string
  
  // Timing
  startedAt: string
  endedAt: string
  duration: number // in seconds
  
  // Statistics
  totalSongs: number
  totalParticipants: number
  totalPlaytime: number // in seconds (sum of all track durations)
  
  // Top Contributors
  topDJ: {
    guestId: string
    nickname: string
    songCount: number
  } | null
  
  // Genre Distribution
  topGenres: Array<{
    genre: string
    count: number
    percentage: number
  }>
  
  // Song List
  songs: Array<{
    id: string
    trackUri: string
    trackName: string
    artistName: string
    albumName: string
    duration: number
    addedBy: string // nickname
    addedAt: string
    status: 'pending' | 'playing' | 'played' | 'deleted' | 'skipped'
  }>
  
  // Participants
  participants: Array<{
    id: string
    nickname: string
    songCount: number
    joinedAt: string
  }>
}
