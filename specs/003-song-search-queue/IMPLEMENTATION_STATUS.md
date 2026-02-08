# Feature 003: Song Search & Queue Management

## Implementation Status

**Last Updated**: 2026-01-14
**Status**: ✅ Complete (All Features Implemented)

---

## Phase Completion Summary

| Phase | Status | Description |
|-------|--------|-------------|
| Phase 0 | ✅ Complete | Database Schema Design |
| Phase 1 | ✅ Complete | Core Search Functionality |
| Phase 2 | ✅ Complete | Queue Addition & Rate Limiting |
| Phase 3 | ✅ Complete | Queue Management (Delete) |
| Phase 4 | ✅ Complete | Session Settings + UI Integration |
| Phase 5 | ⏳ Pending | Testing (requires test framework setup) |
| Phase 6 | ✅ Complete | Documentation |

---

## Implemented Features

### 1. Song Search (Phase 1)

**Files Created:**
- `app/api/search/route.ts` - Search API endpoint
- `lib/spotify/search.ts` - Spotify search client
- `hooks/useSearchTracks.ts` - React Query search hooks
- `hooks/useDebounce.ts` - Debounce utility hook
- `components/search/SearchBar.client.tsx` - Search input
- `components/search/TrackCard.tsx` - Track display card
- `components/search/SearchResults.tsx` - Results list with infinite scroll
- `components/search/SongSearch.client.tsx` - Complete search container

**Features:**
- ✅ Debounced search (300ms)
- ✅ 5-minute cache (React Query)
- ✅ Infinite scroll pagination
- ✅ Session-based filtering (explicit, duration)
- ✅ Korean error messages

### 2. Queue Addition (Phase 2)

**Files Created:**
- `lib/queue/validation.ts` - Queue validation logic
- `app/api/queue/route.ts` - POST (add) & GET (list) endpoints
- `app/api/queue/[id]/route.ts` - DELETE endpoint
- `hooks/useQueue.ts` - Queue state management hooks
- `components/queue/QueueItem.tsx` - Queue item display
- `components/queue/QueueList.tsx` - Queue list with real-time polling

**Features:**
- ✅ 3 songs per guest limit (configurable)
- ✅ 50 songs max queue (configurable)
- ✅ 10 minute max duration (configurable)
- ✅ Duplicate track detection
- ✅ Spotify Queue API integration
- ✅ Optimistic updates
- ✅ 3-second polling for real-time updates

### 3. Queue Management (Phase 3)

**Features:**
- ✅ Soft delete (preserves analytics)
- ✅ Permission checks (host OR owner)
- ✅ Host and guest can delete songs

### 4. Session Settings (Phase 4)

**Files Created:**
- `app/api/sessions/[sessionId]/settings/route.ts` - Settings API
- `hooks/useSessionSettings.ts` - Settings hooks
- `components/session/SessionSettings.client.tsx` - Settings UI

**Features:**
- ✅ Host settings panel (sliders)
- ✅ Guest read-only settings display
- ✅ Configurable queue limits (max songs, per-guest limit, duration)
- ✅ Explicit content filter toggle

### 5. UI Integration (Phase 4+)

**Files Updated:**
- `app/guest/[sessionId]/page.tsx` - Next.js 15+ params pattern
- `app/guest/[sessionId]/GuestSessionViewClient.tsx` - SongSearch + QueueList
- `app/(dashboard)/session/[sessionId]/ActiveSessionView.tsx` - QueueManager + SessionSettings

**Features:**
- ✅ Guest mobile-first layout (tab navigation)
- ✅ Host dashboard with queue management
- ✅ Settings panel integration
- ✅ Toast notifications (react-hot-toast)

### 6. Host Search + Queue Panel

**Files Created:**
- `components/queue/HostQueueWithSearch.client.tsx` - Integrated panel

**Features:**
- ✅ Expandable search section
- ✅ Integrated QueueManager below
- ✅ Unified host interface

### 7. Realtime Integration

**Files Updated:**
- `lib/supabase/realtime.ts` - subscribeToQueue() 함수
- `hooks/useQueue.ts` - Realtime subscription + polling fallback

**Features:**
- ✅ Supabase Realtime for song_requests table
- ✅ Automatic polling fallback (3s) on Realtime failure
- ✅ Connection status indicator (green/yellow/gray)

---

## Database Schema

**Migration File:** `supabase/migrations/20260114100000_song_requests.sql`

### Tables Created

