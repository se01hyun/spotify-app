import { NextResponse } from 'next/server'
import { errorResponse, getSessionWithToken } from '@/lib/api/helpers'
import { spotifyClient, SpotifyAPIError } from '@/lib/spotify/client'

export async function GET() {
  try {
    const session = await getSessionWithToken()
    if (!session) {
      return errorResponse('UNAUTHORIZED', '로그인이 필요합니다', 401)
    }

    // Fetch devices from Spotify API
    const { devices } = await spotifyClient.getDevices()
    const activeDevice = devices.find((d) => d.is_active)

    // T043: Error handling for NO_DEVICES_FOUND
    if (!devices || devices.length === 0) {
      return NextResponse.json(
        {
          error: 'NO_DEVICES_FOUND',
          message: 'No Spotify devices detected. Please open Spotify on your phone, computer, or speaker and start playing music.',
          action: 'SHOW_DEVICE_GUIDE',
          devices: [],
          has_active_device: false,
          active_device: null,
        },
        { status: 404 }
      )
    }

    return NextResponse.json({
      devices,
      has_active_device: !!activeDevice,
      active_device: activeDevice || null,
      message: activeDevice
        ? `Active device: ${activeDevice.name}`
        : 'Devices found but none are active. Start playing music on one of your devices.',
    })
  } catch (error) {
    console.error('Devices fetch error:', error)

    // T043: Enhanced error handling
    if (error instanceof SpotifyAPIError) {
      // Special handling for 404 (no devices)
      if (error.status === 404) {
        return NextResponse.json(
          {
            error: 'NO_DEVICES_FOUND',
            message: 'No Spotify devices detected. Please open Spotify on your phone, computer, or speaker.',
            action: 'SHOW_DEVICE_GUIDE',
            devices: [],
            has_active_device: false,
            active_device: null,
          },
          { status: 404 }
        )
      }

      return NextResponse.json(
        {
          error: 'DEVICES_FETCH_FAILED',
          message: error.message,
          code: error.code,
          status: error.status,
        },
        { status: error.status }
      )
    }

    return NextResponse.json(
      {
        error: 'DEVICES_FETCH_FAILED',
        message: 'Failed to fetch Spotify devices. Please try again later.',
      },
      { status: 500 }
    )
  }
}
