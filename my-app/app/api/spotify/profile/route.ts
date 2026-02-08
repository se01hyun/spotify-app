import { NextResponse } from 'next/server'
import { errorResponse, getSessionWithToken } from '@/lib/api/helpers'
import { spotifyClient, SpotifyAPIError } from '@/lib/spotify/client'

export async function GET() {
  try {
    const session = await getSessionWithToken()
    if (!session) {
      return errorResponse('UNAUTHORIZED', '로그인이 필요합니다', 401)
    }

    // Fetch profile from Spotify API
    const profile = await spotifyClient.getProfile()

    return NextResponse.json({
      id: profile.id,
      display_name: profile.display_name,
      email: profile.email,
      images: profile.images,
      product: profile.product,
      is_premium: profile.product === 'premium',
      country: profile.country,
      spotify_url: profile.external_urls.spotify,
      spotify_user_id: profile.id,
    })
  } catch (error) {
    console.error('Profile fetch error:', error)

    // T042: Error handling for PROFILE_FETCH_FAILED
    if (error instanceof SpotifyAPIError) {
      return NextResponse.json(
        {
          error: 'PROFILE_FETCH_FAILED',
          message: error.message,
          code: error.code,
          status: error.status,
        },
        { status: error.status }
      )
    }

    return NextResponse.json(
      {
        error: 'PROFILE_FETCH_FAILED',
        message: 'Failed to fetch Spotify profile. Please try again later.',
      },
      { status: 500 }
    )
  }
}
