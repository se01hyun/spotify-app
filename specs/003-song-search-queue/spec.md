# Feature Specification: Song Search & Queue Management

## Summary in Korean (한국어 요약)

이 기능은 게스트가 Spotify에서 곡을 검색하고, 호스트의 재생 대기열(Queue)에 추가하는 소셜 주크박스의 핵심 기능입니다.

- **곡 검색**: 게스트가 Spotify 전체 카탈로그에서 곡 검색
- **큐 추가**: 검색한 곡을 호스트의 Spotify Queue에 즉시 반영
- **중복 관리**: 이미 큐에 있는 곡은 신청자 목록에 닉네임 추가
- **도배 방지**: 게스트당 큐에 최대 3곡까지 동시 보유 가능
- **큐 관리**: 호스트는 순서 변경 및 삭제, 게스트는 본인 곡만 삭제
- **필터링**: Explicit 콘텐츠 필터링 및 10분 이상 곡 차단

---

**Feature Branch**: `003-song-search-queue`
**Created**: 2026-01-14
**Status**: Draft
**Input**: User clarification session: "Song Search & Queue Management"

## Clarifications

### Session 2026-01-14

#### 🔴 P0 - 핵심 아키텍처 결정
- **Q: Queue 동기화 전략은?** → A: Spotify Queue API (`POST /me/player/queue`)에 직접 추가 + DB에 로깅 (승인 절차 없이 즉시 반영)
- **Q: 중복 곡 처리 방식은?** → A: "이미 추가됨" 표시 + 신청자 목록에 닉네임 추가 (Upvote는 추후 확장)
- **Q: 곡 추가 Rate Limiting 룰은?** → A: 동일 게스트는 큐에 최대 3곡까지 동시 보유 (재생되면 슬롯 복원)
- **Q: 최대 Queue 길이는?** → A: 50곡 (약 3시간 분량)
- **Q: 중복 판단 기준은?** → A: Spotify Track URI 기준 (같은 곡의 다른 버전은 중복 아님)
- **Q: 재생 완료 후 재신청 쿨타임은?** → A: 쿨타임 없음 (재생 완료 즉시 재추가 가능)

#### 🟡 P1 - 권한 및 필터링
- **Q: Queue 순서 변경 권한은?** → A: 호스트만 가능 (게스트는 추가만 가능)
- **Q: Queue 삭제 권한은?** → A: 호스트는 모든 곡 삭제 가능, 게스트는 본인이 추가한 곡만 삭제 가능
- **Q: Explicit Content 필터링은?** → A: 호스트가 세션 생성 시 설정 (기본값: 필터링 안 함)
- **Q: 게스트가 볼 수 있는 정보 범위는?** → A: 모든 게스트가 전체 Queue 실시간 조회 가능

#### 🟢 P2 - UX 및 성능
- **Q: 곡 길이 제한?** → A: Yes (10분 초과 곡 추가 불가)
- **Q: Spotify 앱에서 직접 추가한 곡 동기화?** → A: 무시 (앱 내에서만 Queue 관리)
- **Q: 검색 결과 캐싱?** → A: 클라이언트 로컬 캐싱 (5분 TTL)
- **Q: 검색 결과 표시 개수?** → A: 초기 20개 표시 + "더보기" 버튼으로 무한 스크롤

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Guest Searches for Song (Priority: P1)

게스트가 Spotify 카탈로그에서 원하는 곡을 검색합니다.

**Why this priority**: 검색은 곡 추가의 전제조건이며, 핵심 기능의 시작점입니다.

**Independent Test**: 게스트가 검색창에 곡명/아티스트를 입력하면 1초 이내에 결과가 표시됩니다.

**Acceptance Scenarios**:

