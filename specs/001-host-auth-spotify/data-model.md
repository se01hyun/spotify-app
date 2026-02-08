# Data Model: Host Authentication & Spotify Integration

**Feature**: 001-host-auth-spotify
**Date**: 2026-01-13
**Status**: Phase 1 - Design Complete

## Overview

This data model defines the database schema, entity relationships, validation rules, and state transitions for host authentication and Spotify integration. The design follows NextAuth.js conventions and optimizes for minimal data storage with on-demand API retrieval.

---

## 1. Database Schema (Supabase PostgreSQL)

### 1.1 Users Table

Represents authenticated host users.

```sql
CREATE TABLE users (
  -- Primary Key
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  -- Spotify Integration
  spotify_user_id VARCHAR(255) UNIQUE NOT NULL,
  email VARCHAR(255),

  -- Metadata
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

-- Indexes
CREATE UNIQUE INDEX idx_users_spotify_id ON users(spotify_user_id);
CREATE INDEX idx_users_email ON users(email);
```

**Field Descriptions**:
- `id`: Internal UUID for referencing user across application
- `spotify_user_id`: Spotify's unique user identifier (from OAuth profile)
- `email`: User's email from Spotify (nullable for privacy)
- `created_at`: First authentication timestamp
- `updated_at`: Last profile update timestamp

**Validation Rules**:
- `spotify_user_id`: Must be unique, non-empty string
- `email`: Valid email format or NULL
- `created_at`, `updated_at`: Cannot be in the future

---

### 1.2 Accounts Table

Stores OAuth provider credentials (NextAuth.js standard).

```sql
CREATE TABLE accounts (
  -- Primary Key
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  -- User Relationship
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,

  -- OAuth Provider Info
  type VARCHAR(255) NOT NULL DEFAULT 'oauth',
  provider VARCHAR(255) NOT NULL DEFAULT 'spotify',
  provider_account_id VARCHAR(255) NOT NULL,

  -- Tokens (Encrypted at Rest)
  refresh_token TEXT,
  access_token TEXT,
  expires_at BIGINT,  -- Unix timestamp (seconds)
  token_type VARCHAR(255) DEFAULT 'Bearer',
  scope TEXT,
  id_token TEXT,
  session_state TEXT,

  -- Metadata
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,

  -- Constraints
  UNIQUE(provider, provider_account_id)
);

-- Indexes
CREATE INDEX idx_accounts_user_id ON accounts(user_id);
CREATE UNIQUE INDEX idx_accounts_provider_account ON accounts(provider, provider_account_id);
```

**Field Descriptions**:
- `user_id`: Foreign key to users table
- `provider`: Always 'spotify' for this feature
- `provider_account_id`: Spotify's user ID (same as `users.spotify_user_id`)
- `refresh_token`: OAuth refresh token (never expires for Spotify)
- `access_token`: OAuth access token (expires after 1 hour)
- `expires_at`: Unix timestamp when access_token expires
- `scope`: Space-separated OAuth scopes granted

**Validation Rules**:
- `user_id`: Must reference existing user
- `provider`: Must be 'spotify'
- `expires_at`: Must be future timestamp at creation
- `refresh_token`: Required for Spotify OAuth
- `access_token`: Required, non-empty

**Security**:
- Tokens encrypted at rest by Supabase
- Row Level Security (RLS) policies restrict access to own account only

---

### 1.3 Sessions Table

Tracks active user sessions (NextAuth.js standard).

```sql
CREATE TABLE sessions (
  -- Primary Key
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  -- Session Token
  session_token VARCHAR(255) UNIQUE NOT NULL,

  -- User Relationship
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,

  -- Expiration
  expires TIMESTAMP WITH TIME ZONE NOT NULL,

  -- Metadata
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

-- Indexes
CREATE UNIQUE INDEX idx_sessions_token ON sessions(session_token);
CREATE INDEX idx_sessions_user_id ON sessions(user_id);
CREATE INDEX idx_sessions_expires ON sessions(expires);
```

**Field Descriptions**:
- `session_token`: Unique token stored in httpOnly cookie
- `user_id`: Foreign key to users table
- `expires`: Session expiration timestamp (default: 30 days)

**Validation Rules**:
- `session_token`: Must be unique, non-empty
- `expires`: Must be in the future
- `user_id`: Must reference existing user

**Cleanup Strategy**:
- Cron job to delete expired sessions daily
- On user logout, delete session immediately

