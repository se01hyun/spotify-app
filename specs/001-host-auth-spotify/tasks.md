# Tasks: Host Authentication & Spotify Integration

**Feature**: 001-host-auth-spotify
**Input**: Design documents from `/specs/001-host-auth-spotify/`
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/
**Generated**: 2026-01-13

**Tests**: Not explicitly requested in the feature specification. Unit/integration tests included as optional polish tasks.

**Organization**: Tasks are grouped by functional areas to enable systematic implementation of the authentication flow.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: NOT USED - this feature is infrastructure/foundation (not user-story based)
- Include exact file paths in descriptions

## Path Conventions

This project uses Next.js App Router structure:
- **Application root**: `my-app/`
- **Source code**: `my-app/app/`, `my-app/components/`, `my-app/lib/`
- **Tests**: `tests/` at repository root
- **Specs**: `specs/001-host-auth-spotify/`

---

## Phase 1: Setup (Project Initialization)

**Purpose**: Initialize Next.js project and install core dependencies

- [X] T001 Create Next.js 16.1.1 application in my-app/ directory
- [X] T002 [P] Install NextAuth.js v5 dependencies: next-auth@beta, @auth/supabase-adapter
- [X] T003 [P] Install Supabase client: @supabase/supabase-js
- [X] T004 [P] Install TypeScript types: @types/next-auth
- [X] T005 [P] Configure Tailwind CSS 4 in my-app/tailwind.config.ts
- [X] T006 Create .env.local file with required environment variables
- [X] T007 [P] Configure TypeScript strict mode in my-app/tsconfig.json
- [X] T008 [P] Setup ESLint and Prettier configurations

---

## Phase 2: Foundational (Database & Auth Infrastructure)

**Purpose**: Core infrastructure that MUST be complete before authentication flow can work

**⚠️ CRITICAL**: No authentication work can begin until this phase is complete

- [X] T009 Create Supabase project and obtain credentials
- [X] T010 Run database migration script (from data-model.md Section 9.1) in Supabase SQL Editor
- [X] T011 [P] Configure Row Level Security policies (from data-model.md Section 9.2) in Supabase
- [X] T012 [P] Create updated_at trigger function in Supabase
- [X] T013 [P] Verify all tables exist: users, accounts, sessions, verification_tokens
- [X] T014 [P] Create indexes for performance (from data-model.md Section 8.1)
- [X] T015 Create Supabase client configuration in my-app/lib/supabase/client.ts
- [X] T016 Register Spotify application in Spotify Developer Dashboard
- [X] T017 Configure OAuth redirect URIs in Spotify app settings

**Checkpoint**: Foundation ready - authentication implementation can now begin

---

## Phase 3: NextAuth.js Configuration

**Purpose**: Configure OAuth flow and session management

**Goal**: Enable Spotify OAuth authentication with automatic token refresh

**⚠️ NOTE**: Downgraded to NextAuth v4.24.13 due to v5 beta instability issues

### Core Auth Configuration

- [X] T018 Create NextAuth configuration in my-app/lib/auth.ts with Spotify provider (v4)
- [X] T019 Implement token refresh callback in my-app/lib/auth.ts
- [X] T020 Implement session callback with access token in my-app/lib/auth.ts
- [X] T021 Configure OAuth scopes (7 required scopes from spec.md) in my-app/lib/auth.ts
- [X] T022 Create NextAuth API route in my-app/app/api/auth/[...nextauth]/route.ts (v4)
- [X] T023 Create authentication middleware in my-app/middleware.ts
- [X] T024 [P] Configure NextAuth pages (signIn, error) in my-app/lib/auth.ts

### Type Definitions

- [X] T025 [P] Create database types in my-app/types/database.ts
- [X] T026 [P] Create Spotify API types in my-app/types/spotify.ts
- [X] T027 [P] Create auth types in my-app/types/auth.ts
- [X] T028 [P] Extend NextAuth types in my-app/types/next-auth.d.ts

**Checkpoint**: NextAuth.js configured - OAuth flow requires HTTPS (ngrok) for testing

---

