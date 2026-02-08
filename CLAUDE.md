# Spotify Social Jukebox - Development Guidelines

**Last Updated**: 2026-01-14
**Status**: MVP Complete + Advanced Features

## Project Overview

Social Jukebox는 Spotify Premium 호스트가 세션을 만들고 게스트들이 코드로 참여하여 함께 음악을 듣고 곡을 추가할 수 있는 협업 음악 플랫폼입니다.

## Tech Stack

| Category | Technology |
|----------|------------|
| Framework | Next.js 16.1.1, React 19.2.3, TypeScript 5.x |
| Auth | NextAuth.js (Spotify OAuth) |
| Database | Supabase PostgreSQL + Realtime |
| Styling | Tailwind CSS 4 |
| State | @tanstack/react-query (5min cache) |
| Toast | react-hot-toast |

## Project Structure

```
my-app/
├── app/
│   ├── api/
│   │   ├── auth/[...nextauth]/     # NextAuth
│   │   ├── spotify/                 # Spotify API proxy
│   │   │   ├── profile/
│   │   │   ├── devices/
│   │   │   ├── playback/
│   │   │   └── verify-premium/
│   │   ├── search/                  # Track search
│   │   ├── lyrics/                  # LRCLib lyrics
│   │   ├── queue/                   # Queue CRUD
│   │   │   ├── [id]/
│   │   └── sessions/                # Session management
│   │       ├── validate/
│   │       └── [sessionId]/
│   │           ├── join/
│   │           ├── leave/
│   │           ├── participants/
│   │           ├── settings/
│   │           └── report/
│   ├── (dashboard)/                 # Host pages
│   │   ├── profile/
│   │   └── session/[sessionId]/
│   ├── guest/[sessionId]/           # Guest view
│   └── join/[code]/                 # Quick join
├── components/
│   ├── playback/                    # Now Playing
│   ├── lyrics/                      # Synced lyrics
│   ├── queue/                       # Queue management
│   ├── search/                      # Song search
│   ├── session/                     # Session UI
│   ├── guest/                       # Guest UI
│   ├── auth/                        # Auth components
│   └── ui/                          # Shared UI
├── hooks/
│   ├── useNowPlaying.ts
│   ├── useLyrics.ts
│   ├── useQueue.ts
│   ├── useSearchTracks.ts
│   ├── useSession.ts
│   ├── useGuestSession.ts
│   ├── useParticipants.ts
│   ├── useSessionSettings.ts
│   └── useSessionReport.ts
├── lib/
│   ├── auth.ts                      # NextAuth config
│   ├── supabase/                    # DB client + Realtime
│   ├── spotify/                     # Spotify client
│   ├── session/                     # Session logic
│   ├── queue/                       # Queue validation
│   └── utils/
└── types/
```

## Implemented Features

### Core Features (MVP)

| Feature | Status | Description |
|---------|--------|-------------|
| Host Auth | ✅ | Spotify OAuth + Premium 검증 |
| Session Management | ✅ | 6자리 코드, 생성/종료, 20명 제한 |
| Guest Join | ✅ | 코드 입력, 닉네임, QR코드 |
| Song Search | ✅ | Debounce, 무한스크롤, 필터 |
| Queue Management | ✅ | 추가/삭제, Realtime |
| Session Settings | ✅ | 곡 제한, 명시적 필터 |

### Advanced Features

| Feature | Status | Description |
|---------|--------|-------------|
| Now Playing | ✅ | 현재 재생 곡 + 프로그레스 바 |
| Synced Lyrics | ✅ | LRC 파싱, 실시간 하이라이트 |
| Session Report | ✅ | Top DJ, 통계, 곡 목록 |
| QR Code | ✅ | 세션 참여 QR 생성 |
| Realtime Updates | ✅ | Supabase Realtime + 폴링 fallback |

## Key Components

### Playback
- `NowPlaying.client.tsx` - 현재 재생 트랙, 프로그레스, 디바이스
- `LyricsDisplay.client.tsx` - 동기화된 가사 표시

### Queue
- `HostQueueWithSearch.client.tsx` - 검색 + 대기열 통합
- `QueueList.tsx` / `QueueItem.tsx` - 대기열 표시

### Session
- `SessionReport.tsx` - 종료 후 통계
- `SessionQRCode.tsx` - QR 코드 생성
- `SessionSettings.client.tsx` - 설정 패널

## API Patterns

### Authentication
```typescript
// Host routes
const session = await getServerSession(authOptions)
if (!session?.user) return errorResponse('unauthorized', '로그인이 필요합니다', 401)

// Guest routes
const guestId = request.headers.get('X-Guest-ID')
if (!guestId) return errorResponse('missing_guest_id', '게스트 ID가 필요합니다', 400)
```

### Error Response
```json
{
  "error": "error_code",
  "message": "Korean error message"
}
```

## Database Tables

| Table | Description |
|-------|-------------|
| sessions | 세션 정보 + 설정 |
| participants | 참여자 (호스트/게스트) |
| session_events | 이벤트 로그 |
| song_requests | 대기열 곡 |
| duplicate_requests | 중복 요청 추적 |

## Commands

```bash
# Development
cd my-app && pnpm dev

# Build
cd my-app && pnpm build

# Type check
cd my-app && pnpm tsc --noEmit
```

## Key Design Decisions

1. **Guest ID**: localStorage UUID (브라우저 고유)
2. **Session Code**: 6자리 영숫자 (모호한 문자 제외)
3. **Realtime**: Supabase Realtime + 3초 폴링 fallback
4. **Lyrics**: LRCLib API, LRC 포맷 파싱
5. **Next.js 15+**: `params: Promise<{}>` 패턴

## Stats

- **Components**: 42개
- **Hooks**: 11개 (4개 sub-functions)
- **API Routes**: 19개
- **Pages**: 8개

<!-- MANUAL ADDITIONS START -->
<!-- MANUAL ADDITIONS END -->
