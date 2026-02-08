# API Contracts: Song Search & Queue Management

**Feature**: 003-song-search-queue
**Created**: 2026-01-14
**Status**: Draft (Ready for `/speckit.plan`)

---

## Purpose

이 디렉토리는 Feature 003 구현 시 필요한 API 계약(Contract)을 문서화합니다.

`/speckit.plan` 단계에서 다음 파일들이 생성될 예정입니다:

---

## Planned Contract Files

### 1. `search-api.yaml`
**Description**: Spotify 곡 검색 API 계약
**Endpoints**:
- `GET /api/search` - 곡 검색
- Query parameters: `q` (검색어), `limit` (결과 개수), `offset` (페이지네이션)
- Response: 곡 목록 (track_uri, track_name, artist, album, cover, duration, explicit, preview_url)

**Business Rules**:
- Explicit 필터링 적용 (세션 설정 기반)
- 10분 이상 곡 필터링
- 클라이언트 캐싱 5분 TTL

---

### 2. `queue-api.yaml`
**Description**: Queue 관리 API 계약
**Endpoints**:
- `POST /api/queue` - 곡 추가
- `GET /api/queue` - Queue 조회
- `DELETE /api/queue/:id` - 곡 삭제

**Business Rules**:
- 게스트당 3곡 제한 검증
- 중복 곡 검사 (Track URI 기준)
- Queue 최대 50곡 검증
- 권한 검증 (삭제: 호스트 또는 신청자 본인)

---

### 3. `spotify-integration.yaml`
**Description**: Spotify API 통합 계약
**External APIs**:
- Spotify Search API: `/v1/search?type=track`
- Spotify Queue API: `POST /v1/me/player/queue`
- Spotify Playback State API: `GET /v1/me/player`

**Rate Limiting**:
- 180 req/min (Spotify API 제한)
- 요청 대기열 관리
- 자동 재시도 로직 (3회)

---

### 4. `database-schema.sql`
**Description**: DB 스키마 정의
**Tables**:
- `song_requests` - 곡 신청 기록
- `duplicate_requests` - 중복 신청 기록
- `session_settings` - 세션별 설정 (Explicit 필터, 최대 곡 수 등)

**Relations**:
- `song_requests.session_id` → `sessions.id`
- `song_requests.guest_id` → `participants.id`
- `duplicate_requests.original_request_id` → `song_requests.id`

---

### 5. `realtime-events.yaml`
**Description**: 실시간 이벤트 정의 (Feature 004 의존)
**Events**:
- `queue:song_added` - 곡 추가됨
- `queue:song_removed` - 곡 삭제됨
- `queue:song_playing` - 곡 재생 시작
- `queue:song_played` - 곡 재생 완료

**Payload**:
- session_id
- guest_nickname
- track_info
- timestamp

---

## API Design Principles

### 1. RESTful Best Practices
- 명확한 리소스 중심 URL (`/api/queue`, `/api/search`)
- HTTP 메서드 의미론 준수 (GET, POST, PUT, DELETE)
- 적절한 HTTP 상태 코드 (200, 201, 400, 404, 429, 500)

### 2. Error Handling
- 일관된 에러 응답 포맷:
```json
{
  "error": {
    "code": "QUEUE_FULL",
    "message": "대기열이 가득 찼습니다 (50곡)",
    "details": { "current_count": 50, "max_count": 50 }
  }
}
```

### 3. Rate Limiting Headers
```
X-RateLimit-Limit: 180
X-RateLimit-Remaining: 120
X-RateLimit-Reset: 1705234567
```

### 4. Authentication
- Session-based authentication (002-session-guest 기반)
- Guest identity via session token
- Host identity via Spotify OAuth (001-host-auth-spotify)

---

## Key Business Rules to Validate

### Queue Addition Rules
1. ✅ Guest has < 3 songs in queue
2. ✅ Queue length < 50
3. ✅ Track URI not in current queue
4. ✅ Track duration < 10 minutes
5. ✅ Track not explicit (if filter enabled)
6. ✅ Host has active Spotify device

### Queue Deletion Rules
1. ✅ Requester is host OR song owner
2. ✅ Song is not currently playing
3. ✅ Song exists in queue

---

## Data Validation Requirements

### Search Request
- `q`: 1-100 characters, trim whitespace
- `limit`: 1-50 (default: 20)
- `offset`: >= 0 (default: 0)

### Queue Add Request
- `track_uri`: Must match `spotify:track:[a-zA-Z0-9]+`
- `session_id`: Valid UUID, active session
- `guest_id`: Valid participant in session

### Queue Delete Request
- `id`: Valid UUID, exists in queue
- `requester_id`: Valid participant

---

## Testing Considerations

### Unit Tests
- Business rule validation (각 룰별 테스트)
- Error message 정확성
- Edge case 처리 (빈 Queue, Full Queue, 동시 요청 등)

### Integration Tests
- Spotify API 통합 (mocking 필요)
- DB 트랜잭션 정합성
- 실시간 이벤트 발송 (Feature 004 완료 후)

### E2E Tests
- 게스트 → 곡 추가 → 호스트 Queue 반영
- 중복 곡 신청 시나리오
- Rate Limiting 시나리오 (3곡 제한)
- Queue 순서 변경 시나리오

---

## Dependencies

### Upstream Features
- **001-host-auth-spotify**: Spotify API access, token management
- **002-session-guest**: Session management, guest identification

### Downstream Features
- **004-realtime-notifications**: Real-time queue updates (<2s latency)
- **005-session-analytics**: Song request history for analytics

---

## Next Steps

1. ⬜ Run `/speckit.plan` to generate implementation plan
2. ⬜ Create detailed OpenAPI 3.0 specs for each endpoint
3. ⬜ Define PostgreSQL schema with RLS policies
4. ⬜ Design Supabase Realtime channels (Feature 004)
5. ⬜ Create API integration tests

---

**Status**: Ready for planning phase
**Approved by**: Product Owner (2026-01-14)
**Clarifications**: All 15 questions resolved (see clarifications.md)
