/**
 * Join With Code View Component
 * Feature: 002-session-guest
 */

'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/Card'
import { Input } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'
import { useGuestSession } from '@/hooks/useGuestSession'
import { useToast } from '@/components/ui/Toast'

interface JoinWithCodeViewProps {
  sessionId: string
  code: string
}

export function JoinWithCodeView({ sessionId, code }: JoinWithCodeViewProps) {
  const router = useRouter()
  const { showToast, ToastContainer } = useToast()
  const { guestId, joinSession, loading } = useGuestSession()
  const [nickname, setNickname] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    // Show success toast when code is valid
    showToast('세션을 찾았습니다!', 'success')
  }, [])

  const handleJoin = async () => {
    setError('')

    // Validate nickname if provided (optional, but if provided must be valid)
    if (nickname && nickname.trim().length > 0) {
      if (nickname.trim().length < 2) {
        setError('닉네임은 2자 이상이어야 합니다')
        return
      }

      if (nickname.trim().length > 20) {
        setError('닉네임은 20자 이하여야 합니다')
        return
      }
    }

    if (!guestId) {
      setError('Guest ID가 초기화되지 않았습니다')
      return
    }

    // Use 'Guest' as default if nickname is empty
    const finalNickname = nickname && nickname.trim().length > 0 ? nickname.trim() : 'Guest'
    const success = await joinSession(sessionId, finalNickname)

    if (!success) {
      setError('세션 참여에 실패했습니다')
      showToast('세션 참여에 실패했습니다', 'error')
      return
    }

    showToast('세션에 참여했습니다!', 'success')
    router.push(`/guest/${sessionId}`)
  }

  if (!guestId) {
    return (
      <div className="min-h-screen bg-spotify-black flex items-center justify-center px-4">
        <Card glassmorphism>
          <CardContent>
            <div className="text-center py-8">
              <div className="animate-spin w-8 h-8 border-4 border-spotify-green border-t-transparent rounded-full mx-auto mb-4" />
              <p className="text-spotify-gray">Guest ID 로딩 중...</p>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-spotify-black flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        <Card glassmorphism neon className="border-neon-blue">
          <CardHeader>
            <CardTitle>세션 참여</CardTitle>
            <CardDescription>
              세션에서 사용할 닉네임을 입력하세요 (선택)
            </CardDescription>
          </CardHeader>

          <CardContent>
            <div className="space-y-4">
              {/* Session Code Display */}
              <div className="p-4 bg-spotify-green/10 border border-spotify-green/30 rounded-lg">
                <p className="text-spotify-green text-sm mb-1">세션 코드</p>
                <p className="text-spotify-white text-2xl font-bold tracking-widest">
                  {code}
                </p>
              </div>

              {/* Nickname Input */}
              <Input
                label="닉네임 (선택)"
                placeholder="입력하지 않으면 자동으로 번호가 부여됩니다"
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                maxLength={20}
                error={error}
                disabled={loading}
                helperText="입력하지 않으면 'Guest 1', 'Guest 2' 등으로 자동 할당됩니다."
                autoFocus
              />
            </div>
          </CardContent>

          <CardFooter>
            <div className="flex gap-3 w-full">
              <Button
                variant="ghost"
                size="lg"
                onClick={() => router.push('/')}
                disabled={loading}
                className="flex-1"
              >
                취소
              </Button>
              <Button
                variant="primary"
                size="lg"
                onClick={handleJoin}
                disabled={loading || (nickname.trim().length > 0 && nickname.trim().length < 2) || nickname.trim().length > 20}
                className="flex-1"
              >
                {loading ? '참여 중...' : '세션 참여'}
              </Button>
            </div>
          </CardFooter>
        </Card>

        {/* Info Card */}
        <Card glassmorphism className="mt-6">
          <CardContent>
            <div className="text-center py-4">
              <p className="text-spotify-gray text-sm">
                게스트로 참여하면 호스트가 재생하는 음악을
                <br />
                실시간으로 들을 수 있습니다
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      <ToastContainer />
    </div>
  )
}