1. **Given** 게스트가 세션에 참여한 상태, **When** 검색창에 "dynamite"를 입력, **Then** 1초 이내에 관련 곡 20개가 앨범 커버, 곡명, 아티스트와 함께 표시됨
2. **Given** 검색 결과 20개가 표시된 상태, **When** 하단의 "더보기" 버튼 클릭, **Then** 추가 20개의 결과가 로드됨 (무한 스크롤)
3. **Given** 게스트가 검색창에 입력 중인 상태, **When** 3초 이내에 동일한 검색어 재입력, **Then** 로컬 캐시에서 즉시 결과 표시 (API 호출 없음)
4. **Given** 호스트가 세션에서 Explicit 필터링을 활성화한 상태, **When** 게스트가 검색, **Then** Explicit 콘텐츠는 검색 결과에서 제외됨
5. **Given** 게스트가 검색 중인 상태, **When** 네트워크 오류 발생, **Then** "검색에 실패했습니다. 다시 시도해주세요" 메시지 표시

---

### User Story 2 - Guest Adds Song to Queue (Priority: P1)

게스트가 검색 결과에서 곡을 선택하여 호스트의 Spotify Queue에 추가합니다.

**Why this priority**: 큐 추가는 이 기능의 핵심 가치 제안입니다.

**Independent Test**: 게스트가 "추가" 버튼을 클릭하면 2초 이내에 호스트의 Spotify 앱 Queue에 곡이 표시됩니다.

**Acceptance Scenarios**:

1. **Given** 게스트가 검색 결과를 보고 있는 상태, **When** 특정 곡의 "추가" 버튼 클릭, **Then** 2초 이내에 호스트의 Spotify Queue에 곡이 추가되고 Toast 알림 표시 ("곡이 추가되었습니다!")
2. **Given** 곡이 성공적으로 추가된 상태, **When** 게스트가 Queue 화면 확인, **Then** 추가한 곡이 Queue 리스트에 표시되며 "신청: [닉네임]" 태그 표시
3. **Given** 게스트가 Queue에 이미 3곡을 추가한 상태, **When** 4번째 곡 추가 시도, **Then** "최대 3곡까지만 동시에 신청할 수 있습니다. 기존 곡이 재생되면 다시 추가해주세요." 메시지 표시
4. **Given** Queue가 50곡에 도달한 상태, **When** 게스트가 곡 추가 시도, **Then** "대기열이 가득 찼습니다 (50곡). 곡이 재생된 후 다시 시도해주세요." 메시지 표시
5. **Given** 게스트가 곡 추가 버튼을 클릭한 상태, **When** Spotify API 호출 실패, **Then** 자동 3회 재시도 후 실패 시 "곡 추가에 실패했습니다. 다시 시도해주세요" 메시지 표시

---

### User Story 3 - Duplicate Song Handling (Priority: P1)

게스트가 이미 Queue에 있는 곡을 추가하려고 시도합니다.

**Why this priority**: 중복 처리는 사용자 경험과 직결되는 핵심 비즈니스 로직입니다.

**Independent Test**: 게스트가 Queue에 이미 있는 곡을 선택하면 신청자 목록에 닉네임이 추가됩니다.

**Acceptance Scenarios**:

1. **Given** "Dynamite - BTS" (Track URI: `spotify:track:abc123`)가 Queue에 있는 상태, **When** 게스트 "철수"가 동일한 Track URI 곡 추가 시도, **Then** "이 곡은 이미 추가되어 있습니다" 메시지 표시 + Queue 해당 곡에 "신청: 영희, 철수" 표시
2. **Given** "Dynamite - BTS" (Studio Version)가 Queue에 있는 상태, **When** 게스트가 "Dynamite - BTS (Live Version)" (다른 Track URI) 추가 시도, **Then** 정상적으로 추가됨 (다른 버전은 중복 아님)
3. **Given** "Shape of You"가 Queue에서 재생 완료된 상태, **When** 게스트가 동일한 곡 추가 시도, **Then** 정상적으로 추가됨 (재생 완료 후 쿨타임 없음)
4. **Given** 게스트 "영희"가 이미 추가한 곡에 "철수"도 신청한 상태, **When** 호스트/게스트가 Queue 확인, **Then** 해당 곡에 "신청: 영희, 철수 외 1명" 또는 모든 닉네임 표시

