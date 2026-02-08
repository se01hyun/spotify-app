/**
 * Participant List Component
 * Feature: 002-session-guest
 */

'use client'

import { useParticipants } from '@/hooks/useParticipants'
import { ParticipantItem } from './ParticipantItem'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card'

interface ParticipantListProps {
  sessionId: string
  isHost?: boolean
  onRemoveParticipant?: (participantId: string) => void
}

export function ParticipantList({
  sessionId,
  isHost = false,
  onRemoveParticipant
}: ParticipantListProps) {
  const { participants, count, loading, error, connectionStatus } = useParticipants({
    sessionId,
    enabled: true
  })

  if (loading && participants.length === 0) {
    return (
      <Card glassmorphism>
        <CardContent>
          <div className="text-center py-8">
            <div className="animate-spin w-8 h-8 border-4 border-spotify-green border-t-transparent rounded-full mx-auto mb-4" />
            <p className="text-spotify-gray">참여자 목록 로딩 중...</p>
          </div>
        </CardContent>
      </Card>
    )
  }

  if (error) {
    return (
      <Card glassmorphism>
        <CardContent>
          <div className="text-center py-8">
            <p className="text-red-500">{error}</p>
          </div>
        </CardContent>
      </Card>
    )
  }

  // Sort participants: host first, then by join time
  const sortedParticipants = [...participants].sort((a, b) => {
    if (a.role === 'host') return -1
    if (b.role === 'host') return 1
    return new Date(a.joined_at).getTime() - new Date(b.joined_at).getTime()
  })

  return (
    <Card glassmorphism>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>
            참여자 ({count}/20)
          </CardTitle>
          
          {/* Connection Status Indicator */}
          {connectionStatus === 'connecting' && (
            <div className="flex items-center gap-2 text-yellow-500 text-sm">
              <div className="w-2 h-2 rounded-full bg-yellow-500 animate-pulse" />
              <span>연결 중...</span>
            </div>
          )}
          {connectionStatus === 'connected' && (
            <div className="flex items-center gap-2 text-spotify-green text-sm">
              <div className="w-2 h-2 rounded-full bg-spotify-green" />
              <span>실시간</span>
            </div>
          )}
          {connectionStatus === 'disconnected' && (
            <div className="flex items-center gap-2 text-spotify-gray text-sm">
              <div className="w-2 h-2 rounded-full bg-spotify-gray" />
              <span>재연결 중...</span>
            </div>
          )}
          {connectionStatus === 'error' && (
            <div className="flex items-center gap-2 text-red-500 text-sm">
              <div className="w-2 h-2 rounded-full bg-red-500" />
              <span>연결 오류</span>
            </div>
          )}
        </div>
      </CardHeader>
      
      <CardContent>
        {count === 0 ? (
          <div className="text-center py-8">
            <p className="text-spotify-gray">아직 참여자가 없습니다</p>
          </div>
        ) : (
          <div className="space-y-2">
            {sortedParticipants.map((participant) => (
              <ParticipantItem
                key={participant.id}
                participant={participant}
                isHost={isHost}
                onRemove={
                  isHost && participant.role !== 'host'
                    ? () => onRemoveParticipant?.(participant.id)
                    : undefined
                }
              />
            ))}
          </div>
        )}

        {count >= 20 && (
          <div className="mt-4 text-center text-yellow-500 text-sm">
            ⚠️ 참여자 수가 최대입니다 (20명)
          </div>
        )}
      </CardContent>
    </Card>
  )
}
