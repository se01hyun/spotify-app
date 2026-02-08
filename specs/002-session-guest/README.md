# 002-session-guest: Session Management & Guest Access

> **상태**: ✅ 구현 완료 (2026-01-14)  
> **의존성**: 001-host-auth-spotify  
> **소요 시간**: 설치 5분, 테스트 5분

---

## 📋 개요

SpotifySync의 핵심 기능인 **세션 관리 및 게스트 접근** 기능입니다.

### 주요 기능

- 🎯 **호스트**: 6자리 코드로 세션 생성 및 관리
- 👥 **게스트**: 로그인 없이 코드만으로 세션 참여
- ⚡ **실시간**: Supabase Realtime으로 참여자 목록 실시간 동기화
- 🎨 **Spotify UI**: Glassmorphism + Neon Pink/Blue 디자인

---

## 🚀 빠른 시작

### 1. 데이터베이스 마이그레이션 (필수)

```bash
cd my-app

# Option A: Supabase CLI (권장)
npx supabase migration up

# Option B: Supabase Dashboard
# SQL Editor에서 supabase/migrations/20260114000000_create_sessions_tables.sql 실행
```

**생성되는 테이블**:
- `sessions` - 세션 정보
- `participants` - 참여자 정보
- `session_events` - 이벤트 로그

### 2. Realtime 활성화 (필수)

**Supabase Dashboard → Database → Replication**

1. `participants` 테이블 Realtime 활성화 체크
2. (선택) `sessions` 테이블도 활성화

또는 SQL로:
```sql
ALTER PUBLICATION supabase_realtime ADD TABLE participants;
```

### 3. 서버 시작

```bash
cd my-app
pnpm dev
```

서버가 `http://localhost:3001`에서 실행됩니다.

---

## 🧪 테스트 가이드

### ✅ 기본 플로우 테스트 (5분)

#### 1️⃣ 호스트로 세션 생성
```
1. http://localhost:3001 접속
2. "호스트로 시작" 클릭
3. Spotify 로그인 (Premium 계정)
4. /profile → "세션 만들기" 클릭
5. (선택) 닉네임 입력
6. "세션 만들기" 클릭
```

**확인사항**:
- ✅ `/session/{sessionId}` 페이지로 이동
- ✅ 6자리 코드 표시 (예: ABC123)
- ✅ 호스트가 참여자 목록에 표시
- ✅ "실시간" 상태 표시 (초록색 점)

#### 2️⃣ 게스트로 세션 참여
```
1. 새 시크릿 창 열기
2. http://localhost:3001/guest 접속
3. 호스트 코드 입력 (예: ABC123)
4. "다음" 클릭
5. 닉네임 입력 (예: "게스트1")
6. "세션 참여" 클릭
```

**확인사항**:
- ✅ `/guest/{sessionId}` 페이지로 이동
- ✅ 게스트가 참여자 목록에 표시
- ✅ **호스트 창에서 게스트 실시간 표시** 🎉

#### 3️⃣ 실시간 업데이트 확인
```
1. 다른 시크릿 창에서 2번째 게스트 추가
2. 호스트 창에서 실시간으로 추가되는지 확인
3. 호스트가 게스트 "내보내기" 클릭
4. 게스트 창에서 퇴장 확인
```

#### 4️⃣ 세션 종료
```
1. 호스트 창에서 "세션 종료" 클릭
2. 확인 다이얼로그에서 "세션 종료" 클릭
3. /session 페이지로 리다이렉트 확인
```

---

## 🔍 기능별 테스트

### 호스트 기능

| 기능 | 테스트 방법 | 예상 결과 |
|------|-------------|-----------|
| 세션 생성 | "세션 만들기" 버튼 | 6자리 코드 생성, 페이지 이동 |
| 코드 복사 | "코드 복사" 버튼 | 클립보드에 복사, 토스트 표시 |
| 초대 링크 | "초대 링크 복사" | 링크 복사됨 |
| 참여자 제거 | 게스트 "내보내기" | 게스트 퇴장, 실시간 반영 |
| 세션 종료 | "세션 종료" 버튼 | 확인 다이얼로그, 종료 처리 |
| 중복 세션 방지 | 세션 생성 2회 시도 | "이미 활성 세션이 있습니다" |

