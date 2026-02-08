# NextAuth v5 Beta - 디버깅 가이드

## 문제: TypeError: Invalid URL

NextAuth v5 beta에서 `getAuthorizationUrl`이 URL을 파싱할 때 `Invalid URL` 오류가 발생합니다.

## 시도한 해결책

### 1. ✅ 환경 변수 검증 추가
- 모든 필수 환경 변수가 설정되었는지 확인
- `NEXTAUTH_SECRET` 길이 검증 (32자 이상)
- 개발 모드에서 환경 변수 로그 출력

### 2. ✅ NextAuth 설정 강화
```typescript
trustHost: true              // 프록시 환경 지원
redirectProxyUrl: NEXTAUTH_URL  // OAuth callback URL 명시
useSecureCookies: false       // 개발 환경에서 http 허용
cookies: { ... }              // 쿠키 옵션 명시적 설정
```

### 3. ✅ 서버 액션 방식으로 변경
- `next-auth/react` 대신 서버 액션 사용
- 클라이언트 사이드 `signIn()` 호출 회피

### 4. ✅ 직접 링크 방식 (최종)
- `<Link href="/api/auth/signin/spotify">` 사용
- NextAuth의 내장 엔드포인트로 직접 이동
- 가장 단순하고 안정적인 방법

### 5. ✅ next.config.ts 설정
- 환경 변수를 `env` 옵션으로 명시적 노출
- `AUTH_URL` (v5 신규 변수) 추가 설정

## 현재 상태

### 환경 변수 (정상)
```
NEXTAUTH_URL: http://20.30.7.205:3001 ✓
NEXTAUTH_SECRET: ✓ Set
SPOTIFY_CLIENT_ID: ✓ Set
SPOTIFY_CLIENT_SECRET: ✓ Set
```

### 로그인 플로우
1. 사용자가 "Spotify로 로그인" 버튼 클릭
2. `/api/auth/signin/spotify?callbackUrl=/profile`로 이동
3. NextAuth가 Spotify OAuth URL 생성 시도
4. **오류 발생**: `TypeError: Invalid URL`

## 근본 원인 추정

NextAuth v5 beta의 내부 구현에서 URL을 생성할 때:
```javascript
// getAuthorizationUrl 내부
const url = new URL(process.env.NEXTAUTH_URL)  // 여기서 오류 발생
```

가능한 원인:
1. NextAuth v5 beta 버그 (환경 변수를 올바르게 읽지 못함)
2. 번들러(Turbopack/Webpack)가 환경 변수를 올바르게 전달하지 못함
3. NextAuth v5의 변경된 환경 변수 처리 방식

## 대안

### Option A: NextAuth v4로 다운그레이드
```bash
pnpm remove next-auth @auth/supabase-adapter
pnpm add next-auth@^4.24.0 @next-auth/supabase-adapter@^1.0.0
```

### Option B: 환경 변수를 코드에 하드코딩 (테스트용)
```typescript
export const authConfig: NextAuthConfig = {
  // ...
  redirectProxyUrl: 'http://20.30.7.205:3001',  // 하드코딩
}
```

### Option C: NextAuth v5 stable 출시 대기
현재 beta 버전의 버그가 stable에서 수정될 가능성이 높음

## 다음 단계

1. **직접 링크 방식으로 재시도**
   - 서버 재시작
   - `/api/auth/signin/spotify` 엔드포인트 직접 테스트

2. **여전히 실패하면**: 환경 변수를 임시로 하드코딩하여 테스트

3. **모두 실패하면**: NextAuth v4로 다운그레이드
