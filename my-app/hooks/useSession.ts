/**
 * useSession Hook
 * Feature: 002-session-guest
 * 
 * Hook for managing session state (host perspective)
 */

'use client'

import { useState, useEffect, useCallback } from 'react'
import type { SessionWithParticipants } from '@/lib/session/types'

interface UseSessionOptions {
  sessionId?: string
  autoRefresh?: boolean
  refreshInterval?: number
}

interface UseSessionReturn {
  session: SessionWithParticipants | null
  loading: boolean
  error: string | null
  refresh: () => Promise<void>
  createSession: (nickname?: string) => Promise<SessionWithParticipants | null>
  endSession: () => Promise<boolean>
}

export function useSession(options: UseSessionOptions = {}): UseSessionReturn {
  const { sessionId, autoRefresh = false, refreshInterval = 5000 } = options

  const [session, setSession] = useState<SessionWithParticipants | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Fetch session details
  const fetchSession = useCallback(async () => {
    if (!sessionId) return

    try {
      setLoading(true)
      setError(null)

      const response = await fetch(`/api/sessions/${sessionId}`)
      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Failed to fetch session')
      }

      setSession(data)
    } catch (err) {
      const message = err instanceof Error ? err.message : '세션 조회에 실패했습니다'
      setError(message)
    } finally {
      setLoading(false)
    }
  }, [sessionId])

  // Create session
  const createSession = useCallback(async (nickname?: string) => {
    try {
      setLoading(true)
      setError(null)

      const response = await fetch('/api/sessions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nickname })
      })

      const data = await response.json()

      if (!response.ok) {
        if (response.status === 409 && data.session) {
          // Already has active session
          setSession(data.session)
          return data.session
        }
        throw new Error(data.message || 'Failed to create session')
      }

      setSession(data)
      return data
    } catch (err) {
      const message = err instanceof Error ? err.message : '세션 생성에 실패했습니다'
      setError(message)
      return null
    } finally {
      setLoading(false)
    }
  }, [])

  // End session
  const endSession = useCallback(async () => {
    if (!sessionId) return false

    try {
      setLoading(true)
      setError(null)

      const response = await fetch(`/api/sessions/${sessionId}`, {
        method: 'DELETE'
      })

      if (!response.ok) {
        const data = await response.json()
        throw new Error(data.message || 'Failed to end session')
      }

      setSession(null)
      return true
    } catch (err) {
      const message = err instanceof Error ? err.message : '세션 종료에 실패했습니다'
      setError(message)
      return false
    } finally {
      setLoading(false)
    }
  }, [sessionId])

  // Initial fetch
  useEffect(() => {
    if (sessionId) {
      fetchSession()
    }
  }, [sessionId, fetchSession])

  // Auto refresh
  useEffect(() => {
    if (!autoRefresh || !sessionId) return

    const interval = setInterval(() => {
      fetchSession()
    }, refreshInterval)

    return () => clearInterval(interval)
  }, [autoRefresh, sessionId, refreshInterval, fetchSession])

  return {
    session,
    loading,
    error,
    refresh: fetchSession,
    createSession,
    endSession
  }
}
