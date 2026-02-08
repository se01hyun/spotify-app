'use client'

import { useEffect, useState } from 'react'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import type { SpotifyDevice } from '@/types/spotify'

export function DeviceSelector() {
  const [devices, setDevices] = useState<SpotifyDevice[]>([])
  const [activeDevice, setActiveDevice] = useState<SpotifyDevice | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [isPolling, setIsPolling] = useState(false)

  const fetchDevices = async () => {
    try {
      setError(null)
      const response = await fetch('/api/spotify/devices')

      if (!response.ok) {
        if (response.status === 404) {
          setDevices([])
          setActiveDevice(null)
          return
        }
        throw new Error('Failed to fetch devices')
      }

      const data = await response.json()
      setDevices(data.devices || [])
      setActiveDevice(data.active_device || null)
    } catch (err) {
      console.error('Device fetch error:', err)
      setError(err instanceof Error ? err.message : 'Failed to load devices')
    } finally {
      setIsLoading(false)
    }
  }

  // T058: Device polling logic (10s interval)
  useEffect(() => {
    fetchDevices()

    if (isPolling) {
      const interval = setInterval(fetchDevices, 10000) // 10 seconds
      return () => clearInterval(interval)
    }
  }, [isPolling])

  const handleRefresh = () => {
    setIsLoading(true)
    fetchDevices()
  }

  const getDeviceIcon = (type: string) => {
    switch (type) {
      case 'Computer':
        return (
          <svg className="h-6 w-6" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M3 5a2 2 0 012-2h10a2 2 0 012 2v8a2 2 0 01-2 2h-2.22l.123.489.804.804A1 1 0 0113 18H7a1 1 0 01-.707-1.707l.804-.804L7.22 15H5a2 2 0 01-2-2V5zm5.771 7H5V5h10v7H8.771z" clipRule="evenodd" />
          </svg>
        )
      case 'Smartphone':
        return (
          <svg className="h-6 w-6" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M7 2a2 2 0 00-2 2v12a2 2 0 002 2h6a2 2 0 002-2V4a2 2 0 00-2-2H7zm3 14a1 1 0 100-2 1 1 0 000 2z" clipRule="evenodd" />
          </svg>
        )
      case 'Speaker':
        return (
          <svg className="h-6 w-6" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M9.383 3.076A1 1 0 0110 4v12a1 1 0 01-1.707.707L4.586 13H2a1 1 0 01-1-1V8a1 1 0 011-1h2.586l3.707-3.707a1 1 0 011.09-.217zM14.657 2.929a1 1 0 011.414 0A9.972 9.972 0 0119 10a9.972 9.972 0 01-2.929 7.071 1 1 0 01-1.414-1.414A7.971 7.971 0 0017 10c0-2.21-.894-4.208-2.343-5.657a1 1 0 010-1.414zm-2.829 2.828a1 1 0 011.415 0A5.983 5.983 0 0115 10a5.984 5.984 0 01-1.757 4.243 1 1 0 01-1.415-1.415A3.984 3.984 0 0013 10a3.983 3.983 0 00-1.172-2.828 1 1 0 010-1.415z" clipRule="evenodd" />
          </svg>
        )
      default:
        return (
          <svg className="h-6 w-6" fill="currentColor" viewBox="0 0 20 20">
            <path d="M2 6a2 2 0 012-2h6a2 2 0 012 2v8a2 2 0 01-2 2H4a2 2 0 01-2-2V6zM14.553 7.106A1 1 0 0014 8v4a1 1 0 00.553.894l2 1A1 1 0 0018 13V7a1 1 0 00-1.447-.894l-2 1z" />
          </svg>
        )
    }
  }

  if (isLoading && devices.length === 0) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center p-8">
          <div className="flex flex-col items-center gap-3">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-spotify-gray border-t-spotify-green"></div>
            <p className="text-spotify-gray">디바이스 검색 중...</p>
          </div>
        </CardContent>
      </Card>
    )
  }

  if (error) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="flex items-start gap-3">
            <svg className="h-6 w-6 flex-shrink-0 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <div>
              <h3 className="font-semibold text-red-500">디바이스 로딩 실패</h3>
              <p className="mt-1 text-sm text-gray-300">{error}</p>
              <Button onClick={handleRefresh} size="sm" className="mt-3">
                다시 시도
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    )
  }

  // No devices found
  if (devices.length === 0) {
    return (
      <Card glassmorphism>
        <CardHeader>
          <CardTitle>디바이스를 찾을 수 없습니다</CardTitle>
          <CardDescription>
            Spotify를 열고 음악을 재생하여 디바이스를 활성화하세요
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {/* Instructions */}
            <div className="rounded-lg bg-spotify-black/50 p-4">
              <h4 className="mb-2 font-semibold text-spotify-white">디바이스 연결 방법:</h4>
              <ol className="list-decimal list-inside space-y-2 text-sm text-spotify-gray">
                <li>스마트폰, 컴퓨터, 또는 스피커에서 Spotify 앱을 엽니다</li>
                <li>아무 곡이나 재생합니다</li>
                <li>디바이스가 활성화되면 아래 버튼을 클릭하세요</li>
              </ol>
            </div>

            {/* Refresh Button */}
            <div className="flex gap-3">
              <Button onClick={handleRefresh} className="flex-1" disabled={isLoading}>
                {isLoading ? '검색 중...' : '디바이스 새로고침'}
              </Button>
              <Button
                onClick={() => setIsPolling(!isPolling)}
                variant={isPolling ? 'secondary' : 'outline'}
                className="flex-1"
              >
                {isPolling ? '자동 새로고침 중지' : '자동 새로고침 시작'}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card glassmorphism>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>사용 가능한 디바이스</CardTitle>
            <CardDescription>
              {activeDevice ? `활성 디바이스: ${activeDevice.name}` : '활성 디바이스 없음'}
            </CardDescription>
          </div>
          <Button onClick={handleRefresh} size="sm" variant="ghost" disabled={isLoading}>
            <svg className={`h-5 w-5 ${isLoading ? 'animate-spin' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {devices.map((device) => (
            <div
              key={device.id || device.name}
              className={`flex items-center gap-4 rounded-lg p-4 transition-colors ${
                device.is_active
                  ? 'bg-spotify-green/20 border-2 border-spotify-green'
                  : 'bg-spotify-dark-gray hover:bg-spotify-dark-gray/70'
              }`}
            >
              <div className={device.is_active ? 'text-spotify-green' : 'text-spotify-gray'}>
                {getDeviceIcon(device.type)}
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <h4 className="font-semibold text-spotify-white">{device.name}</h4>
                  {device.is_active && (
                    <span className="rounded-full bg-spotify-green px-2 py-0.5 text-xs font-bold text-white">
                      활성
                    </span>
                  )}
                </div>
                <p className="text-sm text-spotify-gray">
                  {device.type}
                  {device.volume_percent !== null && ` • 볼륨 ${device.volume_percent}%`}
                </p>
              </div>
              {device.is_active && (
                <div className="h-2 w-2 rounded-full bg-spotify-green animate-pulse"></div>
              )}
            </div>
          ))}
        </div>

        {/* Auto-polling toggle */}
        <div className="mt-4 flex items-center justify-between rounded-lg bg-spotify-black/50 p-3">
          <span className="text-sm text-spotify-gray">10초마다 자동 새로고침</span>
          <button
            onClick={() => setIsPolling(!isPolling)}
            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
              isPolling ? 'bg-spotify-green' : 'bg-spotify-gray'
            }`}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                isPolling ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>
      </CardContent>
    </Card>
  )
}
