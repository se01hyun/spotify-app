# Quickstart Guide: Host Authentication & Spotify Integration

**Feature**: 001-host-auth-spotify
**Last Updated**: 2026-01-13

This guide will help you set up and implement the Spotify OAuth authentication feature for SpotifySync hosts.

---

## Table of Contents

1. [Prerequisites](#prerequisites)
2. [Environment Setup](#environment-setup)
3. [Database Setup](#database-setup)
4. [NextAuth.js Configuration](#nextauthjs-configuration)
5. [Spotify API Client](#spotify-api-client)
6. [UI Components](#ui-components)
7. [Testing](#testing)
8. [Troubleshooting](#troubleshooting)

---

## Prerequisites

### Required Accounts
- **Spotify Developer Account**: [developer.spotify.com](https://developer.spotify.com)
- **Supabase Account**: [supabase.com](https://supabase.com)
- **Spotify Premium** (for testing): Required to test host features

### Development Environment
```json
{
  "node": ">=18.x",
  "npm": ">=9.x",
  "next": "16.1.1",
  "react": "19.2.3",
  "typescript": "^5"
}
```

---

## Environment Setup

### Step 1: Create Spotify Application

1. Go to [Spotify Developer Dashboard](https://developer.spotify.com/dashboard)
2. Click "Create App"
3. Fill in details:
   - **App Name**: SpotifySync (Development)
   - **App Description**: Collaborative music queueing for gatherings
   - **Redirect URIs**:
     ```
     http://localhost:3000/api/auth/callback/spotify
     ```
   - **Which API/SDKs are you planning to use?**: Web API

4. Save and note your **Client ID** and **Client Secret**

### Step 2: Configure Redirect URIs

In your Spotify app settings, add redirect URIs for each environment:

**Development**:
```
http://localhost:3000/api/auth/callback/spotify
```

**Production** (example):
```
https://spotifysync.app/api/auth/callback/spotify
```

### Step 3: Create Environment Variables

Create `.env.local` in the project root:

```bash
# Spotify OAuth
SPOTIFY_CLIENT_ID=your_spotify_client_id_here
SPOTIFY_CLIENT_SECRET=your_spotify_client_secret_here

# NextAuth.js
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=generate_with_openssl_rand_base64_32

# Supabase
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key
```

**Generate NEXTAUTH_SECRET**:
```bash
openssl rand -base64 32
```

---

## Database Setup

### Step 1: Create Supabase Project

1. Go to [supabase.com](https://supabase.com/dashboard)
2. Click "New Project"
3. Note your project URL and keys

### Step 2: Run Migration Script

In Supabase SQL Editor, run the migration script from `data-model.md`:

```sql
-- See specs/001-host-auth-spotify/data-model.md Section 9.1
-- Copy and paste the entire migration script
```

Or use the Supabase CLI:

```bash
# Install Supabase CLI
npm install -g supabase

# Login
supabase login

# Link project
supabase link --project-ref your-project-ref

# Run migration (create this file first)
supabase db push
```

### Step 3: Verify Tables

Check that these tables exist:
- ✅ `users`
- ✅ `accounts`
- ✅ `sessions`
- ✅ `verification_tokens`

---

## NextAuth.js Configuration

### Step 1: Install Dependencies

```bash
cd my-app
npm install next-auth@beta @auth/supabase-adapter
npm install -D @types/next-auth
```

**Note**: Use NextAuth.js v5 (beta) for Next.js 16 App Router support.

### Step 2: Create NextAuth Configuration

**File**: `my-app/lib/auth/nextauth.ts`

```typescript
import NextAuth from 'next-auth'
import SpotifyProvider from 'next-auth/providers/spotify'
import { SupabaseAdapter } from '@auth/supabase-adapter'
import { createClient } from '@supabase/supabase-js'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

// Spotify OAuth scopes
const SPOTIFY_SCOPES = [
  'user-read-private',
  'user-read-email',
  'user-read-playback-state',
  'user-modify-playback-state',
  'user-read-currently-playing',
  'playlist-modify-public',
  'playlist-modify-private',
].join(' ')

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: SupabaseAdapter(supabase),
  providers: [
    SpotifyProvider({
      clientId: process.env.SPOTIFY_CLIENT_ID!,
      clientSecret: process.env.SPOTIFY_CLIENT_SECRET!,
      authorization: {
        params: {
          scope: SPOTIFY_SCOPES,
        },
      },
    }),
  ],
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
      if (token.expires_at && Date.now() < token.expires_at * 1000) {
        return token
      }

      // Token expired, refresh
      return await refreshAccessToken(token)
    },
    async session({ session, token }) {
      session.user.id = token.sub!
      session.access_token = token.access_token
      session.error = token.error
      return session
    },
  },
  pages: {
    signIn: '/login',
    error: '/auth/error',
  },
})

async function refreshAccessToken(token: any) {
  try {
    const response = await fetch('https://accounts.spotify.com/api/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        grant_type: 'refresh_token',
        refresh_token: token.refresh_token,
        client_id: process.env.SPOTIFY_CLIENT_ID!,
        client_secret: process.env.SPOTIFY_CLIENT_SECRET!,
      }),
    })

    const refreshedTokens = await response.json()

    if (!response.ok) {
      throw refreshedTokens
    }

    return {
      ...token,
      access_token: refreshedTokens.access_token,
      expires_at: Math.floor(Date.now() / 1000 + refreshedTokens.expires_in),
      refresh_token: refreshedTokens.refresh_token ?? token.refresh_token,
    }
  } catch (error) {
    console.error('Error refreshing access token:', error)
    return {
      ...token,
      error: 'RefreshAccessTokenError',
    }
  }
}
```

### Step 3: Create API Route

**File**: `my-app/app/api/auth/[...nextauth]/route.ts`

```typescript
import { handlers } from '@/lib/auth/nextauth'

export const { GET, POST } = handlers
```

### Step 4: Create Middleware

**File**: `my-app/middleware.ts`

```typescript
import { auth } from '@/lib/auth/nextauth'

export default auth((req) => {
  const isAuthenticated = !!req.auth
  const isAuthPage = req.nextUrl.pathname.startsWith('/login')

  if (!isAuthenticated && !isAuthPage) {
    return Response.redirect(new URL('/login', req.nextUrl))
  }

  if (isAuthenticated && isAuthPage) {
    return Response.redirect(new URL('/profile', req.nextUrl))
  }
})

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico).*)'],
}
```

---

## Spotify API Client

### Step 1: Create Base Client

**File**: `my-app/lib/spotify/client.ts`

```typescript
import { auth } from '@/lib/auth/nextauth'

const SPOTIFY_API_BASE = 'https://api.spotify.com/v1'

export class SpotifyClient {
  private async getAccessToken(): Promise<string> {
    const session = await auth()
    if (!session?.access_token) {
      throw new Error('No access token available')
    }
    return session.access_token
  }

  private async request<T>(endpoint: string): Promise<T> {
    const accessToken = await this.getAccessToken()

    const response = await fetch(`${SPOTIFY_API_BASE}${endpoint}`, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    })

    if (!response.ok) {
      const error = await response.json()
      throw new SpotifyAPIError(response.status, error.error.message)
    }

    return response.json()
  }

  async getProfile(): Promise<SpotifyProfile> {
    return this.request<SpotifyProfile>('/me')
  }

  async getDevices(): Promise<{ devices: SpotifyDevice[] }> {
    return this.request('/me/player/devices')
  }

  async verifyPremium(): Promise<boolean> {
    const profile = await this.getProfile()
    return profile.product === 'premium'
  }
}

export class SpotifyAPIError extends Error {
  constructor(public status: number, message: string) {
    super(message)
    this.name = 'SpotifyAPIError'
  }
}

// Export singleton instance
export const spotifyClient = new SpotifyClient()
```

### Step 2: Create API Routes

**File**: `my-app/app/api/spotify/profile/route.ts`

```typescript
import { spotifyClient } from '@/lib/spotify/client'
import { NextResponse } from 'next/server'

export async function GET() {
  try {
    const profile = await spotifyClient.getProfile()

    return NextResponse.json({
      id: profile.id,
      display_name: profile.display_name,
      email: profile.email,
      images: profile.images,
      product: profile.product,
      is_premium: profile.product === 'premium',
      country: profile.country,
      spotify_url: profile.external_urls.spotify,
    })
  } catch (error) {
    console.error('Failed to fetch profile:', error)
    return NextResponse.json(
      { error: 'PROFILE_FETCH_FAILED', message: 'Failed to fetch profile' },
      { status: 500 }
    )
  }
}
```

**File**: `my-app/app/api/spotify/devices/route.ts`

```typescript
import { spotifyClient } from '@/lib/spotify/client'
import { NextResponse } from 'next/server'

export async function GET() {
  try {
    const { devices } = await spotifyClient.getDevices()
    const activeDevice = devices.find((d) => d.is_active)

    return NextResponse.json({
      devices,
      has_active_device: !!activeDevice,
      active_device: activeDevice || null,
    })
  } catch (error) {
    console.error('Failed to fetch devices:', error)
    return NextResponse.json(
      {
        error: 'NO_DEVICES_FOUND',
        message: 'No Spotify devices detected. Please open Spotify on your phone, computer, or speaker.',
        action: 'SHOW_DEVICE_GUIDE',
      },
      { status: 404 }
    )
  }
}
```

---

## UI Components

### Step 1: Create Login Button

**File**: `my-app/components/auth/LoginButton.tsx`

```typescript
'use client'

import { signIn } from 'next-auth/react'

export function LoginButton() {
  return (
    <button
      onClick={() => signIn('spotify', { callbackUrl: '/profile' })}
      className="bg-spotify-green hover:bg-spotify-green-dark text-white font-bold py-3 px-6 rounded-full"
    >
      Sign in with Spotify
    </button>
  )
}
```

### Step 2: Create Login Page

**File**: `my-app/app/(auth)/login/page.tsx`

```typescript
import { LoginButton } from '@/components/auth/LoginButton'

export default function LoginPage() {
  return (
    <div className="min-h-screen bg-spotify-black flex items-center justify-center">
      <div className="bg-spotify-dark-gray p-8 rounded-lg border-2 border-neon-pink">
        <h1 className="text-4xl font-bold text-white mb-4">
          Welcome to SpotifySync
        </h1>
        <p className="text-spotify-white mb-6">
          Sign in with your Spotify Premium account to start hosting sessions.
        </p>
        <LoginButton />
      </div>
    </div>
  )
}
```

### Step 3: Create Profile Page

**File**: `my-app/app/(dashboard)/profile/page.tsx`

```typescript
import { auth } from '@/lib/auth/nextauth'
import { spotifyClient } from '@/lib/spotify/client'
import { redirect } from 'next/navigation'

export default async function ProfilePage() {
  const session = await auth()
  if (!session) redirect('/login')

  const profile = await spotifyClient.getProfile()

  return (
    <div className="min-h-screen bg-spotify-black p-8">
      <div className="max-w-2xl mx-auto">
        <div className="bg-spotify-dark-gray p-6 rounded-lg border-2 border-neon-pink">
          <div className="flex items-center gap-4">
            {profile.images[0] && (
              <img
                src={profile.images[0].url}
                alt={profile.display_name}
                className="w-24 h-24 rounded-full"
              />
            )}
            <div>
              <h1 className="text-2xl font-bold text-white">
                {profile.display_name}
              </h1>
              <p className="text-spotify-gray">{profile.email}</p>
              {profile.product === 'premium' ? (
                <span className="inline-block mt-2 bg-spotify-green text-white px-3 py-1 rounded-full text-sm">
                  Premium
                </span>
              ) : (
                <span className="inline-block mt-2 bg-red-600 text-white px-3 py-1 rounded-full text-sm">
                  Free Tier
                </span>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
```

---

## Testing

### Step 1: Install Testing Dependencies

```bash
npm install -D vitest @vitest/ui @testing-library/react @testing-library/jest-dom
npm install -D @playwright/test
```

### Step 2: Run Unit Tests

```bash
npm run test
```

### Step 3: Run E2E Tests

```bash
npx playwright test
```

### Step 4: Manual Testing Checklist

- [ ] Navigate to `/login`
- [ ] Click "Sign in with Spotify"
- [ ] Authorize app on Spotify
- [ ] Verify redirect to `/profile`
- [ ] Check profile displays correctly
- [ ] Verify Premium badge shows (if Premium account)
- [ ] Check devices endpoint returns devices
- [ ] Test logout functionality

---

## Troubleshooting

### "Invalid redirect URI" Error

**Problem**: Spotify rejects redirect during OAuth flow

**Solution**:
1. Check `NEXTAUTH_URL` matches your redirect URI
2. Verify redirect URI is added in Spotify Dashboard
3. Ensure no trailing slashes in URLs

### "Token expired" Error

**Problem**: Access token expired and refresh failed

**Solution**:
1. Check `SPOTIFY_CLIENT_SECRET` is correct
2. Verify refresh token is stored in database
3. Check Spotify API status: [status.spotify.com](https://status.spotify.com)

### "No devices found" Error

**Problem**: Cannot detect Spotify devices

**Solution**:
1. Open Spotify app on any device
2. Start playing a song (can pause immediately)
3. Wait 5-10 seconds for device registration
4. Refresh devices endpoint

### Database Connection Errors

**Problem**: Cannot connect to Supabase

**Solution**:
1. Verify `NEXT_PUBLIC_SUPABASE_URL` is correct
2. Check `SUPABASE_SERVICE_ROLE_KEY` has necessary permissions
3. Ensure RLS policies allow service role access

### "Redirect URI mismatch" in Production

**Problem**: OAuth fails in deployed environment

**Solution**:
1. Update `NEXTAUTH_URL` to production URL
2. Add production redirect URI in Spotify Dashboard:
   ```
   https://your-domain.com/api/auth/callback/spotify
   ```
3. Redeploy application

---

## Next Steps

After completing this quickstart:

1. ✅ Test authentication flow end-to-end
2. ✅ Verify Premium verification works
3. ✅ Check device detection functionality
4. ➡️ Proceed to implementing **Session Management** (Feature 002)
5. ➡️ Build **Guest Access** (Feature 003)

---

## Additional Resources

- [NextAuth.js Documentation](https://next-auth.js.org/)
- [Spotify Web API Reference](https://developer.spotify.com/documentation/web-api)
- [Supabase Documentation](https://supabase.com/docs)
- [Feature Specification](./spec.md)
- [API Contracts](./contracts/api-spec.yaml)

---

**Questions or Issues?**
- Check the [Troubleshooting](#troubleshooting) section
- Review the [API specification](./contracts/api-spec.yaml)
- Consult the [research document](./research.md) for technical details
