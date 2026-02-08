# 🚀 세션 생성 문제 해결 - 빠른 실행 가이드

## ⚡ 즉시 실행할 작업

### 1️⃣ Supabase SQL Editor에서 마이그레이션 실행

1. **Supabase Dashboard 접속**
   - 프로젝트 URL: https://supabase.com/dashboard/project/[your-project-id]

2. **SQL Editor 열기**
   - 왼쪽 메뉴에서 "SQL Editor" 클릭
   - "New query" 버튼 클릭

3. **마이그레이션 SQL 복사 & 실행**

아래 SQL을 복사해서 SQL Editor에 붙여넣고 **RUN** 버튼을 클릭하세요:

```sql
-- Music Sessions Migration
-- Feature 002: Session Management & Guest Join

-- Create sessions table (music sessions, NOT NextAuth sessions)
CREATE TABLE IF NOT EXISTS sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code VARCHAR(6) UNIQUE NOT NULL,
  host_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status VARCHAR(20) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'ended')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
  ended_at TIMESTAMP WITH TIME ZONE,
  last_activity_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

-- Create participants table
CREATE TABLE IF NOT EXISTS participants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
  guest_id VARCHAR(255),
  user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  nickname VARCHAR(100) NOT NULL,
  role VARCHAR(20) NOT NULL CHECK (role IN ('host', 'guest')),
  joined_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
  left_at TIMESTAMP WITH TIME ZONE,
  removed_by_host BOOLEAN DEFAULT FALSE NOT NULL,
  CONSTRAINT participant_identity CHECK (
    (guest_id IS NOT NULL AND user_id IS NULL) OR
    (guest_id IS NULL AND user_id IS NOT NULL)
  )
);

-- Create session_events table for audit trail
CREATE TABLE IF NOT EXISTS session_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
  event_type VARCHAR(50) NOT NULL CHECK (event_type IN (
    'session_created',
    'session_ended',
    'session_auto_expired',
    'participant_joined',
    'participant_left',
    'participant_removed'
  )),
  actor_id UUID REFERENCES participants(id) ON DELETE SET NULL,
  metadata JSONB DEFAULT '{}' NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_sessions_code ON sessions(code);
CREATE INDEX IF NOT EXISTS idx_sessions_host_id ON sessions(host_id);
CREATE INDEX IF NOT EXISTS idx_sessions_status ON sessions(status);
CREATE INDEX IF NOT EXISTS idx_sessions_last_activity ON sessions(last_activity_at);

CREATE INDEX IF NOT EXISTS idx_participants_session_id ON participants(session_id);
CREATE INDEX IF NOT EXISTS idx_participants_user_id ON participants(user_id);
CREATE INDEX IF NOT EXISTS idx_participants_guest_id ON participants(guest_id);
CREATE INDEX IF NOT EXISTS idx_participants_role ON participants(role);

CREATE INDEX IF NOT EXISTS idx_session_events_session_id ON session_events(session_id);
CREATE INDEX IF NOT EXISTS idx_session_events_event_type ON session_events(event_type);
CREATE INDEX IF NOT EXISTS idx_session_events_created_at ON session_events(created_at);

-- Create updated_at trigger for sessions
CREATE OR REPLACE FUNCTION update_sessions_activity()
RETURNS TRIGGER AS $$
BEGIN
   NEW.last_activity_at = NOW();
   RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_update_sessions_activity ON sessions;
CREATE TRIGGER trigger_update_sessions_activity 
  BEFORE UPDATE ON sessions
  FOR EACH ROW 
  EXECUTE FUNCTION update_sessions_activity();

-- Add comments for documentation
COMMENT ON TABLE sessions IS 'Music sharing sessions (not NextAuth sessions)';
COMMENT ON COLUMN sessions.code IS '6-character unique session join code';
COMMENT ON COLUMN sessions.host_id IS 'User ID of the session host';
COMMENT ON COLUMN sessions.status IS 'Session status: active or ended';
COMMENT ON COLUMN sessions.last_activity_at IS 'Last activity timestamp for auto-expiry';

COMMENT ON TABLE participants IS 'Session participants (both authenticated users and guests)';
COMMENT ON COLUMN participants.guest_id IS 'Anonymous guest identifier (mutually exclusive with user_id)';
COMMENT ON COLUMN participants.user_id IS 'Authenticated user ID (mutually exclusive with guest_id)';
COMMENT ON COLUMN participants.role IS 'Participant role: host or guest';

COMMENT ON TABLE session_events IS 'Audit log of session events';
```

### 2️⃣ 실행 결과 확인

SQL 실행 후 성공 메시지가 표시되면, 다음 쿼리로 테이블이 정상 생성되었는지 확인:

```sql
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public' 
AND table_name IN ('sessions', 'participants', 'session_events');
```

**예상 결과:**
```
table_name
-----------------
sessions
participants
session_events
```

### 3️⃣ 개발 서버 재시작

```bash
# 터미널에서 Ctrl+C로 중단 후
pnpm run dev
```

### 4️⃣ 로그아웃 후 재로그인 (중요!)

UUID 매핑을 위해 **반드시** 재로그인 필요:

1. **로그아웃**
   - http://localhost:3001/profile 접속
   - "로그아웃" 버튼 클릭

2. **재로그인**
   - http://localhost:3001 접속
   - "Spotify로 로그인" 클릭

### 5️⃣ 세션 생성 테스트

1. **세션 페이지 접속**
   - http://localhost:3001/session 접속

2. **세션 생성**
   - "새 세션 만들기" 클릭
   - 닉네임 입력 (선택)
   - "세션 만들기" 클릭

3. **성공 확인**
   - ✅ 에러 없이 세션 생성됨
   - ✅ 6자리 코드 표시됨
   - ✅ 참여자 목록에 호스트 표시됨

## ✅ 성공 확인

다음이 모두 작동하면 문제 해결 완료:

- [ ] SQL 마이그레이션이 에러 없이 실행됨
- [ ] 개발 서버 재시작 완료
- [ ] 로그아웃 후 재로그인 완료
- [ ] 세션 생성 버튼 클릭 시 에러가 발생하지 않음
- [ ] 6자리 참여 코드가 표시됨
- [ ] 터미널에 에러 없음:
  - ❌ `sessions.code does not exist` (해결됨)
  - ❌ `invalid input syntax for type uuid` (해결됨)

## 🐛 문제 발생 시

### 에러: `relation "users" does not exist`

**원인**: NextAuth users 테이블이 먼저 생성되어야 함

**해결**: 먼저 이 SQL을 실행:

```sql
-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create users table
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  spotify_user_id VARCHAR(255) UNIQUE NOT NULL,
  email VARCHAR(255),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

-- Create accounts table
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

그 후 위의 sessions 마이그레이션을 다시 실행하세요.

---

**더 자세한 내용**: `SESSION_FIX_GUIDE.md` 참조