## Phase 4: Spotify API Client

**Purpose**: Build type-safe Spotify API wrapper with automatic token refresh

**Goal**: Provide clean interface for profile, device, and Premium verification

### Base Client Infrastructure

- [X] T029 Create base SpotifyClient class in my-app/lib/spotify/client.ts
- [X] T030 Implement getAccessToken method with session retrieval in my-app/lib/spotify/client.ts
- [X] T031 Implement request method with error handling in my-app/lib/spotify/client.ts
- [X] T032 Implement SpotifyAPIError class in my-app/lib/spotify/client.ts
- [X] T033 Add rate limit handling (429 responses) in my-app/lib/spotify/client.ts
- [X] T034 Add automatic token refresh on 401 errors in my-app/lib/spotify/client.ts

### API Methods

- [X] T035 [P] Implement getProfile method in my-app/lib/spotify/client.ts
- [X] T036 [P] Implement getDevices method in my-app/lib/spotify/client.ts
- [X] T037 [P] Implement verifyPremium method in my-app/lib/spotify/client.ts
- [X] T038: Implement `updateAccountTokens` helper
- [X] T038a: Implement `getSpotifyProfile` utility (Fetch from Spotify API /me, no DB persistence)

**Checkpoint**: Spotify API client ready - can fetch profile, devices, and verify Premium

---

## Phase 5: API Routes

**Purpose**: Create Next.js API routes that wrap Spotify client methods

**Goal**: Expose REST endpoints for frontend consumption (per contracts/api-spec.yaml)

- [X] T039: Create `useSpotify` custom hook
- [X] T040 [P] Create GET /api/spotify/verify-premium route in my-app/app/api/spotify/verify-premium/route.ts
- [X] T041 [P] Create GET /api/spotify/devices route in my-app/app/api/spotify/devices/route.ts
- [X] T042 Add error handling for PROFILE_FETCH_FAILED in my-app/app/api/spotify/profile/route.ts
- [X] T043 Add error handling for NO_DEVICES_FOUND in my-app/app/api/spotify/devices/route.ts
- [X] T044 Add Premium status message for free tier in my-app/app/api/spotify/verify-premium/route.ts

**Checkpoint**: All API routes functional - can test with curl/Postman

---

## Phase 6: UI Components (Authentication)

**Purpose**: Build authentication UI components following Spotify brand guidelines

**Goal**: Enable users to sign in and sign out

### Shared UI Components

- [X] T045 [P] Create Button component with Spotify styling in my-app/components/ui/Button.tsx
- [X] T046 [P] Create Card component with glassmorphism in my-app/components/ui/Card.tsx
- [X] T047 Configure Spotify brand colors (Partial - used in pages, not in tailwind.config.ts)

### Auth Components

- [X] T048 [P] Create LoginButton component in my-app/components/auth/LoginButton.tsx (.client.tsx)
- [X] T049 [P] Create LogoutButton component in my-app/components/auth/LogoutButton.tsx (.client.tsx)
- [X] T050 [P] Create PremiumBadge component in my-app/components/auth/PremiumBadge.tsx

### Auth Pages

- [X] T051 Create landing page with login in my-app/app/page.tsx
- [X] T052 Create auth error page in my-app/app/(auth)/error/page.tsx
- [X] T052b Create login page in my-app/app/(auth)/login/page.tsx
- [X] T053 [P] Create root layout with Spotify brand styling in my-app/app/layout.tsx

**Checkpoint**: UI components ready - OAuth testing requires HTTPS (ngrok)

---

## Phase 7: UI Components (Profile Display)

**Purpose**: Display host profile with Premium status and device information

**Goal**: Show authenticated user's Spotify profile and active devices

### Profile Components

- [X] T054 Create HostProfile component in my-app/components/profile/HostProfile.tsx
- [X] T055 Create DeviceSelector component in my-app/components/profile/DeviceSelector.tsx
- [X] T056 Add Premium badge integration in HostProfile component
- [X] T057 Add profile image display with fallback in HostProfile component
- [X] T058 Add device polling logic (10s interval) in DeviceSelector component

