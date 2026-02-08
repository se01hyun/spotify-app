/**
 * Session Management Module
 * Feature: 002-session-guest
 */

// Code generation utilities
export {
  generateCode,
  generateUniqueCode,
  isValidCodeFormat,
  normalizeCode
} from './code-generator'

// Session service functions
export {
  createSession,
  endSession,
  findSessionByCode,
  getSessionWithParticipants,
  getSessionPublicInfo,
  updateSessionActivity
} from './service'

// TypeScript types
export type {
  Session,
  SessionStatus,
  Participant,
  ParticipantRole,
  SessionEvent,
  SessionEventType,
  SessionWithParticipants,
  SessionPublicInfo,
  JoinSessionRequest,
  JoinSessionResponse,
  SessionError,
  CreateSessionRequest
} from './types'
