import { NextResponse } from 'next/server'
import { errorResponse, getSessionWithToken } from '@/lib/api/helpers'
import { spotifyClient, SpotifyAPIError } from '@/lib/spotify/client'

export async function GET() {
  try {
    const session = await getSessionWithToken()
    if (!session) {
      return errorResponse('UNAUTHORIZED', '로그인이 필요합니다', 401)
    }

    // Verify Premium status
    const profile = await spotifyClient.getProfile()
    const isPremium = profile.product === 'premium'

    // T044: Premium status message for free tier
    if (!isPremium) {
      return NextResponse.json({
        is_premium: false,
        product: profile.product,
        message: 'Spotify Premium is required to use this feature. Please upgrade your account to continue.',
        requires_upgrade: true,
        upgrade_url: 'https://www.spotify.com/premium/',
      })
    }

    return NextResponse.json({
      is_premium: true,
      product: profile.product,
      message: 'Premium account verified successfully.',
      requires_upgrade: false,
    })
  } catch (error) {
    console.error('Premium verification error:', error)

    if (error instanceof SpotifyAPIError) {
      return NextResponse.json(
        {
          error: 'PREMIUM_VERIFICATION_FAILED',
          message: error.message,
          code: error.code,
          status: error.status,
        },
        { status: error.status }
      )
    }

    return NextResponse.json(
      {
        error: 'PREMIUM_VERIFICATION_FAILED',
        message: 'Failed to verify Premium status. Please try again later.',
      },
      { status: 500 }
    )
  }
}
