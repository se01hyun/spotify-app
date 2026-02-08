/**
 * useSessionSettings Hook
 * React Query hook for session settings management
 * Feature: 003-song-search-queue (T401)
 */

'use client'

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'

export interface SessionSettings {
  explicit_filter_enabled: boolean
  max_queue_length: number
  max_songs_per_guest: number
  max_track_duration_minutes: number
}

interface SettingsResponse {
  settings: SessionSettings
}

/**
 * Fetches session settings
 */
async function fetchSettings(sessionId: string): Promise<SettingsResponse> {
  const response = await fetch(`/api/sessions/${sessionId}/settings`)

  if (!response.ok) {
    const error = await response.json()
    throw new Error(error.message || '설정 조회에 실패했습니다')
  }

  return response.json()
}

/**
 * Updates session settings
 */
async function updateSettings(
  sessionId: string,
  settings: Partial<SessionSettings>
): Promise<SettingsResponse> {
  const response = await fetch(`/api/sessions/${sessionId}/settings`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(settings)
  })

  if (!response.ok) {
    const error = await response.json()
    throw new Error(error.message || '설정 변경에 실패했습니다')
  }

  return response.json()
}

interface UseSessionSettingsOptions {
  enabled?: boolean
}

/**
 * Hook for fetching session settings
 *
 * @param sessionId - Session ID
 * @param options - Query options
 * @returns Query result with settings data
 */
export function useSessionSettings(
  sessionId: string,
  options: UseSessionSettingsOptions = {}
) {
  const { enabled = true } = options

  return useQuery({
    queryKey: ['session-settings', sessionId],
    queryFn: () => fetchSettings(sessionId),
    enabled: enabled && !!sessionId,
    staleTime: 60 * 1000, // 1 minute
  })
}

interface UseUpdateSettingsOptions {
  onSuccess?: () => void
  onError?: (error: Error) => void
}

/**
 * Hook for updating session settings (host only)
 *
 * @param sessionId - Session ID
 * @param options - Mutation options
 * @returns Mutation functions and state
 */
export function useUpdateSettings(
  sessionId: string,
  options: UseUpdateSettingsOptions = {}
) {
  const queryClient = useQueryClient()

  const mutation = useMutation({
    mutationFn: (settings: Partial<SessionSettings>) =>
      updateSettings(sessionId, settings),
    onMutate: async (newSettings) => {
      await queryClient.cancelQueries({ queryKey: ['session-settings', sessionId] })

      const previousSettings = queryClient.getQueryData<SettingsResponse>(
        ['session-settings', sessionId]
      )

      // Optimistically update
      if (previousSettings) {
        queryClient.setQueryData<SettingsResponse>(
          ['session-settings', sessionId],
          {
            settings: {
              ...previousSettings.settings,
              ...newSettings
            }
          }
        )
      }

      return { previousSettings }
    },
    onError: (error, _settings, context) => {
      if (context?.previousSettings) {
        queryClient.setQueryData(
          ['session-settings', sessionId],
          context.previousSettings
        )
      }
      toast.error(error.message)
      options.onError?.(error)
    },
    onSuccess: () => {
      toast.success('설정이 저장되었습니다')
      options.onSuccess?.()
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['session-settings', sessionId] })
    }
  })

  return {
    updateSettings: mutation.mutate,
    updateSettingsAsync: mutation.mutateAsync,
    isUpdating: mutation.isPending,
    error: mutation.error
  }
}

export default useSessionSettings
