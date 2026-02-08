// Database types for Supabase tables
// Based on data-model.md Section 3.1

export interface User {
  id: string
  spotify_user_id: string
  email: string | null
  created_at: string  // ISO 8601
  updated_at: string  // ISO 8601
}

export interface Account {
  id: string
  user_id: string
  type: 'oauth'
  provider: 'spotify'
  provider_account_id: string
  refresh_token: string | null
  access_token: string | null
  expires_at: number | null  // Unix timestamp
  token_type: string | null
  scope: string | null
  id_token: string | null
  session_state: string | null
  created_at: string  // ISO 8601
  updated_at: string  // ISO 8601
}

export interface Session {
  id: string
  session_token: string
  user_id: string
  expires: string  // ISO 8601
  created_at: string  // ISO 8601
}

export interface VerificationToken {
  identifier: string
  token: string
  expires: string  // ISO 8601
}

// Database query result types
export type DbResult<T> = {
  data: T | null
  error: Error | null
}

export type DbListResult<T> = {
  data: T[] | null
  error: Error | null
}
