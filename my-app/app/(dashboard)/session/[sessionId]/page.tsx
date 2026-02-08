/**
 * Active Session Page (Host)
 * Feature: 002-session-guest
 */

import { redirect } from 'next/navigation'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { getSessionWithParticipants } from '@/lib/session'
import { ActiveSessionView } from './ActiveSessionView'

interface PageProps {
  params: Promise<{
    sessionId: string
  }>
}

export default async function ActiveSessionPage({ params }: PageProps) {
  const { sessionId } = await params
  const session = await getServerSession(authOptions)

  if (!session || !session.user) {
    redirect('/login')
  }

  // Get session details
  const { session: sessionData, error } = await getSessionWithParticipants(sessionId)

  if (error || !sessionData) {
    redirect('/session')
  }

  // Verify user is the host
  if (sessionData.host_id !== session.user.id) {
    redirect('/session')
  }

  // If session has ended, redirect
  if (sessionData.status === 'ended') {
    redirect('/session')
  }

  return <ActiveSessionView sessionId={sessionId} initialSession={sessionData} />
}