---

### 1.4 Verification Tokens Table

Handles email verification and password reset flows (NextAuth.js standard, future-proofing).

```sql
CREATE TABLE verification_tokens (
  -- Composite Primary Key
  identifier VARCHAR(255) NOT NULL,
  token VARCHAR(255) UNIQUE NOT NULL,

  -- Expiration
  expires TIMESTAMP WITH TIME ZONE NOT NULL,

  PRIMARY KEY (identifier, token)
);

-- Indexes
CREATE UNIQUE INDEX idx_verification_tokens_token ON verification_tokens(token);
```

**Field Descriptions**:
- `identifier`: Email address or user identifier
- `token`: Unique verification token
- `expires`: Token expiration (typically 24 hours)

**Validation Rules**:
- `token`: Must be unique, cryptographically secure
- `expires`: Must be in the future

**Note**: Not used in initial OAuth implementation but required by NextAuth.js schema.

---

## 2. Entity Relationships

```
┌─────────────────┐
│     users       │
│  (Host Users)   │
├─────────────────┤
│ id (PK)         │
│ spotify_user_id │◄────────┐
│ email           │         │
│ created_at      │         │
│ updated_at      │         │
└─────────────────┘         │
        │                   │
        │ 1:N               │
        │                   │
        ▼                   │
┌─────────────────┐         │
│    accounts     │         │
│ (OAuth Tokens)  │         │
├─────────────────┤         │
│ id (PK)         │         │
│ user_id (FK)    │─────────┘
│ provider        │
│ access_token    │
│ refresh_token   │
│ expires_at      │
└─────────────────┘
        │
        │ 1:N
        │
        ▼
┌─────────────────┐
│    sessions     │
│ (Active Auth)   │
├─────────────────┤
│ id (PK)         │
│ session_token   │
│ user_id (FK)    │
│ expires         │
└─────────────────┘
```

**Relationships**:
1. **User → Account**: One-to-Many (supports future multi-provider, but currently 1:1 for Spotify)
2. **User → Session**: One-to-Many (multiple devices can have active sessions)

---

## 3. TypeScript Types

### 3.1 Database Types

```typescript
// types/database.ts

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
```

---

### 3.2 Spotify API Types

```typescript
// types/spotify.ts

export interface SpotifyProfile {
  id: string  // Spotify user ID
  display_name: string
  email: string
  images: Array<{
    url: string
    height: number | null
    width: number | null
  }>
  product: 'premium' | 'free' | 'open'
  country: string
  external_urls: {
    spotify: string
  }
}

export interface SpotifyDevice {
  id: string | null
  is_active: boolean
  is_private_session: boolean
  is_restricted: boolean
  name: string
  type: 'Computer' | 'Smartphone' | 'Speaker' | 'TV' | 'Unknown'
  volume_percent: number | null
}

export interface SpotifyTokens {
  access_token: string
  token_type: 'Bearer'
  scope: string
  expires_in: number  // Seconds (3600 for Spotify)
  refresh_token: string
}

export interface SpotifyError {
  error: {
    status: number
    message: string
  }
}
```

---

### 3.3 Application Types

```typescript
// types/auth.ts

export interface AuthSession {
  user: {
    id: string
    spotify_user_id: string
    email: string | null
  }
  access_token: string
  expires_at: number
  error?: 'RefreshAccessTokenError'
}

export interface HostProfile {
  display_name: string
  email: string
  profile_image_url: string | null
  is_premium: boolean
  country: string
  spotify_url: string
}

export type AuthStatus = 'authenticated' | 'unauthenticated' | 'loading'

export type PremiumStatus = 'premium' | 'free' | 'unknown'

export interface DeviceStatus {
  has_devices: boolean
  active_device: SpotifyDevice | null
  available_devices: SpotifyDevice[]
}
```

---

## 4. Validation Rules

### 4.1 User Creation
```typescript
const userSchema = z.object({
  spotify_user_id: z.string().min(1, 'Spotify user ID required'),
  email: z.string().email('Invalid email').nullable(),
})
```

### 4.2 Account Creation
```typescript
const accountSchema = z.object({
  user_id: z.string().uuid('Invalid user ID'),
  provider: z.literal('spotify'),
  provider_account_id: z.string().min(1, 'Provider account ID required'),
  access_token: z.string().min(1, 'Access token required'),
  refresh_token: z.string().min(1, 'Refresh token required'),
  expires_at: z.number().int().positive('Expires at must be positive'),
  scope: z.string().min(1, 'Scope required'),
})
```

