# UUID 에러 수정 가이드

## 🐛 발생한 에러

```
invalid input syntax for type uuid: "31ik46s7d5owxk5zgdppubu3icpy"
```

## 🔍 원인 분석

1. **Spotify User ID vs UUID 불일치**
   - Spotify user ID: `31ik46s7d5owxk5zgdppubu3icpy` (문자열)
   - Supabase users.id: UUID 형식 요구
   - NextAuth가 Supabase에 user를 저장하지 않음

2. **스키마 구조**
   ```sql
   users 테이블:
   - id: UUID (Primary Key)
   - spotify_user_id: VARCHAR(255) (Spotify의 실제 ID)
   
   sessions 테이블:
   - host_id: UUID (users.id 참조)
   ```

3. **문제 발생 지점**
   - NextAuth 로그인 시 Supabase에 user 생성 안 됨
   - API에서 `session.user.id` (Spotify ID)를 그대로 사용
   - Spotify ID를 UUID로 변환하지 않음

## ✅ 적용된 수정 사항

### 1. `lib/auth.ts` - NextAuth signIn 콜백 추가

```typescript
async signIn({ user, account, profile }) {
  // Supabase에 user 생성 또는 조회
  // Spotify user ID → Supabase UUID 매핑
  // user.id를 Supabase UUID로 설정
}
```

**동작 방식:**
1. Spotify 로그인 시 profile.id (Spotify user ID) 가져오기
2. Supabase users 테이블에서 spotify_user_id로 조회
3. 없으면 새 user 생성 (UUID 자동 생성)
4. 있으면 기존 UUID 사용
5. accounts 테이블에 토큰 정보 저장

### 2. `lib/api/helpers.ts` - getAuthenticatedUser 개선

```typescript
export async function getAuthenticatedUser() {
  // session.user.id가 UUID인지 Spotify ID인지 확인
  // Spotify ID면 Supabase에서 UUID 조회/생성
  // UUID 반환
}
```

**동작 방식:**
1. 정규식으로 UUID 형식 체크
2. UUID 아니면 (= Spotify ID) Supabase 조회
3. 없으면 자동으로 user 생성
4. UUID 반환

## 🚀 테스트 방법

### 방법 1: 로그아웃 후 재로그인 (권장)

가장 확실한 방법:

1. **로그아웃**
   - http://localhost:3001/profile 접속
   - "로그아웃" 버튼 클릭

2. **재로그인**
   - http://localhost:3001 접속
   - "Spotify로 로그인" 클릭

3. **세션 생성 테스트**
   - http://localhost:3001/session 접속
   - "새 세션 만들기" 클릭
   - ✅ 에러 없이 세션 생성됨

### 방법 2: 개발 서버만 재시작

기존 로그인 상태 유지:

1. **개발 서버 재시작**
   ```bash
   # 터미널에서 Ctrl+C
   pnpm run dev
   ```

2. **세션 생성 테스트**
   - http://localhost:3001/session 접속
   - "새 세션 만들기" 클릭
   - ✅ `getAuthenticatedUser`가 자동으로 UUID 매핑

## 📋 체크리스트

- [ ] Supabase 마이그레이션 실행 완료 (`supabase-music-sessions-migration.sql`)
- [ ] 개발 서버 재시작
- [ ] 로그아웃 후 재로그인 (또는 첫 API 호출 시 자동 매핑 대기)
- [ ] 세션 생성 성공 확인
- [ ] 터미널에 UUID 에러 없음 확인

## 🔬 확인 방법

### 1. Supabase에서 user 확인

```sql
SELECT 
  id,
  spotify_user_id,
  email,
  created_at
FROM users
ORDER BY created_at DESC
LIMIT 5;
```

**예상 결과:**
```
id                                   | spotify_user_id              | email
-------------------------------------|------------------------------|-------------------
550e8400-e29b-41d4-a716-446655440000 | 31ik46s7d5owxk5zgdppubu3icpy | user@example.com
```

### 2. 세션 생성 확인

```sql
SELECT 
  s.id,
  s.code,
  s.host_id,
  u.spotify_user_id,
  u.email
FROM sessions s
JOIN users u ON s.host_id = u.id
ORDER BY s.created_at DESC
LIMIT 5;
```

