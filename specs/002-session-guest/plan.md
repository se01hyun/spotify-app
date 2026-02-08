# Implementation Plan: Session Management & Guest Access

**Branch**: `002-session-guest` | **Date**: 2026-01-14 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `/specs/002-session-guest/spec.md`

**Note**: This template is filled in by the `/speckit.plan` command. See `.specify/templates/commands/plan.md` for the execution workflow.

## Summary

Implement session creation for authenticated hosts with unique 6-character join codes, guest participation via code+nickname without authentication, real-time participant list management using Supabase Realtime, and session lifecycle management (create, join, leave, end). This builds on the Host Authentication feature (001-host-auth-spotify) and enables the core collaborative music experience of SpotifySync.

## Technical Context

**Language/Version**: TypeScript 5.x, Next.js 16.1.1, React 19.2.3
**Primary Dependencies**: NextAuth.js (host auth), Supabase (database + Realtime), Tailwind CSS 4
**Storage**: Supabase PostgreSQL (sessions, participants, session_events tables)
**Testing Framework**: Vitest (Unit/Integration) and Playwright (E2E) - inherited from 001
**Target Platform**: Web application (browser-based, mobile-responsive)
**Project Type**: Web application (Next.js with App Router)
**Performance Goals**: <5s session creation, <30s guest join flow, <3s participant updates
**Constraints**: 20 max participants per session, 6-character alphanumeric codes (excluding confusing characters), 2-hour session auto-expiry
**Scale/Scope**: Single host with up to 20 concurrent guests per session, real-time updates via Supabase Realtime

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

