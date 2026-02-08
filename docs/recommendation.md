> **⚠️ ARCHIVE NOTICE**: 이 문서는 Phase 0 기획 단계의 우선순위 문서입니다. Feature 1-4는 모두 완료되었습니다. 현재 상태는 [`CLAUDE.md`](../CLAUDE.md) 및 [`MVP_STATUS.md`](./MVP_STATUS.md)를 참조하세요.
>
> **Last Archived**: 2026-01-15

# SpotifySync Implementation Roadmap: Feature Prioritization
# SpotifySync 구현 로드맵: 기능 우선순위

> **Purpose**: This document recommends 5 core features to specify and implement first, ordered by dependency and value delivery.
>
> **목적**: 이 문서는 의존성과 가치 전달 순서에 따라 먼저 specify하고 구현해야 할 5가지 핵심 기능을 추천합니다.

---

## Recommended Feature Order (권장 기능 순서)

### 🔐 Feature 1: Host Authentication & Spotify Integration
**Priority**: P0 (Blocking Foundation)
**Constitution Reference**: Principle II (Session-First Architecture)

**Why First**:
- BLOCKS all other features - nothing works without Spotify API access
- Establishes the technical foundation for all Spotify operations
- Validates Spotify Premium account requirement early

**Core Requirements**:
- NextAuth.js integration with Spotify OAuth
- Spotify Premium account verification
- Access token management (automatic refresh)
- Active device detection and error handling
- Basic profile display (user name, avatar)

**Success Criteria**:
- Host can authenticate via Spotify OAuth
- System verifies Premium subscription status
- Tokens auto-refresh without user intervention
- Clear error messages when no active device found

**Estimated Complexity**: Medium
**Dependencies**: None (foundation feature)

---

### 📱 Feature 2: Session Management & Guest Access
**Priority**: P0 (Blocking Foundation)
**Constitution Reference**: Principle II (Session-First Architecture), Principle IV (Guest-Centric Experience)

**Why Second**:
- Enables the core "social jukebox" value proposition
- Guest access is NON-NEGOTIABLE per constitution
- Session lifecycle management needed before queue operations

**Core Requirements**:
- Session creation (generate unique 6-8 char code)
- QR code generation for session access
- Guest nickname entry (mandatory, simple)
- Session state management (active, ended)
- Supabase schema: `sessions` table with session_code, host_id, created_at, status
- Supabase schema: `guests` table with session_id, nickname, joined_at

**Success Criteria**:
- Host creates session and displays QR code (scannable from 2m)
- Guest scans QR, enters nickname, joins session immediately (<5s)
- Multiple guests can join same session
- Session persists in Supabase for analytics

**Estimated Complexity**: Medium
**Dependencies**: Feature 1 (requires authenticated host)

**Notes**:
- 한국어 닉네임 지원 필수 (Korean nickname support required)
- QR 코드는 모바일 최적화 (Mobile-optimized QR display)

---

### 🎵 Feature 3: Song Search & Queue Management
**Priority**: P1 (Core MVP)
**Constitution Reference**: Principle III (Real-time Synchronization), Principle VI (Smart Curation & Safety)

**Why Third**:
- The CORE value proposition: "everyone becomes a DJ"
- First feature that delivers actual music experience
- Foundation for all curation rules

**Core Requirements**:
- Guest song search interface (mobile-optimized)
- Spotify Web API `/search` integration
- Add to host's queue via `POST /me/player/queue`
- Display current queue with requester nicknames
- Duplicate prevention (block songs already in queue)
- Anti-spam rate limiting (max 3 consecutive requests per nickname)
- Queue length limit (recommend: 50 songs max)
- Supabase schema: `song_requests` table with session_id, guest_nickname, song_uri, song_name, artist, requested_at

**Success Criteria**:
- Guest searches for song, results appear <1s
- Guest adds song, appears in host's Spotify queue immediately
- Duplicate songs are blocked with clear error message
- Queue displays "Requested by [nickname]" for each song
- Rate limiting prevents spam (3곡 연속 제한)

**Estimated Complexity**: High
**Dependencies**: Features 1, 2 (requires session + Spotify API)

**Critical Notes**:
- This is the MINIMUM VIABLE PRODUCT checkpoint
- After this feature, you have a working social jukebox
- Recommend deploying/testing with real users after this

---

### 🔴 Feature 4: Real-time Notifications & Queue Sync
**Priority**: P1 (Core MVP Enhancement)
**Constitution Reference**: Principle III (Real-time Synchronization)

**Why Fourth**:
- Transforms from "functional" to "engaging" experience
- Real-time feedback creates shared jukebox feel
- <2s latency target is NON-NEGOTIABLE per constitution

