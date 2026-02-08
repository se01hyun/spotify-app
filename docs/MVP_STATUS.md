# Spotify Social Jukebox - Project Status

**Date**: 2026-01-15
**Status**: MVP Complete + Advanced Features
**Build**: Passing

---

## Executive Summary

Social Jukebox 프로젝트가 MVP를 넘어 고급 기능까지 완성되었습니다. 호스트는 Spotify Premium 계정으로 세션을 만들고, 게스트들은 코드/QR로 참여하여 곡을 검색하고 대기열에 추가할 수 있습니다. 실시간 가사 동기화와 세션 종료 후 통계 기능도 포함되어 있습니다.

---

## Feature Completion

### Core Features (MVP)

| Feature | Status | Files |
|---------|--------|-------|
| **001 Host Auth** | ✅ | NextAuth, Spotify OAuth, Premium Guard |
| **002 Session Guest** | ✅ | Session CRUD, Join/Leave, Participants |
| **003 Song Search & Queue** | ✅ | Search, Queue, DnD, Settings |

### Advanced Features

| Feature | Status | Files |
|---------|--------|-------|
| **Now Playing** | ✅ | `NowPlaying.client.tsx`, `useNowPlaying.ts` |
| **Synced Lyrics** | ✅ | `LyricsDisplay.client.tsx`, `useLyrics.ts`, `/api/lyrics` |
| **Session Report** | ✅ | `SessionReport.tsx`, `useSessionReport.ts`, `/api/sessions/[id]/report` |
| **QR Code Join** | ✅ | `SessionQRCode.tsx` |
| **Realtime Updates** | ✅ | Supabase Realtime + Polling Fallback |
| **Host Search+Queue** | ✅ | `HostQueueWithSearch.client.tsx` |

---

## Component Inventory

### Total: 42 Components

| Category | Count | Key Components |
|----------|-------|----------------|
| Playback | 2 | NowPlaying, LyricsDisplay |
| Queue | 4 | QueueList, QueueItem, HostQueueWithSearch |
| Search | 5 | SongSearch, SearchBar, SearchResults, TrackCard |
| Session | 8 | SessionCodeDisplay, SessionQRCode, SessionSettings, SessionReport, ParticipantList |
| Auth | 5 | LoginButton, LogoutButton, PremiumBadge, PremiumGuard |
| Guest | 3 | JoinSessionForm, GuestSessionView, LeaveSessionButton |
| UI | 5 | Card, Button, Input, Toast, Dialog |
| Other | 8 | ErrorBoundary, HostCard, profiles... |

### Total: 11 Hooks

| Hook | Purpose |
|------|---------|
| `useNowPlaying` | 현재 재생 상태 (3초 폴링) |
| `useLyrics` | 가사 조회 (1시간 캐시) |
| `useQueue` | 대기열 + Realtime |
| `useAddSong` | 곡 추가 (optimistic) |
| `useDeleteSong` | 곡 삭제 (optimistic) |
| `useSearchTracks` | 곡 검색 + 무한스크롤 |
| `useSession` | 세션 관리 |
| `useGuestSession` | 게스트 세션 |
| `useParticipants` | 참여자 목록 + Realtime |
| `useSessionSettings` | 세션 설정 |
| `useSessionReport` | 세션 리포트 |

### Total: 19 API Routes

| Category | Routes |
|----------|--------|
| Auth | `/api/auth/[...nextauth]` |
| Spotify | `/api/spotify/{profile,devices,playback,verify-premium}` |
| Search | `/api/search` |
| Lyrics | `/api/lyrics` |
| Queue | `/api/queue`, `/api/queue/[id]` |
| Sessions | `/api/sessions`, `/api/sessions/validate`, `/api/sessions/[id]/{join,leave,participants,settings,report}` |

---

## User Flows

### Host Flow
```
/login → Spotify OAuth
    ↓
/profile → Premium 확인
    ↓
/session → 세션 생성
    ↓
/session/[id] → 대기열 관리
    - Now Playing + 가사
    - 곡 검색 & 추가
    - 대기열 관리
    - 참여자 관리
    - 세션 설정
    ↓
세션 종료 → Session Report
```

### Guest Flow
```
/guest 또는 /join/[code]
    ↓
코드 입력 + 닉네임
    ↓
/guest/[sessionId]
    - Now Playing 보기
    - 곡 검색 & 추가
    - 대기열 확인
    - 세션 나가기
```

---

## Technical Architecture

### Real-time Data Flow
```
┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│   Supabase  │────▶│  Realtime   │────▶│   Client    │
│  Database   │     │  Channel    │     │  Component  │
└─────────────┘     └─────────────┘     └─────────────┘
                           │
                           ▼ (fallback)
                    ┌─────────────┐
                    │   Polling   │
                    │   (3 sec)   │
                    └─────────────┘
```

### Lyrics Flow
```
Track Name + Artist
        │
        ▼
   /api/lyrics
        │
        ▼
    LRCLib API
        │
        ▼
   Parse LRC Format
        │
        ▼
[{time: 0, text: "..."}, ...]
        │
        ▼
  LyricsDisplay
  (auto-scroll + highlight)
```

---

## Database Schema

### Tables
| Table | Records | Description |
|-------|---------|-------------|
| sessions | - | 세션 정보 + 설정 |
| participants | - | 참여자 (호스트/게스트) |
| session_events | - | 이벤트 로그 |
| song_requests | - | 대기열 곡 |
| duplicate_requests | - | 중복 요청 추적 |

### Key Indexes
- `idx_song_requests_session_pending` - 세션별 대기열
- `idx_song_requests_guest` - 게스트별 곡 수
- `idx_song_requests_unique_track` - 중복 방지

### Triggers
- `trg_assign_queue_position` - 자동 위치 부여
- `trg_check_queue_length` - 대기열 제한
- `trg_check_songs_per_guest` - 게스트당 제한
- `trg_log_song_request` - 이벤트 로깅

---

## Configuration

### Session Settings
| Setting | Range | Default |
|---------|-------|---------|
| max_queue_length | 10-100 | 50 |
| max_songs_per_guest | 1-10 | 3 |
| max_track_duration_minutes | 1-30 | 10 |
| explicit_filter_enabled | bool | false |

---

## Deployment

### Environment Variables
```env
# NextAuth
NEXTAUTH_URL=https://your-domain.com
NEXTAUTH_SECRET=your-secret

# Spotify
SPOTIFY_CLIENT_ID=your-client-id
SPOTIFY_CLIENT_SECRET=your-client-secret

# Supabase
NEXT_PUBLIC_SUPABASE_URL=your-supabase-url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-key
```

### Build & Deploy
```bash
cd my-app
pnpm install
pnpm build
pnpm start
```

---

## Known Limitations

1. **Spotify Playback Sync**: 호스트 디바이스에서만 재생 제어
2. **Session Expiry**: 자동 만료 크론잡 미구현
3. **History View**: 과거 세션 목록 UI 미구현

---

## Future Enhancements

- [ ] 곡 투표 기능
- [ ] 멀티 세션 지원
- [ ] 플레이리스트 저장
- [ ] 소셜 공유
- [ ] PWA 지원

---

**Generated**: 2026-01-15
**Author**: Claude Code
