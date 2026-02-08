/**
 * Session Join API
 * POST /api/sessions/{sessionId}/join
 */

import { NextRequest } from 'next/server'
import { getSessionPublicInfo } from '@/lib/session'
import { supabase } from '@/lib/supabase/client'
import { errorResponse, successResponse, requireGuestId, validateNickname } from '@/lib/api/helpers'

interface RouteParams {
  params: Promise<{
    sessionId: string
  }>
}

/**
 * POST /api/sessions/{sessionId}/join
 * Join session as guest
 */
export async function POST(
  request: NextRequest,
  { params }: RouteParams
) {
  // Require guest ID
  const { guestId, error: guestIdError } = requireGuestId(request)
  if (guestIdError) return guestIdError

  try {
    const { sessionId } = await params
    const body = await request.json()
    const { nickname } = body

    // Determine final nickname
    let finalNickname: string
    
    const trimmedNickname = nickname?.trim() || ''
    
    if (trimmedNickname.length > 0 && trimmedNickname !== 'Guest') {
      // Validate nickname if provided (and not just 'Guest')
      const validation = validateNickname(trimmedNickname)
      if (!validation.valid) {
        return errorResponse(validation.error!, validation.message!, 400)
      }
      finalNickname = trimmedNickname
    } else {
      // Generate unique 'Guest N' nickname for this session
      // Get existing participants with 'Guest' nicknames in this session
      const { data: existingGuests } = await supabase
        .from('participants')
        .select('nickname')
        .eq('session_id', sessionId)
        .is('left_at', null)
        .like('nickname', 'Guest%')
      
      // Extract numbers from existing 'Guest N' nicknames
      const guestNumbers = new Set<number>()
      if (existingGuests) {
        for (const guest of existingGuests) {
          const match = guest.nickname.match(/^Guest\s+(\d+)$/)
          if (match) {
            guestNumbers.add(parseInt(match[1], 10))
          } else if (guest.nickname === 'Guest') {
            // Legacy 'Guest' without number counts as 1
            guestNumbers.add(1)
          }
        }
      }
      
      // Find the next available number (start from 1)
      let nextNumber = 1
      while (guestNumbers.has(nextNumber)) {
        nextNumber++
      }
      
      finalNickname = `Guest ${nextNumber}`
    }

    // Check if session exists and is active
    const { data: session, error: sessionError } = await supabase
      .from('sessions')
      .select('id, code, status')
      .eq('id', sessionId)
      .single()

    if (sessionError || !session) {
      return errorResponse(
        'SESSION_NOT_FOUND',
        '세션을 찾을 수 없습니다',
        404
      )
    }

    if (session.status === 'ended') {
      return errorResponse(
        'SESSION_ENDED',
        '세션이 종료되었습니다',
        410
      )
    }

    // Check if guest is already in another session
    const { data: existingParticipation, error: checkError } = await supabase
      .from('participants')
      .select('id, session_id, sessions!inner(id, code, status)')
      .eq('guest_id', guestId)
      .is('left_at', null)
      .single()

    if (existingParticipation && existingParticipation.session_id !== sessionId) {
      const otherSession = existingParticipation.sessions as any
      return errorResponse(
        'ALREADY_IN_SESSION',
        '이미 다른 세션에 참여 중입니다',
        409,
        {
          session: {
            id: existingParticipation.session_id,
            code: otherSession.code
          }
        }
      )
    }

    // If already in this session, return existing participation
    if (existingParticipation && existingParticipation.session_id === sessionId) {
      const { info } = await getSessionPublicInfo(sessionId)
      return successResponse({
        participant: existingParticipation,
        session: info
      }, 200)
    }

    // Join session (add participant)
    const { data: participant, error: joinError } = await supabase
      .from('participants')
      .insert({
        session_id: sessionId,
        guest_id: guestId,
        nickname: finalNickname,
        role: 'guest'
      })
      .select()
      .single()

    if (joinError) {
      // Check for specific errors
      if (joinError.code === 'P0001') {
        // Participant limit trigger
        return errorResponse(
          'SESSION_FULL',
          '세션이 가득 찼습니다',
          403
        )
      }

      if (joinError.code === '23505') {
        // Unique constraint violation
        return errorResponse(
          'ALREADY_IN_SESSION',
          '이미 세션에 참여 중입니다',
          409
        )
      }

      throw joinError
    }

    // Get session public info
    const { info } = await getSessionPublicInfo(sessionId)

    return successResponse({
      participant,
      session: info
    }, 201)
  } catch (error: any) {
    console.error('Failed to join session:', error)
    return errorResponse(
      'INTERNAL_ERROR',
      '세션 참여에 실패했습니다',
      500
    )
  }
}
