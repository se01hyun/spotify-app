/**
 * Host Token Helper
 * Feature: 003-song-search-queue
 * 
 * Provides access token for session host to enable guest search functionality
 */

import { supabaseAdmin } from '@/lib/supabase/client'

interface TokenData {
  access_token: string
  refresh_token: string
  expires_at: number | null
}

/**
 * Refreshes a Spotify access token using refresh token
 */
async function refreshSpotifyToken(refreshToken: string): Promise<{
  access_token: string
  expires_in: number
  refresh_token?: string
}> {
  const url = 'https://accounts.spotify.com/api/token'
  const params = new URLSearchParams({
    grant_type: 'refresh_token',
    refresh_token: refreshToken,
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

  if (!response.ok) {
    const error = await response.json().catch(() => ({}))
    throw new Error(`Failed to refresh token: ${response.status} ${JSON.stringify(error)}`)
  }

  return response.json()
}

/**
 * Gets host access token for a session
 * - Fetches host_id from session
 * - Gets token from accounts table
 * - Refreshes if expired
 * - Updates accounts table with new token if refreshed
 * 
 * @param sessionId - Session ID
 * @returns Access token string
 */
export async function getHostAccessToken(sessionId: string): Promise<string> {
  const supabase = supabaseAdmin()

  // Get session with host_id
  const { data: session, error: sessionError } = await supabase
    .from('sessions')
    .select('host_id')
    .eq('id', sessionId)
    .eq('status', 'active')
    .single()

  if (sessionError || !session) {
    throw new Error(`Session not found or inactive: ${sessionError?.message || 'Unknown error'}`)
  }

  // Get host's account token
  const { data: account, error: accountError } = await supabase
    .from('accounts')
    .select('access_token, refresh_token, expires_at')
    .eq('user_id', session.host_id)
    .eq('provider', 'spotify')
    .single()

  if (accountError || !account) {
    throw new Error(`Host account not found: ${accountError?.message || 'Unknown error'}`)
  }

  if (!account.access_token || !account.refresh_token) {
    throw new Error('Host access token or refresh token missing')
  }

  // Check if token is expired (with 5 minute buffer)
  const now = Math.floor(Date.now() / 1000) // Unix timestamp in seconds
  const expiresAt = account.expires_at || 0
  const isExpired = expiresAt < now + 300 // 5 minute buffer

  if (!isExpired && account.access_token) {
    return account.access_token
  }

  // Token expired, refresh it
  try {
    const refreshed = await refreshSpotifyToken(account.refresh_token)

    // Update accounts table with new token
    const newExpiresAt = Math.floor(Date.now() / 1000) + refreshed.expires_in
    await supabase
      .from('accounts')
      .update({
        access_token: refreshed.access_token,
        refresh_token: refreshed.refresh_token || account.refresh_token,
        expires_at: newExpiresAt,
        updated_at: new Date().toISOString(),
      })
      .eq('user_id', session.host_id)
      .eq('provider', 'spotify')

    return refreshed.access_token
  } catch (error) {
    throw new Error(`Failed to refresh host token: ${error instanceof Error ? error.message : 'Unknown error'}`)
  }
}
