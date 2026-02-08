# Phase 0: Research & Technology Decisions

**Feature**: Host Authentication & Spotify Integration
**Date**: 2026-01-13
**Status**: Complete

## Overview

This document consolidates research findings for implementing Spotify OAuth 2.0 authentication with NextAuth.js in a Next.js application. All technical decisions are based on compatibility with the existing stack (Next.js 16.1.1, React 19.2.3, TypeScript 5.x) and constitution requirements.

---

## 1. Testing Framework Selection

### Decision: Vitest + Playwright

**Rationale**:
- **Vitest**: Fast, modern unit testing framework with native ESM support, compatible with Next.js 16
- **Playwright**: Industry-standard for E2E testing, supports OAuth flows, cross-browser testing
- **React Testing Library**: For component integration tests (works with Vitest)

**Alternatives Considered**:
1. **Jest + Cypress**
   - Rejected: Jest's ESM support is still experimental and problematic with Next.js 16+
   - Cypress slower than Playwright for OAuth flows

2. **Jest + Playwright**
   - Rejected: Jest ESM issues with Next.js 16 App Router

**Implementation Plan**:
```bash
npm install -D vitest @vitest/ui @testing-library/react @testing-library/jest-dom
npm install -D @playwright/test
```

**Test Structure**:
- Unit tests: `tests/unit/` using Vitest
- Integration tests: `tests/integration/` using Vitest + React Testing Library
- E2E tests: `tests/e2e/` using Playwright

---

## 2. NextAuth.js Configuration for Spotify OAuth

### Decision: NextAuth.js v5 (Auth.js) with Spotify Provider

**Rationale**:
- Official NextAuth.js supports Next.js 16 App Router
- Built-in Spotify provider with automatic token refresh
- Session management with JWT or database strategies
- TypeScript-first design

**Key Configuration Elements**:

#### 2.1 OAuth Scopes
```typescript
scope: [
  'user-read-private',
  'user-read-email',
  'user-read-playback-state',
  'user-modify-playback-state',
  'user-read-currently-playing',
  'playlist-modify-public',
  'playlist-modify-private'
].join(' ')
```

#### 2.2 Token Storage Strategy
**Decision**: Database session strategy with Supabase

**Rationale**:
- Tokens stored encrypted in Supabase
- Supports token refresh without client interaction
- Complies with security best practices
- Enables revocation and audit logging

**Alternative Considered**:
- JWT strategy: Rejected because tokens would be in browser storage (less secure for sensitive Spotify tokens)

#### 2.3 Token Refresh Flow
NextAuth.js automatically handles token refresh:
```typescript
callbacks: {
  async jwt({ token, account }) {
    // Initial sign in
    if (account) {
      return {
        ...token,
        access_token: account.access_token,
        refresh_token: account.refresh_token,
        expires_at: account.expires_at,
      }
    }

    // Token still valid
    if (Date.now() < token.expires_at * 1000) {
      return token
    }

    // Token expired, refresh
    return refreshAccessToken(token)
  }
}
```

---

## 3. Supabase Schema Design

### Decision: Minimal token storage with audit trail

**Schema**:
```sql
-- Users table (NextAuth.js standard)
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  spotify_user_id VARCHAR(255) UNIQUE NOT NULL,
  email VARCHAR(255),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Accounts table (NextAuth.js standard for OAuth)
CREATE TABLE accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  type VARCHAR(255) NOT NULL,
  provider VARCHAR(255) NOT NULL,
  provider_account_id VARCHAR(255) NOT NULL,
  refresh_token TEXT,
  access_token TEXT,
  expires_at BIGINT,
  token_type VARCHAR(255),
  scope TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(provider, provider_account_id)
);

-- Sessions table (NextAuth.js standard)
CREATE TABLE sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_token VARCHAR(255) UNIQUE NOT NULL,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  expires TIMESTAMP WITH TIME ZONE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Verification tokens (NextAuth.js standard)
CREATE TABLE verification_tokens (
  identifier VARCHAR(255) NOT NULL,
  token VARCHAR(255) UNIQUE NOT NULL,
  expires TIMESTAMP WITH TIME ZONE NOT NULL,
  PRIMARY KEY (identifier, token)
);

-- Indexes for performance
CREATE INDEX idx_accounts_user_id ON accounts(user_id);
CREATE INDEX idx_sessions_user_id ON sessions(user_id);
CREATE INDEX idx_sessions_session_token ON sessions(session_token);
```

