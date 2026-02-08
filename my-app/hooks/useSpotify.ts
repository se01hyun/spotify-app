'use client'

import { useSession } from 'next-auth/react'
import { useCallback, useEffect, useState } from 'react'
import type { SpotifyProfile, SpotifyDevice, PremiumStatus } from '@/types/spotify'

interface UseSpotifyReturn {
  profile: SpotifyProfile | null
  devices: SpotifyDevice[]
  activeDevice: SpotifyDevice | null
  isPremium: boolean
  isLoading: boolean
  error: string | null
  fetchProfile: () => Promise<void>
  fetchDevices: () => Promise<void>
  verifyPremium: () => Promise<void>
  refreshData: () => Promise<void>
}

export function useSpotify(): UseSpotifyReturn {
  const { data: session, status } = useSession()
  const [profile, setProfile] = useState<SpotifyProfile | null>(null)
  const [devices, setDevices] = useState<SpotifyDevice[]>([])
  const [activeDevice, setActiveDevice] = useState<SpotifyDevice | null>(null)
  const [isPremium, setIsPremium] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const fetchProfile = useCallback(async () => {
    if (status !== 'authenticated') return

    setIsLoading(true)
    setError(null)

    try {
      const response = await fetch('/api/spotify/profile')
      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.message || 'Failed to fetch profile')
      }

      const data = await response.json()
      setProfile(data)
      setIsPremium(data.is_premium)
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch profile'
      setError(errorMessage)
      console.error('Error fetching profile:', err)
    } finally {
      setIsLoading(false)
    }
  }, [status])

  const fetchDevices = useCallback(async () => {
    if (status !== 'authenticated') return

    setIsLoading(true)
    setError(null)

    try {
      const response = await fetch('/api/spotify/devices')
      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.message || 'Failed to fetch devices')
      }

      const data = await response.json()
      setDevices(data.devices || [])
      setActiveDevice(data.active_device || null)
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch devices'
      setError(errorMessage)
      console.error('Error fetching devices:', err)
    } finally {
      setIsLoading(false)
    }
  }, [status])

  const verifyPremium = useCallback(async () => {
    if (status !== 'authenticated') return

    setIsLoading(true)
    setError(null)

    try {
      const response = await fetch('/api/spotify/verify-premium')
      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.message || 'Failed to verify Premium status')
      }

      const data = await response.json()
      setIsPremium(data.is_premium)
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to verify Premium'
      setError(errorMessage)
      console.error('Error verifying Premium:', err)
    } finally {
      setIsLoading(false)
    }
  }, [status])

  const refreshData = useCallback(async () => {
    await Promise.all([fetchProfile(), fetchDevices(), verifyPremium()])
  }, [fetchProfile, fetchDevices, verifyPremium])

  // Auto-fetch profile on mount if authenticated
  useEffect(() => {
    if (status === 'authenticated') {
      fetchProfile()
    }
  }, [status, fetchProfile])

  return {
    profile,
    devices,
    activeDevice,
    isPremium,
    isLoading,
    error,
    fetchProfile,
    fetchDevices,
    verifyPremium,
    refreshData,
  }
}
