# 🎉 세션 생성 문제 완전 해결 가이드

## 📋 발생했던 에러들

### 0️⃣ 환경 변수 에러 (선행 조건)
```
Missing required environment variables: NEXTAUTH_SECRET, SPOTIFY_CLIENT_ID, ...
```
**원인**: `.env.local` 파일 누락 또는 설정 오류
**해결**: `ENV_SETUP_GUIDE.md` 참조

### 1️⃣ 첫 번째 에러
```
Failed to check code uniqueness: column sessions.code does not exist
```
**원인**: sessions 테이블이 생성되지 않음

### 2️⃣ 두 번째 에러
```
invalid input syntax for type uuid: "31ik46s7d5owxk5zgdppubu3icpy"
```
**원인**: Spotify user ID를 UUID로 변환하지 않음

## ✅ 완전한 해결책

### Step 1: Supabase 마이그레이션 실행

**실행할 SQL** (순서대로):

#### 1-1. Users & Accounts 테이블 (이미 있으면 스킵)

```sql
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  spotify_user_id VARCHAR(255) UNIQUE NOT NULL,
  email VARCHAR(255),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

CREATE TABLE IF NOT EXISTS accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type VARCHAR(255) NOT NULL DEFAULT 'oauth',
  provider VARCHAR(255) NOT NULL DEFAULT 'spotify',
  provider_account_id VARCHAR(255) NOT NULL,
  refresh_token TEXT,
  access_token TEXT,
  expires_at BIGINT,
  token_type VARCHAR(255) DEFAULT 'Bearer',
  scope TEXT,
  id_token TEXT,
  session_state TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
  UNIQUE(provider, provider_account_id)
);
```

#### 1-2. Music Sessions 테이블 (필수)

**파일**: `supabase-music-sessions-migration.sql`의 내용을 복사해서 실행

또는 `MIGRATION_STEPS.md`의 SQL을 사용하세요.

### Step 2: 코드 수정 완료 확인

다음 파일들이 수정되었습니다:

- ✅ `lib/auth.ts` - signIn 콜백 추가 (Supabase user 생성)
- ✅ `lib/api/helpers.ts` - UUID 자동 변환 로직 추가

### Step 3: 개발 서버 재시작

```bash
# 터미널에서
Ctrl+C
pnpm run dev
```

### Step 4: 로그아웃 후 재로그인 ⭐ 중요!

반드시 이 단계를 거쳐야 합니다:

1. http://localhost:3001/profile → "로그아웃"
2. http://localhost:3001 → "Spotify로 로그인"

**이유**: 
- 기존 JWT 토큰에는 Spotify user ID만 있음
- 재로그인 시 signIn 콜백이 실행되어 Supabase에 user 생성
- 새 JWT 토큰에 UUID 저장됨

### Step 5: 세션 생성 테스트

1. http://localhost:3001/session 접속
2. "새 세션 만들기" 클릭
3. 성공!

## 🔍 무엇이 수정되었나?

### 1. Supabase 스키마 생성

```
users 테이블:
  - id: UUID (자동 생성)
  - spotify_user_id: VARCHAR (Spotify의 실제 ID)

sessions 테이블:
  - code: VARCHAR(6) UNIQUE
  - host_id: UUID (users.id 참조)

participants 테이블:
  - session_id: UUID (sessions.id 참조)
  - user_id: UUID (users.id 참조)
```

### 2. NextAuth signIn 콜백 추가

**lib/auth.ts**
```typescript
async signIn({ user, account, profile }) {
  // 1. Spotify user ID로 Supabase users 테이블 조회
  // 2. 없으면 새 user 생성 (UUID 자동 할당)
  // 3. user.id를 Supabase UUID로 설정
  // 4. accounts 테이블에 토큰 저장
}
```

**효과**:
- Spotify 로그인 → Supabase에 user 자동 생성
- `session.user.id` = Supabase UUID ✅

### 3. API 헬퍼 개선

**lib/api/helpers.ts**
```typescript
export async function getAuthenticatedUser() {
  // 1. session.user.id가 UUID인지 체크
  // 2. Spotify ID면 Supabase에서 UUID 조회
  // 3. 없으면 user 자동 생성
  // 4. UUID 반환
}
```

**효과**:
- 백워드 호환성 보장
- 기존 세션에서도 자동 변환

## 🎯 데이터 흐름

### Before (에러 발생)

