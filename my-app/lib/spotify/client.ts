import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import type { SpotifyProfile, SpotifyDevice, SpotifyDevicesResponse, SpotifyError } from '@/types/spotify'

const SPOTIFY_API_BASE = 'https://api.spotify.com/v1'

// T032: SpotifyAPIError class
export class SpotifyAPIError extends Error {
  constructor(
    public status: number,
    message: string,
    public code?: string
  ) {
    super(message)
    this.name = 'SpotifyAPIError'
  }

  static fromResponse(status: number, error: SpotifyError): SpotifyAPIError {
    return new SpotifyAPIError(
      status,
      error.error?.message || 'Unknown Spotify API error',
      error.error?.status.toString()
    )
  }
}

// T029: Base SpotifyClient class
export class SpotifyClient {
  // T030: Get access token from session
  private async getAccessToken(): Promise<string> {
    const session = await getServerSession(authOptions)

    if (!session?.accessToken) {
      throw new SpotifyAPIError(401, 'No access token available', 'NO_ACCESS_TOKEN')
    }

    if (session.error === 'RefreshAccessTokenError') {
      throw new SpotifyAPIError(401, 'Failed to refresh access token', 'REFRESH_TOKEN_ERROR')
    }

    return session.accessToken
  }

  // T031: Request method with error handling
  // T033: Rate limit handling (429 responses)
  // T034: Automatic token refresh on 401 errors
  async request<T>(
    endpoint: string,
    options: RequestInit = {},
    retryCount = 0
  ): Promise<T> {
    const accessToken = await this.getAccessToken()

    const response = await fetch(`${SPOTIFY_API_BASE}${endpoint}`, {
      ...options,
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
        ...options.headers,
      },
    })

    // T033: Handle rate limiting (429)
    if (response.status === 429) {
      const retryAfter = response.headers.get('Retry-After')
      const waitTime = retryAfter ? parseInt(retryAfter) * 1000 : 1000 * Math.pow(2, retryCount)

      if (retryCount < 3) {
        await new Promise(resolve => setTimeout(resolve, waitTime))
        return this.request<T>(endpoint, options, retryCount + 1)
      }

      throw new SpotifyAPIError(429, 'Rate limit exceeded. Please try again later.', 'RATE_LIMIT_EXCEEDED')
    }

    // T034: Handle token expiration (401)
    if (response.status === 401) {
      if (retryCount < 1) {
        // The session callback will handle token refresh automatically
        // We'll retry once to get the refreshed token
        await new Promise(resolve => setTimeout(resolve, 1000))
        return this.request<T>(endpoint, options, retryCount + 1)
      }

      throw new SpotifyAPIError(401, 'Authentication failed. Please sign in again.', 'AUTHENTICATION_FAILED')
    }

    // Handle other error responses
    if (!response.ok) {
      let errorBody: SpotifyError
      try {
        errorBody = await response.json()
      } catch {
        throw new SpotifyAPIError(response.status, `HTTP ${response.status}: ${response.statusText}`)
      }

      throw SpotifyAPIError.fromResponse(response.status, errorBody)
    }

    // Handle empty responses (204 No Content)
    if (response.status === 204) {
      return {} as T
    }

    // Try to get response text first
    const text = await response.text()
    
    // If response is empty, return empty object (common for POST/PUT/DELETE)
    if (!text || text.trim().length === 0) {
      return {} as T
    }

    // Try to parse JSON
    try {
      return JSON.parse(text)
    } catch {
      // If it's a 2xx response but not JSON, treat as success
      // Some Spotify endpoints return plain text (e.g., snapshot IDs)
      if (response.status >= 200 && response.status < 300) {
        return {} as T
      }

      // For non-2xx responses, this is an error
      throw new SpotifyAPIError(500, 'Failed to parse response from Spotify API', 'PARSE_ERROR')
    }
  }

  // T035: Get user profile
  async getProfile(): Promise<SpotifyProfile> {
    return this.request<SpotifyProfile>('/me')
  }

  // T036: Get available devices
  async getDevices(): Promise<SpotifyDevicesResponse> {
    return this.request<SpotifyDevicesResponse>('/me/player/devices')
  }

  // T037: Verify Premium status
  async verifyPremium(): Promise<boolean> {
    try {
      const profile = await this.getProfile()
      return profile.product === 'premium'
    } catch (error) {
      if (error instanceof SpotifyAPIError) {
        console.error('Failed to verify Premium status:', error.message)
      }
      throw error
    }
  }

  // Get current playback state
  async getPlaybackState() {
    return this.request('/me/player')
  }

  // Start/Resume playback
  async play(deviceId?: string, contextUri?: string, uris?: string[]) {
    const body: { context_uri?: string; uris?: string[] } = {}
    if (contextUri) body.context_uri = contextUri
    if (uris) body.uris = uris

    const query = deviceId ? `?device_id=${deviceId}` : ''
    return this.request(`/me/player/play${query}`, {
      method: 'PUT',
      body: JSON.stringify(body),
    })
  }

  // Pause playback
  async pause(deviceId?: string) {
    const query = deviceId ? `?device_id=${deviceId}` : ''
    return this.request(`/me/player/pause${query}`, {
      method: 'PUT',
    })
  }

  // Skip to next track
  async skipToNext(deviceId?: string) {
    const query = deviceId ? `?device_id=${deviceId}` : ''
    return this.request(`/me/player/next${query}`, {
      method: 'POST',
    })
  }

  // Skip to previous track
  async skipToPrevious(deviceId?: string) {
    const query = deviceId ? `?device_id=${deviceId}` : ''
    return this.request(`/me/player/previous${query}`, {
      method: 'POST',
    })
  }

  // Set volume
  async setVolume(volumePercent: number, deviceId?: string) {
    const query = new URLSearchParams({
      volume_percent: volumePercent.toString(),
      ...(deviceId && { device_id: deviceId }),
    })
    return this.request(`/me/player/volume?${query}`, {
      method: 'PUT',
    })
  }

  // Transfer playback to device
  async transferPlayback(deviceId: string, play: boolean = false) {
    return this.request('/me/player', {
      method: 'PUT',
      body: JSON.stringify({
        device_ids: [deviceId],
        play,
      }),
    })
  }
}

// Export singleton instance
export const spotifyClient = new SpotifyClient()

// T038a: Utility to fetch Spotify profile (no DB persistence)
export async function getSpotifyProfile(): Promise<SpotifyProfile> {
  return spotifyClient.getProfile()
}

// T038: Helper to update account tokens (for future use with Supabase adapter)
export async function updateAccountTokens(
  _userId: string,
  _accessToken: string,
  _refreshToken: string,
  _expiresAt: number
) {
  // Tokens are managed by NextAuth JWT strategy
  // This function is kept for API compatibility with Supabase adapter
  return {
    success: true,
    message: 'Tokens are managed by NextAuth JWT strategy',
  }
}
