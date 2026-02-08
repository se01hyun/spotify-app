# 세션 생성 문제 해결 가이드

## 📋 문제 요약
`sessions.code` 컬럼이 없어서 세션 생성 시 에러가 발생했습니다.

```
Failed to check code uniqueness: column sessions.code does not exist
```

## ✅ 해결 방법

### 1. Supabase 마이그레이션 실행

**파일 위치:** `E:\Development\Spotify\supabase-music-sessions-migration.sql`

다음 단계를 따라 실행하세요:

1. **Supabase Dashboard 접속**
   - 프로젝트의 Supabase Dashboard로 이동
   - SQL Editor 메뉴 선택

2. **마이그레이션 스크립트 실행**
   - `supabase-music-sessions-migration.sql` 파일 내용을 복사
   - SQL Editor에 붙여넣기
   - 실행 (Run 버튼 클릭)

3. **실행 결과 확인**
   ```sql
   -- 테이블이 정상적으로 생성되었는지 확인
   SELECT table_name 
   FROM information_schema.tables 
   WHERE table_schema = 'public' 
   AND table_name IN ('sessions', 'participants', 'session_events');
   ```

### 2. 생성되는 테이블 구조

#### `sessions` 테이블 (음악 세션)
```sql
- id: UUID (Primary Key)
- code: VARCHAR(6) UNIQUE NOT NULL  ⭐ 6자리 고유 참여 코드
- host_id: UUID (Foreign Key → users.id)
- status: VARCHAR(20) ('active' | 'ended')
- created_at: TIMESTAMP
- ended_at: TIMESTAMP (nullable)
- last_activity_at: TIMESTAMP
```

#### `participants` 테이블 (세션 참여자)
```sql
- id: UUID (Primary Key)
- session_id: UUID (Foreign Key → sessions.id)
- guest_id: VARCHAR(255) (게스트 ID, user_id와 배타적)
- user_id: UUID (인증된 유저 ID, guest_id와 배타적)
- nickname: VARCHAR(100)
- role: VARCHAR(20) ('host' | 'guest')
- joined_at: TIMESTAMP
- left_at: TIMESTAMP (nullable)
- removed_by_host: BOOLEAN
```

#### `session_events` 테이블 (감사 로그)
```sql
- id: UUID (Primary Key)
- session_id: UUID (Foreign Key → sessions.id)
- event_type: VARCHAR(50)
- actor_id: UUID (Foreign Key → participants.id)
- metadata: JSONB
- created_at: TIMESTAMP
```

## 🔍 스키마 검증

### 현재 코드가 기대하는 필드들

**세션 생성 시 (`lib/session/service.ts`)**
```typescript
await supabase
  .from('sessions')
  .insert({
    code,        // ⭐ 필수
    host_id,     // ⭐ 필수
    status: 'active'
  })
```

**세션 조회 시 (`lib/session/service.ts`)**
```typescript
await supabase
  .from('sessions')
  .select('*')
  .eq('code', normalizedCode)  // ⭐ code로 검색
  .eq('status', 'active')
```

### 코드 생성 로직
- **형식**: 6자리 대문자 알파벳+숫자
- **제외 문자**: I, L, O, 0, 1 (혼동 방지)
- **사용 문자**: A-H, J-N, P-Z, 2-9
- **고유성 보장**: 생성 시 기존 활성 세션과 충돌 체크

## 🧪 테스트 방법

### 1. 세션 생성 테스트

```bash
# 개발 서버가 실행 중인지 확인
cd my-app
pnpm run dev
```

### 2. 브라우저에서 테스트

1. **로그인**
   - http://localhost:3001 접속
   - Spotify 계정으로 로그인

2. **세션 페이지 이동**
   - http://localhost:3001/session 접속
   - "새 세션 만들기" 버튼 클릭

3. **세션 생성 확인**
   - 닉네임 입력 (선택사항)
   - "세션 만들기" 버튼 클릭
   - 에러 없이 세션 페이지로 리디렉션되는지 확인

4. **생성된 세션 확인**
   - 6자리 참여 코드가 표시되는지 확인
   - 참여자 목록에 호스트가 표시되는지 확인

### 3. DB에서 직접 확인

```sql
-- 최근 생성된 세션 확인
SELECT 
  s.id,
  s.code,
  s.status,
  s.created_at,
  u.email as host_email
FROM sessions s
JOIN users u ON s.host_id = u.id
ORDER BY s.created_at DESC
LIMIT 5;

-- 참여자 확인
SELECT 
  p.nickname,
  p.role,
  p.joined_at,
  s.code as session_code
FROM participants p
JOIN sessions s ON p.session_id = s.id
ORDER BY p.joined_at DESC
LIMIT 10;
```

## 📁 관련 파일 구조