### 4.3 Session Creation
```typescript
const sessionSchema = z.object({
  session_token: z.string().min(32, 'Session token too short'),
  user_id: z.string().uuid('Invalid user ID'),
  expires: z.date().refine(date => date > new Date(), {
    message: 'Expiration must be in the future',
  }),
})
```

### 4.4 Spotify Profile Validation
```typescript
const spotifyProfileSchema = z.object({
  id: z.string().min(1, 'Spotify ID required'),
  display_name: z.string().min(1, 'Display name required'),
  email: z.string().email('Invalid email'),
  product: z.enum(['premium', 'free', 'open']),
  images: z.array(z.object({
    url: z.string().url('Invalid image URL'),
    height: z.number().nullable(),
    width: z.number().nullable(),
  })),
})
```

---

## 5. State Transitions

### 5.1 Authentication State Machine

```
┌──────────────┐
│              │
│ Unauthenticated
│              │
└──────┬───────┘
       │
       │ Click "Sign in with Spotify"
       ▼
┌──────────────┐
│              │
│  OAuth Flow  │
│ (Spotify)    │
│              │
└──────┬───────┘
       │
       │ Authorization Code Received
       ▼
┌──────────────┐
│              │
│ Token        │
│ Exchange     │
│              │
└──────┬───────┘
       │
       │ Tokens + Profile Retrieved
       ▼
┌──────────────┐
│              │
│ Premium      │
│ Verification │
│              │
└──────┬───────┘
       │
       ├─────► Premium ──────► Authenticated (Active Session)
       │                              │
       │                              │ Token Expires (1hr)
       │                              ▼
       │                      ┌──────────────┐
       │                      │   Refresh    │
       │                      │   Token      │
       │                      └──────┬───────┘
       │                             │
       │                             │ Success
       │                             └────► Back to Authenticated
       │
       └─────► Free Tier ────► Authenticated (Limited)
                                      │
                                      └─────► Show Upgrade Prompt
```

### 5.2 Premium Status States

| State | Can Create Session | Can Control Playback | UI Behavior |
|-------|-------------------|---------------------|-------------|
| **Premium Active** | ✅ Yes | ✅ Yes | Full access |
| **Premium Expired** | ❌ No | ❌ No | Show upgrade prompt, preserve auth |
| **Free Tier** | ❌ No | ❌ No | Show upgrade prompt, allow browsing |
| **Premium Unknown** | ❌ No | ❌ No | Show verification loading |

### 5.3 Device State Transitions

```
┌──────────────┐
│              │
│ Check        │
│ Devices      │
│              │
└──────┬───────┘
       │
       ├─────► No Devices Found
       │              │
       │              └─────► Show Device Guide
       │                            │
       │                            │ User Opens Spotify
       │                            ▼
       │                     ┌──────────────┐
       │                     │  Poll for    │
       │                     │  Devices     │
       │                     └──────┬───────┘
       │                            │
       │                            │ Devices Detected
       │                            └─────► Available (Inactive)
       │
       └─────► Devices Found (No Active)
                      │
                      └─────► Show Device Selector
                                    │
                                    │ User Selects + Plays
                                    ▼
                             ┌──────────────┐
                             │   Active     │
                             │   Device     │
                             │   Ready      │
                             └──────────────┘
                                    │
                                    └─────► Allow Session Creation
```

---

## 6. Data Flow Diagrams

### 6.1 OAuth Login Flow