### Principle I: Spotify Brand Identity ✅ PASS
- Session UI will use Premium Dark Mode with Spotify Green (#1DB954), Deep Black (#191414), Pure White (#FFFFFF)
- Host sections marked with Neon Pink borders, Guest sections with Neon Blue borders
- Glassmorphism effects for session cards, participant list, and join code display
- All UI will reference `docs/design-system.md`

### Principle II: Session-First Architecture ✅ PASS
- Host MUST have Spotify Premium (verified via 001-host-auth-spotify)
- Session creation generates unique 6-character access codes
- Sessions have explicit start (created) and end (ended) states
- All session activities tracked and persisted in Supabase
- NO login required for guests - access via code only
- Nickname setting is MANDATORY for guests upon entry

### Principle III: Real-time Synchronization ✅ PASS
- Supabase Realtime WebSockets for participant list updates
- Target: <3s latency for participant join/leave notifications
- Automatic reconnection on connection loss (30s timeout)
- Fallback polling mechanism if WebSocket fails

### Principle IV: Guest-Centric Experience ✅ PASS
- NO authentication required for guests
- Nickname setting mandatory but simple (2-20 characters, one field, immediate access)
- Mobile-optimized interface for guest join flow
- Guests can see current participant list and their status

### Principle V: Data Preservation ✅ PASS
- All session data permanently stored in Supabase
- Session history available for future analytics (DJ of the Day, etc.)
- Participant data (nicknames, join times) preserved after session end

### Principle VI: Smart Curation & Safety ✅ PASS
- Session capacity limit: 20 participants maximum
- One active session per host enforced
- One session participation per guest enforced
- Host can remove guests from session
- Session auto-expires after 2 hours of inactivity

### Technical Requirements Compliance

**Authentication & Authorization**: ✅
- Host authentication via NextAuth.js (inherited from 001)
- Guest access anonymous with browser-based UUID + nickname
- Session codes are 6-character alphanumeric (excluding 0/O/1/I/L)

**Real-time Infrastructure**: ✅
- Supabase Realtime for WebSocket connections
- Automatic reconnection with "Connecting..." status display
- 30s timeout before showing rejoin prompt

**Data Layer**: ✅
- Supabase as primary database
- Schema supports: sessions, participants, session_events
- All data permanently stored for analytics

### Performance Standards

- Session creation: Target <5s (constitution requirement met)
- Guest join flow: Target <30s code entry to session view
- Participant updates: Target <3s real-time propagation

### Accessibility Standards

- WCAG 2.1 AA compliance for all session flows
- Sufficient color contrast with dark mode + neon borders
- Touch targets minimum 44x44 pixels for mobile
- Screen reader support for session status and participant list

**GATE STATUS**: ✅ PASS - No constitution violations. All applicable principles satisfied.

---

### Post-Design Re-evaluation (Phase 1 Complete)

**Date**: 2026-01-14

After completing Phase 1 design artifacts (data-model.md, contracts/, quickstart.md), the constitution check has been re-evaluated:

#### Design Artifacts Review

1. **Data Model Compliance** ✅
   - Database schema supports session lifecycle (active/ended states)
   - Participant tracking with soft delete for analytics
   - Session events table enables future "DJ of the Day" features
   - Row Level Security policies enforce access control
   - Triggers enforce 20-participant limit at database level

2. **API Contract Compliance** ✅
   - All endpoints follow RESTful standards
   - Error messages are actionable and in Korean (Principle VI)
   - Guest endpoints require no authentication (Principle IV)
   - Host-only actions properly secured (Principle VI)
   - Session validation endpoint enables smooth join flow

3. **Implementation Guide Compliance** ✅
   - Quickstart demonstrates Spotify brand colors (Principle I)
   - Real-time subscription patterns documented (Principle III)
   - Guest ID persistence enables session restoration (FR-014)
   - Troubleshooting section provides actionable solutions

#### Confirmed Design Decisions

| Decision | Constitution Principle | Status |
|----------|----------------------|--------|
| 6-char code (A-Z/2-9) | Principle IV (Guest-Centric) | ✅ Easy to read/share verbally |
| Browser UUID for guests | Principle IV (Guest-Centric) | ✅ No auth required, persists across refresh |
| Supabase Realtime | Principle III (Real-time Sync) | ✅ <3s latency, auto-reconnect |
| 20 participant limit | Principle VI (Safety) | ✅ DB-level enforcement via trigger |
| Permanent data storage | Principle V (Data Preservation) | ✅ Analytics support |
| Soft delete for participants | Principle V (Data Preservation) | ✅ History preserved |

#### No New Constitution Violations Detected

**Verification**:
- ✅ No additional complexity introduced beyond MVP requirements
- ✅ All design patterns align with existing 001 feature
- ✅ Security considerations documented and addressed
- ✅ Performance targets remain achievable
- ✅ Accessibility standards incorporated in UI examples

**Final Gate Status**: ✅ **PASS** - Ready for Phase 2 (Tasks Generation via `/speckit.tasks`)

## Project Structure

### Documentation (this feature)

```text
specs/002-session-guest/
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
│   │   ├── auth/                 # NextAuth.js routes (from 001)
│   │   ├── spotify/              # Spotify API wrappers (from 001)
│   │   └── sessions/             # Session management APIs (NEW)
│   │       ├── route.ts          # POST create, GET list sessions
│   │       ├── [sessionId]/      # Session-specific operations
│   │       │   ├── route.ts      # GET session, DELETE end session
│   │       │   ├── join/         # POST join session
│   │       │   │   └── route.ts
│   │       │   ├── leave/        # POST leave session
│   │       │   │   └── route.ts
│   │       │   └── participants/ # GET participants, DELETE remove guest
│   │       │       └── route.ts
│   │       └── validate/         # GET validate session code
│   │           └── route.ts
│   ├── (auth)/                   # Auth route group (from 001)
│   ├── (dashboard)/              # Protected routes (from 001)
│   │   ├── profile/              # Host profile page (from 001)
│   │   └── session/              # Session management (NEW)
│   │       ├── page.tsx          # Host session dashboard
│   │       └── [sessionId]/      # Active session view
│   │           └── page.tsx
│   ├── join/                     # Guest join flow (NEW)
│   │   └── [code]/               # Join with code
│   │       └── page.tsx
│   └── layout.tsx                # Root layout
├── components/                   # React components
│   ├── auth/                     # Authentication components (from 001)
│   ├── profile/                  # Profile components (from 001)
│   ├── session/                  # Session components (NEW)
│   │   ├── CreateSessionButton.tsx
│   │   ├── SessionCard.tsx
│   │   ├── SessionCodeDisplay.tsx
│   │   ├── ParticipantList.tsx
│   │   ├── ParticipantItem.tsx
│   │   └── EndSessionDialog.tsx
│   ├── guest/                    # Guest components (NEW)
│   │   ├── JoinSessionForm.tsx
│   │   ├── NicknameInput.tsx
│   │   ├── GuestSessionView.tsx
│   │   └── LeaveSessionButton.tsx
│   └── ui/                       # Shared UI components
│       ├── Button.tsx
│       ├── Card.tsx
│       ├── Dialog.tsx            # (NEW)
│       ├── Input.tsx             # (NEW)
│       └── Toast.tsx             # (NEW)
├── lib/                          # Utility libraries
│   ├── auth/                     # Auth utilities (from 001)
│   ├── spotify/                  # Spotify API client (from 001)
│   ├── supabase/                 # Supabase client (from 001)
│   │   ├── client.ts             # Supabase configuration
│   │   └── realtime.ts           # Realtime subscriptions (NEW)
│   └── session/                  # Session utilities (NEW)
│       ├── code-generator.ts     # 6-char code generation
│       ├── guest-id.ts           # Browser UUID management
│       └── types.ts              # Session TypeScript types
├── hooks/                        # React hooks (NEW)
│   ├── useSession.ts             # Session state management
│   ├── useParticipants.ts        # Real-time participant list
│   └── useGuestSession.ts        # Guest session state
├── types/                        # TypeScript type definitions
│   ├── auth.ts                   # Auth types (from 001)
│   ├── spotify.ts                # Spotify API types (from 001)
│   ├── next-auth.d.ts            # NextAuth type extensions (from 001)
│   └── session.ts                # Session types (NEW)
└── middleware.ts                 # Next.js middleware for auth

tests/                            # Test files
├── integration/                  # Integration tests
│   ├── auth.test.ts              # OAuth flow tests (from 001)
│   ├── spotify-api.test.ts       # Spotify API tests (from 001)
│   └── session.test.ts           # Session API tests (NEW)
├── unit/                         # Unit tests
│   └── lib/                      # Library unit tests
│       ├── spotify/              # Spotify client tests (from 001)
│       └── session/              # Session utility tests (NEW)
│           ├── code-generator.test.ts
│           └── guest-id.test.ts
└── e2e/                          # End-to-end tests (NEW)
    ├── host-session.spec.ts      # Host session flow
    └── guest-join.spec.ts        # Guest join flow
```

**Structure Decision**: Extends the existing Next.js App Router structure from 001-host-auth-spotify. New session-related code is organized into:
- API routes under `app/api/sessions/` for RESTful session management
- Components under `components/session/` and `components/guest/` for UI
- Utilities under `lib/session/` for business logic
- Custom hooks under `hooks/` for React state management
- Real-time subscriptions via `lib/supabase/realtime.ts`

## Complexity Tracking

> **Fill ONLY if Constitution Check has violations that must be justified**

N/A - No constitution violations detected.
