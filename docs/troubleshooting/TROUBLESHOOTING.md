# 트러블슈팅 가이드

## 현재 오류: error=spotify

### 증상
```
GET /login?error=spotify 404
```

### 가능한 원인

1. **Spotify Client ID/Secret 오류**
   - 환경 변수가 올바르지 않음
   - Spotify Dashboard의 자격 증명과 불일치

2. **Redirect URI 불일치**
   - Spotify Dashboard: `http://20.30.7.205:3001/api/auth/callback/spotify`
   - 실제 요청: 다른 URL

3. **Supabase 연결 오류**
   - 데이터베이스 테이블이 생성되지 않음
   - RLS 정책 문제

### 해결 단계

#### 1. 환경 변수 확인

```bash
cd my-app
pnpm check-env
```

**확인 사항:**
- ✓ NEXTAUTH_URL: http://20.30.7.205:3001
- ✓ NEXTAUTH_SECRET: Set
- ✓ SPOTIFY_CLIENT_ID: Set
- ✓ SPOTIFY_CLIENT_SECRET: Set
- ✓ Supabase URL/Keys: Set

#### 2. Spotify Developer Dashboard 확인

https://developer.spotify.com/dashboard 접속

**체크리스트:**
- [ ] App이 생성되어 있음
- [ ] **Edit Settings** 클릭
- [ ] **Redirect URIs**에 정확히 추가:
  ```
  http://20.30.7.205:3001/api/auth/callback/spotify
  ```
- [ ] **Save** 버튼 클릭 (중요!)
- [ ] Client ID와 Secret을 `.env.local`과 비교

#### 3. 서버 로그 확인

서버 재시작 후 터미널에서 다음을 확인:

```bash
# 서버 시작 시
[NextAuth] Environment Configuration:
  NEXTAUTH_URL: http://20.30.7.205:3001
  NEXTAUTH_SECRET: ✓ Set
  SPOTIFY_CLIENT_ID: ✓ Set
  SPOTIFY_CLIENT_SECRET: ✓ Set

# 로그인 버튼 클릭 시
[auth][debug] ...
```

**오류 찾기:**
```bash
# 다음과 같은 오류 메시지를 찾아보세요
[auth][error] OAuthSignin
[auth][error] OAuthCallback
[auth][error] ...
```

#### 4. Supabase 데이터베이스 확인

https://supabase.com/dashboard 접속

**SQL Editor에서 실행:**
```sql
-- 테이블 존재 확인
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public' 
AND table_name IN ('users', 'accounts', 'sessions', 'verification_tokens');
```

**예상 결과:** 4개 테이블 모두 존재해야 함

**테이블이 없다면:**
```bash
# 프로젝트 루트에서
# supabase-schema.sql 파일의 내용을 Supabase SQL Editor에 붙여넣고 실행
```

#### 5. 테스트: 환경 변수 출력

`lib/auth.ts`에 임시로 추가:

```typescript
console.log('[DEBUG] Spotify Config:', {
  clientId: process.env.SPOTIFY_CLIENT_ID?.substring(0, 10) + '...',
  clientSecret: process.env.SPOTIFY_CLIENT_SECRET ? 'SET' : 'MISSING',
  redirectUri: `${process.env.NEXTAUTH_URL}/api/auth/callback/spotify`
})
```

서버 재시작 후 로그 확인

#### 6. 직접 Spotify OAuth URL 테스트

브라우저에서 직접 접속:

```
http://20.30.7.205:3001/api/auth/signin/spotify
```

**예상 동작:**
1. Spotify 로그인 페이지로 리다이렉트
2. 권한 승인 페이지 표시

**오류 발생 시:**
- NextAuth 또는 Spotify 자격 증명 문제
- 터미널 로그 확인

### 일반적인 해결책

#### 문제: "Invalid client"
```
→ Spotify Client ID/Secret이 잘못됨
→ .env.local 파일 확인
→ Spotify Dashboard에서 다시 복사
```

#### 문제: "Invalid redirect URI"  
```
→ Spotify Dashboard의 Redirect URI 확인
→ 정확히 입력: http://20.30.7.205:3001/api/auth/callback/spotify
→ Save 버튼 클릭 확인
→ 서버 재시작
```

#### 문제: "Adapter error"
```
→ Supabase 연결 오류
→ 테이블이 생성되지 않음
→ supabase-schema.sql 실행 필요
```

### 긴급 해결책: pages 설정 제거

`lib/auth.ts`에서 임시로:

```typescript
export const authOptions: NextAuthOptions = {
  // ... 다른 설정
  // pages: {
  //   signIn: '/login',
  //   error: '/error',
  // },
  // 위 부분을 주석 처리하면 NextAuth 기본 페이지 사용
}
```

이렇게 하면 NextAuth의 내장 오류 페이지에서 더 자세한 정보를 볼 수 있습니다.

### 다음 단계

1. 위의 단계를 순서대로 확인
2. 서버 로그의 오류 메시지 확인
3. 필요시 스크린샷이나 로그 공유

