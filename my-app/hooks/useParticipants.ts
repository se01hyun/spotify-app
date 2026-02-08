/**
 * useParticipants Hook
 * Feature: 002-session-guest
 * 
 * Hook for managing real-time participant list via Supabase Realtime
 */

'use client'

import { useState, useEffect, useCallback } from 'react'
import { supabase } from '@/lib/supabase/client'
import type { Participant } from '@/lib/session/types'
import type { RealtimeChannel } from '@supabase/supabase-js'

interface UseParticipantsOptions {
  sessionId: string
  enabled?: boolean
}

interface UseParticipantsReturn {
  participants: Participant[]
  count: number
  loading: boolean
  error: string | null
  connectionStatus: 'connected' | 'connecting' | 'disconnected' | 'error'
  refresh: () => Promise<void>
}

export function useParticipants(options: UseParticipantsOptions): UseParticipantsReturn {
  const { sessionId, enabled = true } = options

  const [participants, setParticipants] = useState<Participant[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [connectionStatus, setConnectionStatus] = useState<'connected' | 'connecting' | 'disconnected' | 'error'>('connecting')

  // Fetch participants
  const fetchParticipants = useCallback(async () => {
    if (!sessionId || !enabled) return

    try {
      setError(null)

      const response = await fetch(`/api/sessions/${sessionId}/participants`)
      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Failed to fetch participants')
      }

      setParticipants(data.participants || [])
    } catch (err) {
      const message = err instanceof Error ? err.message : '참여자 조회에 실패했습니다'
      setError(message)
    } finally {
      setLoading(false)
    }
  }, [sessionId, enabled])

  // Setup realtime subscription with polling (always active)
  useEffect(() => {
    if (!sessionId || !enabled) return

    // Initial fetch
    fetchParticipants()

    let channel: RealtimeChannel | null = null

    // Always poll every 3 seconds as a safety net
    const pollingInterval = setInterval(() => {
      fetchParticipants()
    }, 3000)

    // Also try Realtime for instant updates
    try {
      channel = supabase
        .channel(`session-${sessionId}-participants`)
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'participants',
            filter: `session_id=eq.${sessionId}`
          },
          () => {
            fetchParticipants()
          }
        )
        .subscribe((status) => {
          if (status === 'SUBSCRIBED') {
            setConnectionStatus('connected')
            setError(null)
          } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
            setConnectionStatus('connected') // Still connected via polling
          }
        })
    } catch {
      // Realtime failed, but polling is still active
      setConnectionStatus('connected')
    }

    // Cleanup
    return () => {
      if (channel) {
        supabase.removeChannel(channel)
      }
      clearInterval(pollingInterval)
    }
  }, [sessionId, enabled, fetchParticipants])

  return {
    participants,
    count: participants.length,
    loading,
    error,
    connectionStatus,
    refresh: fetchParticipants
  }
}
