# Implementation Plan: Host Authentication & Spotify Integration

**Branch**: `001-host-auth-spotify` | **Date**: 2026-01-13 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `/specs/001-host-auth-spotify/spec.md`

**Note**: This template is filled in by the `/speckit.plan` command. See `.specify/templates/commands/plan.md` for the execution workflow.

## Summary

Implement Spotify OAuth 2.0 authentication for hosts with Premium account verification, automatic token refresh, active device detection, profile display, and guest mode UI foundation. This is the foundational feature enabling all Spotify API integrations for SpotifySync. The implementation will use NextAuth.js for OAuth flow management, store only authentication tokens and user IDs in the database, and retrieve profile data on-demand from Spotify API.

## Technical Context

**Language/Version**: TypeScript 5.x, Next.js 16.1.1, React 19.2.3
**Primary Dependencies**: NextAuth.js (OAuth), Supabase (database), Spotify Web API, Tailwind CSS 4
**Storage**: Supabase PostgreSQL (authentication tokens, user IDs only)
**Testing Framework**: Vitest (Unit/Integration) and Playwright (E2E) as decided in research.md. (Status: RESOLVED)
**Target Platform**: Web application (browser-based, mobile-responsive)
**Project Type**: Web application (Next.js with App Router)
**Performance Goals**: <3s initial page load (3G), <5s session creation, <1s API token refresh
**Constraints**: HTTPS required for OAuth, Spotify Premium required for hosts, secure token storage (encrypted at rest)
**Scale/Scope**: Initial MVP for single host authentication, designed to scale for multiple concurrent sessions

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