**Core Requirements**:
- Toast notifications when guest adds song: "User 'XX' added [Song Title]!"
  - _"OOO님이 [곡명]을 추가했습니다!" 알림_
- Real-time queue updates for all participants
- Technology choice: Supabase Realtime WebSockets OR Optimized Polling
  - Decision based on latency testing (<2s target)
- Automatic reconnection if connection drops
- Queue position updates (songs move up as queue plays)

**Success Criteria**:
- <2 second latency from guest request to host queue reflection
- Toast appears on host screen when guest adds song
- All participants see queue updates in real-time
- Graceful fallback if WebSocket fails (switch to polling)
- Connection loss shows "reconnecting" indicator

**Estimated Complexity**: High
**Dependencies**: Feature 3 (requires queue management)

**Technical Decision Point**:
- Must benchmark Supabase Realtime vs Polling
- Consider cost at scale (WebSocket connections)
- Implement fallback mechanism for stability

---

## Features NOT in Top 5 (But Valuable)

### 🎤 Karaoke Mode (Real-time Lyrics)
**Priority**: P3
**Why Later**:
- Requires third-party API integration (LRCLib)
- Copyright compliance verification needed
- Not blocking for core jukebox experience
- Best added after MVP validation with users

**When to Add**: After Feature 5, if users request sing-along feature

---

### 🎨 Advanced UI Polish (Glassmorphism, Neon Borders)
**Priority**: P3
**Why Later**:
- Constitution Principle I requires brand compliance, but...
- Functional MVP more important than visual polish initially
- Can iterate on design after core features work

**When to Add**: After Feature 3 (MVP checkpoint), incrementally improve

---

## Implementation Strategy (구현 전략)

### Phase 1: Foundation (Features 1-2)
**Goal**: Host can create session, guests can join
**Deliverable**: Working session infrastructure
**Duration Estimate**: Foundation for all subsequent work

### Phase 2: Core MVP (Feature 3)
**Goal**: Social jukebox is functional
**Deliverable**: Guests can add songs to host's queue
**Duration Estimate**: This is the make-or-break feature
**Validation**: Deploy to 2-3 test parties, gather feedback

### Phase 3: Real-time Enhancement (Feature 4)
**Goal**: Experience feels engaging and social
**Deliverable**: <2s latency, Toast notifications
**Duration Estimate**: Polish that makes MVP delightful

---

## How to Use This Document

1. **Start with Feature 1**: Run `/speckit.specify "Host Authentication & Spotify Integration"`
2. **For each feature**:
   - Run `/speckit.specify "[Feature Name from above]"`
   - Use `/speckit.plan` to create implementation plan
   - Use `/speckit.tasks` to generate task breakdown
   - Run `/speckit.implement` to execute tasks
3. **After Feature 3**: STOP and validate with real users before continuing
4. **Iterate**: Based on user feedback, adjust Feature 4-5 priorities

---

## Success Metrics by Feature

| Feature | Key Metric | Target |
|---------|-----------|--------|
| Feature 1 | OAuth success rate | >95% |
| Feature 2 | Guest join time | <5s from QR scan |
| Feature 3 | Song add to queue play | <2s latency |
| Feature 4 | Notification delivery | 100% of adds |

---

## Risk Mitigation

**Feature 1 Risks**:
- Spotify OAuth changes → Monitor Spotify API changelog
- Token expiration edge cases → Implement robust refresh logic

**Feature 2 Risks**:
- Session code collisions → Use crypto-secure random generation
- Korean nickname encoding → Test UTF-8 handling thoroughly

**Feature 3 Risks**:
- Spotify rate limits (180 req/min) → Implement request queuing
- Queue manipulation abuse → Anti-spam rules per Principle VI

**Feature 4 Risks**:
- WebSocket connection drops → Implement fallback to polling
- Scale costs for WebSockets → Benchmark at 50-100 concurrent sessions

---

**Document Version**: 1.0.0
**Created**: 2026-01-13
**Aligned with**: Constitution v1.0.0, PRD-ko.md, PRD-en.md

---

## Next Steps (다음 단계)

1. ✅ Review this recommendation with team
   - _이 추천 문서를 팀과 검토_
2. ⬜ Run `/speckit.specify` for Feature 1
   - _Feature 1에 대해 `/speckit.specify` 실행_
3. ⬜ Create implementation plan with `/speckit.plan`
   - _`/speckit.plan`으로 구현 계획 생성_
4. ⬜ Generate tasks with `/speckit.tasks`
   - _`/speckit.tasks`로 작업 목록 생성_
5. ⬜ Begin implementation with `/speckit.implement`
   - _`/speckit.implement`으로 구현 시작_

**Questions?** Reference the constitution at `.specify/memory/constitution.md` for principles and technical requirements.
