/**
 * useQueue Hook
 * React Query hook for queue state management with Realtime
 * Feature: 003-song-search-queue (T202)
 * Feature: 004-realtime (Realtime subscription)
 */

'use client'

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useEffect, useState, useRef } from 'react'
import { supabase } from '@/lib/supabase/client'
import type { RealtimeChannel } from '@supabase/supabase-js'
import type { SpotifyTrack } from '@/types/spotify'
import toast from 'react-hot-toast'

// Queue item type
export interface QueueItem {
  id: string
  track: {
    uri: string
    name: string
    artist: string
    album: string
    albumCover: string | null
    durationMs: number
    explicit: boolean
    previewUrl: string | null
  }
  queuePosition: number
  requestedAt: string
  requester: {
    guestId: string | null
    participantId: string | null
    nickname: string
  }
}

// Queue response type
interface QueueResponse {
  queue: QueueItem[]
  count: number
  maxLength: number
}

// Add song response type
interface AddSongResponse {
  song_request: {
    id: string
    queue_position: number
  }
  queue_position: number
  added_to_spotify: boolean
  spotify_error: string | null
}

/**
 * Fetches queue from /api/queue
 */
async function fetchQueue(sessionId: string): Promise<QueueResponse> {
  const response = await fetch(`/api/queue?session_id=${sessionId}`)

  if (!response.ok) {
    const error = await response.json()
    throw new Error(error.message || '대기열 조회에 실패했습니다')
  }

  return response.json()
}

/**
 * Adds a song to the queue
 */
async function addSongToQueue(
  sessionId: string,
  track: SpotifyTrack,
  guestId: string
): Promise<AddSongResponse> {
  // Validate guestId
  if (!guestId || guestId.trim() === '') {
    throw new Error('게스트 ID가 초기화되지 않았습니다')
  }

  const response = await fetch('/api/queue', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Guest-ID': guestId
    },
    body: JSON.stringify({
      session_id: sessionId,
      track
    })
  })

  if (!response.ok) {
    const error = await response.json()
    throw new Error(error.message || '곡 추가에 실패했습니다')
  }

  return response.json()
}

/**
 * Deletes a song from the queue
 */
async function deleteSongFromQueue(
  songId: string,
  guestId: string
): Promise<{ success: boolean }> {
  const response = await fetch(`/api/queue/${songId}`, {
    method: 'DELETE',
    headers: {
      'X-Guest-ID': guestId
    }
  })

  if (!response.ok) {
    const error = await response.json()
    throw new Error(error.message || '곡 삭제에 실패했습니다')
  }

  return response.json()
}

interface UseQueueOptions {
  enabled?: boolean
}

/**
 * Hook for fetching and managing queue state with Realtime
 * Uses Supabase Realtime with polling fallback
 *
 * @param sessionId - Session ID
 * @param options - Query options
 * @returns Query result with queue data and connection status
 *
 * @example
 * const { data, isLoading, error, connectionStatus } = useQueue(sessionId)
 * // data.queue - array of queue items
 * // data.count - current queue length
 * // data.maxLength - maximum queue length
 * // connectionStatus - 'realtime' | 'polling' | 'connecting'
 */
export function useQueue(sessionId: string, options: UseQueueOptions = {}) {
  const { enabled = true } = options
  const queryClient = useQueryClient()
  const [connectionStatus, setConnectionStatus] = useState<'realtime' | 'polling' | 'connecting'>('connecting')
  const pollingIntervalRef = useRef<NodeJS.Timeout | null>(null)
  const channelRef = useRef<RealtimeChannel | null>(null)

  const query = useQuery({
    queryKey: ['queue', sessionId],
    queryFn: () => fetchQueue(sessionId),
    enabled: enabled && !!sessionId,
    staleTime: 1000,
    // No refetchInterval - we'll manage it manually
  })

  // Setup Realtime subscription with polling fallback
  useEffect(() => {
    if (!sessionId || !enabled) return

    let isRealtimeConnected = false
    let initialPollTimeout: NodeJS.Timeout | null = null

    const startPolling = () => {
      if (pollingIntervalRef.current) return // Already polling

      setConnectionStatus('polling')
      pollingIntervalRef.current = setInterval(() => {
        queryClient.invalidateQueries({ queryKey: ['queue', sessionId] })
      }, 3000)
    }

    const stopPolling = () => {
      if (pollingIntervalRef.current) {
        clearInterval(pollingIntervalRef.current)
        pollingIntervalRef.current = null
      }
    }

    // Setup Realtime
    channelRef.current = supabase
      .channel(`session-${sessionId}-queue`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'song_requests',
          filter: `session_id=eq.${sessionId}`
        },
        () => {
          queryClient.invalidateQueries({ queryKey: ['queue', sessionId] })
        }
      )
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          isRealtimeConnected = true
          setConnectionStatus('realtime')
          stopPolling() // Stop polling when Realtime works
          if (initialPollTimeout) {
            clearTimeout(initialPollTimeout)
            initialPollTimeout = null
          }
        } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          if (!isRealtimeConnected) {
            startPolling()
          }
        } else if (status === 'CLOSED') {
          isRealtimeConnected = false
          startPolling()
        }
      })

    // Start polling initially as safety net (will stop if Realtime connects)
    initialPollTimeout = setTimeout(() => {
      if (!isRealtimeConnected) {
        startPolling()
      }
    }, 5000)

    return () => {
      if (initialPollTimeout) {
        clearTimeout(initialPollTimeout)
      }
      stopPolling()
      if (channelRef.current) {
        supabase.removeChannel(channelRef.current)
        channelRef.current = null
      }
    }
  }, [sessionId, enabled, queryClient])

  return {
    ...query,
    connectionStatus
  }
}