**Rationale**:
- Follows NextAuth.js database adapter schema
- Encrypted at rest by Supabase
- `refresh_token` and `access_token` stored as TEXT for Spotify's token format
- Supports future multi-provider authentication
- Indexes on foreign keys for query performance

**Data NOT Stored** (retrieved on-demand from Spotify API):
- Display name
- Profile image URL
- Premium status (verified per-action)
- Country code

---

## 4. Spotify API Client Architecture

### Decision: Layered client with automatic token refresh

**Architecture**:
```
┌─────────────────────────────────┐
│   React Components/API Routes    │
├─────────────────────────────────┤
│   Spotify Client Wrapper         │
│   - verifyPremium()              │
│   - getProfile()                 │
│   - getDevices()                 │
├─────────────────────────────────┤
│   Base HTTP Client               │
│   - Automatic token refresh      │
│   - Rate limit handling          │
│   - Error standardization        │
├─────────────────────────────────┤
│   NextAuth.js Session            │
│   - Token retrieval              │
│   - Token refresh trigger        │
└─────────────────────────────────┘
```

**Base Client Features**:
1. **Automatic Token Refresh**: Intercepts 401 errors, refreshes token via NextAuth.js
2. **Rate Limiting**: Implements exponential backoff for 429 errors
3. **Type Safety**: Full TypeScript definitions for Spotify API responses
4. **Error Handling**: Converts Spotify errors to actionable user messages

**Example Implementation**:
```typescript
class SpotifyClient {
  async getProfile(accessToken: string): Promise<SpotifyProfile> {
    return this.request('/v1/me', accessToken)
  }

  async getDevices(accessToken: string): Promise<SpotifyDevice[]> {
    return this.request('/v1/me/player/devices', accessToken)
  }

  async verifyPremium(accessToken: string): Promise<boolean> {
    const profile = await this.getProfile(accessToken)
    return profile.product === 'premium'
  }

  private async request(endpoint: string, token: string) {
    // Implementation with retry logic, rate limiting, error handling
  }
}
```

---

## 5. Premium Verification Strategy

### Decision: Real-time verification before playback actions

**Implementation Approach**:

#### 5.1 Initial Verification (Login)
- Check premium status during OAuth callback
- Store result in session for UI rendering
- Display upgrade prompt if free tier

#### 5.2 Runtime Verification (Playback Actions)
- Verify premium status before each play/pause/skip action
- Handle downgrade scenario gracefully
- Update session state if status changed

**User Experience Flow**:
```
1. User authenticates with Spotify
2. Check profile.product === 'premium'
3. If free tier:
   - Show welcome screen with upgrade prompt
   - Block session creation
   - Preserve authentication for future upgrade
4. If premium:
   - Allow session creation
   - Enable all playback controls
5. On each playback action:
   - Re-verify premium status
   - If downgraded → disable controls + show upgrade UI
```

**API Endpoint Design**:
```typescript
// GET /api/spotify/profile
{
  display_name: string
  email: string
  images: Array<{url: string}>
  product: 'premium' | 'free'  // Key field
  country: string
}
```

---

## 6. Device Detection & Selection

### Decision: Polling-based device detection with user guidance

**Rationale**:
- Spotify doesn't provide real-time device events
- Polling `/v1/me/player/devices` every 10s when on device selection screen
- Clear UX for connecting devices

**Implementation Strategy**:

#### 6.1 Device Detection Flow
```typescript
// GET /api/spotify/devices
{
  devices: Array<{
    id: string
    is_active: boolean
    is_private_session: boolean
    name: string
    type: string  // Computer, Smartphone, Speaker
    volume_percent: number
  }>
}
```

#### 6.2 No Active Device UX
**Constitution Requirement**: "Must show visual guide with device selection instructions"

**UI Components**:
1. **Empty State Card**:
   - Icon: Spotify logo with connection indicator
   - Heading: "No Active Spotify Device Found"
   - Message: "Open Spotify on any of your devices and start playing a song to connect"

