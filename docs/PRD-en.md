> **⚠️ ARCHIVE NOTICE**: This is a Phase 1 planning document. For current implementation status, see [`CLAUDE.md`](../CLAUDE.md) and [`MVP_STATUS.md`](./MVP_STATUS.md).
>
> **Last Archived**: 2026-01-15

# [Master PRD] SpotifySync: The Ultimate Social Jukebox

## 1. Project Overview
- **Core Concept**: A social jukebox service for in-person gatherings (road trips, parties, etc.) where a host shares a single speaker, and all participants become real-time DJs by setting nicknames and adding songs.
- **Primary Goals**: 
    1. Provide an interactive experience where guests freely add songs to the host's Spotify Queue.
    2. Preserve session data (who added what, and when) for future analytics.

## 2. Design & UX Guidelines (Brand Identity)
- **Theme**: Premium Dark Mode following Spotify’s official brand guidelines.
- **Color Palette**: 
    - Spotify Green (`#1DB954`) / Deep Black (`#191414`) / Pure White (`#FFFFFF`)
- **Styling**: 
    - **Neon Borders**: Use Neon Pink and Neon Blue borders to visually distinguish between Host and Guest sections.
    - **Glassmorphism**: Apply semi-transparent glass effects to card layouts.
- **UI Characteristics**: Control-centric for Hosts, Search/Request-centric for Guests.

## 3. Functional Requirements

### 3.1 Authentication & Session Management
- **Host**: Requires a Spotify Premium account. Authentication via NextAuth.js (Spotify OAuth).
- **Guest**: No login required. Access via QR/Code. **Nickname setting** is mandatory upon entry.
- **Session Data**: All activities (song requests, etc.) must be recorded in the Supabase DB to preserve history.

### 3.2 Real-time Jukebox & Synchronization
- **Adding Songs**: Immediately reflect guest-searched songs into the host's Spotify Queue (`POST /me/player/queue`).
- **Real-time Notifications**: Display a Toast notification when a song is added (e.g., "User 'SH' added [Song Title]!").
- **Status Display**: Show the requester's nickname next to each song in the queue list.
- **Tech Decision**: AI to choose between Supabase Realtime (WebSockets) or Optimized Polling based on implementation efficiency.

### 3.3 Smart Curation Rules
- **Duplicate Prevention**: Block requests for songs already present in the current queue.
- **Anti-Spam**: Implement logic to limit the number of consecutive song requests per user (nickname).

### 3.4 Real-time Sing-along (Lyrics)
- **Lyrics Sync**: Integrate a third-party API (e.g., LRCLib) to highlight lyrics in real-time based on the current playback position (ms).
- **Karaoke Mode**: A dedicated interface for guests to view lyrics on their own devices and sing along.

### 3.5 Data-Driven Conclusion
- **Session Recap**: Upon ending a session, provide a visual report including 'DJ of the Day', 'Top Genres', and 'BPM Trends'.

## 4. Technical Exception Handling
- Provide an intuitive UI/UX guide if no active Spotify device is found for the host.
- Ensure stable handling for API Rate Limits and Token Expiration.

## 5. User Journey
1. **Host** creates a session and displays the QR code.
2. **Guests** scan the QR, set a nickname, and join the session.
3. **Guests** search and add songs; songs play through the host's speaker with a real-time notification.
4. When the meeting ends, **Host** closes the session and views the recap report.