```
my-app/
├── lib/session/
│   ├── index.ts              # 세션 모듈 export
│   ├── service.ts            # 세션 비즈니스 로직
│   ├── code-generator.ts     # 6자리 코드 생성
│   └── types.ts              # TypeScript 타입 정의
├── app/api/sessions/
│   └── route.ts              # POST /api/sessions 엔드포인트
├── app/(dashboard)/session/
│   ├── page.tsx              # 세션 대시보드
│   └── [sessionId]/
│       └── page.tsx          # 활성 세션 뷰 (호스트)
├── app/join/[code]/
│   └── page.tsx              # 코드로 세션 참여 (게스트)
└── components/session/
    └── CreateSessionButton.client.tsx  # 세션 생성 버튼

supabase-music-sessions-migration.sql  # DB 마이그레이션 스크립트
```

## ⚠️ 주의사항

### NextAuth `sessions` 테이블과의 구분

이 프로젝트는 **두 종류의 sessions**를 사용합니다:

1. **NextAuth Sessions** (JWT 전략 사용)
   - NextAuth 인증 세션
   - JWT로 관리되므로 DB 테이블 없음
   - `lib/auth.ts`에서 `session.strategy = 'jwt'` 설정

2. **Music Sessions** ⭐ (이번에 생성하는 테이블)
   - 음악 공유 세션
   - Supabase `sessions` 테이블에 저장
   - `code` 필드로 게스트 참여 관리

### 기존 스키마와의 호환성

- `supabase-schema.sql`: NextAuth + Users 테이블만 포함
- `supabase-music-sessions-migration.sql`: Music sessions 테이블 추가
- 두 마이그레이션 모두 실행되어야 정상 작동

## 🚀 마이그레이션 후 예상 동작

### 정상 흐름

1. **호스트가 세션 생성**
   ```
   POST /api/sessions
   → 6자리 코드 생성 (예: "X9K7M2")
   → sessions 테이블에 INSERT
   → participants 테이블에 호스트 추가
   → /session/{sessionId}로 리디렉션
   ```

2. **게스트가 코드로 참여**
   ```
   GET /join/X9K7M2
   → sessions 테이블에서 코드로 검색
   → 세션 정보 표시
   → 닉네임 입력 후 참여
   → participants 테이블에 게스트 추가
   ```

3. **실시간 동기화**
   - Supabase Realtime을 통해 참여자 변경사항 실시간 반영
   - 호스트는 참여자 목록 실시간 확인 가능

## 📝 체크리스트

마이그레이션 완료 후 다음을 확인하세요:

- [ ] `sessions` 테이블 생성 확인
- [ ] `sessions.code` 컬럼 존재 확인 (VARCHAR(6) UNIQUE NOT NULL)
- [ ] `participants` 테이블 생성 확인
- [ ] `session_events` 테이블 생성 확인
- [ ] 인덱스들이 정상 생성되었는지 확인
- [ ] 세션 생성이 에러 없이 완료되는지 테스트
- [ ] 생성된 세션에 6자리 코드가 할당되는지 확인
- [ ] 호스트가 참여자로 자동 추가되는지 확인

## 🐛 트러블슈팅

### 문제: 마이그레이션 실행 시 에러

**원인 1: users 테이블이 없음**
```sql
-- supabase-schema.sql을 먼저 실행해야 함
-- users 테이블이 sessions.host_id FK로 참조됨
```

**해결**: `supabase-schema.sql`을 먼저 실행

**원인 2: 테이블이 이미 존재함**
```sql
-- IF NOT EXISTS를 사용하므로 중복 실행해도 안전함
-- 하지만 스키마가 다르면 수동으로 삭제 후 재생성 필요
```

**해결**:
```sql
-- 기존 테이블 삭제 (데이터 손실 주의!)
DROP TABLE IF EXISTS session_events CASCADE;
DROP TABLE IF EXISTS participants CASCADE;
DROP TABLE IF EXISTS sessions CASCADE;

-- 그 후 마이그레이션 재실행
```

### 문제: 세션 생성 후에도 에러 발생

**확인 사항:**
1. 개발 서버 재시작
   ```bash
   # Ctrl+C로 중단 후
   pnpm run dev
   ```

2. 브라우저 캐시 삭제 (Hard Refresh)
   - Windows: Ctrl + Shift + R
   - Mac: Cmd + Shift + R

3. Next.js 캐시 삭제
   ```bash
   rm -rf .next
   pnpm run dev
   ```

## 📞 추가 도움

문제가 지속되면 다음을 확인하세요:

1. **Supabase Logs**
   - Supabase Dashboard > Logs
   - 에러 메시지 확인

2. **Browser Console**
   - F12 > Console 탭
   - 네트워크 탭에서 API 응답 확인

3. **서버 로그**
   - 터미널의 `pnpm run dev` 출력 확인
   - 에러 스택 트레이스 확인

---

**생성일**: 2026-01-14
**목적**: Feature 003 UI 통합 중 발견된 sessions.code 컬럼 누락 문제 해결