interface UseAddSongOptions {
  onSuccess?: () => void
  onError?: (error: Error) => void
}

/**
 * Hook for adding songs to the queue
 *
 * @param sessionId - Session ID
 * @param guestId - Guest ID
 * @param options - Mutation options
 * @returns Mutation functions and state
 *
 * @example
 * const { addSong, isAdding } = useAddSong(sessionId, guestId)
 * addSong(track)
 */
export function useAddSong(
  sessionId: string,
  guestId: string,
  options: UseAddSongOptions = {}
) {
  const queryClient = useQueryClient()

  const mutation = useMutation({
    mutationFn: (track: SpotifyTrack) => addSongToQueue(sessionId, track, guestId),
    onMutate: async (track) => {
      // Cancel outgoing refetches
      await queryClient.cancelQueries({ queryKey: ['queue', sessionId] })

      // Snapshot previous value
      const previousQueue = queryClient.getQueryData<QueueResponse>(['queue', sessionId])

      // Optimistically update
      if (previousQueue) {
        const optimisticItem: QueueItem = {
          id: `temp-${Date.now()}`,
          track: {
            uri: track.uri,
            name: track.name,
            artist: track.artists.map(a => a.name).join(', '),
            album: track.album.name,
            albumCover: track.album.images[0]?.url || null,
            durationMs: track.duration_ms,
            explicit: track.explicit,
            previewUrl: track.preview_url
          },
          queuePosition: previousQueue.count + 1,
          requestedAt: new Date().toISOString(),
          requester: {
            guestId,
            participantId: null, // Will be set by server
            nickname: '나'
          }
        }

        queryClient.setQueryData<QueueResponse>(['queue', sessionId], {
          ...previousQueue,
          queue: [...previousQueue.queue, optimisticItem],
          count: previousQueue.count + 1
        })
      }

      return { previousQueue }
    },
    onError: (error, _track, context) => {
      // Rollback on error
      if (context?.previousQueue) {
        queryClient.setQueryData(['queue', sessionId], context.previousQueue)
      }
      toast.error(error.message, {
        id: `song-add-error-${sessionId}`
      })
      options.onError?.(error)
    },
    onSuccess: (data) => {
      // Remove all existing toasts and show new one with delay
      toast.remove()
      
      setTimeout(() => {
        // Show warning if not added to Spotify
        if (!data.added_to_spotify && data.spotify_error) {
          const errorMessage = data.spotify_error === '활성 디바이스가 없습니다' 
            ? '호스트의 활성 디바이스가 없습니다. 호스트가 Spotify를 재생 중인지 확인해주세요.'
            : `Spotify 재생 대기열 추가 실패: ${data.spotify_error}`
          
          toast(errorMessage, {
            icon: '⚠️',
            duration: 5000
          })
        } else {
          toast.success('곡이 추가되었습니다!')
        }
      }, 100)
      
      options.onSuccess?.()
    },
    onSettled: () => {
      // Refetch to get actual data
      queryClient.invalidateQueries({ queryKey: ['queue', sessionId] })
    }
  })

  return {
    addSong: mutation.mutate,
    addSongAsync: mutation.mutateAsync,
    isAdding: mutation.isPending,
    error: mutation.error
  }
}

interface UseDeleteSongOptions {
  onSuccess?: () => void
  onError?: (error: Error) => void
}

/**
 * Hook for deleting songs from the queue
 *
 * @param sessionId - Session ID
 * @param guestId - Guest ID
 * @param options - Mutation options
 * @returns Mutation functions and state
 */
export function useDeleteSong(
  sessionId: string,
  guestId: string,
  options: UseDeleteSongOptions = {}
) {
  const queryClient = useQueryClient()

  const mutation = useMutation({
    mutationFn: (songId: string) => deleteSongFromQueue(songId, guestId),
    onMutate: async (songId) => {
      await queryClient.cancelQueries({ queryKey: ['queue', sessionId] })

      const previousQueue = queryClient.getQueryData<QueueResponse>(['queue', sessionId])

      // Optimistically remove
      if (previousQueue) {
        queryClient.setQueryData<QueueResponse>(['queue', sessionId], {
          ...previousQueue,
          queue: previousQueue.queue.filter(item => item.id !== songId),
          count: previousQueue.count - 1
        })
      }

      return { previousQueue }
    },
    onError: (error, _songId, context) => {
      if (context?.previousQueue) {
        queryClient.setQueryData(['queue', sessionId], context.previousQueue)
      }
      toast.error(error.message)
      options.onError?.(error)
    },
    onSuccess: () => {
      toast.success('곡이 삭제되었습니다')
      options.onSuccess?.()
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['queue', sessionId] })
    }
  })

  return {
    deleteSong: mutation.mutate,
    deleteSongAsync: mutation.mutateAsync,
    isDeleting: mutation.isPending,
    deletingId: mutation.variables,
    error: mutation.error
  }
}


export default useQueue
