/**
 * Join Session Page (Guest)
 * Feature: 002-session-guest
 */

import { redirect } from 'next/navigation'
import { findSessionByCode, normalizeCode, isValidCodeFormat } from '@/lib/session'
import { JoinWithCodeView } from './JoinWithCodeView'

interface PageProps {
  params: Promise<{
    code: string
  }>
}

export default async function JoinSessionPage({ params }: PageProps) {
  const { code: rawCode } = await params
  const code = decodeURIComponent(rawCode)
  const normalizedCode = normalizeCode(code)

  // Validate code format
  if (!isValidCodeFormat(normalizedCode)) {
    console.error(`[Join] Invalid code format: ${code} -> ${normalizedCode}`)
    redirect('/')
  }

  // Find session by code
  const { session, error } = await findSessionByCode(normalizedCode)

  if (error || !session) {
    console.error(`[Join] Session not found for code: ${normalizedCode}`, error)
    redirect('/')
  }

  return <JoinWithCodeView sessionId={session.id} code={normalizedCode} />
}