2. **Available Devices List**:
   - Display all detected devices (active or inactive)
   - Show device type icons (computer, phone, speaker)
   - Highlight active device

3. **Connection Instructions**:
   - Step-by-step guide with screenshots
   - QR code linking to Spotify download page
   - "Refresh Devices" button

**Error Handling**:
```typescript
if (devices.length === 0) {
  return {
    error: 'NO_DEVICES_FOUND',
    message: 'No Spotify devices detected. Please open Spotify on your phone, computer, or speaker.',
    action: 'SHOW_DEVICE_GUIDE'
  }
}

if (!devices.some(d => d.is_active)) {
  return {
    error: 'NO_ACTIVE_DEVICE',
    message: 'Devices found but none are active. Start playing music on one of your devices.',
    devices: devices,
    action: 'SHOW_DEVICE_SELECTOR'
  }
}
```

---

## 7. Security Considerations

### 7.1 Token Security
- **Storage**: Encrypted at rest in Supabase PostgreSQL
- **Transmission**: HTTPS only (enforced by NextAuth.js)
- **Scope Limitation**: Request only necessary permissions
- **Rotation**: Automatic token refresh every 60 minutes

### 7.2 Session Security
- **Session Duration**: 30 days default (configurable)
- **CSRF Protection**: Built into NextAuth.js
- **Secure Cookies**: httpOnly, secure, sameSite flags
- **Session Invalidation**: Logout clears both client and server sessions

### 7.3 Environment Variables
```env
SPOTIFY_CLIENT_ID=your_client_id
SPOTIFY_CLIENT_SECRET=your_client_secret
NEXTAUTH_SECRET=random_32_char_string
NEXTAUTH_URL=http://localhost:3000  # Production: https://your-domain.com
SUPABASE_URL=your_supabase_url
SUPABASE_ANON_KEY=your_anon_key
```

**Security Notes**:
- `SPOTIFY_CLIENT_SECRET` never exposed to client
- `NEXTAUTH_SECRET` generates unique session encryption keys
- Supabase RLS policies restrict token access to authenticated users

---

## 8. Error Handling & User Feedback

### Decision: Actionable error messages with recovery paths

**Error Categories**:

| Error Type | User Message | Recovery Action |
|------------|--------------|-----------------|
| Invalid credentials | "Unable to sign in. Please try again." | Retry login |
| Token expired | "Session expired. Please sign in again." | Redirect to login |
| Not Premium | "Spotify Premium required. Upgrade your account to continue." | Show upgrade link |
| No active device | "No active Spotify device found. Open Spotify on your device." | Show device guide |
| API rate limit | "Too many requests. Please wait a moment." | Retry with backoff |
| Network error | "Connection lost. Retrying..." | Auto-retry |
| Unknown error | "Something went wrong. Please try again later." | Contact support |

**Implementation Pattern**:
```typescript
try {
  const profile = await spotifyClient.getProfile(token)
} catch (error) {
  if (error instanceof SpotifyAPIError) {
    switch (error.code) {
      case 'NOT_PREMIUM':
        return <UpgradePrompt />
      case 'NO_ACTIVE_DEVICE':
        return <DeviceSelector />
      // ... other cases
    }
  }
  throw error  // Unhandled errors go to error boundary
}
```

---

## 9. Performance Optimization

### 9.1 Token Refresh Strategy
- **Proactive Refresh**: Refresh token 5 minutes before expiry
- **Background Refresh**: Use Next.js middleware for silent refresh
- **Cache**: Store refreshed token in session immediately

### 9.2 API Call Optimization
- **Profile Caching**: Cache profile data in session for 5 minutes
- **Device Polling**: Only poll when user is on device selection screen
- **Parallel Requests**: Fetch profile + devices in parallel during auth

### 9.3 Next.js Optimizations
- **Route Handlers**: Use App Router API routes for server-side API calls
- **Middleware**: Check authentication at edge before rendering
- **Server Components**: Render profile UI on server when possible

---

## 10. Testing Strategy

