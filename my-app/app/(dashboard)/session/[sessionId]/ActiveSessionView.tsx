/**
 * Active Session View Component
 * Feature: 002-session-guest
 */

'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { SessionCodeDisplay } from '@/components/session/SessionCodeDisplay'
import { SessionQRCode } from '@/components/session/SessionQRCode'
import { ParticipantList } from '@/components/session/ParticipantList'
import { EndSessionDialog } from '@/components/session/EndSessionDialog'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { useToast } from '@/components/ui/Toast'
import { useSession } from '@/hooks/useSession'
import { HostQueueWithSearch } from '@/components/queue/HostQueueWithSearch.client'
import { SessionSettingsPanel } from '@/components/session/SessionSettings.client'
import { NowPlaying } from '@/components/playback'
import type { SessionWithParticipants } from '@/lib/session/types'

interface ActiveSessionViewProps {
  sessionId: string
  initialSession: SessionWithParticipants
}

export function ActiveSessionView({ sessionId, initialSession }: ActiveSessionViewProps) {
  const router = useRouter()
  const { showToast, ToastContainer } = useToast()
  const [isSessionEnded, setIsSessionEnded] = useState(false)
  const { session, endSession: endSessionAction } = useSession({
    sessionId,
    autoRefresh: !isSessionEnded, // Stop auto-refresh after session ends
    refreshInterval: 10000
  })
  const [showEndDialog, setShowEndDialog] = useState(false)

  const currentSession = session || initialSession
  const participantCount = currentSession.participants?.length || 0

  const handleEndSession = async () => {
    const success = await endSessionAction()
    
    if (success) {
      // Stop auto-refresh after session ends
      setIsSessionEnded(true)
    } else {
      showToast('세션 종료에 실패했습니다', 'error')
    }
    // Don't redirect here - let EndSessionDialog handle it after showing report
  }

  const handleDialogClose = () => {
    setShowEndDialog(false)
    // Redirect to session management page after dialog closes
    router.push('/session')
  }

  const handleRemoveParticipant = async (participantId: string) => {
    try {
      const response = await fetch(`/api/sessions/${sessionId}/participants/${participantId}`, {
        method: 'DELETE'
      })

      if (!response.ok) {
        throw new Error('Failed to remove participant')
      }

      showToast('참여자를 내보냈습니다', 'success')
    } catch (error) {
      console.error('Failed to remove participant:', error)
      showToast('참여자 제거에 실패했습니다', 'error')
    }
  }

  return (
    <div className="min-h-screen bg-spotify-black py-12 px-4">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-4xl font-bold text-spotify-white mb-2">
                활성 세션
              </h1>
              <p className="text-spotify-gray">
                게스트들과 음악을 공유하고 있습니다
              </p>
            </div>
            <Button
              variant="outline"
              onClick={() => setShowEndDialog(true)}
              className="text-red-500 border-red-500 hover:bg-red-500/10"
            >
              세션 종료
            </Button>
          </div>
        </div>

        {/* Now Playing with Inline Lyrics */}
        <div className="mb-8">
          <NowPlaying sessionId={sessionId} showLyrics={true} />
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          {/* Left Column - Session Info */}
          <div className="space-y-6">
            {/* Session Code & QR */}
            <Card glassmorphism>
              <CardHeader>
                <CardTitle>세션 초대</CardTitle>
                <CardDescription>
                  코드를 입력하거나 QR 코드를 스캔하세요
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <SessionCodeDisplay code={currentSession.code} />
                  
                  {/* Invite Link Copy */}
                  <Button
                    variant="outline"
                    className="w-full"
                    onClick={() => {
                      navigator.clipboard.writeText(
                        `${window.location.origin}/join/${currentSession.code}`
                      )
                      showToast('초대 링크가 복사되었습니다', 'success')
                    }}
                  >
                    초대 링크 복사
                  </Button>
                  
                  {/* QR Code */}
                  <div className="flex justify-center pt-4 border-t border-white/10">
                    <div className="text-center">
                      <p className="text-spotify-gray text-xs mb-3">
                        📱 스마트폰으로 스캔
                      </p>
                      <SessionQRCode code={currentSession.code} size={180} />
                      <p className="text-spotify-gray/60 text-xs mt-2">
                        카메라로 스캔하여 바로 참여
                      </p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Session Stats */}
            <Card glassmorphism>
              <CardHeader>
                <CardTitle>세션 정보</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3 text-sm">
                  <div className="flex justify-between">
                    <span className="text-spotify-gray">참여자 수</span>
                    <span className="text-spotify-white font-bold">
                      {participantCount} / 20
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-spotify-gray">세션 코드</span>
                    <span className="text-spotify-white font-mono">
                      {currentSession.code}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-spotify-gray">생성 시각</span>
                    <span className="text-spotify-white">
                      {new Date(currentSession.created_at).toLocaleString('ko-KR')}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-spotify-gray">상태</span>
                    <span className="text-spotify-green font-bold">
                      ● 활성
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Session Settings */}
            <Card glassmorphism>
              <CardHeader>
                <CardTitle>세션 설정</CardTitle>
                <CardDescription>
                  대기열 및 필터 설정
                </CardDescription>
              </CardHeader>
              <CardContent>
                <SessionSettingsPanel sessionId={sessionId} />
              </CardContent>
            </Card>
          </div>

          {/* Right Column - Queue & Participants */}
          <div className="space-y-6">
            {/* Queue with Search */}
            <Card glassmorphism>
              <CardHeader>
                <CardTitle>대기열 관리</CardTitle>
                <CardDescription>
                  곡을 검색하여 추가하거나 순서를 변경하세요
                </CardDescription>
              </CardHeader>
              <CardContent>
                <HostQueueWithSearch 
                  sessionId={sessionId} 
                  hostId={currentSession.host_id}
                />
              </CardContent>
            </Card>

            {/* Participants */}
            <ParticipantList
              sessionId={sessionId}
              isHost={true}
              onRemoveParticipant={handleRemoveParticipant}
            />
          </div>
        </div>
      </div>

      {/* End Session Dialog */}
      <EndSessionDialog
        open={showEndDialog}
        onClose={handleDialogClose}
        onConfirm={handleEndSession}
        sessionId={sessionId}
        participantCount={participantCount}
      />

      {/* Toast Container */}
      <ToastContainer />
    </div>
  )
}
