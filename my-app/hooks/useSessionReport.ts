/**
 * useSessionReport Hook
 * Feature: Session Report
 */

'use client'

import { useQuery } from '@tanstack/react-query'
import type { SessionReport } from '@/types/report'

/**
 * Fetch session report
 */
async function fetchSessionReport(sessionId: string): Promise<SessionReport> {
  const response = await fetch(`/api/sessions/${sessionId}/report`)

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}))
    console.error('[useSessionReport] Failed to fetch report:', {
      status: response.status,
      error: errorData
    })
    throw new Error(errorData.message || 'Failed to fetch session report')
  }
  
  const data = await response.json()
  return data
}

interface UseSessionReportOptions {
  enabled?: boolean
}

/**
 * Hook to get session report
 */
export function useSessionReport(
  sessionId: string,
  options: UseSessionReportOptions = {}
) {
  const { enabled = true } = options
  
  return useQuery<SessionReport>({
    queryKey: ['sessionReport', sessionId],
    queryFn: () => fetchSessionReport(sessionId),
    enabled: enabled && !!sessionId,
    staleTime: 0, // Always fetch fresh data
    retry: 1,
  })
}

/**
 * Format duration in seconds to human-readable string
 */
export function formatDuration(seconds: number): string {
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  const secs = seconds % 60
  
  if (hours > 0) {
    return `${hours}시간 ${minutes}분`
  }
  if (minutes > 0) {
    return `${minutes}분 ${secs}초`
  }
  return `${secs}초`
}