```
┌─────────┐                ┌─────────────┐              ┌──────────┐              ┌──────────┐
│ Browser │                │  Next.js    │              │ Spotify  │              │ Supabase │
│         │                │  Backend    │              │  OAuth   │              │          │
└────┬────┘                └──────┬──────┘              └─────┬────┘              └────┬─────┘
     │                            │                           │                        │
     │ 1. Click Login             │                           │                        │
     ├──────────────────────────► │                           │                        │
     │                            │                           │                        │
     │                            │ 2. Generate OAuth URL     │                        │
     │                            ├──────────────────────────►│                        │
     │                            │                           │                        │
     │ 3. Redirect to Spotify     │                           │                        │
     │◄───────────────────────────┤                           │                        │
     │                            │                           │                        │
     │ 4. User authorizes         │                           │                        │
     ├────────────────────────────┼──────────────────────────►│                        │
     │                            │                           │                        │
     │ 5. Callback w/ auth code   │                           │                        │
     │◄───────────────────────────┼───────────────────────────┤                        │
     │                            │                           │                        │
     │ 6. Exchange code for tokens│                           │                        │
     ├──────────────────────────► │──────────────────────────►│                        │
     │                            │                           │                        │
     │                            │ 7. Return tokens + profile│                        │
     │                            │◄──────────────────────────┤                        │
     │                            │                           │                        │
     │                            │ 8. Store user + account   │                        │
     │                            ├──────────────────────────────────────────────────► │
     │                            │                           │                        │
     │                            │ 9. Create session         │                        │
     │                            ├──────────────────────────────────────────────────► │
     │                            │                           │                        │
     │ 10. Set session cookie     │                           │                        │
     │◄───────────────────────────┤                           │                        │
     │                            │                           │                        │
     │ 11. Redirect to profile    │                           │                        │
     │◄───────────────────────────┤                           │                        │
     │                            │                           │                        │
```

### 6.2 Profile Data Retrieval Flow

```
┌─────────┐                ┌─────────────┐              ┌──────────┐              ┌──────────┐
│ Browser │                │  Next.js    │              │ Spotify  │              │ Supabase │
│         │                │  API Route  │              │  Web API │              │          │
└────┬────┘                └──────┬──────┘              └─────┬────┘              └────┬─────┘
     │                            │                           │                        │
     │ 1. GET /api/spotify/profile│                           │                        │
     ├──────────────────────────► │                           │                        │
     │                            │                           │                        │
     │                            │ 2. Get session token      │                        │
     │                            ├──────────────────────────────────────────────────► │
     │                            │                           │                        │
     │                            │ 3. Return user + account  │                        │
     │                            │◄──────────────────────────────────────────────────┤
     │                            │                           │                        │
     │                            │ 4. Check token expiry     │                        │
     │                            │   (If expired, refresh)   │                        │
     │                            │                           │                        │
     │                            │ 5. GET /v1/me             │                        │
     │                            ├──────────────────────────►│                        │
     │                            │                           │                        │
     │                            │ 6. Return profile         │                        │
     │                            │◄──────────────────────────┤                        │
     │                            │                           │                        │
     │ 7. Return profile JSON     │                           │                        │
     │◄───────────────────────────┤                           │                        │
     │                            │                           │                        │
```

---

## 7. Data Retention & Privacy

### 7.1 Data Storage Policy

| Data Type | Stored in DB | Retention Period | Justification |
|-----------|--------------|------------------|---------------|
| User ID | ✅ Yes | Permanent (until account deletion) | Required for authentication |
| Spotify User ID | ✅ Yes | Permanent | Required for API calls |
| Access Token | ✅ Yes | Until expiry (1 hour) | Required for API authorization |
| Refresh Token | ✅ Yes | Permanent (until revoked) | Required for token refresh |
| Email | ✅ Yes (nullable) | Permanent | Optional contact info |
| Display Name | ❌ No | Fetched on-demand | Reduces stale data |
| Profile Image | ❌ No | Fetched on-demand | External URL, may change |
| Premium Status | ❌ No | Verified per-action | Real-time accuracy required |
| Country Code | ❌ No | Fetched on-demand | Privacy consideration |

### 7.2 Data Deletion (GDPR Compliance)

**User-Initiated Deletion**:
```typescript
// DELETE /api/auth/delete-account
async function deleteAccount(userId: string) {
  // 1. Revoke Spotify tokens (if possible)
  await revokeSpotifyTokens(userId)

  // 2. Delete related records (CASCADE handles this)
  await db.users.delete({ where: { id: userId } })

  // Cascade deletes:
  // - accounts (tokens)
  // - sessions (active sessions)
  // - future: session_history, song_requests
}
```

**Retention After Deletion**:
- All personal data deleted immediately
- Anonymous session analytics retained (no user identifiers)
- Aggregate statistics retained for product improvement

---

## 8. Performance Considerations

### 8.1 Database Indexes

**Query Patterns**:
1. **Frequent**: Get user by session token
   - Index: `sessions.session_token` (unique)

2. **Frequent**: Get account by user ID
   - Index: `accounts.user_id`

3. **Moderate**: Get user by Spotify ID
   - Index: `users.spotify_user_id` (unique)

