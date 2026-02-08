# Recommendations: Next Steps for SpotifySync

**Feature**: 001-host-auth-spotify
**Status**: Core authentication complete, Guest mode UI foundation implemented
**Last Updated**: 2026-01-14

## Summary

The host authentication and Spotify integration feature is **complete and functional**. Users can:
- ✅ Authenticate as hosts with Spotify Premium accounts
- ✅ View their profile with Premium status verification
- ✅ See connected Spotify devices
- ✅ Choose between Host and Guest modes on the home screen
- ✅ Access the guest entry flow (UI foundation)

## Completed Work

### Phase 1-10: Host Authentication (100% Complete)
- Full OAuth flow with Spotify
- Automatic token refresh
- Premium account verification
- Device detection and display
- Profile management
- Security hardening
- Documentation and polish

### Phase 11: Guest Mode UI (100% Complete)
- Host vs Guest selection on home screen
- Guest entry page with session code input
- Nickname input for guests
- Visual distinction (green for host, pink for guest)
- Route protection updates

---

## Recommended Next Steps

### Priority 1: Session Management (Critical for MVP)

**Feature**: Session Creation and Management
**Effort**: Medium (2-3 weeks)
**Dependencies**: Requires 001-host-auth-spotify

#### Why This is Critical
- Guest mode UI is implemented but non-functional without session backend
- Core value proposition: collaborative playlists
- Enables the primary use case

#### Key Tasks
1. **Database Schema**
   - Create `sessions` table (session_code, host_id, status, created_at, expires_at)
   - Create `session_participants` table (session_id, user_id/guest_name, role, joined_at)
   - Add indexes for performance

2. **Session Creation (Host)**
   - Generate unique 6-character session codes
   - Create session API endpoint: `POST /api/session/create`
   - Display session code in host dashboard
   - Add session status indicator (active/inactive)
   - Implement session expiration (24 hours default)

3. **Session Joining (Guest)**
   - Validate session code: `POST /api/session/join`
   - Store guest information (nickname, anonymous ID)
   - Track active participants
   - Handle session not found errors
   - Redirect to session view on success

4. **Session Dashboard**
   - Create `/session/[code]` route
   - Real-time participant list
   - Session controls (host: end session, kick user)
   - Guest view (read-only session info)

5. **Real-time Infrastructure**
   - Choose technology: Supabase Realtime, Pusher, or WebSockets
   - Implement participant join/leave events
   - Sync session state across clients

---

### Priority 2: Queue Management (Core Feature)

**Feature**: Collaborative Song Queue
**Effort**: Medium-Large (3-4 weeks)
**Dependencies**: Session Management

#### Key Tasks
1. **Database Schema**
   - Create `song_requests` table (session_id, requested_by, spotify_track_id, votes, status, added_at)
   - Create `votes` table (request_id, voter_id/guest_id, vote_type, created_at)

2. **Song Search**
   - Spotify search API integration
   - Search UI component
   - Display track info (title, artist, album art, duration)

3. **Queue Management**
   - Add song to queue: `POST /api/session/[code]/queue`
   - View queue: `GET /api/session/[code]/queue`
   - Vote on songs: `POST /api/session/[code]/queue/[id]/vote`
   - Remove from queue (host only): `DELETE /api/session/[code]/queue/[id]`

4. **Queue Display**
   - Real-time queue updates
   - Sort by votes (democratic mode)
   - Visual vote indicators
   - "Now Playing" section

5. **Playback Control (Host Only)**
   - Play next song from queue
   - Skip current song
   - Pause/resume
   - Volume control

---

### Priority 3: Enhanced Guest Experience

**Feature**: Guest Engagement Features
**Effort**: Small-Medium (1-2 weeks)
**Dependencies**: Session Management, Queue Management

#### Key Tasks
1. **Guest Profile**
   - Avatar/emoji selection
   - Persistent guest ID (localStorage)
   - View own request history

2. **Social Features**
   - Reactions to songs (🔥, ❤️, 🎵)
   - Guest request limits (prevent spam)
   - "Top Contributor" badge

3. **Session History**
   - "Recently Played" section
   - Session recap (total songs, top contributors)

---

### Priority 4: Session Discovery & Sharing

**Feature**: QR Code and Share Features
**Effort**: Small (1 week)
**Dependencies**: Session Management

#### Key Tasks
1. **QR Code Generation**
   - Generate QR code for session
   - Display on host dashboard
   - Include session code and app URL

2. **Share Links**
   - Generate shareable link: `https://spotifysync.app/join/[code]`
   - Copy to clipboard button
   - Social media share buttons

3. **Guest Auto-Join**
   - Parse session code from URL
   - Auto-populate session code on guest page
   - Prompt for nickname only

---

### Priority 5: Advanced Features (Post-MVP)