---

### User Story 4 - Guest Views Queue (Priority: P1)

게스트가 현재 Queue 상태를 실시간으로 확인합니다.

**Why this priority**: Queue 가시성은 중복 방지 및 소셜 경험 제공에 필수입니다.

**Independent Test**: 게스트가 Queue 탭을 클릭하면 현재 대기 중인 모든 곡과 신청자 정보가 표시됩니다.

**Acceptance Scenarios**:

1. **Given** Queue에 10곡이 있는 상태, **When** 게스트가 Queue 화면 접속, **Then** 모든 곡이 순서대로 표시되며 각 곡마다 "신청: [닉네임]" 표시
2. **Given** 게스트가 Queue 화면을 보고 있는 상태, **When** 다른 게스트가 곡 추가, **Then** 3초 이내에 Queue가 자동 업데이트되어 새 곡 표시
3. **Given** Queue에 게스트가 추가한 곡이 3번째 순서인 상태, **When** 게스트가 해당 곡 확인, **Then** "약 12분 후 재생 예정" (평균 4분/곡 기준) 표시
4. **Given** 게스트가 추가한 곡이 없는 상태, **When** Queue 화면 확인, **Then** "아직 추가한 곡이 없습니다. 검색에서 곡을 추가해보세요!" 안내 메시지 표시

---

### User Story 5 - Guest Removes Own Song (Priority: P2)

게스트가 실수로 추가한 자신의 곡을 Queue에서 삭제합니다.

**Why this priority**: 사용자 실수 복구는 중요하나, 핵심 추가 기능 이후 구현 가능합니다.

**Independent Test**: 게스트가 자신이 추가한 곡의 "삭제" 버튼을 클릭하면 Queue에서 즉시 제거됩니다.

**Acceptance Scenarios**:

1. **Given** 게스트 "영희"가 추가한 곡이 Queue에 있는 상태, **When** "영희"가 해당 곡의 "삭제" 버튼 클릭, **Then** 확인 다이얼로그 표시 ("정말 삭제하시겠습니까?")
2. **Given** 삭제 확인 다이얼로그가 표시된 상태, **When** "영희"가 "확인" 클릭, **Then** 곡이 Queue에서 제거되고 Spotify Queue에서도 삭제 시도 + "곡이 삭제되었습니다" Toast 알림
3. **Given** 게스트 "철수"가 Queue를 보고 있는 상태, **When** "영희"가 추가한 곡의 "삭제" 버튼 확인, **Then** "삭제" 버튼이 비활성화되거나 표시되지 않음 (다른 게스트 곡 삭제 불가)
4. **Given** 게스트가 곡을 삭제한 상태 (3곡 → 2곡), **When** 새 곡 추가 시도, **Then** 정상적으로 추가됨 (삭제로 인해 슬롯 복원)

---

### User Story 6 - Host Manages Queue (Priority: P1)

호스트가 Queue를 관리하여 재생 순서를 조정하거나 곡을 삭제합니다.

**Why this priority**: 호스트의 Queue 제어권은 "Smart Curation" 원칙의 핵심입니다.

**Independent Test**: 호스트가 Queue에서 곡을 드래그하여 순서를 변경하거나 삭제 버튼으로 제거할 수 있습니다.

**Acceptance Scenarios**:

