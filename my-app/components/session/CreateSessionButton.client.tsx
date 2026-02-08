/**
 * Create Session Button Component
 * Feature: 002-session-guest
 */

'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter
} from '@/components/ui/Dialog'
import { useToast } from '@/components/ui/Toast'

export function CreateSessionButton() {
  const router = useRouter()
  const { showToast } = useToast()
  const [isOpen, setIsOpen] = useState(false)
  const [nickname, setNickname] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleCreate = async () => {
    setError('')

    // Validate nickname if provided
    if (nickname && (nickname.trim().length < 2 || nickname.trim().length > 20)) {
      setError('닉네임은 2-20자여야 합니다')
      return
    }

    try {
      setLoading(true)

      const response = await fetch('/api/sessions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nickname: nickname.trim() || undefined })
      })

      const data = await response.json()

      if (!response.ok) {
        if (response.status === 409 && data.session) {
          // Already has active session, redirect to it
          showToast('이미 활성 세션이 있습니다', 'info')
          router.push(`/session/${data.session.id}`)
          setIsOpen(false)
          return
        }
        throw new Error(data.message || '세션 생성에 실패했습니다')
      }

      showToast('세션이 생성되었습니다', 'success')
      router.push(`/session/${data.id}`)
      setIsOpen(false)
    } catch (err: any) {
      console.error('Failed to create session:', err)
      const errorMessage = err.message || '세션 생성에 실패했습니다'
      setError(errorMessage)
      showToast(errorMessage, 'error')
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <Button
        variant="primary"
        size="lg"
        onClick={() => setIsOpen(true)}
      >
        새 세션 만들기
      </Button>

      <Dialog open={isOpen} onClose={() => setIsOpen(false)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>새 세션 만들기</DialogTitle>
            <DialogDescription>
              세션을 만들면 게스트들이 참여할 수 있는 코드가 생성됩니다
            </DialogDescription>
          </DialogHeader>

          <div className="my-6">
            <Input
              label="호스트 닉네임 (선택)"
              placeholder="DJ 현우"
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              error={error}
              helperText="입력하지 않으면 프로필 이름이 사용됩니다"
              disabled={loading}
              maxLength={20}
            />
          </div>

          <DialogFooter>
            <Button
              variant="ghost"
              onClick={() => setIsOpen(false)}
              disabled={loading}
            >
              취소
            </Button>
            <Button
              variant="primary"
              onClick={handleCreate}
              disabled={loading}
            >
              {loading ? '생성 중...' : '세션 만들기'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
