/**
 * useGuestSession Hook
 * Feature: 002-session-guest
 * 
 * Hook for managing guest session state
 */

'use client'

import { useState, useCallback, useEffect } from 'react'
import { getGuestId } from '@/lib/utils/guest-id'
import type { SessionPublicInfo, Participant } from '@/lib/session/types'

interface UseGuestSessionReturn {
  guestId: string | null
  currentSession: SessionPublicInfo | null
  currentParticipant: Participant | null
  loading: boolean
  error: string | null
  validateCode: (code: string) => Promise<SessionPublicInfo | null>
  joinSession: (sessionId: string, nickname: string) => Promise<boolean>
  leaveSession: (sessionId: string) => Promise<boolean>
}

export function useGuestSession(): UseGuestSessionReturn {
  const [guestId, setGuestId] = useState<string | null>(null)
  const [currentSession, setCurrentSession] = useState<SessionPublicInfo | null>(null)
  const [currentParticipant, setCurrentParticipant] = useState<Participant | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Initialize guest ID
  useEffect(() => {
    try {
      const id = getGuestId()
      setGuestId(id)
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Guest ID 초기화에 실패했습니다'
      setError(message)
    }
  }, [])

  // Validate session code
  const validateCode = useCallback(async (code: string) => {
    try {
      setLoading(true)
      setError(null)

      const response = await fetch(`/api/sessions/validate?code=${encodeURIComponent(code)}`)
      const data = await response.json()

      if (!response.ok) {
        // Use Korean error message from API
        const errorMessage = data.message || '코드 검증에 실패했습니다'
        throw new Error(errorMessage)
      }

      return data.session as SessionPublicInfo
    } catch (err) {
      const message = err instanceof Error ? err.message : '코드 검증에 실패했습니다'
      setError(message)
      return null
    } finally {
      setLoading(false)
    }
  }, [])

  // Join session
  const joinSession = useCallback(async (sessionId: string, nickname: string) => {
    if (!guestId) {
      setError('Guest ID가 초기화되지 않았습니다')
      return false
    }

    try {
      setLoading(true)
      setError(null)

      const response = await fetch(`/api/sessions/${sessionId}/join`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Guest-ID': guestId
        },
        body: JSON.stringify({ nickname })
      })

      const data = await response.json()

      if (!response.ok) {
        // Handle "already in session" error
        if (response.status === 409 && data.error === 'ALREADY_IN_SESSION') {
          // Get the existing session ID from error response
          const existingSessionId = data.session?.id

          if (!existingSessionId) {
            throw new Error('이미 다른 세션에 참여 중이지만, 해당 세션 정보를 찾을 수 없습니다.')
          }

          // Leave the existing session
          const leaveResponse = await fetch(`/api/sessions/${existingSessionId}/leave`, {
            method: 'POST',
            headers: {
              'X-Guest-ID': guestId
            }
          })

          if (!leaveResponse.ok) {
            throw new Error('기존 세션에서 나가는 데 실패했습니다.')
          }

          // Retry joining the new session
          const retryResponse = await fetch(`/api/sessions/${sessionId}/join`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'X-Guest-ID': guestId
            },
            body: JSON.stringify({ nickname })
          })

          const retryData = await retryResponse.json()

          if (!retryResponse.ok) {
            throw new Error(retryData.message || '새 세션에 참여하는 데 실패했습니다.')
          }

          setCurrentSession(retryData.session)
          setCurrentParticipant(retryData.participant)
          return true
        }
        
        // Use Korean error message from API
        const errorMessage = data.message || '세션 참여에 실패했습니다'
        throw new Error(errorMessage)
      }

      setCurrentSession(data.session)
      setCurrentParticipant(data.participant)
      return true
    } catch (err) {
      const message = err instanceof Error ? err.message : '세션 참여에 실패했습니다'
      setError(message)
      return false
    } finally {
      setLoading(false)
    }
  }, [guestId])

  // Leave session
  const leaveSession = useCallback(async (sessionId: string) => {
    if (!guestId) {
      setError('Guest ID가 초기화되지 않았습니다')
      return false
    }

    try {
      setLoading(true)
      setError(null)

      const response = await fetch(`/api/sessions/${sessionId}/leave`, {
        method: 'POST',
        headers: {
          'X-Guest-ID': guestId
        }
      })

      if (!response.ok) {
        const data = await response.json()
        // Use Korean error message from API
        const errorMessage = data.message || '세션 퇴장에 실패했습니다'
        throw new Error(errorMessage)
      }

      setCurrentSession(null)
      setCurrentParticipant(null)
      return true
    } catch (err) {
      const message = err instanceof Error ? err.message : '세션 퇴장에 실패했습니다'
      setError(message)
      return false
    } finally {
      setLoading(false)
    }
  }, [guestId])

  return {
    guestId,
    currentSession,
    currentParticipant,
    loading,
    error,
    validateCode,
    joinSession,
    leaveSession
  }
}
