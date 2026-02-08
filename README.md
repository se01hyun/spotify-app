# 혼자 듣는 음악보다 함께 듣는 즐거움

실시간으로 친구들과 세션을 공유하고, 같은 음악을 동시에 감상하며 대기열을 함께 관리하는 웹 애플리케이션입니다.

✨ **주요 기능 (Key Features)**

## 🎧 Core Session
- **실시간 동기화**: 세션 호스트의 재생 상태를 모든 게스트와 1초 미만의 지연 시간으로 공유합니다.
- **간편 참여**: 6자리 고유 코드 또는 QR 코드를 통해 친구들을 즉시 초대할 수 있습니다.
- **Spotify Premium 연동**: 공식 OAuth를 통해 프리미엄 계정 여부를 확인하고 고음질 스트리밍을 지원합니다.

## 🛠 Smart Management
- **공동 대기열 (Shared Queue)**: 참여자 모두가 곡을 검색하고 추가할 수 있으며, 드래그 앤 드롭으로 순서를 바꿉니다.
- **실시간 가사 (Synced Lyrics)**: 현재 곡의 가사를 실시간으로 확인하며 함께 따라 부를 수 있습니다.
- **세션 레포트**: 감상이 끝나면 세션 동안 들었던 곡들의 통계를 한눈에 보여줍니다.

## 🛠 Tech Stack

| Category | Technology |
|---|---|
| Frontend | Next.js 15.1.1 (App Router), React 19 |
| Language | TypeScript |
| Styling | Tailwind CSS 4 |
| Auth | NextAuth.js (Spotify OAuth) |
| Backend | Supabase (PostgreSQL, Realtime) |
| Package | pnpm |

## 🚀 Getting Started

### 1. Requirements
- Node.js 20+
- pnpm
- Spotify Developer Account (Client ID/Secret)

### 2. Environment Setup
`my-app/.env.local` 파일을 생성하고 아래 정보를 입력하세요.

```dotenv
# NextAuth & Spotify
NEXTAUTH_URL=http://127.0.0.1:3001
NEXTAUTH_SECRET=your_secret_key
SPOTIFY_CLIENT_ID=your_id
SPOTIFY_CLIENT_SECRET=your_secret

# Database (Supabase)
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_key
SUPABASE_SERVICE_ROLE_KEY=your_role_key
```

### 3. Database Migration
Supabase SQL Editor에서 다음 파일들을 순서대로 실행하세요:
- `supabase-schema.sql` (테이블 생성)
- `supabase-music-sessions-migration.sql` (세션 로직)
- `supabase-rls.sql` (보안 정책)

### 4. Run Development
```bash
cd my-app
pnpm install
pnpm dev
```

## 📂 Project Structure
```plaintext
├── my-app/           # Next.js Application
│   ├── app/          # App Router (Pages & API)
│   ├── components/   # Atomic UI Components
│   ├── lib/          # Utilities (Spotify API, Supabase Client)
│   └── types/        # Type Definitions
├── supabase/         # Database Migrations & Schemas
├── specs/            # Feature Specifications
└── docs/             # Documentation & Troubleshooting
```

## 🆘 Troubleshooting & Docs
문제가 발생했나요? 상세 가이드를 준비해두었습니다.
- 🔐 [환경 변수 설정 가이드](docs/troubleshooting/ENV_SETUP_GUIDE.md)
- 🛰️ [세션 생성 및 동기화 에러](docs/troubleshooting/SESSION_FIX_GUIDE.md)
- 🛠️ [전체 트러블슈팅 요약](docs/troubleshooting/TROUBLESHOOTING.md)
- ✍️ [코딩 컨벤션](CLAUDE.md)

Last Updated: 2026-02-08