#### 5.1 Premium Features
- **Curated Mode**: Host manually approves songs
- **Genre Filters**: Restrict to specific genres
- **Explicit Content Filter**: Toggle explicit songs
- **Time Limits**: Set session duration

#### 5.2 Analytics
- **Session Stats**: Total songs played, guests joined, most voted songs
- **DJ Leaderboard**: Top hosts by total sessions/guests
- **Popular Tracks**: Most requested songs across all sessions

#### 5.3 Integrations
- **Spotify Playlist Sync**: Save session queue as Spotify playlist
- **Apple Music Support**: Allow guest requests from Apple Music
- **Discord Bot**: Control sessions from Discord

---

## Technical Debt & Improvements

### High Priority
1. **Error Monitoring**: Integrate Sentry or similar
2. **Rate Limiting**: Add rate limits to API endpoints
3. **Caching**: Implement Redis for session state
4. **Testing**: Add E2E tests for critical flows

### Medium Priority
1. **Performance**: Optimize Spotify API calls
2. **Accessibility**: Full WCAG 2.1 AA compliance audit
3. **Mobile UX**: Improve touch interactions
4. **Offline Support**: Cache data for offline viewing

### Low Priority
1. **Admin Dashboard**: Monitor active sessions
2. **Abuse Prevention**: Report/block malicious users
3. **Custom Branding**: Allow hosts to customize UI
4. **Localization**: Support multiple languages

---

## Architecture Recommendations

### Session Management
**Recommended**: Supabase Realtime + PostgreSQL
- Pros: Already using Supabase, minimal new dependencies
- Cons: Scaling limits at very high concurrency

**Alternative**: Redis + Socket.io
- Pros: Better performance, more control
- Cons: Additional infrastructure cost

### Queue Synchronization
**Recommended**: Supabase Realtime subscriptions
- Listen to `song_requests` table changes
- Update UI on INSERT/UPDATE/DELETE events

### File Structure (Proposed)
```
my-app/
├── app/
│   ├── session/
│   │   └── [code]/
│   │       ├── page.tsx           # Session view
│   │       └── layout.tsx         # Session layout
│   ├── api/
│   │   └── session/
│   │       ├── create/
│   │       │   └── route.ts       # POST /api/session/create
│   │       ├── join/
│   │       │   └── route.ts       # POST /api/session/join
│   │       └── [code]/
│   │           ├── route.ts       # GET session info
│   │           ├── queue/
│   │           │   └── route.ts   # Queue management
│   │           └── participants/
│   │               └── route.ts   # Participant list
├── components/
│   ├── session/
│   │   ├── SessionCode.tsx        # Display session code
│   │   ├── ParticipantList.tsx    # Show participants
│   │   ├── SongQueue.tsx          # Queue display
│   │   └── SongSearch.tsx         # Search component
├── lib/
│   ├── session/
│   │   ├── code-generator.ts      # Generate unique codes
│   │   ├── session-manager.ts     # Session CRUD
│   │   └── queue-manager.ts       # Queue operations
├── types/
│   ├── session.ts                 # Session types
│   └── queue.ts                   # Queue types
```

---

## MVP Definition

**Minimum Viable Product includes:**
1. ✅ Host authentication (COMPLETE)
2. ✅ Guest mode UI (COMPLETE - UI only)
3. 🔲 Session creation with code generation (PRIORITY 1)
4. 🔲 Guest session joining (PRIORITY 1)
5. 🔲 Basic song queue (PRIORITY 2)
6. 🔲 Voting system (PRIORITY 2)
7. 🔲 Real-time updates (PRIORITY 2)

**Estimated MVP Completion**: 6-8 weeks from now

---

## Success Metrics

### Launch Goals (Month 1)
- 100 active sessions
- 500 total guests joined
- 1000 songs queued
- <2s average session join time

### Growth Goals (Month 3)
- 1000 active sessions
- 10,000 total guests joined
- 50,000 songs queued
- 80% guest return rate

---

## Getting Started

To begin implementing Priority 1 (Session Management):

1. Create a new feature spec: `specs/002-session-management/`
2. Run the spec-kit planning workflow:
   ```bash
   /speckit.specify "Session creation and joining with real-time participant tracking"
   /speckit.plan
   /speckit.tasks
   ```
3. Review the generated plan
4. Begin implementation with Phase 1 (Database Schema)

---

## Questions?

For questions or clarification on these recommendations:
- Review the [feature specification](./spec.md)
- Check the [API contracts](./contracts/api-spec.yaml)
- See the [implementation plan](./plan.md)
- Consult the [data model](./data-model.md)

---

**Status**: Ready for next feature
**Recommended Next Feature**: `002-session-management`
**Estimated Complexity**: Medium
**Strategic Priority**: Critical Path to MVP