**예상 결과:**
```
code   | host_id (UUID)                       | spotify_user_id
-------|--------------------------------------|-------------------
X9K7M2 | 550e8400-e29b-41d4-a716-446655440000 | 31ik46s7d5owxk5zgdppubu3icpy
```

## 🎯 핵심 변경 사항 요약

### Before (문제 상황)

```typescript
// NextAuth signIn - Supabase에 user 저장 안 됨
session.user.id = "31ik46s7d5owxk5zgdppubu3icpy" // Spotify ID

// API 호출
POST /api/sessions
body: { hostId: "31ik46s7d5owxk5zgdppubu3icpy" } // ❌ UUID 아님

// SQL 실행
INSERT INTO sessions (host_id, ...)
VALUES ('31ik46s7d5owxk5zgdppubu3icpy', ...) // ❌ 에러!
```

### After (수정 후)

```typescript
// NextAuth signIn - Supabase에 user 생성
const { data } = await supabase.from('users').insert({
  spotify_user_id: "31ik46s7d5owxk5zgdppubu3icpy"
}).select('id')

session.user.id = data.id // "550e8400-e29b-41d4-a716-446655440000"

// API 호출
POST /api/sessions
body: { hostId: "550e8400-e29b-41d4-a716-446655440000" } // ✅ UUID

// SQL 실행
INSERT INTO sessions (host_id, ...)
VALUES ('550e8400-e29b-41d4-a716-446655440000', ...) // ✅ 성공!
```

## 🛡️ 이중 안전망

1. **signIn 콜백** (신규 로그인)
   - 로그인 시 Supabase에 user 생성
   - JWT 토큰에 UUID 저장

2. **getAuthenticatedUser** (기존 세션)
   - API 호출 시 UUID 검증
   - Spotify ID면 자동으로 UUID 매핑
   - 백워드 호환성 보장

## 🐛 트러블슈팅

### 문제: 여전히 UUID 에러 발생

**해결책 1: 하드 리프레시**
```bash
# 브라우저에서
Ctrl + Shift + R (Windows)
Cmd + Shift + R (Mac)
```

**해결책 2: 로그아웃 후 재로그인**
- 가장 확실한 방법
- 새 JWT 토큰 발급됨

**해결책 3: 쿠키 삭제**
- 브라우저 개발자도구 > Application > Cookies
- `next-auth.session-token` 삭제
- 페이지 새로고침

### 문제: Supabase에 user가 생성되지 않음

**확인 사항:**
```sql
-- users 테이블 존재 확인
SELECT COUNT(*) FROM users;

-- 스키마 확인
\d users
```

**해결책:**
```bash
# supabase-schema.sql을 먼저 실행했는지 확인
# users, accounts 테이블이 먼저 생성되어야 함
```

### 문제: signIn 콜백에서 에러

**로그 확인:**
```bash
# 터미널에서 에러 메시지 확인
# "Failed to create user:" 또는 "SignIn callback error:"
```

**일반적인 원인:**
1. Supabase 연결 문제 (.env.local 확인)
2. users 테이블이 없음
3. spotify_user_id UNIQUE 제약 조건 위반 (중복)

## 📝 관련 파일

- `lib/auth.ts` - NextAuth 설정 + signIn 콜백
- `lib/api/helpers.ts` - getAuthenticatedUser UUID 매핑
- `lib/supabase/client.ts` - Supabase 클라이언트
- `supabase-schema.sql` - users, accounts 테이블
- `supabase-music-sessions-migration.sql` - sessions 테이블

## ✨ 추가 개선 사항

이번 수정으로 다음 기능도 자동으로 작동합니다:

1. **자동 회원가입**
   - 첫 로그인 시 Supabase에 user 자동 생성
   - 별도의 회원가입 프로세스 불필요

2. **토큰 자동 갱신**
   - refresh_token이 accounts 테이블에 저장됨
   - NextAuth가 자동으로 토큰 갱신

3. **일관된 user ID**
   - 모든 API에서 Supabase UUID 사용
   - 데이터 무결성 보장

---

**생성일**: 2026-01-14
**목적**: UUID vs Spotify ID 타입 불일치 에러 해결
