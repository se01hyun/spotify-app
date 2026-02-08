/**
 * Supabase Realtime Helper
 * Feature: 002-session-guest
 * 
 * Manages Realtime subscriptions for session participants
 */

import { supabase } from './client'
import type { RealtimeChannel } from '@supabase/supabase-js'

export type RealtimeEvent = 'INSERT' | 'UPDATE' | 'DELETE'

export interface ParticipantChange {
  eventType: RealtimeEvent
  old: Record<string, any> | null
  new: Record<string, any> | null
}

/**
 * Subscribe to participant changes in a session
 */
export function subscribeToParticipants(
  sessionId: string,
  callback: (change: ParticipantChange) => void
): RealtimeChannel {
  const channel = supabase
    .channel(`session-${sessionId}-participants`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'participants',
        filter: `session_id=eq.${sessionId}`
      },
      (payload) => {
        callback({
          eventType: payload.eventType as RealtimeEvent,
          old: payload.old as Record<string, any> | null,
          new: payload.new as Record<string, any> | null
        })
      }
    )
    .subscribe()

  return channel
}

/**
 * Subscribe to session status changes
 */
export function subscribeToSession(
  sessionId: string,
  callback: (change: ParticipantChange) => void
): RealtimeChannel {
  const channel = supabase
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
        callback({
          eventType: 'UPDATE',
          old: payload.old as Record<string, any> | null,
          new: payload.new as Record<string, any> | null
        })
      }
    )
    .subscribe()

  return channel
}

/**
 * Unsubscribe from a channel
 */
export function unsubscribe(channel: RealtimeChannel): void {
  supabase.removeChannel(channel)
}

/**
 * Get channel status
 */
export function getChannelStatus(channel: RealtimeChannel): string {
  return channel.state
}

/**
 * Subscribe to song request changes in a session queue
 * Feature: 004-realtime
 */
export function subscribeToQueue(
  sessionId: string,
  callback: (change: ParticipantChange) => void
): RealtimeChannel {
  const channel = supabase
    .channel(`session-${sessionId}-queue`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'song_requests',
        filter: `session_id=eq.${sessionId}`
      },
      (payload) => {
        callback({
          eventType: payload.eventType as RealtimeEvent,
          old: payload.old as Record<string, any> | null,
          new: payload.new as Record<string, any> | null
        })
      }
    )
    .subscribe()

  return channel
}
