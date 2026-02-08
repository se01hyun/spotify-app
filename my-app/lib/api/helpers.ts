/**
 * API Helper Functions
 * Feature: 002-session-guest
 */

import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '../auth'
import { supabaseAdmin } from '../supabase/client'

/**
 * Error response formatter
 */
export function errorResponse(
  error: string,
  message: string,
  status: number = 400,
  extra?: Record<string, unknown>
) {
  return NextResponse.json(
    {
      error,
      message,
      ...extra
    },
    { status }
  )
}

/**
 * Success response formatter
 */
export function successResponse<T>(data: T, status: number = 200) {
  return NextResponse.json(data, { status })
}

/**
 * Gets the authenticated user from the session
 * Returns null if not authenticated
 * Maps Spotify user ID to Supabase UUID if needed
 */
export async function getAuthenticatedUser() {
  const session = await getServerSession(authOptions)
  
  if (!session || !session.user) {
    return null
  }
  
  let userId = session.user.id
  
  // Check if userId is a UUID (36 characters with dashes) or Spotify ID
  // UUID format: xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx (36 chars)
  // Spotify ID format: alphanumeric string without dashes
  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(userId)
  
  if (!isUuid) {
    // This is a Spotify user ID, need to map to Supabase UUID
    try {
      const supabase = supabaseAdmin()
      const { data: user, error } = await supabase
        .from('users')
        .select('id')
        .eq('spotify_user_id', userId)
        .single()
      
      if (error || !user) {
        // User doesn't exist in Supabase yet, create it
        const { data: newUser, error: createError } = await supabase
          .from('users')
          .insert({
            spotify_user_id: userId,
            email: session.user.email || null,
          })
          .select('id')
          .single()
        
        if (createError || !newUser) {
          console.error('Failed to create user in getAuthenticatedUser:', createError)
          return null
        }
        
        userId = newUser.id
      } else {
        userId = user.id
      }
    } catch (error) {
      console.error('Error mapping Spotify user ID to UUID:', error)
      return null
    }
  }
  
  return {
    id: userId,
    email: session.user.email,
    name: session.user.name
  }
}

/**
 * Gets the guest ID from the request headers
 */
export function getGuestIdFromHeaders(request: NextRequest): string | null {
  const guestId = request.headers.get('X-Guest-ID')
  return guestId
}

/**
 * Validates nickname format
 */
export function validateNickname(nickname: string): { valid: boolean; error?: string; message?: string } {
  if (!nickname || nickname.trim().length === 0) {
    return {
      valid: false,
      error: 'NICKNAME_REQUIRED',
      message: '닉네임을 입력해주세요'
    }
  }

  const trimmed = nickname.trim()

  if (trimmed.length < 2) {
    return {
      valid: false,
      error: 'NICKNAME_TOO_SHORT',
      message: '닉네임은 2자 이상이어야 합니다'
    }
  }

  if (trimmed.length > 20) {
    return {
      valid: false,
      error: 'NICKNAME_TOO_LONG',
      message: '닉네임은 20자 이하여야 합니다'
    }
  }

  return { valid: true }
}

/**
 * Requires authentication, returns user or error response
 */
export async function requireAuth() {
  const user = await getAuthenticatedUser()
  
  if (!user) {
    return {
      user: null,
      error: errorResponse('UNAUTHORIZED', '로그인이 필요합니다', 401)
    }
  }
  
  return { user, error: null }
}

/**
 * Requires guest ID header, returns guest ID or error response
 */
export function requireGuestId(request: NextRequest) {
  const guestId = getGuestIdFromHeaders(request)
  
  if (!guestId) {
    return {
      guestId: null,
      error: errorResponse('GUEST_ID_REQUIRED', 'Guest ID header is required', 400)
    }
  }
  
  return { guestId, error: null }
}

/**
 * Gets session with access token (for Spotify API routes).
 * Returns null if not authenticated or token missing.
 */
export async function getSessionWithToken() {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id || !(session as { accessToken?: string }).accessToken) {
    return null
  }
  return session as typeof session & { accessToken: string }
}
