// Authentication types
// Based on data-model.md Section 3.3

import { SpotifyDevice, PremiumStatus } from './spotify'

export interface AuthSession {
  user: {
    id: string
    spotify_user_id: string
    email: string | null
    name?: string
    image?: string
  }
  accessToken: string
  accessTokenExpires: number
  error?: 'RefreshAccessTokenError' | string
}

export interface HostProfile {
  display_name: string
  email: string
  profile_image_url: string | null
  is_premium: boolean
  country: string
  spotify_url: string
  spotify_user_id: string
}

export type AuthStatus = 'authenticated' | 'unauthenticated' | 'loading'

export interface DeviceStatus {
  has_devices: boolean
  active_device: SpotifyDevice | null
  available_devices: SpotifyDevice[]
}

// NextAuth session extension
export interface ExtendedSession {
  user: {
    id: string
    name?: string | null
    email?: string | null
    image?: string | null
  }
  accessToken?: string
  error?: string
  expires: string
}

// Authentication error types
export type AuthError =
  | 'RefreshAccessTokenError'
  | 'AccessDenied'
  | 'Verification'
  | 'OAuthSignin'
  | 'OAuthCallback'
  | 'OAuthCreateAccount'
  | 'EmailCreateAccount'
  | 'Callback'
  | 'OAuthAccountNotLinked'
  | 'EmailSignin'
  | 'CredentialsSignin'
  | 'SessionRequired'
  | 'Default'

export interface AuthErrorInfo {
  error: AuthError
  message: string
  action: string
}

// Premium verification types
export interface PremiumCheckResult {
  isPremium: boolean
  status: PremiumStatus
  message?: string
  requiresUpgrade: boolean
}

// Token refresh types
export interface TokenRefreshResult {
  success: boolean
  accessToken?: string
  expiresAt?: number
  error?: string
}