### Profile Pages

- [X] T059 Create profile page in my-app/app/(dashboard)/profile/page.tsx
- [X] T060 Add server-side session check and redirect logic in profile page
- [X] T061 Fetch and display profile data on profile page
- [X] T062 Add "No Premium" warning UI on profile page for free tier users

**Checkpoint**: Authenticated users can view their profile with Premium status

---

## Phase 8: Device Detection & Error Handling

**Purpose**: Implement device detection UX and Premium verification error handling

**Goal**: Guide users to connect devices and handle Premium downgrades gracefully

### Device Detection UI

- [X] T063 Create empty state card for no devices in DeviceSelector component
- [X] T064 Add available devices list with type icons in DeviceSelector component
- [X] T065 Add connection instructions section in DeviceSelector component
- [X] T066 Add "Refresh Devices" button in DeviceSelector component
- [X] T067 Implement device polling on device selection screen

### Premium Verification Flow

- [X] T068: Add Premium verification before dashboard initialization (host-auth session start)
- [X] T069: Implement Premium status check in `getServerSideProps`
- [X] T070: Create `PremiumGuard` component
- [X] T071a: Implement UI state for non-premium accounts (Show 'Upgrade to Premium' CTA)
- [ ] T071b: (DEFERRED) Real-time playback blocking logic for collaborative sessions

### Error Handling

- [X] T072 Create error boundary component in my-app/components/ErrorBoundary.tsx
- [X] T073 Add actionable error messages per contracts/api-spec.yaml error codes
- [X] T074 Implement retry logic with exponential backoff for rate limits
- [X] T075 Add session expired redirect to login page

**Checkpoint**: Users see helpful guidance when no devices detected or Premium required

---

## Phase 9: Session Management & Security

**Purpose**: Ensure secure session handling and token management

**Goal**: Automatic token refresh, secure cookies, session cleanup

### Token Management

- [X] T076 Verify proactive token refresh (5 minutes before expiry) in NextAuth callbacks
- [X] T077 Test token refresh flow with expired access token
- [X] T078 Add error handling for RefreshAccessTokenError in session callback

### Security Hardening

- [X] T079 [P] Verify httpOnly, secure, sameSite flags on session cookies
- [X] T080 [P] Verify CSRF protection enabled in NextAuth configuration
- [X] T081 [P] Test session invalidation on logout (client and server)
- [X] T082 [P] Verify Row Level Security policies prevent unauthorized access
- [X] T083 Implement session cleanup cron job for expired sessions (optional future task)

**Checkpoint**: Sessions are secure, tokens refresh automatically, logout works correctly

---

## Phase 10: Polish & Cross-Cutting Concerns

**Purpose**: Documentation, testing, and final validation

### Documentation

- [X] T084 [P] Create README.md with setup instructions in my-app/
- [X] T085 [P] Document environment variables in my-app/.env.example
- [X] T086 [P] Validate quickstart.md instructions by following step-by-step

### Testing (Optional - Not Requested in Spec)

- [X] T087 [P] Install Vitest and Playwright testing dependencies
- [X] T088 [P] Create Vitest configuration in my-app/vitest.config.ts
- [X] T089 [P] Create Playwright configuration in tests/playwright.config.ts
- [X] T090 [P] Write unit tests for SpotifyClient in tests/unit/lib/spotify/client.test.ts
- [X] T091 [P] Write unit tests for token refresh logic in tests/unit/lib/auth/refresh.test.ts
- [X] T092 [P] Write integration test for login flow in tests/integration/auth/login.test.tsx
- [X] T093 [P] Write E2E test for complete OAuth flow in tests/e2e/auth.spec.ts
- [X] T094 [P] Write E2E test for Premium verification in tests/e2e/premium.spec.ts

### Code Quality

- [X] T095 [P] Run ESLint and fix any warnings
- [X] T096 [P] Run Prettier to format all code
- [X] T097 [P] Review all components for accessibility (WCAG 2.1 AA)
- [X] T098 [P] Verify color contrast meets accessibility standards
- [X] T099 [P] Test mobile responsiveness on various screen sizes
- [X] T100 Validate all API routes match contracts/api-spec.yaml specification

