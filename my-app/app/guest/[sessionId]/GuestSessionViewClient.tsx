/**
 * Guest Session View Client Component
 * Feature: 002-session-guest, 003-song-search-queue
 *
 * Mobile-first layout with search and queue integration
 */

'use client'

import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { LeaveSessionButton } from '@/components/guest/LeaveSessionButton'
import { Card, CardContent } from '@/components/ui/Card'
import { SongSearch } from '@/components/search'
import { QueueList } from '@/components/queue/QueueList'
import { GuestSettingsDisplay } from '@/components/session/SessionSettings.client'
import { NowPlaying } from '@/components/playback'
import { getGuestId } from '@/lib/utils/guest-id'
import { useAddSong } from '@/hooks/useQueue'
import { supabase } from '@/lib/supabase/client'
import toast from 'react-hot-toast'
import type { SessionPublicInfo } from '@/lib/session/types'
import type { SpotifyTrack } from '@/types/spotify'
import type { RealtimeChannel } from '@supabase/supabase-js'

interface GuestSessionViewClientProps {
  sessionId: string
  initialSession: SessionPublicInfo
}

export function GuestSessionViewClient({ sessionId, initialSession }: GuestSessionViewClientProps) {
  const router = useRouter()
  const sessionChannelRef = useRef<RealtimeChannel | null>(null)
  const participantChannelRef = useRef<RealtimeChannel | null>(null)
  
  // Initialize guest ID immediately (client-side only)
  const [guestId] = useState<string>(() => {
    // Only run on client
    if (typeof window === 'undefined') {
      return ''
    }
    try {
      return getGuestId()
    } catch {
      toast.error('게스트 ID 초기화에 실패했습니다')
      return ''
    }
  })
  const [activeTab, setActiveTab] = useState<'search' | 'queue'>('search')
  const pollingIntervalRef = useRef<NodeJS.Timeout | null>(null)
  const participantPollingIntervalRef = useRef<NodeJS.Timeout | null>(null)

  // Check if session has ended (used by polling fallback)
  const checkSessionStatus = async () => {
    try {
      const response = await fetch(`/api/sessions/${sessionId}`)
      
      if (response.status === 410) {
        // Session ended (410 Gone)
        handleSessionEnded()
        return true
      }
      
      if (!response.ok) {
        try {
          const error = await response.json()
          if (error.code === 'SESSION_ENDED') {
            handleSessionEnded()
            return true
          }
        } catch {
          // Failed to parse error, continue
        }
        return false
      }
      
      const data = await response.json()
      if (data.status === 'ended' || data.ended_at) {
        handleSessionEnded()
        return true
      }
      
      return false
    } catch (error) {
      console.error('[GuestSessionViewClient] Failed to check session status:', error)
      return false
    }
  }

  // Handle session termination
  const handleSessionEnded = () => {
    // Stop polling
    if (pollingIntervalRef.current) {
      clearInterval(pollingIntervalRef.current)
      pollingIntervalRef.current = null
    }
    if (participantPollingIntervalRef.current) {
      clearInterval(participantPollingIntervalRef.current)
      participantPollingIntervalRef.current = null
    }
    
    // Show notification
    toast.error('호스트가 세션을 종료했습니다', {
      duration: 3000,
      icon: '👋'
    })
    
    // Redirect to guest join page after a short delay
    setTimeout(() => {
      router.push('/guest')
    }, 1500)
  }

  // Check if participant was removed or left
  const checkParticipantStatus = async () => {
    if (!guestId) return false

    try {
      const response = await fetch(`/api/sessions/${sessionId}/participants/me`, {
        headers: {
          'X-Guest-ID': guestId
        }
      })

      if (response.status === 404) {
        // Participant not found or left
        handleParticipantRemoved()
        return true
      }

      if (!response.ok) {
        return false
      }

      const data = await response.json()
      const participant = data.participant

      // Check if participant was removed or left
      if (participant?.left_at || participant?.removed_by_host) {
        handleParticipantRemoved(participant.removed_by_host)
        return true
      }

      return false
    } catch (error) {
      console.error('[GuestSessionViewClient] Failed to check participant status:', error)
      return false
    }
  }

  // Handle participant removal or leaving
  const handleParticipantRemoved = (removedByHost: boolean = false) => {
    // Stop polling
    if (pollingIntervalRef.current) {
      clearInterval(pollingIntervalRef.current)
      pollingIntervalRef.current = null
    }
    if (participantPollingIntervalRef.current) {
      clearInterval(participantPollingIntervalRef.current)
      participantPollingIntervalRef.current = null
    }

    // Show notification
    if (removedByHost) {
      toast.error('호스트에 의해 세션에서 내보내졌습니다', {
        duration: 3000,
        icon: '🚪'
      })
    } else {
      toast.error('세션에서 나갔습니다', {
        duration: 3000,
        icon: '👋'
      })
    }

    // Redirect to guest join page after a short delay
    setTimeout(() => {
      router.push('/guest')
    }, 1500)
  }

  // Listen for session termination in real-time with polling fallback
  useEffect(() => {
    if (!sessionId) return

    let isRealtimeConnected = false
    let initialPollTimeout: NodeJS.Timeout | null = null

    const startPolling = () => {
      if (pollingIntervalRef.current) return // Already polling
      
      console.log('[GuestSessionViewClient] Starting session status polling')
      pollingIntervalRef.current = setInterval(async () => {
        const ended = await checkSessionStatus()
        if (ended) {
          // Session ended, polling will be stopped in handleSessionEnded
        }
      }, 3000) // Poll every 3 seconds
    }

    const stopPolling = () => {
      if (pollingIntervalRef.current) {
        clearInterval(pollingIntervalRef.current)
        pollingIntervalRef.current = null
        console.log('[GuestSessionViewClient] Stopped session status polling')
      }
    }

    // Subscribe to session changes via Realtime
    console.log('[GuestSessionViewClient] Setting up Realtime subscription for session:', sessionId)
    sessionChannelRef.current = supabase
      .channel(`session-${sessionId}-status`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'sessions',
          filter: `id=eq.${sessionId}`
        },
        (payload) => {
          console.log('[GuestSessionViewClient] Realtime event received:', payload)
          const updatedSession = payload.new as { status: string; ended_at: string | null }
          
          // Check if session was ended
          if (updatedSession.status === 'ended' || updatedSession.ended_at) {
            console.log('[GuestSessionViewClient] Session ended detected via Realtime')
            handleSessionEnded()
          }
        }
      )
      .subscribe((status) => {
        console.log('[GuestSessionViewClient] Realtime subscription status:', status)
        
        if (status === 'SUBSCRIBED') {
          isRealtimeConnected = true
          console.log('[GuestSessionViewClient] Realtime connected successfully')
          stopPolling() // Stop polling when Realtime works
          if (initialPollTimeout) {
            clearTimeout(initialPollTimeout)
            initialPollTimeout = null
          }
        } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          console.warn('[GuestSessionViewClient] Session status channel error:', status)
          if (!isRealtimeConnected) {
            startPolling()
          }
        } else if (status === 'CLOSED') {
          isRealtimeConnected = false
          console.log('[GuestSessionViewClient] Realtime channel closed')
          startPolling()
        }
      })

    // Start polling initially as safety net (will stop if Realtime connects)
    initialPollTimeout = setTimeout(() => {
      if (!isRealtimeConnected) {
        console.log('[GuestSessionViewClient] Realtime not connected, starting polling fallback')
        startPolling()
      }
    }, 5000)

    // Also check immediately on mount
    checkSessionStatus()

    return () => {
      if (initialPollTimeout) {
        clearTimeout(initialPollTimeout)
      }
      stopPolling()
      if (sessionChannelRef.current) {
        supabase.removeChannel(sessionChannelRef.current)
        sessionChannelRef.current = null
        console.log('[GuestSessionViewClient] Cleaned up Realtime subscription')
      }
    }
  }, [sessionId, router])

  // Listen for participant status changes (removed by host or left)
  useEffect(() => {
    if (!sessionId || !guestId) return

    let isRealtimeConnected = false
    let initialPollTimeout: NodeJS.Timeout | null = null

    const startParticipantPolling = () => {
      if (participantPollingIntervalRef.current) return // Already polling
      
      console.log('[GuestSessionViewClient] Starting participant status polling')
      participantPollingIntervalRef.current = setInterval(async () => {
        const removed = await checkParticipantStatus()
        if (removed) {
          // Participant removed, polling will be stopped in handleParticipantRemoved
        }
      }, 3000) // Poll every 3 seconds
    }

    const stopParticipantPolling = () => {
      if (participantPollingIntervalRef.current) {
        clearInterval(participantPollingIntervalRef.current)
        participantPollingIntervalRef.current = null
        console.log('[GuestSessionViewClient] Stopped participant status polling')
      }
    }

    // Subscribe to participant changes via Realtime
    // Filter by session_id, then check guest_id on client side to avoid false positives
    console.log('[GuestSessionViewClient] Setting up Realtime subscription for participant:', guestId)
    participantChannelRef.current = supabase
      .channel(`participant-${sessionId}-${guestId}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'participants',
          filter: `session_id=eq.${sessionId}`
        },
        (payload) => {
          console.log('[GuestSessionViewClient] Participant Realtime event received:', payload)
          const updatedParticipant = payload.new as { guest_id: string; left_at: string | null; removed_by_host: boolean; id: string }
          const oldParticipant = payload.old as { left_at: string | null; removed_by_host: boolean; guest_id: string } | null
          
          // Only process events for this specific guest
          if (updatedParticipant.guest_id !== guestId) {
            return
          }
          
          // Only handle if participant was just removed/left (not if it was already left)
          // This prevents false positives when old participant records are updated or when rejoining
          const wasActive = !oldParticipant?.left_at && !oldParticipant?.removed_by_host
          const isNowInactive = updatedParticipant.left_at || updatedParticipant.removed_by_host
          
          if (wasActive && isNowInactive) {
            console.log('[GuestSessionViewClient] Active participant removed/left detected via Realtime')
            handleParticipantRemoved(updatedParticipant.removed_by_host)
          }
        }
      )
      .subscribe((status) => {
        console.log('[GuestSessionViewClient] Participant Realtime subscription status:', status)
        
        if (status === 'SUBSCRIBED') {
          isRealtimeConnected = true
          console.log('[GuestSessionViewClient] Participant Realtime connected successfully')
          stopParticipantPolling() // Stop polling when Realtime works
          if (initialPollTimeout) {
            clearTimeout(initialPollTimeout)
            initialPollTimeout = null
          }
        } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          console.warn('[GuestSessionViewClient] Participant status channel error:', status)
          if (!isRealtimeConnected) {
            startParticipantPolling()
          }
        } else if (status === 'CLOSED') {
          isRealtimeConnected = false
          console.log('[GuestSessionViewClient] Participant Realtime channel closed')
          startParticipantPolling()
        }
      })

    // Start polling initially as safety net (will stop if Realtime connects)
    initialPollTimeout = setTimeout(() => {
      if (!isRealtimeConnected) {
        console.log('[GuestSessionViewClient] Participant Realtime not connected, starting polling fallback')
        startParticipantPolling()
      }
    }, 5000)

    // Also check immediately on mount
    checkParticipantStatus()

    return () => {
      if (initialPollTimeout) {
        clearTimeout(initialPollTimeout)
      }
      stopParticipantPolling()
      if (participantChannelRef.current) {
        supabase.removeChannel(participantChannelRef.current)
        participantChannelRef.current = null
        console.log('[GuestSessionViewClient] Cleaned up participant Realtime subscription')
      }
    }
  }, [sessionId, guestId, router])

  // Auto-leave session when browser/tab closes
  useEffect(() => {
    if (!guestId) return

    const handleBeforeUnload = () => {
      // Use sendBeacon for reliable delivery on page unload
      // Include guestId in body since headers can't be set with sendBeacon
      navigator.sendBeacon(
        `/api/sessions/${sessionId}/leave`,
        new Blob([JSON.stringify({ guestId })], { type: 'application/json' })
      )
    }

    window.addEventListener('beforeunload', handleBeforeUnload)

    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload)
    }
  }, [sessionId, guestId])

  const { addSong } = useAddSong(sessionId, guestId, {
    onSuccess: () => {
      // Switch to queue tab after adding
      setActiveTab('queue')
    }
  })

  // Handle song addition
  const handleAddSong = async (track: SpotifyTrack) => {
    if (!guestId) {
      toast.error('게스트 ID가 초기화되지 않았습니다')
      return
    }

    addSong(track)
  }

  return (
    <div className="min-h-screen bg-spotify-black flex flex-col">
      {/* Header - Session Info */}
      <header className="sticky top-0 z-50 bg-spotify-black/95 backdrop-blur-sm border-b border-white/10">
        <div className="max-w-lg mx-auto px-4 py-3">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-lg font-bold text-spotify-white">
                {initialSession.host_nickname}님의 세션
              </h1>
              <GuestSettingsDisplay sessionId={sessionId} className="mt-0.5" />
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs text-spotify-green font-mono bg-spotify-green/10 px-2 py-1 rounded">
                {initialSession.code}
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* Now Playing (No Lyrics for Mobile) */}
      <div className="bg-spotify-black px-4 pt-4">
        <div className="max-w-lg mx-auto">
          <NowPlaying sessionId={sessionId} showLyrics={false} />
        </div>
      </div>

      {/* Tab Navigation */}
      <nav className="sticky top-[60px] z-40 bg-spotify-black border-b border-white/10">
        <div className="max-w-lg mx-auto px-4">
          <div className="flex gap-1">
            <button
              onClick={() => setActiveTab('search')}
              className={`
                flex-1 py-3 text-sm font-medium transition-colors
                ${activeTab === 'search'
                  ? 'text-spotify-white border-b-2 border-spotify-green'
                  : 'text-spotify-gray hover:text-spotify-white'
                }
              `}
            >
              🔍 곡 검색
            </button>
            <button
              onClick={() => setActiveTab('queue')}
              className={`
                flex-1 py-3 text-sm font-medium transition-colors
                ${activeTab === 'queue'
                  ? 'text-spotify-white border-b-2 border-spotify-green'
                  : 'text-spotify-gray hover:text-spotify-white'
                }
              `}
            >
              🎵 대기열
            </button>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="flex-1 overflow-auto">
        <div className="max-w-lg mx-auto px-4 py-4">
          {activeTab === 'search' ? (
            <SongSearch
              sessionId={sessionId}
              onAddSong={handleAddSong}
            />
          ) : (
            <div className="space-y-4">
              <QueueList
                sessionId={sessionId}
                guestId={guestId}
                isHost={false}
              />
            </div>
          )}
        </div>
      </main>

      {/* Footer - Leave Button */}
      <footer className="sticky bottom-0 bg-spotify-black/95 backdrop-blur-sm border-t border-white/10">
        <div className="max-w-lg mx-auto px-4 py-3">
          <LeaveSessionButton sessionId={sessionId} />
        </div>
      </footer>
    </div>
  )
}