4. **Rare**: Cleanup expired sessions
   - Index: `sessions.expires`

**Index Strategy**:
- Primary keys automatically indexed
- Foreign keys indexed for JOIN performance
- Session token indexed for auth middleware performance

### 8.2 Caching Strategy

**Session Cache** (5 minutes):
```typescript
// Cache profile data in session
session.user.profile = {
  display_name: '...',
  profile_image_url: '...',
  is_premium: true,
  fetched_at: Date.now()
}
```

**Token Refresh Cache** (55 minutes):
```typescript
// Proactively refresh 5 minutes before expiry
if (tokenExpiresAt - Date.now() < 5 * 60 * 1000) {
  await refreshToken()
}
```

---

## 9. Migration Scripts

### 9.1 Initial Schema Setup

```sql
-- Run this script to set up the database schema

BEGIN;

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create users table
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  spotify_user_id VARCHAR(255) UNIQUE NOT NULL,
  email VARCHAR(255),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

-- Create accounts table
CREATE TABLE accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type VARCHAR(255) NOT NULL DEFAULT 'oauth',
  provider VARCHAR(255) NOT NULL DEFAULT 'spotify',
  provider_account_id VARCHAR(255) NOT NULL,
  refresh_token TEXT,
  access_token TEXT,
  expires_at BIGINT,
  token_type VARCHAR(255) DEFAULT 'Bearer',
  scope TEXT,
  id_token TEXT,
  session_state TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
  UNIQUE(provider, provider_account_id)
);

-- Create sessions table
CREATE TABLE sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_token VARCHAR(255) UNIQUE NOT NULL,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires TIMESTAMP WITH TIME ZONE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

-- Create verification_tokens table
CREATE TABLE verification_tokens (
  identifier VARCHAR(255) NOT NULL,
  token VARCHAR(255) UNIQUE NOT NULL,
  expires TIMESTAMP WITH TIME ZONE NOT NULL,
  PRIMARY KEY (identifier, token)
);

-- Create indexes
CREATE UNIQUE INDEX idx_users_spotify_id ON users(spotify_user_id);
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_accounts_user_id ON accounts(user_id);
CREATE UNIQUE INDEX idx_accounts_provider_account ON accounts(provider, provider_account_id);
CREATE UNIQUE INDEX idx_sessions_token ON sessions(session_token);
CREATE INDEX idx_sessions_user_id ON sessions(user_id);
CREATE INDEX idx_sessions_expires ON sessions(expires);
CREATE UNIQUE INDEX idx_verification_tokens_token ON verification_tokens(token);

-- Create updated_at trigger function
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
   NEW.updated_at = NOW();
   RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply updated_at trigger to tables
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_accounts_updated_at BEFORE UPDATE ON accounts
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

COMMIT;
```

### 9.2 Row Level Security Policies

```sql
-- Enable RLS
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE sessions ENABLE ROW LEVEL SECURITY;

-- Users can only view their own data
CREATE POLICY "Users can view own profile"
  ON users FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "Users can view own account"
  ON accounts FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can view own sessions"
  ON sessions FOR SELECT
  USING (auth.uid() = user_id);

-- Service role can manage all data (for NextAuth.js)
CREATE POLICY "Service role full access - users"
  ON users FOR ALL
  USING (auth.role() = 'service_role');

CREATE POLICY "Service role full access - accounts"
  ON accounts FOR ALL
  USING (auth.role() = 'service_role');

CREATE POLICY "Service role full access - sessions"
  ON sessions FOR ALL
  USING (auth.role() = 'service_role');
```

---

## 10. Future Considerations

### 10.1 Session History (Future Feature)
```sql
-- For "DJ of the Day" analytics
CREATE TABLE session_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  host_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  session_code VARCHAR(10) NOT NULL,
  started_at TIMESTAMP WITH TIME ZONE NOT NULL,
  ended_at TIMESTAMP WITH TIME ZONE,
  total_songs INTEGER DEFAULT 0,
  total_guests INTEGER DEFAULT 0
);
```

### 10.2 Multi-Provider Support (Future)
- Schema already supports multiple OAuth providers
- Add providers: Google (for guests), Apple (for guests)
- User can link multiple accounts

### 10.3 Offline Support
- Cache profile data in IndexedDB (browser)
- Queue playback actions when offline
- Sync when connection restored

---

**Status**: Data model complete. Ready for API contract generation (Phase 1 continuation).
