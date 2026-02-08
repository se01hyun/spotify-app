import NextAuth, { NextAuthOptions } from 'next-auth'
import SpotifyProvider from 'next-auth/providers/spotify'
import { supabaseAdmin } from './supabase/client'

// Spotify profile type definition
interface SpotifyProfile {
  id: string
  email?: string
  display_name?: string
  images?: Array<{ url: string }>
  [key: string]: unknown
}

// Environment variables validation (runtime check only in development)
function validateEnvVars() {
  const requiredEnvVars = {
    NEXTAUTH_URL: process.env.NEXTAUTH_URL,
    NEXTAUTH_SECRET: process.env.NEXTAUTH_SECRET,
    SPOTIFY_CLIENT_ID: process.env.SPOTIFY_CLIENT_ID,
    SPOTIFY_CLIENT_SECRET: process.env.SPOTIFY_CLIENT_SECRET,
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
  }

  const missingEnvVars = Object.entries(requiredEnvVars)
    .filter(([, value]) => !value)
    .map(([key]) => key)

  if (missingEnvVars.length > 0) {
    console.error(
      `Missing required environment variables: ${missingEnvVars.join(', ')}\n` +
      `Please check your .env.local file and ensure all required variables are set.`
    )
    if (process.env.NODE_ENV === 'development') {
      console.error('Available env vars:', Object.keys(process.env).filter(k => k.includes('NEXT') || k.includes('SPOTIFY') || k.includes('SUPABASE')))
    }
  }
}

// Validate on first access
if (typeof window === 'undefined') {
  validateEnvVars()
}

// Validate NEXTAUTH_SECRET length (should be at least 32 characters)
if (process.env.NEXTAUTH_SECRET && process.env.NEXTAUTH_SECRET.length < 32) {
  console.warn(
    'WARNING: NEXTAUTH_SECRET should be at least 32 characters long for security.\n' +
    'Generate a secure secret with: openssl rand -base64 32'
  )
}


// Spotify OAuth scopes as defined in spec.md FR-001
const SPOTIFY_SCOPES = [
  'user-read-private',
  'user-read-email',
  'user-read-playback-state',
  'user-modify-playback-state',
  'user-read-currently-playing',
].join(' ')

interface RefreshToken {
  accessToken: string
  accessTokenExpires: number
  refreshToken: string
  [key: string]: unknown
}

// Token refresh handler
async function refreshAccessToken(token: RefreshToken): Promise<RefreshToken & { error?: string }> {
  try {
    const url = 'https://accounts.spotify.com/api/token'
    const params = new URLSearchParams({
      grant_type: 'refresh_token',
      refresh_token: token.refreshToken,
      client_id: process.env.SPOTIFY_CLIENT_ID!,
      client_secret: process.env.SPOTIFY_CLIENT_SECRET!,
    })

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: params.toString(),
    })

    const refreshedTokens = await response.json()

    if (!response.ok) {
      throw refreshedTokens
    }

    return {
      ...token,
      accessToken: refreshedTokens.access_token,
      accessTokenExpires: Date.now() + refreshedTokens.expires_in * 1000,
      refreshToken: refreshedTokens.refresh_token ?? token.refreshToken,
    }
  } catch (error) {
    console.error('Error refreshing access token:', error)
    return {
      ...token,
      error: 'RefreshAccessTokenError',
    }
  }
}

// Ensure NEXTAUTH_URL is properly set for OAuth callbacks
const NEXTAUTH_URL = process.env.NEXTAUTH_URL || 'http://127.0.0.1:3001'


export const authOptions: NextAuthOptions = {
  providers: [
    SpotifyProvider({
      clientId: process.env.SPOTIFY_CLIENT_ID!,
      clientSecret: process.env.SPOTIFY_CLIENT_SECRET!,
      authorization: {
        params: {
          scope: SPOTIFY_SCOPES,
        },
      },
    }),
  ],
  callbacks: {
    async signIn({ user, account, profile }) {
      if (!account || !profile) return false

      try {
        const supabase = supabaseAdmin()
        const spotifyProfile = profile as SpotifyProfile
        const spotifyUserId = spotifyProfile.id
        const email = spotifyProfile.email || ''

        // Check if user exists
        const { data: existingUser } = await supabase
          .from('users')
          .select('id')
          .eq('spotify_user_id', spotifyUserId)
          .single()

        let userId: string

        if (existingUser) {
          userId = existingUser.id
        } else {
          // Create new user
          const { data: newUser, error: userError } = await supabase
            .from('users')
            .insert({
              spotify_user_id: spotifyUserId,
              email: email,
            })
            .select('id')
            .single()

          if (userError || !newUser) {
            console.error('[NextAuth signIn] Failed to create user:', JSON.stringify(userError, null, 2))
            return false
          }

          userId = newUser.id
        }

        // Update or create account
        const { error: accountError } = await supabase
          .from('accounts')
          .upsert({
            user_id: userId,
            type: account.type,
            provider: account.provider,
            provider_account_id: account.providerAccountId,
            refresh_token: account.refresh_token,
            access_token: account.access_token,
            expires_at: account.expires_at,
            token_type: account.token_type,
            scope: account.scope,
            id_token: account.id_token,
          }, {
            onConflict: 'provider,provider_account_id'
          })

        if (accountError) {
          console.error('[NextAuth signIn] Failed to upsert account:', JSON.stringify(accountError, null, 2))
          return false
        }

        // Store userId in user object for later use
        user.id = userId

        return true
      } catch (error) {
        console.error('[NextAuth signIn] SignIn callback error:', error)
        return false
      }
    },
    async jwt({ token, account, user }) {
      // Initial sign in
      if (account && user) {
        return {
          accessToken: account.access_token,
          accessTokenExpires: account.expires_at
            ? account.expires_at * 1000
            : Date.now() + 3600 * 1000,
          refreshToken: account.refresh_token,
          user,
        }
      }

      // Return previous token if the access token has not expired yet
      const typedToken = token as RefreshToken
      if (Date.now() < typedToken.accessTokenExpires) {
        return token
      }

      // Access token has expired, try to refresh it
      return refreshAccessToken(typedToken)
    },
    async session({ session, token }) {
      if (token) {
        const typedToken = token as RefreshToken & { user?: unknown; error?: string }
        session.user = typedToken.user as typeof session.user
        session.accessToken = typedToken.accessToken
        session.error = typedToken.error
      }
      return session
    },
  },
  session: {
    strategy: 'jwt',
    maxAge: 30 * 24 * 60 * 60, // 30 days
  },
  pages: {
    signIn: '/login',
    error: '/login',
  },
  secret: process.env.NEXTAUTH_SECRET,
  debug: process.env.NODE_ENV === 'development',
}

export default NextAuth(authOptions)
