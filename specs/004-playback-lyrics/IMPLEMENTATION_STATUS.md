# Feature 004: Now Playing & Synced Lyrics

## Implementation Status

**Last Updated**: 2026-01-14
**Status**: ✅ Complete

---

## Overview

호스트의 현재 재생 중인 곡을 실시간으로 표시하고, 동기화된 가사를 제공하는 기능입니다.

---

## Implemented Features

### 1. Now Playing Display

**Files:**
- `components/playback/NowPlaying.client.tsx`
- `hooks/useNowPlaying.ts`
- `app/api/spotify/playback/route.ts`

**Features:**
- ✅ 현재 재생 중인 트랙 정보 (이름, 아티스트, 앨범)
- ✅ 앨범 커버 이미지
- ✅ 실시간 프로그레스 바 (부드러운 애니메이션)
- ✅ 재생 디바이스 이름 표시
- ✅ 3초 폴링으로 상태 업데이트
- ✅ 아무것도 재생 중이 아닐 때 처리
- ✅ 로딩/에러 상태 처리

### 2. Synced Lyrics

**Files:**
- `components/lyrics/LyricsDisplay.client.tsx`
- `hooks/useLyrics.ts`
- `app/api/lyrics/route.ts`

**Features:**
- ✅ LRCLib API 연동
- ✅ LRC 포맷 파싱 (시간 동기화)
- ✅ 현재 라인 하이라이트 (초록색 + 스케일)
- ✅ 자동 스크롤
- ✅ Plain lyrics fallback (동기화 없는 가사)
- ✅ Instrumental 트랙 감지
- ✅ 가사 없음 상태 처리
- ✅ 1시간 캐시 (staleTime)

---

## API Endpoints

### GET /api/spotify/playback
현재 Spotify 재생 상태를 반환합니다.

**Response:**
```json
{
  "isPlaying": true,
  "track": {
    "name": "Track Name",
    "artists": [{"name": "Artist"}],
    "album": {
      "name": "Album Name",
      "images": [{"url": "..."}]
    },
    "duration_ms": 240000
  },
  "progress_ms": 60000,
  "device": {
    "name": "Device Name"
  }
}
```

### GET /api/lyrics
LRCLib에서 가사를 조회합니다.

**Query Parameters:**
- `track_name` (required)
- `artist_name` (required)
- `album_name` (optional)
- `duration` (optional, seconds)

**Response:**
```json
{
  "plainLyrics": "Full lyrics text...",
  "syncedLyrics": [
    {"time": 0, "text": "First line"},
    {"time": 5.5, "text": "Second line"}
  ],
  "instrumental": false
}
```

---

## Component Usage

### Host View (with lyrics)
```tsx
import { NowPlaying } from '@/components/playback'

function HostView({ sessionId }) {
  return <NowPlaying sessionId={sessionId} showLyrics={true} />
}
```

### Guest View (no lyrics, mobile)
```tsx
import { NowPlaying } from '@/components/playback'

function GuestView() {
  return <NowPlaying showLyrics={false} />
}
```

### Lyrics Only
```tsx
import { LyricsDisplay } from '@/components/lyrics'

function LyricsView({ trackName, artistName, progress }) {
  return (
    <LyricsDisplay
      trackName={trackName}
      artistName={artistName}
      currentTime={progress / 1000}
    />
  )
}
```

---

## Technical Details

### Progress Bar Animation
- API 폴링: 3초마다
- 로컬 인터폴레이션: 100ms마다
- `requestAnimationFrame` 사용 (부드러운 애니메이션)

### LRC Format Parsing
```
[mm:ss.xx]Lyric text
```
→ `{ time: seconds, text: string }`

### Lyrics Sync Algorithm
1. 현재 재생 시간 (초) 확인
2. `time <= currentTime`인 가장 마지막 라인 찾기
3. 해당 라인 하이라이트 + 스크롤

---

## Performance

- Playback 폴링: 3초 (배터리 고려)
- Lyrics 캐시: 1시간
- React Query 최적화

---

## Dependencies

- LRCLib API (외부) - 가사 소스
- Spotify Web API - 재생 상태

---

**Generated**: 2026-01-14
**Author**: Claude Code
