/**
 * Session Validation API
 * GET /api/sessions/validate?code=ABC123
 */

import { NextRequest } from 'next/server'
import { findSessionByCode, isValidCodeFormat, normalizeCode, getSessionPublicInfo } from '@/lib/session'
import { errorResponse, successResponse } from '@/lib/api/helpers'

/**
 * GET /api/sessions/validate
 * Validate a session code without joining
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const code = searchParams.get('code')

    if (!code) {
      return errorResponse(
        'CODE_REQUIRED',
        '세션 코드를 입력해주세요',
        400
      )
    }

    // Normalize and validate code format
    const normalizedCode = normalizeCode(code)
    
    if (!isValidCodeFormat(normalizedCode)) {
      return errorResponse(
        'INVALID_CODE',
        '유효하지 않은 코드 형식입니다',
        400
      )
    }

    // Find session by code
    const { session, error: findError } = await findSessionByCode(normalizedCode)

    if (findError === 'SESSION_NOT_FOUND') {
      return errorResponse(
        'SESSION_NOT_FOUND',
        '세션을 찾을 수 없습니다',
        404
      )
    }

    if (findError) {
      throw new Error(findError)
    }

    if (!session) {
      return errorResponse(
        'SESSION_NOT_FOUND',
        '세션을 찾을 수 없습니다',
        404
      )
    }

    // Get public session info
    const { info, error: infoError } = await getSessionPublicInfo(session.id)

    if (infoError || !info) {
      throw new Error(infoError || 'Failed to get session info')
    }

    return successResponse({
      valid: true,
      session: info
    })
  } catch (error: any) {
    console.error('Failed to validate session:', error)
    return errorResponse(
      'INTERNAL_ERROR',
      '세션 검증에 실패했습니다',
      500
    )
  }
}