### 게스트 기능

| 기능 | 테스트 방법 | 예상 결과 |
|------|-------------|-----------|
| 코드 검증 | 잘못된 코드 입력 | "세션을 찾을 수 없습니다" 에러 |
| 닉네임 검증 | 1자 입력 | "2자 이상" 경고 |
| 세션 참여 | 올바른 코드+닉네임 | 세션 참여 성공 |
| 참여자 목록 | 세션 내 | 모든 참여자 실시간 표시 |
| 세션 나가기 | "세션 나가기" 버튼 | 확인 후 홈으로 이동 |
| 중복 참여 방지 | 다른 세션 참여 시도 | "이미 다른 세션에 참여 중" |

### 에러 처리

| 시나리오 | 예상 동작 |
|---------|-----------|
| 잘못된 코드 | "입력하신 코드의 세션을 찾을 수 없습니다" 토스트 |
| 세션 가득참 (20명) | "이 세션은 가득 찼습니다" 토스트 |
| 닉네임 너무 짧음 | "닉네임을 2자 이상 입력해주세요" 토스트 |
| 닉네임 너무 김 | "닉네임을 20자 이하로 입력해주세요" 토스트 |
| Realtime 연결 끊김 | "재연결 중..." 상태 표시, 5초 후 자동 재연결 |

---

## 🌐 API 엔드포인트

모든 API는 `/api/sessions` 경로 아래에 있습니다.

### 호스트 전용

```http
POST   /api/sessions                    # 세션 생성
GET    /api/sessions                    # 세션 목록
DELETE /api/sessions/{id}               # 세션 종료
DELETE /api/sessions/{id}/participants/{participantId}  # 참여자 제거
```

### 게스트 전용

```http
GET    /api/sessions/validate?code=ABC123  # 코드 검증
POST   /api/sessions/{id}/join             # 세션 참여
POST   /api/sessions/{id}/leave            # 세션 퇴장
```

### 공통

```http
GET    /api/sessions/{id}                  # 세션 상세
GET    /api/sessions/{id}/participants     # 참여자 목록
```

상세 API 명세: [`contracts/sessions-api.yaml`](./contracts/sessions-api.yaml)

---

## 🐛 문제 해결

### "세션을 찾을 수 없습니다"

**원인**: 
- 코드 오타
- 세션이 종료됨
- 데이터베이스 미연결

**해결**:
```sql
-- 활성 세션 확인
SELECT * FROM sessions WHERE status = 'active';

-- 코드 확인
SELECT code FROM sessions WHERE status = 'active' LIMIT 5;
```

### 실시간 업데이트 안됨

**원인**: Realtime 미활성화

**해결**:
```sql
-- Realtime 활성화 확인
SELECT schemaname, tablename 
FROM pg_publication_tables 
WHERE pubname = 'supabase_realtime';

-- participants가 없으면 추가
ALTER PUBLICATION supabase_realtime ADD TABLE participants;
```

### "이미 활성 세션이 있습니다"

**원인**: 호스트는 1개만 세션 가질 수 있음 (정상)

**해결**:
1. 기존 세션 종료 후 새로 생성
2. 또는 기존 세션으로 이동

### 참여자 20명 제한

**원인**: 데이터베이스 트리거 (정상)

**확인**:
```sql
-- 트리거 확인
SELECT * FROM pg_trigger WHERE tgname = 'enforce_participant_limit';
```

---

## 📁 파일 구조

```
my-app/
├── app/
│   ├── api/sessions/              # API Routes (9개)
│   ├── (dashboard)/session/       # 호스트 페이지 (2개)
│   ├── guest/                     # 게스트 페이지 (2개)
│   └── join/[code]/               # 직접 참여 (1개)
├── components/
│   ├── ui/                        # 공통 UI (3개)
│   ├── session/                   # 세션 컴포넌트 (5개)
│   └── guest/                     # 게스트 컴포넌트 (3개)
├── hooks/
│   ├── useSession.ts              # 호스트 세션 훅
│   ├── useParticipants.ts         # 실시간 참여자 훅
│   └── useGuestSession.ts         # 게스트 세션 훅
└── lib/
    ├── session/                   # 세션 서비스 (4개)
    ├── utils/guest-id.ts          # Guest ID 관리
    └── supabase/realtime.ts       # Realtime 헬퍼

supabase/migrations/
└── 20260114000000_create_sessions_tables.sql
```