1. **Given** 호스트가 Queue 화면을 보고 있는 상태, **When** 5번째 곡을 드래그하여 2번째 위치로 이동, **Then** Queue 순서가 즉시 업데이트되고 Spotify Queue에도 반영됨 (API 한계로 완벽한 동기화 어려울 수 있음)
2. **Given** 호스트가 Queue 화면을 보고 있는 상태, **When** 특정 곡의 "삭제" 버튼 클릭, **Then** 확인 없이 즉시 삭제됨 (호스트는 모든 곡 삭제 가능)
3. **Given** Queue에 10곡이 있는 상태, **When** 호스트가 "모두 삭제" 버튼 클릭, **Then** 확인 다이얼로그 표시 후 전체 Queue 초기화
4. **Given** 호스트가 게스트 "영희"가 추가한 곡을 삭제한 상태, **When** "영희"가 새 곡 추가 시도, **Then** 정상적으로 추가됨 (호스트 삭제는 게스트 슬롯 복원에 영향 없음)

---

### User Story 8 - Long Track Filtering (Priority: P2)

시스템이 10분 이상의 긴 곡을 자동으로 차단합니다.

**Why this priority**: 안전장치이나 대부분의 대중음악은 10분 미만이므로 우선순위 낮음.

**Independent Test**: 게스트가 10분 이상 곡을 추가하려고 하면 차단 메시지가 표시됩니다.

**Acceptance Scenarios**:

1. **Given** 게스트가 검색 결과에서 15분짜리 클래식 곡을 선택한 상태, **When** "추가" 버튼 클릭, **Then** "10분 이상의 곡은 추가할 수 없습니다" 메시지 표시 + 추가 차단
2. **Given** 검색 결과에 10분 이상 곡이 포함된 상태, **When** 게스트가 결과 확인, **Then** 해당 곡에 "추가 불가 (10분 초과)" 표시 + "추가" 버튼 비활성화
3. **Given** 호스트가 Queue를 확인하는 상태, **When** 모든 곡 검토, **Then** 10분 이상 곡은 존재하지 않음 (시스템 검증)

---

### Edge Cases

- **Spotify API Rate Limit**: 180 req/min 초과 시 요청 대기열에 추가 후 순차 처리 + "잠시 후 다시 시도해주세요" 메시지
- **Token 만료**: 곡 추가 중 호스트의 Access Token 만료 시 자동 갱신 후 재시도 (사용자 인지 불가)
- **네트워크 연결 끊김**: 곡 추가 실패 시 3회 자동 재시도 후 실패 알림
- **동시 추가 충돌**: 두 게스트가 동시에 곡 추가 시 타임스탬프 기준 순서 결정
- **Spotify Queue 동기화 불일치**: 호스트가 Spotify 앱에서 직접 추가한 곡은 앱 Queue에 표시되지 않음 (경고 메시지 표시)
- **호스트 디바이스 비활성**: 곡 추가 시 호스트에게 "활성 디바이스 없음" 오류 → 게스트에게는 "추가 실패" 알림
- **중복 신청자 초과**: 동일 곡에 5명 이상 신청 시 "신청: 영희, 철수 외 3명" 형태로 축약 표시
- **Queue 전체 삭제**: 호스트가 "모두 삭제" 실행 시 Spotify Queue는 즉시 비워지나 DB 레코드는 `deleted_at` 타임스탬프로 보존
- **재생 중 곡 삭제**: 현재 재생 중인 곡은 삭제 불가 (호스트/게스트 모두) + "재생 중인 곡은 삭제할 수 없습니다" 메시지
- **검색어 특수문자**: Unicode 이모지, 한글, 일본어 등 다국어 검색 지원
- **Empty Queue**: Queue가 비어 있을 때 "아직 추가된 곡이 없습니다" 플레이스홀더 표시

## Requirements *(mandatory)*

### Functional Requirements

