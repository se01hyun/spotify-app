# SpotifySync Setup Guide

이 문서는 SpotifySync 애플리케이션의 설정 방법을 안내합니다.

## 🚀 빠른 시작

### 1. 환경 변수 확인

```bash
cd my-app
pnpm check-env
```

이 명령어는 `.env.local` 파일이 올바르게 설정되어 있는지 확인합니다.

### 2. NEXTAUTH_SECRET 생성

보안을 위해 최소 32자 이상의 랜덤 문자열이 필요합니다:

```bash
# 방법 1: npm 스크립트 사용
pnpm run generate-secret

# 방법 2: OpenSSL 사용 (Linux/Mac/Git Bash)
openssl rand -base64 32

# 방법 3: Node.js 직접 사용
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

## 🔧 수정된 내용

### 1. ✅ `lib/auth.ts` - 환경 변수 검증 및 설정 강화

**추가된 기능:**
- **환경 변수 검증**: 서버 시작 시 필수 환경 변수가 모두 설정되었는지 확인
- **NEXTAUTH_SECRET 길이 검증**: 최소 32자 이상 권장
- **trustHost: true**: 프록시/리버스 프록시 환경에서 호스트 신뢰
- **basePath 명시**: `/api/auth`를 명시적으로 설정
- **debug 모드**: 개발 환경에서 상세한 로그 출력

```typescript:56:124:e:\Development\Spotify\my-app\lib\auth.ts
export const authConfig: NextAuthConfig = {
  adapter: SupabaseAdapter({
    url: process.env.NEXT_PUBLIC_SUPABASE_URL!,
    secret: process.env.SUPABASE_SERVICE_ROLE_KEY!,
  }),
  providers: [
    SpotifyProvider({
      clientId: process.env.SPOTIFY_CLIENT_ID!,
      clientSecret: process.env.SPOTIFY_CLIENT_SECRET!,
      authorization: {
        params: {
          scope: SPOTIFY_SCOPES,
        },
      },
    }),
  ],
  pages: {
    signIn: '/login',
    error: '/error',
  },
  callbacks: {
    async jwt({ token, account, user }) {
      // Initial sign in
      if (account && user) {
        return {
          accessToken: account.access_token,
          accessTokenExpires: account.expires_at
            ? account.expires_at * 1000
            : Date.now() + 3600 * 1000,
          refreshToken: account.refresh_token,
          user,
        }
      }

      // Return previous token if the access token has not expired yet
      if (Date.now() < (token.accessTokenExpires as number)) {
        return token
      }

      // Access token has expired, try to refresh it
      return refreshAccessToken(token)
    },
    async session({ session, token }) {
      if (token) {
        session.user = token.user as any
        session.accessToken = token.accessToken as string
        session.error = token.error as string | undefined
      }
      return session
    },
  },
  session: {
    strategy: 'jwt',
    maxAge: 30 * 24 * 60 * 60, // 30 days
  },
  secret: process.env.NEXTAUTH_SECRET,
  // Trust host for proxy/reverse proxy scenarios
  trustHost: true,
  // Explicit base path configuration
  basePath: '/api/auth',
  // Enable debug mode in development
  debug: process.env.NODE_ENV === 'development',
}