```
Spotify 로그인
  ↓
session.user.id = "31ik46s7d5owxk5zgdppubu3icpy"
  ↓
POST /api/sessions { hostId: "31ik46s7d5owxk5zgdppubu3icpy" }
  ↓
INSERT INTO sessions (host_id) VALUES ('31ik46s7d5owxk5zgdppubu3icpy')
  ↓
❌ ERROR: invalid input syntax for type uuid
```

### After (정상 작동)

```
Spotify 로그인
  ↓
signIn 콜백 실행:
  - Supabase users 테이블에 user 생성
  - id = "550e8400-e29b-41d4-a716-446655440000" (UUID)
  - spotify_user_id = "31ik46s7d5owxk5zgdppubu3icpy"
  ↓
session.user.id = "550e8400-e29b-41d4-a716-446655440000"
  ↓
POST /api/sessions { hostId: "550e8400-e29b-41d4-a716-446655440000" }
  ↓
INSERT INTO sessions (host_id) VALUES ('550e8400-e29b-41d4-a716-446655440000')
  ↓
✅ SUCCESS: 세션 생성됨!
```

## 📊 확인 방법

### 1. Supabase에서 테이블 확인

```sql
-- 테이블 존재 확인
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public';

-- 예상 결과:
-- users
-- accounts
-- sessions
-- participants
-- session_events
```

### 2. User 생성 확인

```sql
SELECT 
  id,
  spotify_user_id,
  email,
  created_at
FROM users
ORDER BY created_at DESC
LIMIT 1;

-- 예상 결과:
-- id: 550e8400-e29b-41d4-a716-446655440000
-- spotify_user_id: 31ik46s7d5owxk5zgdppubu3icpy
-- email: se01hyunheo@gmail.com
```

### 3. 세션 생성 확인

```sql
SELECT 
  s.code,
  s.status,
  u.email as host_email
FROM sessions s
JOIN users u ON s.host_id = u.id
ORDER BY s.created_at DESC
LIMIT 1;

-- 예상 결과:
-- code: X9K7M2
-- status: active
-- host_email: se01hyunheo@gmail.com
```

## ✅ 체크리스트

완전한 해결을 위한 체크리스트:

### DB 마이그레이션
- [ ] Supabase SQL Editor 접속
- [ ] users/accounts 테이블 생성 (또는 존재 확인)
- [ ] sessions/participants/session_events 테이블 생성
- [ ] `SELECT * FROM sessions LIMIT 1;` 실행 → code 컬럼 존재 확인

### 코드 수정
- [ ] `lib/auth.ts` 파일에 signIn 콜백 있는지 확인
- [ ] `lib/api/helpers.ts` 파일에 UUID 변환 로직 있는지 확인

### 테스트
- [ ] 개발 서버 재시작
- [ ] 로그아웃 실행
- [ ] 재로그인 실행
- [ ] 세션 생성 성공
- [ ] 터미널에 에러 없음

## 🐛 여전히 에러가 발생한다면?

### 에러: "column sessions.code does not exist"

**해결**: 
```sql
-- sessions 테이블 다시 생성
DROP TABLE IF EXISTS session_events CASCADE;
DROP TABLE IF EXISTS participants CASCADE;
DROP TABLE IF EXISTS sessions CASCADE;

-- 그 후 supabase-music-sessions-migration.sql 재실행
```

### 에러: "invalid input syntax for type uuid"

**해결**:
1. **반드시 로그아웃 후 재로그인**
2. 브라우저 쿠키 삭제 (`next-auth.session-token`)
3. 개발 서버 재시작
4. 하드 리프레시 (Ctrl+Shift+R)

### 에러: "Failed to create user"

**확인**:
```bash
# .env.local 파일 확인
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
```

## 📚 상세 가이드 문서

더 자세한 내용은 다음 문서를 참조하세요:

- `MIGRATION_STEPS.md` - 빠른 실행 가이드
- `SESSION_FIX_GUIDE.md` - 세션 테이블 문제 상세 가이드
- `UUID_FIX_GUIDE.md` - UUID 변환 문제 상세 가이드

## 🎊 완료!

모든 단계를 완료하면:

✅ 세션 생성 성공
✅ 6자리 코드 생성
✅ 참여자 관리 가능
✅ Feature 003 완전 통합

---

**생성일**: 2026-01-14  
**문제**: sessions.code 컬럼 누락 + UUID 변환 누락  
**해결**: Supabase 마이그레이션 + NextAuth signIn 콜백 추가