#### `song_requests`
| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| session_id | UUID | FK to sessions |
| guest_id | VARCHAR(36) | Browser UUID |
| participant_id | UUID | FK to participants |
| track_uri | VARCHAR(255) | Spotify track URI |
| track_name | VARCHAR(500) | Track name |
| track_artist | VARCHAR(500) | Artist names |
| track_album | VARCHAR(500) | Album name |
| track_album_cover_url | TEXT | Album cover URL |
| track_duration_ms | INTEGER | Duration in ms |
| track_explicit | BOOLEAN | Explicit flag |
| track_preview_url | TEXT | 30s preview URL |
| queue_position | INTEGER | Position in queue |
| status | VARCHAR(20) | pending/playing/played/deleted/skipped |
| requested_at | TIMESTAMP | Request timestamp |
| added_to_spotify_at | TIMESTAMP | When added to Spotify |
| played_at | TIMESTAMP | When played |
| deleted_at | TIMESTAMP | When deleted (soft) |

#### `duplicate_requests`
| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| session_id | UUID | FK to sessions |
| original_request_id | UUID | FK to song_requests |
| guest_id | VARCHAR(36) | Requester |
| track_uri | VARCHAR(255) | Track URI |
| requested_at | TIMESTAMP | Attempt timestamp |

### Sessions Table Extensions
- `explicit_filter_enabled` BOOLEAN DEFAULT FALSE
- `max_queue_length` INTEGER DEFAULT 50 (10-100)
- `max_songs_per_guest` INTEGER DEFAULT 3 (1-10)
- `max_track_duration_minutes` INTEGER DEFAULT 10 (1-30)

### Triggers Created
- `trg_assign_queue_position` - Auto-assign position on insert
- `trg_check_queue_length` - Enforce max queue length
- `trg_check_songs_per_guest` - Enforce per-guest limit
- `trg_log_song_request` - Log events to session_events

### RLS Policies
- Session participants can view song_requests
- Anyone can insert (API validates)
- Host can update any song
- Guest can update own songs
- Host-only duplicate_requests viewing

---

## API Endpoints

### Search API
```
GET /api/search
  Query: q, session_id, limit, offset
  Returns: tracks[], total, hasMore, filters_applied
```

### Queue API
```
GET /api/queue
  Query: session_id
  Returns: queue[], count, maxLength

POST /api/queue
  Headers: X-Guest-ID
  Body: { session_id, track }
  Returns: song_request, queue_position, added_to_spotify

DELETE /api/queue/:id
  Headers: X-Guest-ID
  Returns: { success: true }

```

### Settings API
```
GET /api/sessions/:sessionId/settings
  Returns: { settings }

PUT /api/sessions/:sessionId/settings
  Body: { explicit_filter_enabled?, max_queue_length?, ... }
  Returns: { settings }
```

---

## Component Usage Examples

### Guest Search & Add
```tsx
import { SongSearch } from '@/components/search'
import { useAddSong } from '@/hooks/useQueue'

function GuestView({ sessionId, guestId }) {
  const { addSong } = useAddSong(sessionId, guestId)

  return (
    <SongSearch
      sessionId={sessionId}
      onAddSong={async (track) => {
        await addSong(track)
      }}
    />
  )
}
```

### Guest Queue View
```tsx
import { QueueList } from '@/components/queue'

function GuestQueueView({ sessionId, guestId }) {
  return (
    <QueueList
      sessionId={sessionId}
      guestId={guestId}
      isHost={false}
    />
  )
}
```

### Host Queue Management
```tsx
import { HostQueueWithSearch } from '@/components/queue'

function HostQueueView({ sessionId, hostId }) {
  return <HostQueueWithSearch sessionId={sessionId} hostId={hostId} />
}
```

### Host Settings
```tsx
import { SessionSettingsPanel } from '@/components/session/SessionSettings.client'

function HostSettings({ sessionId }) {
  return <SessionSettingsPanel sessionId={sessionId} />
}
```

---

## Remaining Work

### Phase 5: Testing (Optional)
- [ ] Install test framework (Vitest recommended)
- [ ] Unit tests for validation logic
- [ ] Integration tests for API routes
- [ ] E2E tests for critical flows
- [ ] Load testing with 20 concurrent guests

### Completed Enhancements
- [x] Real-time updates via Supabase Realtime ✅
- [x] Now Playing sync with Spotify (Feature 004) ✅
- [x] Session Report with Top DJ (Feature 005) ✅

### Future Enhancements
- [ ] Queue position restoration after song plays
- [ ] Advanced analytics dashboard for hosts

---

## Performance Considerations

- Search results cached for 5 minutes
- **Queue Realtime updates via Supabase Realtime** (with polling fallback)
- Optimistic updates for instant UI feedback
- Lazy loading for infinite scroll
- Image optimization via Next.js Image
- Connection status indicator (green: realtime, yellow: polling)

---

## Security

- RLS policies on all tables
- Host-only settings modification
- Guest can only delete own songs
- Soft deletes preserve audit trail
- X-Guest-ID header validation

---

**Generated**: 2026-01-14
**Author**: Claude Code
