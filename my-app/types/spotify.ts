// Spotify API types
// Based on data-model.md Section 3.2 and Spotify Web API documentation

export interface SpotifyProfile {
  id: string  // Spotify user ID
  display_name: string
  email: string
  images: Array<{
    url: string
    height: number | null
    width: number | null
  }>
  product: 'premium' | 'free' | 'open'
  country: string
  external_urls: {
    spotify: string
  }
  uri: string
  href: string
  followers?: {
    href: string | null
    total: number
  }
  type: 'user'
}

export interface SpotifyDevice {
  id: string | null
  is_active: boolean
  is_private_session: boolean
  is_restricted: boolean
  name: string
  type: 'Computer' | 'Smartphone' | 'Speaker' | 'TV' | 'AVR' | 'STB' | 'AudioDongle' | 'GameConsole' | 'CastVideo' | 'CastAudio' | 'Automobile' | 'Unknown'
  volume_percent: number | null
  supports_volume: boolean
}

export interface SpotifyDevicesResponse {
  devices: SpotifyDevice[]
}

export interface SpotifyTokens {
  access_token: string
  token_type: 'Bearer'
  scope: string
  expires_in: number  // Seconds (3600 for Spotify)
  refresh_token: string
}

export interface SpotifyError {
  error: {
    status: number
    message: string
  }
}

export interface SpotifyPlaybackState {
  device: SpotifyDevice
  shuffle_state: boolean
  repeat_state: 'off' | 'track' | 'context'
  timestamp: number
  context: {
    type: string
    href: string
    external_urls: {
      spotify: string
    }
    uri: string
  } | null
  progress_ms: number | null
  item: SpotifyTrack | null
  currently_playing_type: 'track' | 'episode' | 'ad' | 'unknown'
  actions: {
    disallows: {
      [key: string]: boolean
    }
  }
  is_playing: boolean
}

export interface SpotifyArtist {
  id: string
  name: string
  uri: string
  href: string
  external_urls: {
    spotify: string
  }
}

export interface SpotifyAlbum {
  id: string
  name: string
  uri: string
  href: string
  external_urls: {
    spotify: string
  }
  images: Array<{
    url: string
    height: number | null
    width: number | null
  }>
  release_date?: string
  total_tracks?: number
}

export interface SpotifyTrack {
  id: string
  name: string
  uri: string
  href: string
  external_urls: {
    spotify: string
  }
  artists: SpotifyArtist[]
  album: SpotifyAlbum
  duration_ms: number
  explicit: boolean
  popularity?: number
  preview_url: string | null  // 30-second preview URL (~30% of tracks)
  track_number?: number
  type: 'track'
}

// API Response wrapper
export interface SpotifyAPIResponse<T> {
  data: T | null
  error: SpotifyError | null
}

// Premium verification result
export type PremiumStatus = 'premium' | 'free' | 'unknown'

export interface PremiumVerificationResult {
  isPremium: boolean
  product: PremiumStatus
  message?: string
}

// =====================================================
// Search API Types (Feature 003)
// =====================================================

// Search API Response
export interface SpotifySearchResponse {
  tracks: {
    href: string
    items: SpotifyTrack[]
    limit: number
    next: string | null
    offset: number
    previous: string | null
    total: number
  }
}

// Search Query Parameters
export interface SpotifySearchParams {
  q: string           // Search query (1-100 characters)
  type?: 'track' | 'album' | 'artist' | 'playlist'  // Default: 'track'
  limit?: number      // Max results (1-50, default: 20)
  offset?: number     // Result offset for pagination (default: 0)
  market?: string     // ISO 3166-1 alpha-2 country code (e.g., 'KR')
}

// Client-side Search Result (with metadata)
export interface SearchResult {
  tracks: SpotifyTrack[]
  total: number
  limit: number
  offset: number
  hasMore: boolean  // true if more results available
}

// Queue Add Parameters
export interface QueueAddParams {
  uri: string  // Track URI (spotify:track:xxx)
  deviceId?: string  // Target device ID
}
