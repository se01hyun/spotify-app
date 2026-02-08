# 🔧 환경 변수 설정 가이드

## ⚠️ 발생한 에러

```
Missing required environment variables: NEXTAUTH_SECRET, SPOTIFY_CLIENT_ID, SPOTIFY_CLIENT_SECRET, SUPABASE_SERVICE_ROLE_KEY
```

## ✅ 해결 방법

### 1️⃣ `.env.local` 파일 확인

**파일 위치**: `E:\Development\Spotify\my-app\.env.local`

파일이 존재하는지 확인하세요. 없다면 생성하세요.

### 2️⃣ 필수 환경 변수 설정

`.env.local` 파일을 열고 다음 변수들이 **모두** 설정되어 있는지 확인:

```env
# NextAuth Configuration
NEXTAUTH_URL=http://127.0.0.1:3001
NEXTAUTH_SECRET=your-secret-here-at-least-32-characters-long

# Spotify OAuth
SPOTIFY_CLIENT_ID=your-spotify-client-id
SPOTIFY_CLIENT_SECRET=your-spotify-client-secret

# Supabase
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-supabase-service-role-key
```

### 3️⃣ 각 변수 값 가져오기

#### 📌 NEXTAUTH_SECRET

랜덤 시크릿 키를 생성하세요 (최소 32자):

**방법 1: OpenSSL 사용**
```bash
openssl rand -base64 32
```

**방법 2: Node.js 사용**
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

**방법 3: 온라인 생성기**
- https://generate-secret.vercel.app/32

#### 📌 SPOTIFY_CLIENT_ID & SPOTIFY_CLIENT_SECRET

1. **Spotify Developer Dashboard 접속**
   - https://developer.spotify.com/dashboard

2. **앱 선택 또는 생성**
   - 기존 앱 선택 또는 "Create app" 클릭

3. **Settings 클릭**
   - Client ID: 바로 보임 (복사)
   - Client Secret: "View client secret" 클릭 후 복사

4. **Redirect URIs 확인**
   - `http://127.0.0.1:3001/api/auth/callback/spotify` 추가되어 있는지 확인

#### 📌 SUPABASE URLs & Keys

1. **Supabase Dashboard 접속**
   - https://supabase.com/dashboard

2. **프로젝트 선택**

3. **Settings → API 메뉴**

4. **Project URL 복사**
   - `https://xxxxxxxxxxxxx.supabase.co` 형식
   - → `NEXT_PUBLIC_SUPABASE_URL`

5. **Project API keys 복사**
   - **anon/public**: → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - **service_role**: → `SUPABASE_SERVICE_ROLE_KEY` ⚠️ (비밀 유지!)

### 4️⃣ .env.local 파일 예시

```env
# NextAuth Configuration
NEXTAUTH_URL=http://127.0.0.1:3001
NEXTAUTH_SECRET=abc123def456ghi789jkl012mno345pqr678stu901vwx234yz=

# Spotify OAuth
SPOTIFY_CLIENT_ID=b0277173d748466496d73b6da4d48765
SPOTIFY_CLIENT_SECRET=45230da23ce84b8a9da9ccb94714779e

# Supabase
NEXT_PUBLIC_SUPABASE_URL=https://xyzabc123def.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

⚠️ **주의**: 위의 값들은 예시입니다. 실제 값으로 교체하세요!

### 5️⃣ 파일 저장 후 서버 재시작

```bash
# 터미널에서
Ctrl+C

# 개발 서버 재시작
pnpm run dev
```

## 🔍 환경 변수 검증

### 방법 1: 터미널에서 확인

```bash
cd E:\Development\Spotify\my-app
node -e "require('dotenv').config({ path: '.env.local' }); console.log('NEXTAUTH_SECRET:', process.env.NEXTAUTH_SECRET ? '✓ Set' : '✗ Missing')"
```

### 방법 2: 개발 서버 로그 확인

서버 시작 시 다음 로그가 표시되어야 합니다:

```
[NextAuth] Environment Configuration:
  NEXTAUTH_URL: http://127.0.0.1:3001
  NEXTAUTH_SECRET: ✓ Set
  SPOTIFY_CLIENT_ID: ✓ Set
  SPOTIFY_CLIENT_SECRET: ✓ Set
