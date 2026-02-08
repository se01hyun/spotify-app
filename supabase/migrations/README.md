# Database Migrations

**Migration Order**: Run migrations in numerical order for proper schema setup.

---

## Migration Files

### 001: NextAuth Foundation (Feature 001)
**File**: `../supabase-schema.sql` + `../supabase-rls.sql` (root directory)

**Purpose**: NextAuth.js authentication tables (users, accounts, verification_tokens)

**Note**: 
- Uses JWT strategy (`session.strategy = 'jwt'`)
- No `sessions` table created (not needed for JWT mode)
- Music sessions managed separately in migration 002

**Tables Created**:
- `users` - Host user profiles
- `accounts` - OAuth provider credentials (Spotify)
- `verification_tokens` - Email verification (if needed)

---

### 002: Music Sessions (Feature 002)
**File**: `20260114000000_create_sessions_tables.sql`

**Purpose**: Session management for collaborative music sharing

**Tables Created**:
- `sessions` - Music sharing sessions (session_code, host_id, status)
- `participants` - Session participants (guests + host)
- `session_events` - Analytics and activity tracking

**Important**: 
- This `sessions` table is for **music sessions**, NOT NextAuth sessions
- NextAuth uses JWT tokens only (no database sessions)

---

### 003: Song Requests (Feature 003)
**File**: `003_song_requests.sql` (to be created)

**Purpose**: Song search, queue management, and request tracking

**Tables To Create**:
- `song_requests` - Queue entries with requester info
- `duplicate_requests` - Track duplicate song attempts
- Session settings columns (explicit_filter, max_queue_length, etc.)

---

## How to Run Migrations

### Option 1: Supabase Dashboard (Recommended)
1. Open Supabase Dashboard → SQL Editor
2. Run migrations in order:
   ```sql
   -- 1. Run supabase-schema.sql (root directory)
   -- 2. Run supabase-rls.sql (root directory)
   -- 3. Run 20260114000000_create_sessions_tables.sql
   -- 4. Run 003_song_requests.sql (when created)
   ```

### Option 2: Node.js Script
```bash
cd /path/to/project
node migrate-db.js
```

**Note**: Update `migrate-db.js` to include new migrations.

---

## Rollback

To rollback migrations, run SQL in reverse order:

```sql
-- Rollback migration 002 (example)
DROP TABLE IF EXISTS session_events CASCADE;
DROP TABLE IF EXISTS participants CASCADE;
DROP TABLE IF EXISTS sessions CASCADE;  -- Music sessions
```

---

## Database Naming Conventions

| Table Name | Purpose | Feature |
|------------|---------|---------|
| `users` | Host authentication | 001 |
| `accounts` | OAuth tokens | 001 |
| `sessions` | Music sharing sessions | 002 |
| `participants` | Session members | 002 |
| `session_events` | Activity logs | 002 |
| `song_requests` | Queue entries | 003 |
| `duplicate_requests` | Duplicate tracking | 003 |

**Critical**: 
- `sessions` table = Music sessions (NOT NextAuth)
- NextAuth uses JWT tokens (no database sessions)

---

**Last Updated**: 2026-01-14
**Maintained by**: SpotifySync Development Team
