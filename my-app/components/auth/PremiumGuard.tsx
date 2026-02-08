'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { PremiumStatusCard } from './PremiumBadge'

interface PremiumGuardProps {
  children: React.ReactNode
  redirectTo?: string
  showUpgradeUI?: boolean
}

export function PremiumGuard({ children, redirectTo, showUpgradeUI = true }: PremiumGuardProps) {
  const router = useRouter()
  const [isPremium, setIsPremium] = useState<boolean | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    async function checkPremium() {
      try {
        const response = await fetch('/api/spotify/verify-premium')

        if (!response.ok) {
          throw new Error('Failed to verify Premium')
        }

        const data = await response.json()
        setIsPremium(data.is_premium)

        // Redirect if not premium and redirectTo is provided
        if (!data.is_premium && redirectTo) {
          router.push(redirectTo)
        }
      } catch (error) {
        console.error('Premium verification error:', error)
        setIsPremium(false)
      } finally {
        setIsLoading(false)
      }
    }

    checkPremium()
  }, [redirectTo, router])

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="h-12 w-12 animate-spin rounded-full border-4 border-spotify-gray border-t-spotify-green"></div>
          <p className="text-spotify-gray">Premium 상태 확인 중...</p>
        </div>
      </div>
    )
  }

  if (isPremium === false && showUpgradeUI) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-spotify-black via-[#1a1a1a] to-[#121212] px-6">
        <div className="w-full max-w-md">
          <PremiumStatusCard isPremium={false} />
          <div className="mt-6 text-center">
            <button
              onClick={() => router.back()}
              className="text-spotify-gray hover:text-spotify-white transition-colors"
            >
              ← 뒤로 가기
            </button>
          </div>
        </div>
      </div>
    )
  }

  if (isPremium === false && !showUpgradeUI) {
    return null
  }

  return <>{children}</>
}
