/**
 * Session Code Generator
 * Feature: 002-session-guest
 * 
 * Generates 6-character alphanumeric session codes.
 * Excludes confusing characters: I, L, O, 0, 1
 * Uses: A-H, J-N, P-Z (excluding I, L, O) + 2-9 (excluding 0, 1)
 */

import { supabase } from '../supabase/client'

// Characters to use for code generation
// Excludes: I, L, O (letters) and 0, 1 (numbers)
const CODE_CHARSET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
const CODE_LENGTH = 6

/**
 * Generates a random 6-character code
 */
export function generateCode(): string {
  let code = ''
  const charsetLength = CODE_CHARSET.length
  
  for (let i = 0; i < CODE_LENGTH; i++) {
    const randomIndex = Math.floor(Math.random() * charsetLength)
    code += CODE_CHARSET[randomIndex]
  }
  
  return code
}

/**
 * Generates a unique session code by checking against existing active sessions
 * Retries up to maxRetries times if collision occurs
 */
export async function generateUniqueCode(maxRetries = 10): Promise<string> {
  for (let attempt = 0; attempt < maxRetries; attempt++) {
    const code = generateCode()
    
    // Check if code already exists in active sessions
    const { data, error } = await supabase
      .from('sessions')
      .select('id')
      .eq('code', code)
      .eq('status', 'active')
      .single()
    
    // If error is PGRST116, it means no rows found (code is unique)
    if (error && error.code === 'PGRST116') {
      return code
    }
    
    // If no error and data exists, code collision - try again
    if (data) {
      continue
    }
    
    // If other error occurred, throw it
    if (error) {
      throw new Error(`Failed to check code uniqueness: ${error.message}`)
    }
  }
  
  throw new Error(`Failed to generate unique code after ${maxRetries} attempts`)
}

/**
 * Validates a session code format
 */
export function isValidCodeFormat(code: string): boolean {
  if (!code || code.length !== CODE_LENGTH) {
    return false
  }
  
  const codeUpper = code.toUpperCase()
  
  for (let i = 0; i < codeUpper.length; i++) {
    if (!CODE_CHARSET.includes(codeUpper[i])) {
      return false
    }
  }
  
  return true
}

/**
 * Normalizes a session code (converts to uppercase, removes whitespace)
 */
export function normalizeCode(code: string): string {
  return code.toUpperCase().trim()
}
