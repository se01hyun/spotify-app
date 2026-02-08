# Spotify 함께 듣기 (Spotify Together)

실시간으로 친구들과 함께 음악을 듣는 웹 애플리케이션

## 🚀 빠른 시작

### 1. 환경 변수 설정

`my-app/.env.local` 파일을 생성하고 다음 변수들을 설정하세요:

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

자세한 설정 방법은 [`docs/troubleshooting/ENV_SETUP_GUIDE.md`](docs/troubleshooting/ENV_SETUP_GUIDE.md)를 참조하세요.

### 2. 데이터베이스 마이그레이션

Supabase Dashboard의 SQL Editor에서 다음 마이그레이션들을 실행하세요:

1. **Users & Accounts 테이블** (필수)
   - `supabase/migrations/supabase-schema.sql`

2. **Music Sessions 테이블** (필수)
   - `supabase/migrations/supabase-music-sessions-migration.sql`

3. **RLS 정책** (선택)
   - `supabase/migrations/supabase-rls.sql`

### 3. 개발 서버 실행

```bash
cd my-app
pnpm install
pnpm run dev
```

http://localhost:3001 에서 애플리케이션에 접속할 수 있습니다.

## 📁 프로젝트 구조

```
├── my-app/                    # Next.js 애플리케이션
│   ├── app/                   # App Router 페이지
│   ├── components/            # React 컴포넌트
│   ├── lib/                   # 유틸리티 및 서비스
│   └── types/                 # TypeScript 타입 정의
├── supabase/                  # Supabase 설정
│   └── migrations/            # 데이터베이스 마이그레이션
├── scripts/                   # 유틸리티 스크립트
├── specs/                     # 기능 명세
└── docs/                      # 프로젝트 문서
    └── troubleshooting/       # 트러블슈팅 가이드
```

## 🛠️ 기술 스택

- **Frontend**: Next.js 16.1.1, React 19.2.3, TypeScript 5.x
- **Authentication**: NextAuth.js + Spotify OAuth
- **Database**: Supabase (PostgreSQL)
- **Styling**: Tailwind CSS 4
- **Package Manager**: pnpm

## 📖 주요 기능

### Core Features (MVP)
- ✅ Spotify OAuth 로그인 + Premium 검증
- ✅ 세션 생성 및 관리 (6자리 코드)
- ✅ 게스트 참여 (코드 입력/QR 코드)
- ✅ 실시간 참여자 동기화

### Advanced Features
- ✅ 곡 검색 및 대기열 관리
- ✅ Now Playing (현재 재생 곡 + 프로그레스 바)
- ✅ Synced Lyrics (실시간 가사 동기화)
- ✅ 드래그 앤 드롭 대기열 재정렬
- ✅ Session Report (세션 종료 후 통계)
- ✅ 세션 설정 (곡 제한, 명시적 콘텐츠 필터)

## 🐛 트러블슈팅

문제가 발생하면 [`docs/troubleshooting/`](docs/troubleshooting/) 폴더의 가이드를 참조하세요:

- **환경 변수 에러**: [`ENV_SETUP_GUIDE.md`](docs/troubleshooting/ENV_SETUP_GUIDE.md)
- **세션 생성 실패**: [`SESSION_FIX_GUIDE.md`](docs/troubleshooting/SESSION_FIX_GUIDE.md)
- **UUID 에러**: [`UUID_FIX_GUIDE.md`](docs/troubleshooting/UUID_FIX_GUIDE.md)
- **Turbopack 버그**: [`TURBOPACK_ENV_FIX.md`](docs/troubleshooting/TURBOPACK_ENV_FIX.md)
- **전체 해결 가이드**: [`COMPLETE_FIX_SUMMARY.md`](docs/troubleshooting/COMPLETE_FIX_SUMMARY.md)

## 📝 개발 가이드

코딩 컨벤션 및 프로젝트 가이드라인은 [`CLAUDE.md`](CLAUDE.md)를 참조하세요.

## 🤝 기여

프로젝트에 기여하기 전에 다음을 확인하세요:

1. 코딩 스타일 가이드 ([`CLAUDE.md`](CLAUDE.md))
2. 기능 명세 ([`specs/`](specs/) 폴더)
3. 트러블슈팅 문서 작성 규칙

---

**Last Updated**: 2026-01-15
