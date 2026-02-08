/**
 * Session Dashboard Page (Host)
 * Feature: 002-session-guest
 */

import { redirect } from 'next/navigation'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { supabaseAdmin } from '@/lib/supabase/client'
import { CreateSessionButton } from '@/components/session/CreateSessionButton.client'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/Card'

export default async function SessionDashboardPage() {
  const session = await getServerSession(authOptions)

  if (!session || !session.user) {
    redirect('/login')
  }

  // Check if user has an active session
  const supabase = supabaseAdmin()
  const { data: activeSession } = await supabase
    .from('sessions')
    .select('id, code, created_at')
    .eq('host_id', session.user.id)
    .eq('status', 'active')
    .single()

  // If has active session, redirect to it
  if (activeSession) {
    redirect(`/session/${activeSession.id}`)
  }

  return (
    <div className="min-h-screen bg-spotify-black py-12 px-4">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-spotify-white mb-4">
            세션 관리
          </h1>
          <p className="text-spotify-gray text-lg">
            새로운 세션을 만들어 게스트들과 음악을 공유하세요
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          {/* Create Session Card */}
          <Card glassmorphism neon>
            <CardHeader>
              <CardTitle>새 세션 만들기</CardTitle>
              <CardDescription>
                게스트들이 참여할 수 있는 세션을 생성합니다
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="text-spotify-gray text-sm space-y-2">
                  <p>✓ 6자리 참여 코드 자동 생성</p>
                  <p>✓ 최대 20명까지 참여 가능</p>
                  <p>✓ 실시간 참여자 관리</p>
                </div>
                <CreateSessionButton />
              </div>
            </CardContent>
          </Card>

          {/* Info Card */}
          <Card glassmorphism>
            <CardHeader>
              <CardTitle>세션 기능</CardTitle>
              <CardDescription>
                호스트로서 할 수 있는 일
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-spotify-gray text-sm space-y-3">
                <div className="flex items-start gap-2">
                  <span className="text-spotify-green">🎵</span>
                  <p>Spotify에서 재생 중인 음악을 게스트들과 공유</p>
                </div>
                <div className="flex items-start gap-2">
                  <span className="text-neon-pink">👥</span>
                  <p>참여자 목록 실시간 확인 및 관리</p>
                </div>
                <div className="flex items-start gap-2">
                  <span className="text-neon-blue">🔒</span>
                  <p>원하지 않는 게스트 내보내기</p>
                </div>
                <div className="flex items-start gap-2">
                  <span className="text-spotify-white">⏹️</span>
                  <p>세션 종료 및 히스토리 확인</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Session History Preview */}
        <div className="mt-12">
          <Card glassmorphism>
            <CardHeader>
              <CardTitle>최근 세션</CardTitle>
              <CardDescription>
                이전에 진행했던 세션들
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-center py-8 text-spotify-gray">
                <p>세션 히스토리 기능은 곧 추가됩니다</p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
