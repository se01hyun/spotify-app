/**
 * Leave Session Button Component
 * Feature: 002-session-guest
 */

'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/Button'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter
} from '@/components/ui/Dialog'
import { useToast } from '@/components/ui/Toast'
import { useGuestSession } from '@/hooks/useGuestSession'

interface LeaveSessionButtonProps {
  sessionId: string
}

export function LeaveSessionButton({ sessionId }: LeaveSessionButtonProps) {
  const router = useRouter()
  const { showToast } = useToast()
  const { leaveSession, loading } = useGuestSession()
  const [isOpen, setIsOpen] = useState(false)

  const handleLeave = async () => {
    const success = await leaveSession(sessionId)

    if (success) {
      showToast('세션을 나갔습니다', 'success')
      router.push('/')
    } else {
      showToast('세션 나가기에 실패했습니다', 'error')
    }

    setIsOpen(false)
  }

  return (
    <>
      <Button
        variant="outline"
        size="lg"
        onClick={() => setIsOpen(true)}
        className="w-full text-red-500 border-red-500 hover:bg-red-500/10"
      >
        세션 나가기
      </Button>

      <Dialog open={isOpen} onClose={() => setIsOpen(false)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>세션 나가기</DialogTitle>
            <DialogDescription>
              정말 세션을 나가시겠습니까?
            </DialogDescription>
          </DialogHeader>

          <div className="my-6 p-4 bg-spotify-dark-gray/50 rounded-lg">
            <p className="text-spotify-gray text-sm">
              세션을 나가면 음악 청취가 중단됩니다.
              <br />
              다시 참여하려면 코드를 다시 입력해야 합니다.
            </p>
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
              onClick={handleLeave}
              disabled={loading}
              className="bg-red-500 hover:bg-red-600"
            >
              {loading ? '나가는 중...' : '나가기'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
