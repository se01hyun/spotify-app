# Quick Start: Session Management & Guest Access

**Feature**: 002-session-guest  
**Estimated Time**: 10 minutes

## Prerequisites

- ✅ Feature 001-host-auth-spotify completed
- ✅ Supabase project configured
- ✅ Next.js dev server running

---

## Step 1: Run Database Migration (2 min)

### Option A: Supabase CLI
```bash
cd my-app
npx supabase migration up
```

### Option B: Supabase Dashboard
1. Go to **SQL Editor** in Supabase Dashboard
2. Copy contents of `supabase/migrations/20260114000000_create_sessions_tables.sql`
3. Run the SQL
4. Verify tables created: `sessions`, `participants`, `session_events`

### Verify Migration
```sql
-- Check tables exist
SELECT table_name FROM information_schema.tables 
WHERE table_schema = 'public' 
AND table_name IN ('sessions', 'participants', 'session_events');

-- Check Realtime is enabled
SELECT schemaname, tablename FROM pg_publication_tables 
WHERE pubname = 'supabase_realtime';
```

---

## Step 2: Enable Realtime (1 min)

In **Supabase Dashboard > Database > Replication**:

1. Enable Realtime for `participants` table
2. (Optional) Enable Realtime for `sessions` table

Or run SQL:
```sql
ALTER PUBLICATION supabase_realtime ADD TABLE participants;
-- ALTER PUBLICATION supabase_realtime ADD TABLE sessions;
```

---

## Step 3: Test as Host (3 min)

### 3.1 Login
1. Navigate to `http://localhost:3001`
2. Click "호스트로 시작" (Start as Host)
3. Login with Spotify (Premium account required)

### 3.2 Create Session
1. Go to `/profile`
2. Click "세션 만들기" (Create Session)
3. (Optional) Enter host nickname
4. Click "세션 만들기" (Create Session)

### 3.3 Verify Session Created
- ✅ Redirected to `/session/{sessionId}`
- ✅ 6-character code displayed (e.g., "ABC123")
- ✅ Host appears in participant list
- ✅ Copy code button works

---

## Step 4: Test as Guest (2 min)

### 4.1 Open Guest Page
1. Open **new incognito/private window**
2. Navigate to `http://localhost:3001/guest`

### 4.2 Join Session
1. Enter the 6-character code from Step 3
2. Click "다음" (Next)
3. Enter nickname (e.g., "게스트1")
4. Click "세션 참여" (Join Session)

### 4.3 Verify Guest Joined
- ✅ Redirected to `/guest/{sessionId}`
- ✅ Host name and code displayed
- ✅ Guest appears in participant list
- ✅ **Check host window**: Guest should appear in real-time! 🎉

---

## Step 5: Test Real-time Updates (2 min)

### 5.1 Test Participant List
1. **Host window**: See guest in participant list
2. **Guest window**: See both host and guest in list
3. Add another guest (repeat Step 4 in another window)
4. **Verify**: All participants see updates in real-time

### 5.2 Test Remove Participant (Host only)
1. **Host window**: Click "내보내기" (Remove) on guest
2. **Guest window**: Should see removal notification
3. **Verify**: Guest removed from both lists

### 5.3 Test Leave Session (Guest)
1. **Guest window**: Click "세션 나가기" (Leave Session)
2. Confirm in dialog
3. **Host window**: Guest should disappear from list
4. **Verify**: Real-time update works

### 5.4 Test End Session (Host)
1. **Host window**: Click "세션 종료" (End Session)
2. Confirm in dialog
3. **Verify**: Redirected to `/session`

---

## Common Issues & Solutions

### Issue 1: "세션을 찾을 수 없습니다" (Session not found)
**Solution**: 
- Check code is correct (6 characters, A-Z/2-9)
- Verify session is still active
- Check database: `SELECT * FROM sessions WHERE status = 'active';`

### Issue 2: Real-time updates not working
**Solution**:
- Check Supabase Realtime is enabled for `participants` table
- Check browser console for WebSocket errors
- Verify RLS policies: `SELECT * FROM pg_policies WHERE tablename = 'participants';`

### Issue 3: "이미 활성 세션이 있습니다" (Already has active session)
**Solution**:
- This is expected! Host can only have 1 active session
- End existing session first, or navigate to existing session

### Issue 4: Cannot remove guest
**Solution**:
- Only host can remove guests
- Cannot remove host
- Verify you're logged in as host

---

## API Testing (Optional)

### Test Session Creation
```bash
# Login first and get session cookie
curl -X POST http://localhost:3001/api/sessions \
  -H "Content-Type: application/json" \
  -H "Cookie: next-auth.session-token=YOUR_SESSION_TOKEN" \
  -d '{"nickname": "DJ Test"}'
```

### Test Code Validation
```bash
curl "http://localhost:3001/api/sessions/validate?code=ABC123"
```

### Test Join Session
```bash
curl -X POST http://localhost:3001/api/sessions/{SESSION_ID}/join \
  -H "Content-Type: application/json" \
  -H "X-Guest-ID: YOUR_GUEST_UUID" \
  -d '{"nickname": "Guest Test"}'
```

---

## Useful SQL Queries

### View Active Sessions
```sql
SELECT 
  s.id,
  s.code,
  s.host_id,
  s.created_at,
  COUNT(p.id) as participant_count
FROM sessions s
LEFT JOIN participants p ON p.session_id = s.id AND p.left_at IS NULL
WHERE s.status = 'active'
GROUP BY s.id;
```

### View Participants in Session
```sql
SELECT 
  p.id,
  p.nickname,
  p.role,
  p.joined_at,
  p.left_at
FROM participants p
WHERE p.session_id = '{SESSION_ID}'
ORDER BY p.joined_at;
```

### View Session Events
```sql
SELECT 
  e.event_type,
  e.created_at,
  e.metadata,
  p.nickname
FROM session_events e
LEFT JOIN participants p ON p.id = e.actor_id
WHERE e.session_id = '{SESSION_ID}'
ORDER BY e.created_at DESC;
```

---

## Next Steps

Once you've verified everything works:

1. ✅ **Deploy to Production**
   - Run migration on production database
   - Ensure Realtime is enabled
   - Test with real users

2. ✅ **Monitor Performance**
   - Check Supabase Dashboard > Logs
   - Monitor API response times
   - Watch Realtime connections

3. ✅ **Proceed to Next Feature**
   - 003-music-queue: Music queue management
   - 004-guest-requests: Guest song requests
   - 005-dj-of-the-day: DJ analytics

---

## Success Criteria ✅

You've successfully completed this feature when:

- [x] Host can create sessions
- [x] Guests can join with code
- [x] Participant list updates in real-time
- [x] Host can remove guests
- [x] Guests can leave sessions
- [x] Host can end sessions
- [x] All UI components work correctly
- [x] No console errors
- [x] Mobile-responsive design works

---

**Ready to Rock!** 🎸  
Your session management system is now live!

Need help? Check `IMPLEMENTATION.md` or review the API contracts in `contracts/sessions-api.yaml`.
