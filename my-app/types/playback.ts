/**
 * Playback Types
 * Types for Spotify playback state
 */

export interface NowPlayingTrack {
  id: string
  name: string
  artists: Array<{
    name: string
    id: string
  }>
  album: {
    name: string
    images: Array<{
      url: string
      height: number
      width: number
    }>
  }
  duration_ms: number
  uri: string
}

export interface NowPlayingState {
  isPlaying: boolean
  progress_ms?: number
  track: NowPlayingTrack | null
  device?: {
    name: string
    type: string
  }
}

export interface NowPlayingResponse {
  isPlaying: boolean
  progress_ms?: number
  track: NowPlayingTrack | null
  device?: {
    name: string
    type: string
  }
}
