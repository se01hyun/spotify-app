/**
 * SessionSettings Component
 * Host-only session settings panel
 * Feature: 003-song-search-queue (T401.3)
 */

'use client'

import { useState, useEffect } from 'react'
import { useSessionSettings, useUpdateSettings, type SessionSettings } from '@/hooks/useSessionSettings'

interface SessionSettingsProps {
  sessionId: string
  className?: string
}

export function SessionSettingsPanel({
  sessionId,
  className = ''
}: SessionSettingsProps) {
  const { data, isLoading, error } = useSessionSettings(sessionId)
  const { updateSettings, isUpdating } = useUpdateSettings(sessionId)

  // Local state for form
  const [localSettings, setLocalSettings] = useState<SessionSettings>({
    explicit_filter_enabled: false,
    max_queue_length: 50,
    max_songs_per_guest: 3,
    max_track_duration_minutes: 10
  })

  // Sync with server data
  useEffect(() => {
    if (data?.settings) {
      setLocalSettings(data.settings)
    }
  }, [data?.settings])

  // Handle toggle change
  const handleToggle = (key: keyof SessionSettings) => {
    const newValue = !localSettings[key]
    setLocalSettings(prev => ({ ...prev, [key]: newValue }))
    updateSettings({ [key]: newValue })
  }

  // Handle number change
  const handleNumberChange = (key: keyof SessionSettings, value: number) => {
    setLocalSettings(prev => ({ ...prev, [key]: value }))
  }

  // Handle number save (on blur)
  const handleNumberSave = (key: keyof SessionSettings) => {
    updateSettings({ [key]: localSettings[key] })
  }

  if (isLoading) {
    return (
      <div className={`p-4 ${className}`}>
        <div className="animate-pulse space-y-4">
          <div className="h-4 bg-spotify-gray/20 rounded w-1/3" />
          <div className="h-10 bg-spotify-gray/20 rounded" />
          <div className="h-10 bg-spotify-gray/20 rounded" />
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className={`p-4 ${className}`}>
        <p className="text-red-400 text-sm">{error.message}</p>
      </div>
    )
  }

  return (
    <div className={`space-y-6 ${className}`}>
      <h3 className="text-lg font-semibold text-spotify-white flex items-center gap-2">
        세션 설정
        {isUpdating && (
          <span className="text-xs text-spotify-gray animate-pulse">저장 중...</span>
        )}
      </h3>

      {/* Explicit Filter Toggle */}
      <div className="flex items-center justify-between">
        <div>
          <label className="text-spotify-white text-sm font-medium">
            19금 컨텐츠 필터
          </label>
          <p className="text-spotify-gray text-xs mt-0.5">
            Explicit 곡을 검색 결과에서 제외합니다
          </p>
        </div>
        <button
          onClick={() => handleToggle('explicit_filter_enabled')}
          className={`
            relative w-12 h-6 rounded-full transition-colors duration-200
            ${localSettings.explicit_filter_enabled
              ? 'bg-spotify-green'
              : 'bg-spotify-gray/30'
            }
          `}
          aria-label="19금 필터 토글"
        >
          <span
            className={`
              absolute top-1 w-4 h-4 rounded-full bg-white
              transition-transform duration-200
              ${localSettings.explicit_filter_enabled
                ? 'translate-x-7'
                : 'translate-x-1'
              }
            `}
          />
        </button>
      </div>

      {/* Max Queue Length */}
      <div>
        <label className="text-spotify-white text-sm font-medium block mb-2">
          대기열 최대 길이
        </label>
        <div className="flex items-center gap-3">
          <input
            type="range"
            min={10}
            max={100}
            step={5}
            value={localSettings.max_queue_length}
            onChange={(e) => handleNumberChange('max_queue_length', Number(e.target.value))}
            onMouseUp={() => handleNumberSave('max_queue_length')}
            onTouchEnd={() => handleNumberSave('max_queue_length')}
            className="
              flex-1 h-2 bg-spotify-gray/30 rounded-full appearance-none
              [&::-webkit-slider-thumb]:appearance-none
              [&::-webkit-slider-thumb]:w-4
              [&::-webkit-slider-thumb]:h-4
              [&::-webkit-slider-thumb]:rounded-full
              [&::-webkit-slider-thumb]:bg-spotify-green
              [&::-webkit-slider-thumb]:cursor-pointer
            "
          />
          <span className="text-spotify-white text-sm w-12 text-right">
            {localSettings.max_queue_length}곡
          </span>
        </div>
        <p className="text-spotify-gray text-xs mt-1">10-100곡</p>
      </div>

      {/* Max Songs Per Guest */}
      <div>
        <label className="text-spotify-white text-sm font-medium block mb-2">
          게스트당 최대 곡 수
        </label>
        <div className="flex items-center gap-3">
          <input
            type="range"
            min={1}
            max={10}
            step={1}
            value={localSettings.max_songs_per_guest}
            onChange={(e) => handleNumberChange('max_songs_per_guest', Number(e.target.value))}
            onMouseUp={() => handleNumberSave('max_songs_per_guest')}
            onTouchEnd={() => handleNumberSave('max_songs_per_guest')}
            className="
              flex-1 h-2 bg-spotify-gray/30 rounded-full appearance-none
              [&::-webkit-slider-thumb]:appearance-none
              [&::-webkit-slider-thumb]:w-4
              [&::-webkit-slider-thumb]:h-4
              [&::-webkit-slider-thumb]:rounded-full
              [&::-webkit-slider-thumb]:bg-spotify-green
              [&::-webkit-slider-thumb]:cursor-pointer
            "
          />
          <span className="text-spotify-white text-sm w-12 text-right">
            {localSettings.max_songs_per_guest}곡
          </span>
        </div>
        <p className="text-spotify-gray text-xs mt-1">1-10곡</p>
      </div>

      {/* Max Track Duration */}
      <div>
        <label className="text-spotify-white text-sm font-medium block mb-2">
          최대 곡 길이
        </label>
        <div className="flex items-center gap-3">
          <input
            type="range"
            min={1}
            max={30}
            step={1}
            value={localSettings.max_track_duration_minutes}
            onChange={(e) => handleNumberChange('max_track_duration_minutes', Number(e.target.value))}
            onMouseUp={() => handleNumberSave('max_track_duration_minutes')}
            onTouchEnd={() => handleNumberSave('max_track_duration_minutes')}
            className="
              flex-1 h-2 bg-spotify-gray/30 rounded-full appearance-none
              [&::-webkit-slider-thumb]:appearance-none
              [&::-webkit-slider-thumb]:w-4
              [&::-webkit-slider-thumb]:h-4
              [&::-webkit-slider-thumb]:rounded-full
              [&::-webkit-slider-thumb]:bg-spotify-green
              [&::-webkit-slider-thumb]:cursor-pointer
            "
          />
          <span className="text-spotify-white text-sm w-12 text-right">
            {localSettings.max_track_duration_minutes}분
          </span>
        </div>
        <p className="text-spotify-gray text-xs mt-1">1-30분 (긴 곡 제한)</p>
      </div>
    </div>
  )
}

/**
 * Read-only settings display for guests
 */
interface GuestSettingsDisplayProps {
  sessionId: string
  className?: string
}

export function GuestSettingsDisplay({
  sessionId,
  className = ''
}: GuestSettingsDisplayProps) {
  const { data, isLoading } = useSessionSettings(sessionId)

  if (isLoading || !data) {
    return null
  }

  const { settings } = data

  return (
    <div className={`text-xs text-spotify-gray ${className}`}>
      <span>
        최대 {settings.max_songs_per_guest}곡
      </span>
      <span className="mx-1">•</span>
      <span>
        {settings.max_track_duration_minutes}분 이하
      </span>
      {settings.explicit_filter_enabled && (
        <>
          <span className="mx-1">•</span>
          <span>19금 제외</span>
        </>
      )}
    </div>
  )
}

export default SessionSettingsPanel