```

## 🐛 여전히 에러가 발생한다면?

### 문제 1: 파일 위치가 잘못됨

`.env.local` 파일이 **반드시** `my-app` 폴더 안에 있어야 합니다:

```
✅ 올바른 위치:
E:\Development\Spotify\my-app\.env.local

❌ 잘못된 위치:
E:\Development\Spotify\.env.local
```

### 문제 2: 파일 이름이 잘못됨

정확히 `.env.local`이어야 합니다:

```
✅ 올바른 이름:
.env.local

❌ 잘못된 이름:
.env
env.local
.env.local.txt
```

### 문제 3: 줄바꿈 또는 공백 문제

```env
# ❌ 잘못된 형식 (등호 주변에 공백)
NEXTAUTH_SECRET = abc123

# ✅ 올바른 형식 (공백 없음)
NEXTAUTH_SECRET=abc123

# ❌ 잘못된 형식 (따옴표 사용)
NEXTAUTH_SECRET="abc123"

# ✅ 올바른 형식 (따옴표 없음)
NEXTAUTH_SECRET=abc123
```

### 문제 4: 주석 처리됨

```env
# ❌ 주석 처리되어 있음
# NEXTAUTH_SECRET=abc123

# ✅ 주석 제거
NEXTAUTH_SECRET=abc123
```

### 문제 5: Turbopack 캐시 문제

```bash
# Next.js 캐시 삭제
rm -rf .next

# 또는 Windows에서
rmdir /s /q .next

# 개발 서버 재시작
pnpm run dev
```

## 📋 체크리스트

환경 변수 설정 완료 체크리스트:

- [ ] `.env.local` 파일이 `my-app` 폴더에 존재
- [ ] `NEXTAUTH_URL` 설정됨 (http://127.0.0.1:3001)
- [ ] `NEXTAUTH_SECRET` 설정됨 (32자 이상)
- [ ] `SPOTIFY_CLIENT_ID` 설정됨
- [ ] `SPOTIFY_CLIENT_SECRET` 설정됨
- [ ] `NEXT_PUBLIC_SUPABASE_URL` 설정됨
- [ ] `NEXT_PUBLIC_SUPABASE_ANON_KEY` 설정됨
- [ ] `SUPABASE_SERVICE_ROLE_KEY` 설정됨
- [ ] 파일 저장함
- [ ] 개발 서버 재시작함
- [ ] 로그에 "✓ Set" 표시됨

## 🔒 보안 주의사항

### 절대 공개하면 안 되는 키들:

- ❌ `NEXTAUTH_SECRET`
- ❌ `SPOTIFY_CLIENT_SECRET`
- ❌ `SUPABASE_SERVICE_ROLE_KEY`

### 공개해도 되는 키들:

- ✅ `NEXT_PUBLIC_SUPABASE_URL`
- ✅ `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- ✅ `SPOTIFY_CLIENT_ID`

### Git에 업로드하지 마세요:

`.gitignore` 파일에 다음이 포함되어 있는지 확인:

```gitignore
.env.local
.env*.local
```

## 🚀 빠른 해결

### 가장 빠른 방법:

1. **`.env.local.example` 파일 복사**
   ```bash
   cd E:\Development\Spotify\my-app
   copy .env.local.example .env.local
   ```

2. **실제 값으로 교체**
   - `.env.local` 파일 열기
   - `your-xxx-here` 부분을 실제 값으로 교체

3. **서버 재시작**
   ```bash
   pnpm run dev
   ```

## 📞 추가 도움

### Spotify Developer Dashboard
- https://developer.spotify.com/dashboard
- 문서: https://developer.spotify.com/documentation/web-api

### Supabase Dashboard
- https://supabase.com/dashboard
- 문서: https://supabase.com/docs

### NextAuth.js
- 문서: https://next-auth.js.org/configuration/options

---

**환경 변수 설정 후**: 로그아웃 → 재로그인 → 세션 생성 테스트

**다음 단계**: `START_HERE.md`로 돌아가서 마이그레이션 진행
