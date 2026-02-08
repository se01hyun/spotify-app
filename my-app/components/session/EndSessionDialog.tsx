/**
 * End Session Dialog Component
 * Feature: 002-session-guest + Session Report
 */

'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter
} from '@/components/ui/Dialog'
import { SessionReport } from './SessionReport'

interface EndSessionDialogProps {
  open: boolean
  onClose: () => void
  onConfirm: () => Promise<void>
  sessionId: string
  participantCount: number
}

export function EndSessionDialog({
  open,
  onClose,
  onConfirm,
  sessionId,
  participantCount
}: EndSessionDialogProps) {
  const [loading, setLoading] = useState(false)
  const [showReport, setShowReport] = useState(false)

  const handleConfirm = async () => {
    try {
      setLoading(true)
      await onConfirm()
      // Show report after ending session
      setShowReport(true)
    } catch (err) {
      console.error('Failed to end session:', err)
    } finally {
      setLoading(false)
    }
  }

  const handleClose = () => {
    setShowReport(false)
    onClose()
  }

  return (
    <Dialog open={open} onClose={handleClose}>
      <DialogContent className={showReport ? 'max-w-4xl max-h-[90vh] overflow-y-auto' : ''}>
        {!showReport ? (
          // Step 1: Confirmation
          <>
            <DialogHeader>
              <DialogTitle>세션 종료</DialogTitle>
              <DialogDescription>
                정말 세션을 종료하시겠습니까?
              </DialogDescription>
            </DialogHeader>

            <div className="my-6 p-4 bg-yellow-500/10 border border-yellow-500/30 rounded-lg">
              <p className="text-yellow-500 text-sm">
                ⚠️ 현재 <span className="font-bold">{participantCount}명</span>의 참여자가 있습니다.
                <br />
                세션을 종료하면 모든 참여자가 나가게 됩니다.
              </p>
            </div>

            <DialogFooter>
              <Button
                variant="ghost"
                onClick={handleClose}
                disabled={loading}
              >
                취소
              </Button>
              <Button
                variant="primary"
                onClick={handleConfirm}
                disabled={loading}
                className="bg-red-500 hover:bg-red-600"
              >
                {loading ? '종료 중...' : '세션 종료'}
              </Button>
            </DialogFooter>
          </>
        ) : (
          // Step 2: Report
          <>
            <DialogHeader>
              <DialogTitle className="text-2xl">세션 종료 완료</DialogTitle>
              <DialogDescription>
                세션이 성공적으로 종료되었습니다
              </DialogDescription>
            </DialogHeader>

            <div className="my-6">
              <SessionReport sessionId={sessionId} />
            </div>

            <DialogFooter>
              <Button
                variant="primary"
                onClick={handleClose}
                className="w-full bg-spotify-green hover:bg-spotify-green/90"
              >
                확인
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}
