/**
 * Guest ID Management
 * Feature: 002-session-guest
 * 
 * Manages browser-based guest identification using LocalStorage.
 * Guest ID is a UUID v4 that persists across page refreshes.
 * This allows guests to rejoin sessions without re-authentication.
 */

const GUEST_ID_KEY = 'spotifysync_guest_id'

/**
 * Generates a UUID v4
 * Uses crypto.randomUUID() if available, falls back to manual generation
 */
function generateUUID(): string {
  // Modern browsers support crypto.randomUUID()
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID()
  }

  // Fallback for older browsers
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0
    const v = c === 'x' ? r : (r & 0x3) | 0x8
    return v.toString(16)
  })
}

/**
 * Validates UUID format
 */
function isValidUUID(uuid: string): boolean {
  const uuidRegex =
    /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
  return uuidRegex.test(uuid)
}

/**
 * Gets the guest ID from LocalStorage
 * If not exists, generates a new one and stores it
 * 
 * @returns Guest ID (UUID v4)
 */
export function getGuestId(): string {
  // Check if we're in a browser environment
  if (typeof window === 'undefined' || typeof localStorage === 'undefined') {
    throw new Error('Guest ID can only be generated in browser environment')
  }

  try {
    // Try to get existing guest ID
    const existingId = localStorage.getItem(GUEST_ID_KEY)

    if (existingId && isValidUUID(existingId)) {
      return existingId
    }

    // Generate new guest ID
    const newId = generateUUID()
    localStorage.setItem(GUEST_ID_KEY, newId)
    return newId
  } catch (error) {
    console.error('Failed to get/set guest ID:', error)
    // If localStorage is not available (e.g., private browsing mode),
    // generate a session-only ID
    return generateUUID()
  }
}

/**
 * Clears the guest ID from LocalStorage
 * Useful for testing or manual reset
 */
export function clearGuestId(): void {
  if (typeof window === 'undefined' || typeof localStorage === 'undefined') {
    return
  }

  try {
    localStorage.removeItem(GUEST_ID_KEY)
  } catch (error) {
    console.error('Failed to clear guest ID:', error)
  }
}

/**
 * Checks if a guest ID exists in LocalStorage
 */
export function hasGuestId(): boolean {
  if (typeof window === 'undefined' || typeof localStorage === 'undefined') {
    return false
  }

  try {
    const existingId = localStorage.getItem(GUEST_ID_KEY)
    return existingId !== null && isValidUUID(existingId)
  } catch (error) {
    return false
  }
}

/**
 * Sets a specific guest ID (useful for testing)
 * 
 * @param guestId - UUID v4 string
 * @throws Error if guestId is not a valid UUID
 */
export function setGuestId(guestId: string): void {
  if (!isValidUUID(guestId)) {
    throw new Error('Invalid guest ID format. Must be a valid UUID v4.')
  }

  if (typeof window === 'undefined' || typeof localStorage === 'undefined') {
    throw new Error('Guest ID can only be set in browser environment')
  }

  try {
    localStorage.setItem(GUEST_ID_KEY, guestId)
  } catch (error) {
    console.error('Failed to set guest ID:', error)
    throw error
  }
}

/**
 * Gets the guest ID for use in API requests
 * Returns undefined if not in browser environment
 * 
 * This is useful for server-side rendering scenarios
 */
export function getGuestIdSafe(): string | undefined {
  if (typeof window === 'undefined' || typeof localStorage === 'undefined') {
    return undefined
  }

  try {
    return getGuestId()
  } catch (error) {
    console.error('Failed to get guest ID safely:', error)
    return undefined
  }
}
