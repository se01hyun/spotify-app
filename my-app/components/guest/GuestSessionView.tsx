/**
 * Guest Session View Component
 * Feature: 002-session-guest
 */

'use client'

import { SessionCodeDisplay } from '@/components/session/SessionCodeDisplay'
import { ParticipantList } from '@/components/session/ParticipantList'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/Card'
import type { SessionPublicInfo } from '@/lib/session/types'

interface GuestSessionViewProps {
  session: SessionPublicInfo
  sessionId: string
}

export function GuestSessionView({ session, sessionId }: GuestSessionViewProps) {
  return (
    <div className="space-y-6">
      {/* Session Info */}
      <Card glassmorphism>
        <CardHeader>
          <CardTitle>{session.host_nickname}님의 세션</CardTitle>
          <CardDescription>
            실시간으로 음악을 함께 듣고 있습니다
          </CardDescription>
        </CardHeader>
        <CardContent>
          <SessionCodeDisplay code={session.code} />
        </CardContent>
      </Card>

      {/* Participant List */}
      <ParticipantList sessionId={sessionId} isHost={false} />

      {/* Guest Info */}
      <Card glassmorphism>
        <CardContent>
          <div className="text-center py-4">
            <p className="text-spotify-gray text-sm">
              게스트로 참여 중입니다
              <br />
              호스트가 재생하는 음악을 실시간으로 듣고 있습니다
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
