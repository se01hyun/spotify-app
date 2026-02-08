'use client'

import { useEffect, useState } from 'react'
import { useSession } from 'next-auth/react'
import { PremiumBadge, PremiumStatusCard } from '@/components/auth/PremiumBadge'
import type { SpotifyProfile } from '@/types/spotify'

export function HostProfile() {
  const { data: session } = useSession()
  const [profile, setProfile] = useState<SpotifyProfile | null>(null)
  const [isPremium, setIsPremium] = useState<boolean | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    async function fetchProfile() {
      try {
        setIsLoading(true)
        setError(null)

        // Fetch profile from API
        const response = await fetch('/api/spotify/profile')

        if (!response.ok) {
          throw new Error('Failed to fetch profile')
        }

        const data = await response.json()
        setProfile(data)
        setIsPremium(data.is_premium)
      } catch (err) {
        console.error('Profile fetch error:', err)
        setError(err instanceof Error ? err.message : 'Failed to load profile')
      } finally {
        setIsLoading(false)
      }
    }

    if (session) {
      fetchProfile()
    }
  }, [session])

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="flex flex-col items-center gap-3">
          <div className="h-12 w-12 animate-spin rounded-full border-4 border-spotify-gray border-t-spotify-green"></div>
          <p className="text-spotify-gray">프로필 로딩 중...</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="rounded-lg bg-red-500/10 border border-red-500/30 p-6">
        <div className="flex items-start gap-3">
          <svg className="h-6 w-6 flex-shrink-0 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <div>
            <h3 className="font-semibold text-red-500">프로필 로딩 실패</h3>
            <p className="mt-1 text-sm text-gray-300">{error}</p>
          </div>
        </div>
      </div>
    )
  }

  if (!profile) {
    return null
  }

  const profileImage = profile.images?.[0]?.url || session?.user?.image

  return (
    <div className="flex flex-col gap-6">
      {/* Profile Header */}
      <div className="flex flex-col items-center gap-4">
        {/* Profile Image */}
        {profileImage ? (
          <img
            src={profileImage}
            alt={profile.display_name}
            className="h-32 w-32 rounded-full border-4 border-spotify-green shadow-lg"
          />
        ) : (
          <div className="flex h-32 w-32 items-center justify-center rounded-full border-4 border-spotify-green bg-spotify-dark-gray">
            <svg
              className="h-16 w-16 text-spotify-gray"
              fill="currentColor"
              viewBox="0 0 20 20"
            >
              <path
                fillRule="evenodd"
                d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z"
                clipRule="evenodd"
              />
            </svg>
          </div>
        )}

        {/* User Details */}
        <div className="text-center">
          <h2 className="text-2xl font-bold text-spotify-white">
            {profile.display_name}
          </h2>
          {profile.email && (
            <p className="mt-1 text-spotify-gray">{profile.email}</p>
          )}
          {profile.country && (
            <p className="mt-1 text-sm text-spotify-gray">
              Country: {profile.country}
            </p>
          )}
        </div>

        {/* Premium Badge */}
        <div className="flex items-center gap-3">
          <PremiumBadge isPremium={isPremium ?? false} size="lg" />
          {profile.followers && (
            <div className="flex items-center gap-1 text-spotify-gray">
              <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 20 20">
                <path d="M9 6a3 3 0 11-6 0 3 3 0 016 0zM17 6a3 3 0 11-6 0 3 3 0 016 0zM12.93 17c.046-.327.07-.66.07-1a6.97 6.97 0 00-1.5-4.33A5 5 0 0119 16v1h-6.07zM6 11a5 5 0 015 5v1H1v-1a5 5 0 015-5z" />
              </svg>
              <span className="text-sm">{profile.followers.total} followers</span>
            </div>
          )}
        </div>
      </div>

      {/* Premium Status Card */}
      <PremiumStatusCard isPremium={isPremium ?? false} />

      {/* Connection Info */}
      <div className="rounded-lg bg-spotify-dark-gray p-6">
        <h3 className="mb-4 text-lg font-semibold text-spotify-white">연결 정보</h3>
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-spotify-gray">Spotify ID</span>
            <span className="font-mono text-sm text-spotify-white">{profile.id}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-spotify-gray">계정 유형</span>
            <span className="capitalize text-spotify-white">{profile.product}</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="h-2 w-2 rounded-full bg-spotify-green animate-pulse"></div>
            <span className="text-spotify-gray">Spotify 계정 연결됨</span>
          </div>
        </div>
      </div>

      {/* Spotify Link */}
      {profile.external_urls?.spotify && (
        <a
          href={profile.external_urls.spotify}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-center gap-2 rounded-full bg-spotify-green px-6 py-3 font-semibold text-white transition-colors hover:bg-spotify-green-dark"
        >
          <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 24 24">
            <path d="M12 0C5.4 0 0 5.4 0 12s5.4 12 12 12 12-5.4 12-12S18.66 0 12 0zm5.521 17.34c-.24.359-.66.48-1.021.24-2.82-1.74-6.36-2.101-10.561-1.141-.418.122-.779-.179-.899-.539-.12-.421.18-.78.54-.9 4.56-1.021 8.52-.6 11.64 1.32.42.18.479.659.301 1.02zm1.44-3.3c-.301.42-.841.6-1.262.3-3.239-1.98-8.159-2.58-11.939-1.38-.479.12-1.02-.12-1.14-.6-.12-.48.12-1.021.6-1.141C9.6 9.9 15 10.561 18.72 12.84c.361.181.54.78.241 1.2zm.12-3.36C15.24 8.4 8.82 8.16 5.16 9.301c-.6.179-1.2-.181-1.38-.721-.18-.601.18-1.2.72-1.381 4.26-1.26 11.28-1.02 15.721 1.621.539.3.719 1.02.419 1.56-.299.421-1.02.599-1.559.3z" />
          </svg>
          Spotify에서 보기
        </a>
      )}
    </div>
  )
}