### 10.1 Unit Tests (Vitest)
**Coverage**:
- Spotify API client methods
- Token refresh logic
- Premium verification function
- Error transformation utilities

**Example**:
```typescript
// tests/unit/lib/spotify/client.test.ts
describe('SpotifyClient', () => {
  it('should verify premium status correctly', async () => {
    const client = new SpotifyClient()
    const isPremium = await client.verifyPremium(mockToken)
    expect(isPremium).toBe(true)
  })
})
```

### 10.2 Integration Tests (React Testing Library + Vitest)
**Coverage**:
- Login flow components
- Profile display with mock data
- Device selector interaction
- Error state rendering

**Example**:
```typescript
// tests/integration/auth/login.test.tsx
describe('Login Flow', () => {
  it('should redirect to Spotify OAuth', async () => {
    render(<LoginButton />)
    const button = screen.getByRole('button', { name: /sign in with spotify/i })
    await userEvent.click(button)
    expect(window.location.href).toContain('accounts.spotify.com')
  })
})
```

### 10.3 E2E Tests (Playwright)
**Coverage**:
- Complete OAuth flow (with test Spotify account)
- Premium verification blocking
- Device detection
- Session persistence

**Example**:
```typescript
// tests/e2e/auth.spec.ts
test('should complete OAuth flow for premium user', async ({ page }) => {
  await page.goto('/login')
  await page.click('button:has-text("Sign in with Spotify")')
  // Fill Spotify credentials
  await page.fill('input[name="username"]', process.env.TEST_SPOTIFY_EMAIL)
  await page.fill('input[name="password"]', process.env.TEST_SPOTIFY_PASSWORD)
  await page.click('button[type="submit"]')
  // Verify redirect to profile
  await expect(page).toHaveURL('/profile')
})
```

---

## 11. Documentation & Developer Experience

### 11.1 Required Documentation
1. **README.md**: Setup instructions for local development
2. **Environment Setup Guide**: Spotify App registration, Supabase configuration
3. **API Documentation**: Internal API routes and usage
4. **Testing Guide**: Running tests, adding new test cases

### 11.2 Code Quality
- **TypeScript**: Strict mode enabled
- **ESLint**: Next.js recommended config
- **Prettier**: Consistent formatting
- **Husky**: Pre-commit hooks for linting and tests

---

## 12. Deployment Considerations

### 12.1 Environment Configuration
**Development**:
- `NEXTAUTH_URL=http://localhost:3000`
- Spotify redirect URI: `http://localhost:3000/api/auth/callback/spotify`

**Production**:
- `NEXTAUTH_URL=https://spotifysync.app` (example)
- Spotify redirect URI: `https://spotifysync.app/api/auth/callback/spotify`
- HTTPS enforced
- Environment variables in Vercel/hosting platform

### 12.2 Spotify App Configuration
**Required Settings**:
1. Redirect URIs: Both dev and prod URLs
2. App type: Web application
3. Requested scopes: All 7 scopes from spec
4. Bundle ID: N/A (web only)

### 12.3 Supabase Configuration
- Enable database encryption
- Configure Row Level Security (RLS) policies:
  ```sql
  -- Users can only read their own tokens
  CREATE POLICY "Users can view own account"
    ON accounts FOR SELECT
    USING (auth.uid() = user_id);
  ```

---

## Appendix: External Resources

### Spotify API Documentation
- [Authorization Guide](https://developer.spotify.com/documentation/web-api/concepts/authorization)
- [Web API Reference](https://developer.spotify.com/documentation/web-api)
- [Rate Limiting](https://developer.spotify.com/documentation/web-api/concepts/rate-limits)

### NextAuth.js Documentation
- [Getting Started](https://next-auth.js.org/getting-started/introduction)
- [Spotify Provider](https://next-auth.js.org/providers/spotify)
- [Database Adapters](https://next-auth.js.org/adapters/overview)

### Testing Resources
- [Vitest Documentation](https://vitest.dev/)
- [Playwright for Next.js](https://playwright.dev/docs/test-runners)
- [Testing Library](https://testing-library.com/docs/react-testing-library/intro/)

---

**Status**: All NEEDS CLARIFICATION items resolved. Ready for Phase 1 (Design & Contracts).