#### 검색 기능
- **FR-001**: 시스템은 게스트가 Spotify 카탈로그 전체에서 곡을 검색할 수 있어야 함 (Spotify Search API 활용)
- **FR-002**: 시스템은 검색 결과를 1초 이내에 표시해야 함 (초기 20개 + 무한 스크롤)
- **FR-003**: 시스템은 검색 결과에 곡명, 아티스트명, 앨범 커버, 곡 길이를 표시해야 함
- **FR-004**: 시스템은 검색 결과를 클라이언트에 5분간 캐싱해야 함 (동일 검색어 재사용 시 즉시 표시)
- **FR-005**: 시스템은 호스트가 Explicit Content 필터링을 활성화한 경우 검색 결과에서 해당 곡을 제외해야 함

#### 곡 추가 기능
- **FR-006**: 시스템은 게스트가 선택한 곡을 호스트의 Spotify Queue에 즉시 추가해야 함 (`POST /me/player/queue`)
- **FR-007**: 시스템은 곡 추가 시 DB에 로그를 기록해야 함 (session_id, guest_id, track_uri, track_name, artist, album, duration, requested_at)
- **FR-008**: 시스템은 곡 추가 완료 시 2초 이내에 게스트에게 Toast 알림을 표시해야 함
- **FR-009**: 시스템은 10분 이상의 곡 추가를 차단해야 함

#### 중복 및 Rate Limiting
- **FR-010**: 시스템은 Track URI 기준으로 Queue 내 중복 곡을 검사해야 함
- **FR-011**: 시스템은 중복 곡 추가 시도 시 "이미 추가됨" 메시지를 표시하고 신청자 목록에 닉네임을 추가해야 함
- **FR-012**: 시스템은 게스트당 Queue에 최대 3곡까지만 동시 보유를 허용해야 함
- **FR-013**: 시스템은 게스트가 추가한 곡이 재생 완료되면 해당 슬롯을 복원해야 함 (새 곡 추가 가능)
- **FR-014**: 시스템은 재생 완료된 곡의 재추가를 즉시 허용해야 함 (쿨타임 없음)
- **FR-015**: 시스템은 Queue 길이가 50곡에 도달하면 추가 곡 신청을 차단해야 함

#### Queue 관리 기능
- **FR-016**: 시스템은 모든 게스트에게 전체 Queue를 실시간으로 표시해야 함
- **FR-017**: 시스템은 Queue의 각 곡에 신청자 닉네임을 표시해야 함
- **FR-018**: 시스템은 게스트에게 예상 재생 시간을 표시해야 함 (평균 4분/곡 기준)
- **FR-019**: 시스템은 호스트에게 Queue 순서 변경 기능을 제공해야 함 (드래그 앤 드롭)
- **FR-020**: 시스템은 호스트에게 모든 곡 삭제 권한을 제공해야 함
- **FR-021**: 시스템은 게스트에게 본인이 추가한 곡만 삭제할 수 있는 권한을 제공해야 함
- **FR-022**: 시스템은 곡 삭제 시 Spotify Queue에서도 제거를 시도해야 함 (API 한계로 완벽한 동기화 어려울 수 있음)
- **FR-023**: 시스템은 현재 재생 중인 곡의 삭제를 차단해야 함

#### 에러 처리 및 재시도
- **FR-027**: 시스템은 Spotify API 호출 실패 시 3회 자동 재시도를 수행해야 함
- **FR-028**: 시스템은 Spotify API Rate Limit 초과 시 요청을 대기열에 추가하고 순차 처리해야 함
- **FR-029**: 시스템은 호스트의 Access Token 만료 시 자동 갱신 후 재시도해야 함
- **FR-030**: 시스템은 게스트에게 발생한 모든 오류를 명확한 한국어 메시지로 표시해야 함

### Key Entities

