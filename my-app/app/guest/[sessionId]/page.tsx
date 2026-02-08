/**
 * Guest Session View Page
 * Feature: 002-session-guest
 */

import { redirect } from 'next/navigation'
import { getSessionPublicInfo } from '@/lib/session'
import { GuestSessionViewClient } from './GuestSessionViewClient'

interface PageProps {
  params: Promise<{
    sessionId: string
  }>
}

export default async function GuestSessionPage({ params }: PageProps) {
  const { sessionId } = await params

  // Get session public info
  const { info, error } = await getSessionPublicInfo(sessionId)

  if (error || !info) {
    redirect('/guest')
  }

  // If session has ended, redirect
  if (info.status === 'ended') {
    redirect('/guest')
  }

  return <GuestSessionViewClient sessionId={sessionId} initialSession={info} />
}
