# Feature 005: Session Report & Analytics

## Implementation Status

**Last Updated**: 2026-01-14
**Status**: ✅ Complete

---

## Overview

세션 종료 후 통계 및 분석 기능입니다. Top DJ, 참여자별 기여도, 전체 곡 목록 등을 제공합니다.

---

## Implemented Features

### 1. Session Report API

**Files:**
- `app/api/sessions/[sessionId]/report/route.ts`
- `hooks/useSessionReport.ts`

**Response Data:**
```typescript
{
  totalSongs: number
  totalParticipants: number
  duration: number  // seconds
  totalPlaytime: number  // ms
  topDJ: {
    nickname: string
    songCount: number
  } | null
  participants: [{
    id: string
    nickname: string
    songCount: number
    isHost: boolean
  }]
  songs: [{
    trackName: string
    trackArtist: string
    trackAlbum: string
    albumCover: string
    requesterNickname: string
    status: string
    requestedAt: string
  }]
}
```

### 2. Session Report UI

**Files:**
- `components/session/SessionReport.tsx`

**Features:**
- ✅ 세션 통계 요약 (총 곡 수, 참여자 수, 시간)
- ✅ Top DJ 하이라이트 (가장 많이 곡 추가한 참여자)
- ✅ 참여자 랭킹 (곡 추가 순)
- ✅ 전체 곡 목록 (앨범 커버, 요청자)
- ✅ 호스트 배지 표시
- ✅ 로딩/에러 상태 처리

### 3. End Session Flow

**Integration:**
- `EndSessionDialog.tsx`에서 세션 종료 시 Report 표시
- 종료 확인 후 자동으로 Report 페이지 전환

---

## Component Usage

```tsx
import { SessionReport } from '@/components/session/SessionReport'

function SessionEndView({ sessionId }) {
  return <SessionReport sessionId={sessionId} />
}
```

---

## API Endpoint

### GET /api/sessions/:sessionId/report

**Response:**
```json
{
  "totalSongs": 15,
  "totalParticipants": 5,
  "duration": 3600,
  "totalPlaytime": 3600000,
  "topDJ": {
    "nickname": "음악왕",
    "songCount": 5
  },
  "participants": [...],
  "songs": [...]
}
```

---

## Utility Functions

### formatDuration(seconds)
```typescript
formatDuration(3665) // "1시간 1분"
formatDuration(125)  // "2분"
formatDuration(45)   // "45초"
```

---

**Generated**: 2026-01-14
**Author**: Claude Code
