/**
 * SessionQRCode Component
 * QR code for easy guest session joining
 */

'use client'

import { QRCodeSVG } from 'qrcode.react'
import { useEffect, useState } from 'react'

interface SessionQRCodeProps {
  code: string
  size?: number
  className?: string
}

export function SessionQRCode({ code, size = 200, className = '' }: SessionQRCodeProps) {
  const [joinUrl, setJoinUrl] = useState('')

  useEffect(() => {
    // Generate join URL on client side
    if (typeof window !== 'undefined') {
      setJoinUrl(`${window.location.origin}/join/${code}`)
    }
  }, [code])

  if (!joinUrl) {
    return (
      <div 
        className={`flex items-center justify-center bg-white ${className}`}
        style={{ width: size, height: size }}
      >
        <div className="animate-pulse bg-spotify-gray/20 w-full h-full" />
      </div>
    )
  }

  return (
    <div className={`bg-white p-4 rounded-lg ${className}`}>
      <QRCodeSVG
        value={joinUrl}
        size={size}
        level="H"
        includeMargin={false}
        bgColor="#FFFFFF"
        fgColor="#000000"
      />
    </div>
  )
}

export default SessionQRCode
