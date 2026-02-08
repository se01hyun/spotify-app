/**
 * Join Session Form Component
 * Feature: 002-session-guest
 */

'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/Card'
import { useGuestSession } from '@/hooks/useGuestSession'
import { useToast } from '@/components/ui/Toast'

export function JoinSessionForm() {
  const router = useRouter()
  const { showToast } = useToast()
  const { guestId, validateCode, joinSession, loading } = useGuestSession()

  const [code, setCode] = useState('')
  const [nickname, setNickname] = useState('')
  const [step, setStep] = useState<'code' | 'nickname'>('code')
  const [validatedSessionId, setValidatedSessionId] = useState<string | null>(null)
  const [error, setError] = useState('')

  const handleValidateCode = async () => {
    setError('')

    if (!code || code.trim().length !== 6) {
      setError('6자리 코드를 입력해주세요')
      showToast('코드는 6자리여야 합니다', 'warning')
      return
    }

    const session = await validateCode(code.toUpperCase().trim())

    if (!session) {
      setError('유효하지 않은 코드입니다')
      showToast('입력하신 코드의 세션을 찾을 수 없습니다. 코드를 다시 확인해주세요.', 'error')
      return
    }

    if (session.participant_count >= session.max_participants) {
      setError('세션이 가득 찼습니다')
      showToast(`이 세션은 가득 찼습니다 (${session.max_participants}/${session.max_participants}명)`, 'error')
      return
    }

    setValidatedSessionId(session.id)
    setStep('nickname')
    showToast(`${session.host_nickname}님의 세션을 찾았습니다!`, 'success')
  }

  const handleJoin = async () => {
    setError('')

    // Validate nickname if provided (optional, but if provided must be valid)
    if (nickname && nickname.trim().length > 0) {
      if (nickname.trim().length < 2) {
        setError('닉네임은 2자 이상이어야 합니다')
        showToast('닉네임을 2자 이상 입력해 주세요', 'warning')
        return
      }

      if (nickname.trim().length > 20) {
        setError('닉네임은 20자 이하여야 합니다')
        showToast('닉네임을 20자 이하로 입력해 주세요', 'warning')
        return
      }
    }

    if (!validatedSessionId) {
      setError('세션 ID가 없습니다')
      showToast('세션 정보를 찾을 수 없습니다. 처음부터 다시 시도해 주세요.', 'error')
      return
    }

    // Use 'Guest' as default if nickname is empty
    const finalNickname = nickname && nickname.trim().length > 0 ? nickname.trim() : 'Guest'
    const success = await joinSession(validatedSessionId, finalNickname)

    if (!success) {
      setError('세션 참여에 실패했습니다')
      showToast('세션 참여에 실패했습니다. 세션이 종료되었거나 가득 찼을 수 있습니다.', 'error')
      return
    }

    showToast('🎉 세션에 참여했습니다!', 'success')
    router.push(`/guest/${validatedSessionId}`)
  }

  if (!guestId) {
    return (
      <Card glassmorphism neon>
        <CardContent>
          <div className="text-center py-8">
            <p className="text-spotify-gray">Guest ID 로딩 중...</p>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card glassmorphism neon>
      <CardHeader>
        <CardTitle>세션 참여</CardTitle>
        <CardDescription>
          {step === 'code'
            ? '호스트에게 받은 6자리 코드를 입력하세요'
            : '세션에서 사용할 닉네임을 입력하세요 (선택)'}
        </CardDescription>
      </CardHeader>

      <CardContent>
        {step === 'code' ? (
          <div className="space-y-4">
            <Input
              label="세션 코드"
              placeholder="ABC123"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              maxLength={6}
              error={error}
              disabled={loading}
              className="text-center text-2xl tracking-widest font-bold"
            />
          </div>
        ) : (
          <div className="space-y-4">
            <div className="p-4 bg-spotify-green/10 border border-spotify-green/30 rounded-lg mb-4">
              <p className="text-spotify-green text-sm">
                ✓ 세션 코드: <span className="font-bold">{code}</span>
              </p>
            </div>

              <Input
                label="닉네임 (선택)"
                placeholder="입력하지 않으면 자동으로 번호가 부여됩니다"
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                maxLength={20}
                error={error}
                disabled={loading}
                helperText="입력하지 않으면 'Guest 1', 'Guest 2' 등으로 자동 할당됩니다."
              />
          </div>
        )}
      </CardContent>

      <CardFooter>
        {step === 'code' ? (
          <Button
            variant="primary"
            size="lg"
            onClick={handleValidateCode}
            disabled={loading || code.trim().length !== 6}
            className="w-full"
          >
            {loading ? '확인 중...' : '다음'}
          </Button>
        ) : (
          <div className="flex gap-3 w-full">
            <Button
              variant="ghost"
              size="lg"
              onClick={() => {
                setStep('code')
                setError('')
              }}
              disabled={loading}
              className="flex-1"
            >
              이전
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
        )}
      </CardFooter>
    </Card>
  )
}
