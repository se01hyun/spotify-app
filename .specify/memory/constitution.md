# SpotifySync Constitution

<!--
Sync Impact Report:
Version change: 1.0.0 → 1.1.0
Modified principles:
  - Principle I (Spotify Brand Identity): Added design-system.md reference requirement
Added sections: None
Removed sections: None
Templates requiring updates:
  ✅ plan-template.md - no changes needed
  ✅ spec-template.md - no changes needed
  ✅ tasks-template.md - no changes needed
Follow-up TODOs: None
-->

## Core Principles (핵심 원칙)

### I. Spotify Brand Identity (NON-NEGOTIABLE)

The application MUST adhere to Spotify's official brand guidelines at all times. This is a Spotify-branded service and visual consistency is mandatory.

> **한국어**: 애플리케이션은 항상 Spotify 공식 브랜드 가이드라인을 준수해야 합니다. 이것은 Spotify 브랜드 서비스이며 시각적 일관성은 필수입니다.

**Rules**:
- Theme MUST be Premium Dark Mode
  - _테마는 반드시 프리미엄 다크 모드여야 함_
- Color palette MUST use only Spotify Green (`#1DB954`), Deep Black (`#191414`), and Pure White (`#FFFFFF`)
  - _컬러 팔레트는 오직 Spotify Green (#1DB954), Deep Black (#191414), Pure White (#FFFFFF)만 사용_
- Neon borders (Neon Pink for Host sections, Neon Blue for Guest sections) MUST be used to distinguish user roles
  - _네온 보더(호스트 섹션은 네온 핑크, 게스트 섹션은 네온 블루)를 사용하여 사용자 역할을 구분해야 함_
- Glassmorphism effects MUST be applied to card layouts
  - _Glassmorphism(반투명 유리) 효과를 카드 레이아웃에 적용해야 함_
- All UI components MUST follow Spotify's design system principles
  - _모든 UI 컴포넌트는 Spotify 디자인 시스템 원칙을 따라야 함_
- **All UI/UX work MUST reference `docs/design-system.md` for color tokens, typography, component patterns, and styling guidelines**
  - _모든 UI/UX 작업은 색상 토큰, 타이포그래피, 컴포넌트 패턴, 스타일링 가이드라인을 위해 `docs/design-system.md`를 반드시 참조해야 함_

**Rationale**: SpotifySync is a social extension of the Spotify experience. Users expect a seamless, premium Spotify aesthetic. Brand consistency builds trust and provides professional polish that differentiates this from generic music apps.

> **한국어 근거**: SpotifySync는 Spotify 경험의 소셜 확장입니다. 사용자는 원활하고 프리미엄한 Spotify 미학을 기대합니다. 브랜드 일관성은 신뢰를 구축하고 일반 음악 앱과 차별화되는 전문적인 완성도를 제공합니다.

---

### II. Session-First Architecture (NON-NEGOTIABLE)

All features MUST be designed around ephemeral, real-time sessions for in-person gatherings. This is not a persistent playlist manager or social network.

> **한국어**: 모든 기능은 오프라인 모임을 위한 임시 실시간 세션을 중심으로 설계되어야 합니다. 이것은 영구 플레이리스트 관리자나 소셜 네트워크가 아닙니다.

**Rules**:
- Host MUST have Spotify Premium account with active device
  - _호스트는 반드시 활성 디바이스가 있는 Spotify Premium 계정을 가져야 함_
- Session creation MUST generate unique access codes/QR codes
  - _세션 생성 시 고유한 액세스 코드/QR 코드를 생성해야 함_
- Sessions MUST have explicit start and end states
  - _세션은 명확한 시작 및 종료 상태를 가져야 함_
- All session activities MUST be tracked and persisted in Supabase
  - _모든 세션 활동은 Supabase에 추적 및 저장되어야 함_
- Session data MUST be available for post-session analytics and playlist export
  - _세션 데이터는 세션 후 분석 및 플레이리스트 내보내기에 사용 가능해야 함_
- NO login required for guests - access via QR/code only
  - _게스트는 로그인이 필요 없으며 QR/코드로만 접근 가능_
- Nickname setting is MANDATORY for guests upon entry
  - _게스트는 입장 시 닉네임 설정이 필수_

**Rationale**: SpotifySync solves the in-person gathering use case (road trips, parties). The session model ensures the app remains focused on temporary, location-specific events rather than becoming a general-purpose music social network. Tracking session data enables the unique "DJ of the Day" analytics that make the experience memorable.

> **한국어 근거**: SpotifySync는 오프라인 모임(드라이브, 파티) 사용 사례를 해결합니다. 세션 모델은 앱이 일반적인 음악 소셜 네트워크가 아닌 임시적이고 장소 특정적인 이벤트에 집중하도록 보장합니다. 세션 데이터 추적은 경험을 기억에 남게 만드는 고유한 '오늘의 DJ' 분석을 가능하게 합니다.

---

### III. Real-time Synchronization (NON-NEGOTIABLE)

Guest actions MUST reflect immediately in the host's Spotify Queue and vice versa. Latency is the enemy of shared music experiences.

> **한국어**: 게스트 행동은 호스트의 Spotify Queue에 즉시 반영되어야 하며 그 반대도 마찬가지입니다. 지연은 공유 음악 경험의 적입니다.

**Rules**:
- Song additions MUST use Spotify Web API `POST /me/player/queue` immediately
  - _곡 추가는 즉시 Spotify Web API `POST /me/player/queue`를 사용해야 함_
- Real-time notifications (Toast) MUST display when guests add songs, showing format: "User 'XX' added [Song Title]!"
  - _게스트가 곡을 추가하면 실시간 알림(Toast)이 표시되어야 함: "OOO님이 [곡명]을 추가했습니다!"_
- Queue display MUST show requester nicknames in real-time (e.g., "Requested by 서현")
  - _큐 디스플레이는 신청자의 닉네임을 실시간으로 표시해야 함 (예: "Requested by 서현")_
- Technology choice (Supabase Realtime WebSockets vs Optimized Polling) MUST be decided based on implementation efficiency and latency testing
  - _기술 선택(Supabase Realtime WebSockets vs 최적화된 Polling)은 구현 효율성 및 지연 테스트를 기반으로 결정되어야 함_
- Target: <2 second latency from guest request to host queue reflection
  - _목표: 게스트 요청부터 호스트 큐 반영까지 2초 미만의 지연_

**Rationale**: The core value proposition is "everyone becomes a DJ together." If there's a 10+ second delay between a guest adding a song and it appearing, the social dynamic breaks. Real-time feedback creates the shared jukebox feel that makes the experience engaging.

> **한국어 근거**: 핵심 가치 제안은 "모두가 함께 DJ가 된다"입니다. 게스트가 곡을 추가하고 나타나는 데 10초 이상 지연되면 소셜 다이나믹이 깨집니다. 실시간 피드백은 경험을 매력적으로 만드는 공유 주크박스 느낌을 만듭니다.

---

### IV. Guest-Centric Experience (NON-NEGOTIABLE)

Guests are first-class participants, not second-class spectators. The guest interface MUST be frictionless and empowering.

> **한국어**: 게스트는 일등 참가자이며 이등 관객이 아닙니다. 게스트 인터페이스는 마찰이 없고 권한을 부여해야 합니다.

**Rules**:
- NO authentication required for guests
  - _게스트에게 인증이 필요하지 않음_
- Nickname setting MUST be mandatory but simple (one field, immediate access)
  - _닉네임 설정은 필수이지만 간단해야 함 (한 필드, 즉시 접근)_
- Search interface MUST be optimized for mobile (guests use phones while host uses speaker)
  - _검색 인터페이스는 모바일에 최적화되어야 함 (게스트는 호스트가 스피커를 사용하는 동안 폰을 사용)_
- Lyrics display (Karaoke Mode) MUST be available on guest devices for sing-along experience
  - _가사 디스플레이(노래방 모드)는 게스트 디바이스에서 싱어롱 경험을 위해 사용 가능해야 함_
- Guests MUST be able to see current queue and their contributions
  - _게스트는 현재 큐와 자신의 기여를 볼 수 있어야 함_
- UI MUST be control-centric for Hosts, search/request-centric for Guests
  - _UI는 호스트에게 제어 중심, 게스트에게 검색/요청 중심이어야 함_

**Rationale**: If guests need to create accounts, download apps, or navigate complex UIs, adoption fails. The power of SpotifySync is its accessibility - scan a QR, pick a nickname, start adding songs. Removing friction maximizes participation.

> **한국어 근거**: 게스트가 계정을 만들거나 앱을 다운로드하거나 복잡한 UI를 탐색해야 하면 채택이 실패합니다. SpotifySync의 힘은 접근성입니다 - QR을 스캔하고 닉네임을 선택하고 곡을 추가하기 시작합니다. 마찰 제거는 참여를 극대화합니다.

---

### V. Data Preservation (NON-NEGOTIABLE)

All session activities MUST be recorded for future analytics and playlist generation. Memory is part of the value.

> **한국어**: 모든 세션 활동은 향후 분석 및 플레이리스트 생성을 위해 기록되어야 합니다. 기억은 가치의 일부입니다.

**Rules**:
- Supabase MUST store: session ID, timestamp, guest nickname, song URI, song metadata
  - _Supabase는 다음을 저장해야 함: 세션 ID, 타임스탬프, 게스트 닉네임, 곡 URI, 곡 메타데이터_
- Session Recap MUST include: 'DJ of the Day' (오늘의 DJ), 'Top Genres' (인기 장르), 'BPM Trends' (BPM 추이)
  - _세션 리포트는 다음을 포함해야 함: '오늘의 DJ', '인기 장르', 'BPM 추이'_
- Playlist Export MUST create a new Spotify playlist with all session songs in host's account
  - _플레이리스트 내보내기는 호스트 계정에 모든 세션 곡으로 새로운 Spotify 플레이리스트를 만들어야 함_
- Data retention policy MUST be defined (recommend: 90 days minimum)
  - _데이터 보존 정책을 정의해야 함 (권장: 최소 90일)_
- Personal data (nicknames) MUST be handled per GDPR/privacy standards if applicable
  - _개인 데이터(닉네임)는 해당되는 경우 GDPR/개인정보 보호 표준에 따라 처리되어야 함_

**Rationale**: The post-session recap ("Remember when Sarah added that weird polka song at 2 AM?") turns a fun night into a lasting memory. The playlist export gives hosts a curated memento. Without data preservation, SpotifySync is just a fancy remote control - with it, it's a social memory maker.

> **한국어 근거**: 세션 후 리캡("새벽 2시에 사라가 추가한 이상한 폴카 곡 기억나?")은 재미있는 밤을 지속적인 기억으로 바꿉니다. 플레이리스트 내보내기는 호스트에게 큐레이션된 추억을 제공합니다. 데이터 보존이 없으면 SpotifySync는 단순한 리모콘일 뿐이지만, 데이터 보존이 있으면 소셜 메모리 메이커입니다.

---

### VI. Smart Curation & Safety (NON-NEGOTIABLE)

The system MUST protect hosts from spam, duplicates, and abuse while preserving guest freedom.

> **한국어**: 시스템은 게스트의 자유를 보존하면서 스팸, 중복 및 남용으로부터 호스트를 보호해야 합니다.

**Rules**:
- **Duplicate Prevention**: MUST block songs already present in the current queue
  - _중복 방지: 현재 큐에 이미 있는 곡을 차단해야 함_
- **Anti-Spam**: MUST implement rate limiting (e.g., max 3 consecutive requests per nickname)
  - _도배 방지: 속도 제한을 구현해야 함 (예: 닉네임당 최대 3개 연속 요청)_
- Explicit content handling: MUST respect host's Spotify explicit content settings
  - _노골적 콘텐츠 처리: 호스트의 Spotify 노골적 콘텐츠 설정을 존중해야 함_
- Queue length limits: MUST define max queue size (recommend: 50 songs)
  - _큐 길이 제한: 최대 큐 크기를 정의해야 함 (권장: 50곡)_
- Host override: Host MUST have ability to remove songs from queue if needed
  - _호스트 재정의: 호스트는 필요한 경우 큐에서 곡을 제거할 수 있어야 함_

**Rationale**: Without safeguards, a single guest could add 100 songs or repeatedly add the same song. Smart curation maintains the shared jukebox spirit while preventing abuse. The host remains in control of their speaker and Spotify account.

> **한국어 근거**: 보호 장치가 없으면 단일 게스트가 100곡을 추가하거나 같은 곡을 반복적으로 추가할 수 있습니다. 스마트 큐레이션은 남용을 방지하면서 공유 주크박스 정신을 유지합니다. 호스트는 자신의 스피커와 Spotify 계정을 제어할 수 있습니다.

---

## Technical Requirements (기술 요구사항)

### Authentication & Authorization (인증 및 권한 부여)

- Host authentication MUST use NextAuth.js with Spotify OAuth
  - _호스트 인증은 NextAuth.js와 Spotify OAuth를 사용해야 함_
- Spotify Premium verification MUST occur before session creation
  - _Spotify Premium 확인은 세션 생성 전에 발생해야 함_
- Guest access MUST be anonymous with nickname-only identification
  - _게스트 액세스는 닉네임만으로 익명이어야 함_
- Session codes MUST be cryptographically secure (recommend: 6-8 character alphanumeric)
  - _세션 코드는 암호학적으로 안전해야 함 (권장: 6-8자 영숫자)_

### API Integration (API 통합)

- Spotify Web API MUST be used for all playback and queue operations
  - _모든 재생 및 큐 작업에 Spotify Web API를 사용해야 함_
- Rate limit handling MUST be implemented (Spotify: 180 requests per minute)
  - _속도 제한 처리가 구현되어야 함 (Spotify: 분당 180개 요청)_
- Token refresh MUST be automatic and transparent
  - _토큰 새로 고침은 자동이고 투명해야 함_
- API errors MUST provide actionable user guidance
  - Example: "No active device found - please open Spotify on your phone or computer"
  - _API 오류는 실행 가능한 사용자 가이드를 제공해야 함_
  - _예: "활성 디바이스를 찾을 수 없습니다 - 휴대폰 또는 컴퓨터에서 Spotify를 열어주세요"_

### Real-time Infrastructure (실시간 인프라)

- Implementation choice: Supabase Realtime (WebSockets) OR Optimized Polling
  - _구현 선택: Supabase Realtime (WebSockets) 또는 최적화된 Polling_
- Decision criteria: latency testing (<2s target), connection stability, cost at scale
  - _결정 기준: 지연 테스트 (2초 미만 목표), 연결 안정성, 규모에 따른 비용_
- Fallback mechanism MUST exist if WebSocket connection fails
  - _WebSocket 연결이 실패하면 대체 메커니즘이 존재해야 함_
- Client reconnection MUST be automatic and seamless
  - _클라이언트 재연결은 자동이고 원활해야 함_

### Lyrics Integration (가사 통합)

- Third-party API integration (e.g., LRCLib) MUST provide time-synced lyrics
  - _외부 API 통합 (예: LRCLib)은 시간 동기화된 가사를 제공해야 함_
- Lyrics sync MUST use Spotify playback position (ms precision)
  - _가사 동기화는 Spotify 재생 위치를 사용해야 함 (ms 정밀도)_
- Graceful degradation: If lyrics unavailable, hide feature (don't break experience)
  - _우아한 저하: 가사를 사용할 수 없는 경우 기능을 숨김 (경험을 깨뜨리지 않음)_
- Copyright compliance MUST be verified for lyrics API choice
  - _가사 API 선택에 대한 저작권 준수를 확인해야 함_

### Data Layer (데이터 레이어)

- Supabase MUST be the primary database
  - _Supabase는 기본 데이터베이스여야 함_
- Schema MUST support: sessions, guests, song_requests, session_analytics
  - _스키마는 다음을 지원해야 함: sessions, guests, song_requests, session_analytics_
- Database queries MUST be optimized for real-time performance
  - _데이터베이스 쿼리는 실시간 성능에 최적화되어야 함_
- Backup/export functionality MUST exist for session data
  - _세션 데이터에 대한 백업/내보내기 기능이 존재해야 함_

---

## User Experience Standards (사용자 경험 표준)

### Performance (성능)

- Initial page load MUST be <3 seconds on 3G connection
  - _초기 페이지 로드는 3G 연결에서 3초 미만이어야 함_
- Search results MUST appear <1 second after typing
  - _검색 결과는 입력 후 1초 미만에 나타나야 함_
- Queue updates MUST reflect <2 seconds after guest request
  - _큐 업데이트는 게스트 요청 후 2초 미만에 반영되어야 함_
- Session creation MUST complete <5 seconds
  - _세션 생성은 5초 미만에 완료되어야 함_

### Accessibility (접근성)

- All UI components MUST meet WCAG 2.1 AA standards
  - _모든 UI 컴포넌트는 WCAG 2.1 AA 표준을 충족해야 함_
- Color contrast MUST be sufficient (test with dark mode + neon borders)
  - _색상 대비는 충분해야 함 (다크 모드 + 네온 보더로 테스트)_
- Touch targets MUST be minimum 44x44 pixels (mobile-first)
  - _터치 대상은 최소 44x44 픽셀이어야 함 (모바일 우선)_
- Screen readers MUST be supported for critical flows
  - _중요한 플로우에 대해 스크린 리더가 지원되어야 함_

### Error Handling (오류 처리)

- No active device: MUST show visual guide with device selection instructions
  - _활성 디바이스 없음: 디바이스 선택 지침이 포함된 시각적 가이드를 표시해야 함_
- Lost connection: MUST show reconnecting indicator
  - _연결 끊김: 재연결 표시기를 표시해야 함_
- Failed song request: MUST notify guest with clear reason
  - _곡 요청 실패: 명확한 이유와 함께 게스트에게 알려야 함_
- Session end: MUST prompt host before closing to prevent accidental termination
  - _세션 종료: 실수로 종료하는 것을 방지하기 위해 닫기 전에 호스트에게 프롬프트해야 함_

### Responsive Design (반응형 디자인)

- Host interface: Optimized for desktop/tablet (session control dashboard)
  - _호스트 인터페이스: 데스크톱/태블릿에 최적화 (세션 제어 대시보드)_
- Guest interface: Optimized for mobile (search and request)
  - _게스트 인터페이스: 모바일에 최적화 (검색 및 요청)_
- QR code display: MUST be large enough to scan from 2 meters
  - _QR 코드 디스플레이: 2미터에서 스캔할 수 있을 만큼 커야 함_
- All text MUST be readable on small mobile screens
  - _모든 텍스트는 작은 모바일 화면에서 읽을 수 있어야 함_

---

## Governance (거버넌스)

### Amendment Process (수정 프로세스)

1. Proposed changes MUST be documented with rationale
   - _제안된 변경 사항은 근거와 함께 문서화되어야 함_
2. Changes affecting Core Principles (Sections I-VI) require stakeholder approval
   - _핵심 원칙 (섹션 I-VI)에 영향을 미치는 변경 사항은 이해관계자 승인이 필요함_
3. Technical Requirements updates require technical lead review
   - _기술 요구사항 업데이트는 기술 리드 검토가 필요함_
4. All amendments MUST include version bump following semantic versioning
   - _모든 수정 사항은 시맨틱 버전 관리를 따르는 버전 증가를 포함해야 함_

### Version Policy (버전 정책)

- **MAJOR**: Breaking changes to core principles, removed guarantees
  - _핵심 원칙에 대한 중대한 변경, 보장 제거_
- **MINOR**: New principles added, expanded technical requirements
  - _새로운 원칙 추가, 확장된 기술 요구사항_
- **PATCH**: Clarifications, wording improvements, non-semantic updates
  - _명확화, 표현 개선, 비의미론적 업데이트_

### Compliance Review (규정 준수 검토)

- All feature specifications MUST reference relevant constitution principles
  - _모든 기능 사양은 관련 헌법 원칙을 참조해야 함_
- Implementation plans MUST include "Constitution Check" gate
  - _구현 계획은 "헌법 검사(Constitution Check)" 게이트를 포함해야 함_
- Pull requests MUST verify no principle violations
  - _풀 리퀘스트는 원칙 위반이 없는지 확인해야 함_
- Complexity additions MUST be justified against Principle VI (Smart Curation & Safety)
  - _복잡성 추가는 원칙 VI (스마트 선곡 관리 및 안전)에 대해 정당화되어야 함_

### Development Guidance (개발 지침)

- This constitution supersedes all other development practices
  - _이 헌법은 다른 모든 개발 관행보다 우선함_
- Runtime guidance should reference this document
  - _런타임 지침은 이 문서를 참조해야 함_
- When principles conflict, prioritize in order: I → VI
  - _원칙이 충돌하는 경우 순서대로 우선순위를 정함: I → VI_
- Unclear requirements MUST be escalated rather than assumed
  - _불명확한 요구사항은 가정하기보다는 에스컬레이션되어야 함_

---

**Version**: 1.1.0 | **Ratified**: 2026-01-13 | **Last Amended**: 2026-01-14