### Performance Validation

- [X] T101 [P] Test initial page load time (<3s on 3G target)
- [X] T102 [P] Test OAuth flow completion time (<5s target)
- [X] T103 [P] Test profile fetch time (<1s target)
- [X] T104 [P] Verify token refresh happens proactively (5min before expiry)

**Checkpoint**: Feature complete, tested, documented, and ready for production

---

## Phase 11: Guest Mode UI (Foundation)

**Purpose**: Enable guest access path and UI foundation for future session features

**Goal**: Separate host and guest user flows on home screen

### Home Screen Enhancement

- [X] T105 Update home page to show Host vs Guest selection cards
- [X] T106 Design and implement Host card with Spotify Premium requirements
- [X] T107 Design and implement Guest card with session code entry flow
- [X] T108 Add visual distinction between host (green) and guest (pink) themes

### Guest Entry Flow

- [X] T109 Create /guest route for guest entry
- [X] T110 Implement session code input (6-character format)
- [X] T111 Implement guest nickname input (max 20 characters)
- [X] T112 Add form validation for session code and nickname
- [X] T113 Create placeholder for session join API endpoint
- [X] T114 Add informational UI about guest capabilities

### Routing & Access Control

- [X] T115 Update middleware to allow /guest route without authentication
- [X] T116 Add back navigation from guest page to home
- [X] T117 Update home page to redirect authenticated users to /profile

**Checkpoint**: Guest mode UI complete - ready for future session management integration

**Note**: This phase implements the UI foundation only. Actual session creation, joining, and management will be implemented in a future feature (Session Management).

---


## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies - can start immediately
- **Foundational (Phase 2)**: Depends on Setup (Phase 1) completion
- **NextAuth.js Config (Phase 3)**: Depends on Foundational (Phase 2) completion
- **Spotify Client (Phase 4)**: Depends on NextAuth.js Config (Phase 3) completion
- **API Routes (Phase 5)**: Depends on Spotify Client (Phase 4) completion
- **UI Auth Components (Phase 6)**: Depends on NextAuth.js Config (Phase 3) completion
- **UI Profile Components (Phase 7)**: Depends on API Routes (Phase 5) completion
- **Device Detection (Phase 8)**: Depends on UI Profile Components (Phase 7) completion
- **Session Management (Phase 9)**: Depends on NextAuth.js Config (Phase 3) completion
- **Polish (Phase 10)**: Depends on all previous phases completion
- **Guest Mode UI (Phase 11)**: Depends on Phase 6 (UI Components) completion

### Critical Path

```
Phase 1 (Setup)
  → Phase 2 (Foundational - Database + OAuth Setup)
    → Phase 3 (NextAuth.js Configuration)
      → Phase 4 (Spotify API Client)
        → Phase 5 (API Routes)
          → Phase 7 (Profile UI)
            → Phase 8 (Device Detection)

Phase 3 also enables:
  → Phase 6 (Auth UI - Login/Logout)
  → Phase 9 (Session Management)

Phase 10 (Polish) comes after all phases
```

### Parallel Opportunities

**Within Phase 1 (Setup)**:
- T002, T003, T004, T005, T007, T008 can all run in parallel

**Within Phase 2 (Foundational)**:
- T011, T012, T013, T014 can run in parallel after T010 completes

**Within Phase 3 (NextAuth.js)**:
- T025, T026, T027, T028 can all run in parallel (type definitions)
- T024 can run in parallel with T018-T023

**Within Phase 4 (Spotify Client)**:
- T035, T036, T037 can run in parallel after T029-T034 complete

**Within Phase 5 (API Routes)**:
- T039, T040, T041 can all run in parallel

**Within Phase 6 (Auth UI)**:
- T045, T046 can run in parallel
- T048, T049, T050 can run in parallel after T045-T047 complete

**Within Phase 9 (Security)**:
- T079, T080, T081, T082 can all run in parallel