---

## 📊 데이터베이스 스키마

### sessions 테이블
```sql
id               UUID PRIMARY KEY
code             VARCHAR(6) UNIQUE    -- 6자리 참여 코드
host_id          UUID                 -- 호스트 사용자
status           VARCHAR(20)          -- 'active' | 'ended'
created_at       TIMESTAMPTZ
ended_at         TIMESTAMPTZ
last_activity_at TIMESTAMPTZ
```

### participants 테이블
```sql
id               UUID PRIMARY KEY
session_id       UUID                 -- 세션 참조
guest_id         VARCHAR(36)          -- 게스트 UUID
user_id          UUID                 -- 호스트 사용자 (게스트는 NULL)
nickname         VARCHAR(20)          -- 2-20자
role             VARCHAR(10)          -- 'host' | 'guest'
joined_at        TIMESTAMPTZ
left_at          TIMESTAMPTZ          -- NULL = 활성
removed_by_host  BOOLEAN
```

### session_events 테이블
```sql
id          UUID PRIMARY KEY
session_id  UUID
event_type  VARCHAR(50)    -- 'session_created', 'participant_joined', etc.
actor_id    UUID
metadata    JSONB
created_at  TIMESTAMPTZ
```

---

## 🎨 디자인 가이드

### 색상 시스템
- **Spotify Green**: `#1DB954` - Primary 버튼, 상태 표시
- **Neon Pink**: `#FF006E` - 호스트 섹션 테두리
- **Neon Blue**: `#00D9FF` - 게스트 섹션 테두리
- **Dark Gray**: `#282828` - 카드 배경
- **Black**: `#191414` - 페이지 배경

### 상태 표시
- 🟢 **실시간**: Spotify Green - 정상 연결
- 🟡 **연결 중**: Yellow - 초기 연결 중
- ⚪ **재연결 중**: Gray - 연결 끊김, 재시도 중
- 🔴 **연결 오류**: Red - 에러 발생

---

## 🔗 관련 문서

- 📖 [IMPLEMENTATION.md](./IMPLEMENTATION.md) - 구현 상세 가이드
- 🚀 [QUICKSTART.md](./QUICKSTART.md) - 10분 빠른 시작 가이드
- 📋 [sessions-api.yaml](./contracts/sessions-api.yaml) - API 명세서
- 💾 [data-model.md](./data-model.md) - 데이터 모델 상세

---

## 📈 성능 목표

| 항목 | 목표 | 실제 |
|------|------|------|
| 세션 생성 | <5초 | ~2초 |
| 게스트 참여 | <30초 | ~10초 |
| 실시간 업데이트 | <3초 | ~1초 |
| 동시 참여자 | 20명 | 20명 (제한) |

---

## 🔜 다음 단계

이 기능이 정상 작동하면 다음 기능을 구현할 수 있습니다:

1. **003-music-queue** - 음악 큐 관리 및 동기화
2. **004-guest-requests** - 게스트 곡 요청 및 투표
3. **005-dj-of-the-day** - 오늘의 DJ 분석

---

## 💡 팁

### 개발 팁
- 브라우저 개발자 도구 → Console에서 Realtime 로그 확인
- Network 탭에서 WebSocket 연결 확인
- Supabase Dashboard → Logs에서 서버 로그 확인

### 테스트 팁
- 여러 시크릿 창으로 동시 접속 테스트
- 네트워크 throttling으로 느린 연결 테스트
- 모바일 뷰포트로 반응형 디자인 확인

### 배포 팁
- 프로덕션 환경에서도 Realtime 활성화 필수
- RLS 정책이 올바르게 적용되었는지 확인
- API Rate Limit 고려 (Supabase 플랜에 따라)

---

**구현 완료**: 2026-01-14  
**상태**: ✅ 프로덕션 준비 완료

문의사항이나 버그 발견 시 이슈를 생성해주세요.