- **Song Request**: 게스트가 추가한 곡 정보
  - `id`: 고유 식별자 (UUID)
  - `session_id`: 세션 ID (FK to sessions)
  - `guest_id`: 신청 게스트 ID (FK to participants)
  - `track_uri`: Spotify Track URI (예: `spotify:track:abc123`)
  - `track_name`: 곡명
  - `artist_name`: 아티스트명
  - `album_name`: 앨범명
  - `album_cover_url`: 앨범 커버 이미지 URL (300x300)
  - `duration_ms`: 곡 길이 (밀리초)
  - `preview_url`: 30초 미리듣기 URL (nullable)
  - `explicit`: Explicit 콘텐츠 여부 (boolean)
  - `requested_at`: 신청 시각 (timestamp)
  - `played_at`: 재생 완료 시각 (nullable)
  - `deleted_at`: 삭제 시각 (nullable, soft delete)
  - `queue_position`: Queue 내 순서 (integer)
  - `status`: 상태 (pending/playing/played/deleted)

- **Duplicate Request**: 중복 신청 기록 (같은 Track URI 재신청)
  - `id`: 고유 식별자 (UUID)
  - `original_request_id`: 원본 Song Request ID (FK to song_requests)
  - `guest_id`: 중복 신청 게스트 ID (FK to participants)
  - `requested_at`: 중복 신청 시각 (timestamp)

- **Session Settings**: 세션별 설정 (sessions 테이블에 컬럼 추가 또는 별도 테이블)
  - `explicit_filter_enabled`: Explicit 필터링 활성화 여부 (boolean, default: false)
  - `max_queue_length`: 최대 Queue 길이 (integer, default: 50)
  - `max_songs_per_guest`: 게스트당 최대 동시 보유 곡 수 (integer, default: 3)
  - `max_track_duration_minutes`: 최대 곡 길이 (integer, default: 10)

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 검색어 입력 후 1초 이내에 검색 결과가 표시됨 (95% 이상 케이스)
- **SC-002**: 곡 추가 버튼 클릭 후 2초 이내에 호스트 Spotify Queue에 반영됨 (90% 이상 케이스)
- **SC-003**: Queue 변경 사항(추가/삭제/순서 변경)이 3초 이내에 모든 참여자에게 표시됨
- **SC-004**: 게스트가 곡 추가 시 100%의 경우 Toast 알림이 표시됨
- **SC-005**: 중복 곡 추가 시도 시 100%의 경우 차단되고 신청자 목록에 닉네임이 추가됨
- **SC-006**: Rate Limiting 규칙(3곡 제한)이 100% 정확하게 적용됨
- **SC-007**: 10분 이상 곡 추가 시도 시 100%의 경우 차단됨
- **SC-008**: Spotify API 오류 발생 시 95% 이상의 경우 자동 재시도로 성공함
- **SC-009**: Explicit 필터링 활성화 시 100%의 경우 Explicit 곡이 검색 결과에서 제외됨
- **SC-010**: 게스트당 3곡 제한이 곡 재생 완료 시 100% 정확하게 복원됨

## Assumptions

- **001-Host-Auth-Spotify** 기능이 완전히 구현되어 호스트 인증 및 Spotify API 접근이 가능함
- **002-Session-Guest** 기능이 완전히 구현되어 세션 및 게스트 관리가 가능함
- 호스트는 Spotify Premium 계정으로 인증된 상태이며 활성 디바이스가 있음
- Spotify API Rate Limit (180 req/min)은 정상적인 파티 환경(20명 이하)에서 충분함
- Spotify Queue API (`POST /me/player/queue`)는 즉시 반영되며 신뢰할 수 있음
- Spotify Search API는 한글, 일본어 등 다국어 검색을 지원함
- 모든 게스트는 안정적인 모바일 네트워크 환경에 있음
- Queue 순서 변경은 Spotify API의 제약으로 완벽한 동기화가 어려울 수 있음 (Best Effort)
- 실시간 Queue 동기화는 Feature 004 (Real-time Notifications)에서 구현될 WebSocket/Polling 인프라를 활용함
- DB 스키마는 Supabase PostgreSQL을 사용하며 RLS(Row Level Security)가 적용됨
- 앨범 커버 이미지는 Spotify CDN에서 제공되며 CORS 제약이 없음