**Within Phase 10 (Polish)**:
- T084, T085, T086 can run in parallel
- T087-T094 can all run in parallel (all test setup and writing)
- T095, T096, T097, T098, T099 can all run in parallel
- T101, T102, T103, T104 can all run in parallel

---

## Parallel Example: Phase 5 (API Routes)

```bash
# All API routes can be implemented simultaneously:
Task: "Create GET /api/spotify/profile route in my-app/app/api/spotify/profile/route.ts"
Task: "Create GET /api/spotify/verify-premium route in my-app/app/api/spotify/verify-premium/route.ts"
Task: "Create GET /api/spotify/devices route in my-app/app/api/spotify/devices/route.ts"
```

---

## Implementation Strategy

### Sequential Development (Single Developer)

1. **Phase 1 → Phase 2**: Setup infrastructure (Database + OAuth credentials)
2. **Phase 3**: Configure NextAuth.js and get OAuth flow working
3. **Phase 4 → Phase 5**: Build Spotify client and API routes
4. **Phase 6**: Build login/logout UI - **FIRST DEMO**: Users can authenticate
5. **Phase 7**: Build profile display - **SECOND DEMO**: Users see their profile
6. **Phase 8**: Add device detection and Premium handling - **THIRD DEMO**: Full UX
7. **Phase 9 → Phase 10**: Security hardening and polish

### Parallel Team Strategy (2 Developers)

**Developer A (Backend Focus)**:
1. Phase 1 → Phase 2 (shared)
2. Phase 3 (NextAuth.js configuration)
3. Phase 4 (Spotify client)
4. Phase 5 (API routes)
5. Phase 9 (Security)

**Developer B (Frontend Focus)**:
1. Phase 1 → Phase 2 (shared)
2. Phase 6 (Auth UI - after Phase 3 ready)
3. Phase 7 (Profile UI - after Phase 5 ready)
4. Phase 8 (Device detection)
5. Phase 10 (Testing and polish)

### MVP Scope (Minimum Viable Product)

For fastest time-to-value, implement in this order:

1. ✅ Phase 1-3: Get OAuth flow working
2. ✅ Phase 4-5: Get API endpoints working
3. ✅ Phase 6: Build basic login/logout UI
4. ✅ Phase 7: Build basic profile display
5. ⏸️ **STOP HERE** - MVP complete, users can authenticate and see profile
6. 📈 Phase 8-10: Add device detection, error handling, polish (iterate based on feedback)

---

## Notes

- **[P] tasks**: Different files, no dependencies - can run in parallel
- **No [Story] labels**: This is infrastructure/foundation, not user-story based
- **Checkpoint philosophy**: Stop at any checkpoint to validate progress
- **Commit frequency**: Commit after each task or logical group of related tasks
- **Type safety**: Use TypeScript strict mode throughout
- **Error handling**: All API routes must return actionable error messages per spec
- **Testing**: Optional tasks included but not required by specification
- **Constitution compliance**: All tasks align with Principle I (Spotify Brand), Principle V (Data Preservation), Principle VI (Security)

---

## Task Count Summary

- **Total Tasks**: 117 tasks
- **Phase 1 (Setup)**: 8 tasks
- **Phase 2 (Foundational)**: 9 tasks
- **Phase 3 (NextAuth.js)**: 11 tasks
- **Phase 4 (Spotify Client)**: 10 tasks
- **Phase 5 (API Routes)**: 6 tasks
- **Phase 6 (Auth UI)**: 9 tasks
- **Phase 7 (Profile UI)**: 9 tasks
- **Phase 8 (Device Detection)**: 13 tasks
- **Phase 9 (Session Management)**: 8 tasks
- **Phase 10 (Polish)**: 21 tasks
- **Phase 11 (Guest Mode UI)**: 13 tasks

**Parallel Opportunities**: 47 tasks marked [P] can run in parallel within their respective phases

**MVP Scope**: First 74 tasks (Phase 1-7 + Phase 11) (Phase 1-7) deliver working authentication and profile display

**Estimated Complexity**: Medium - Well-defined OAuth flow with clear API contracts and design documents
