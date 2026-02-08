import React from 'react'

interface PremiumBadgeProps {
  isPremium: boolean
  size?: 'sm' | 'md' | 'lg'
  showLabel?: boolean
  className?: string
}

export function PremiumBadge({
  isPremium,
  size = 'md',
  showLabel = true,
  className = ''
}: PremiumBadgeProps) {
  const sizeStyles = {
    sm: 'px-2 py-1 text-xs',
    md: 'px-3 py-1 text-sm',
    lg: 'px-4 py-2 text-base',
  }

  const baseStyles = 'inline-flex items-center gap-1.5 rounded-full font-bold transition-all duration-200'

  const premiumStyles = isPremium
    ? 'bg-spotify-green text-white'
    : 'bg-spotify-gray text-spotify-black'

  const combinedClassName = `${baseStyles} ${sizeStyles[size]} ${premiumStyles} ${className}`

  const icon = isPremium ? (
    <svg
      className="w-4 h-4"
      fill="currentColor"
      viewBox="0 0 20 20"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        fillRule="evenodd"
        d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
        clipRule="evenodd"
      />
    </svg>
  ) : (
    <svg
      className="w-4 h-4"
      fill="currentColor"
      viewBox="0 0 20 20"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        fillRule="evenodd"
        d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
        clipRule="evenodd"
      />
    </svg>
  )

  return (
    <span className={combinedClassName} title={isPremium ? 'Spotify Premium' : 'Free Tier'}>
      {icon}
      {showLabel && (
        <span>{isPremium ? 'Premium' : 'Free'}</span>
      )}
    </span>
  )
}

interface PremiumStatusCardProps {
  isPremium: boolean
  className?: string
}

export function PremiumStatusCard({ isPremium, className = '' }: PremiumStatusCardProps) {
  if (isPremium) {
    return (
      <div className={`bg-spotify-green/10 border border-spotify-green/30 rounded-lg p-4 ${className}`}>
        <div className="flex items-start gap-3">
          <div className="flex-shrink-0">
            <svg
              className="w-6 h-6 text-spotify-green"
              fill="currentColor"
              viewBox="0 0 20 20"
            >
              <path
                fillRule="evenodd"
                d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                clipRule="evenodd"
              />
            </svg>
          </div>
          <div>
            <h3 className="text-spotify-white font-bold mb-1">Premium Account Verified</h3>
            <p className="text-spotify-gray text-sm">
              You can create sessions and control playback
            </p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className={`bg-red-500/10 border border-red-500/30 rounded-lg p-4 ${className}`}>
      <div className="flex items-start gap-3">
        <div className="flex-shrink-0">
          <svg
            className="w-6 h-6 text-red-500"
            fill="currentColor"
            viewBox="0 0 20 20"
          >
            <path
              fillRule="evenodd"
              d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
              clipRule="evenodd"
            />
          </svg>
        </div>
        <div>
          <h3 className="text-spotify-white font-bold mb-1">Spotify Premium Required</h3>
          <p className="text-spotify-gray text-sm mb-3">
            Upgrade to Premium to create sessions and control playback
          </p>
          <a
            href="https://www.spotify.com/premium/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 text-spotify-green hover:underline text-sm font-medium"
          >
            Upgrade to Premium
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
            </svg>
          </a>
        </div>
      </div>
    </div>
  )
}
