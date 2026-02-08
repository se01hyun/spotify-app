/**
 * Session Code Display Component
 * Feature: 002-session-guest
 */

'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/Button'

interface SessionCodeDisplayProps {
  code: string
  className?: string
}

export function SessionCodeDisplay({ code, className = '' }: SessionCodeDisplayProps) {
  const [copied, setCopied] = useState(false)

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch (err) {
      console.error('Failed to copy:', err)
    }
  }

  return (
    <div className={`${className}`}>
      <div className="text-center">
        <p className="text-spotify-gray text-sm mb-2">세션 코드</p>
        
        {/* Code Display - Glassmorphism with Neon Pink Border */}
        <div
          className="
            relative
            bg-spotify-dark-gray/50
            backdrop-blur-md
            border-2 border-neon-pink
            rounded-lg
            p-6
            shadow-lg shadow-neon-pink/30
            hover:shadow-neon-pink/50
            transition-all duration-300
          "
        >
          <div className="text-5xl font-bold text-spotify-white tracking-widest mb-4">
            {code}
          </div>
          
          <Button
            variant="outline"
            size="sm"
            onClick={handleCopy}
            className="w-full"
          >
            {copied ? '복사됨 ✓' : '코드 복사'}
          </Button>
        </div>

        <p className="text-spotify-gray text-xs mt-3">
          게스트들에게 이 코드를 공유하세요
        </p>
      </div>
    </div>
  )
}