### Principle I: Spotify Brand Identity ✅ PASS
- Authentication UI will use Premium Dark Mode with Spotify Green (#1DB954), Deep Black (#191414), Pure White (#FFFFFF)
- Host profile display will follow Spotify's design system
- Glassmorphism effects for login card and profile components

### Principle II: Session-First Architecture ✅ PASS
- Host MUST have Spotify Premium account (verified during authentication)
- Active device detection implemented before allowing session creation
- Premium downgrade handling: block playback controls, preserve session with upgrade prompt

### Principle III: Real-time Synchronization ⚠️ N/A (Future)
- This feature establishes authentication foundation
- Real-time queue synchronization will be implemented in future features

### Principle IV: Guest-Centric Experience ⚠️ N/A (Future)
- This feature focuses on host authentication only
- Guest access (QR/code, no login) will be implemented in session management feature

### Principle V: Data Preservation ✅ PASS
- User ID, access token, refresh token, token expiry stored in Supabase
- Profile data (name, email, image, premium status) retrieved on-demand from Spotify API
- Minimizes data staleness and respects user privacy

### Principle VI: Smart Curation & Safety ✅ PASS
- OAuth scopes limited to necessary permissions only
- Token encryption at rest in Supabase
- Automatic token refresh prevents session interruptions
- Premium verification before each playback control action

### Technical Requirements Compliance

**Authentication & Authorization**: ✅
- NextAuth.js with Spotify OAuth as specified
- Premium verification before session creation
- Cryptographically secure session management

**API Integration**: ✅
- Spotify Web API for authentication and profile retrieval
- Rate limit handling will be implemented (180 req/min limit)
- Automatic token refresh via NextAuth.js
- Actionable error messages for no active device scenario

**Real-time Infrastructure**: ⚠️ N/A (Future feature)

**Data Layer**: ✅
- Supabase as primary database
- Schema supports: users (id, spotify_user_id, access_token, refresh_token, token_expiry)
- Future-ready for sessions, guests, song_requests tables

### Performance Standards

- Initial page load: Target <3s on 3G (constitution requirement met)
- Session creation: Target <5s (includes OAuth flow and Premium verification)
- Profile data fetch: Target <1s (Spotify API call)

### Accessibility Standards

- WCAG 2.1 AA compliance for login flow
- Sufficient color contrast with dark mode + Spotify colors
- Touch targets minimum 44x44 pixels for mobile
- Screen reader support for authentication flow

**GATE STATUS**: ✅ PASS - No constitution violations. All applicable principles satisfied.

---

### Post-Design Re-evaluation (Phase 1 Complete)

**Date**: 2026-01-13

After completing Phase 1 design artifacts (data-model.md, contracts/, quickstart.md), the constitution check has been re-evaluated:

#### Design Artifacts Review

1. **Data Model Compliance** ✅
   - Database schema follows NextAuth.js standards
   - Minimal data storage (tokens only)
   - On-demand profile retrieval preserves data freshness
   - Row Level Security policies implemented for safety
   - GDPR-compliant deletion flow documented

2. **API Contract Compliance** ✅
   - All endpoints follow RESTful standards
   - Error messages are actionable (Principle VI)
   - Premium verification endpoint enables session-first architecture (Principle II)
   - Device detection API supports host requirements (Principle II)
   - Rate limiting handled per Spotify requirements (Technical Requirements)

3. **Implementation Guide Compliance** ✅
   - Quickstart guide demonstrates Spotify brand colors (Principle I)
   - Step-by-step setup preserves security best practices (Principle VI)
   - Testing checklist ensures quality implementation
   - Troubleshooting section provides actionable solutions

#### Confirmed Design Decisions

| Decision | Constitution Principle | Status |
|----------|----------------------|--------|
| Supabase for token storage | Principle VI (Safety) | ✅ Secure, encrypted at rest |
| On-demand profile fetch | Principle V (Data Preservation) | ✅ No stale data, privacy-focused |
| NextAuth.js for OAuth | Technical Requirements | ✅ Industry standard, automatic refresh |
| Premium verification per-action | Principle II (Session-First) | ✅ Real-time subscription changes detected |
| Device polling (not WebSocket) | Technical Requirements | ✅ Simpler, more reliable for MVP |
| OpenAPI 3.1 specification | Development Standards | ✅ Clear contracts, type-safe |
| Vitest + Playwright testing | Technical Requirements | ✅ Modern, fast, ESM-compatible |

#### No New Constitution Violations Detected

**Verification**:
- ✅ No additional complexity introduced beyond MVP requirements
- ✅ All design patterns align with Next.js 16 best practices
- ✅ Security considerations documented and addressed
- ✅ Performance targets remain achievable (<3s load, <2s API)
- ✅ Accessibility standards incorporated in UI examples

**Final Gate Status**: ✅ **PASS** - Ready for Phase 2 (Tasks Generation via `/speckit.tasks`)

## Project Structure

### Documentation (this feature)

```text
specs/001-host-auth-spotify/
├── plan.md              # This file (/speckit.plan command output)
├── research.md          # Phase 0 output (/speckit.plan command)
├── data-model.md        # Phase 1 output (/speckit.plan command)
├── quickstart.md        # Phase 1 output (/speckit.plan command)
├── contracts/           # Phase 1 output (/speckit.plan command)
└── tasks.md             # Phase 2 output (/speckit.tasks command - NOT created by /speckit.plan)
```

### Source Code (repository root)

```text
my-app/                           # Next.js application root
├── app/                          # Next.js App Router
│   ├── api/                      # API routes
│   │   ├── auth/                 # NextAuth.js routes
│   │   │   └── [...nextauth]/   # NextAuth.js dynamic route
│   │   │       └── route.ts     # OAuth configuration
│   │   └── spotify/             # Spotify API wrappers
│   │       ├── profile/         # GET user profile
│   │       └── devices/         # GET active devices
│   ├── (auth)/                  # Auth route group
│   │   ├── login/               # Login page
│   │   └── callback/            # OAuth callback handler
│   ├── (dashboard)/             # Protected routes
│   │   └── profile/             # Host profile page
│   └── layout.tsx               # Root layout
├── components/                   # React components
│   ├── auth/                    # Authentication components
│   │   ├── LoginButton.tsx
│   │   ├── LogoutButton.tsx
│   │   └── PremiumBadge.tsx
│   ├── profile/                 # Profile components
│   │   ├── HostProfile.tsx
│   │   └── DeviceSelector.tsx
│   └── ui/                      # Shared UI components
│       ├── Button.tsx
│       └── Card.tsx
├── lib/                         # Utility libraries
│   ├── auth/                    # Auth utilities
│   │   ├── nextauth.ts          # NextAuth configuration
│   │   └── session.ts           # Session helpers
│   ├── spotify/                 # Spotify API client
│   │   ├── client.ts            # Base Spotify API client
│   │   ├── auth.ts              # Token management
│   │   └── types.ts             # TypeScript types
│   └── supabase/                # Supabase client
│       └── client.ts            # Supabase configuration
├── types/                       # TypeScript type definitions
│   ├── auth.ts                  # Auth types
│   ├── spotify.ts               # Spotify API types
│   └── next-auth.d.ts           # NextAuth type extensions
└── middleware.ts                # Next.js middleware for auth

tests/                           # Test files (to be created)
├── integration/                 # Integration tests
│   ├── auth.test.ts            # OAuth flow tests
│   └── spotify-api.test.ts     # Spotify API tests
└── unit/                       # Unit tests
    └── lib/                    # Library unit tests
        └── spotify/            # Spotify client tests
```

**Structure Decision**: Web application structure using Next.js App Router. The app follows Next.js 13+ conventions with:
- App Router (`app/`) for routing and layouts
- API routes (`app/api/`) for backend endpoints
- Component-based architecture (`components/`) with feature-based organization
- Library utilities (`lib/`) for reusable business logic
- Type-safe development with TypeScript definitions in `types/`
- Route groups for auth (`(auth)`) and protected routes (`(dashboard)`)

## Complexity Tracking

> **Fill ONLY if Constitution Check has violations that must be justified**

N/A - No constitution violations detected.
