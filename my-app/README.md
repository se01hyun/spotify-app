# SpotifySync - Host Authentication & Spotify Integration

Collaborative music queueing system with Spotify Premium integration.

## Features

- ✅ Spotify OAuth 2.0 Authentication
- ✅ Premium Account Verification
- ✅ Automatic Token Refresh
- ✅ Active Device Detection
- ✅ Host Profile Display
- ✅ Spotify Brand UI Design

## Prerequisites

- **Node.js** 18.x or higher
- **Spotify Premium Account** (required for hosts)
- **Spotify Developer App** (for OAuth credentials)
- **Supabase Account** (for database)

## Quick Start

### 1. Install Dependencies

\`\`\`bash
npm install
\`\`\`

### 2. Environment Setup

Create \`.env.local\` file:

\`\`\`bash
cp .env.example .env.local
\`\`\`

Fill in the environment variables (see .env.example).

### 3. Spotify Developer Setup

1. Go to https://developer.spotify.com/dashboard
2. Create a new app
3. Add Redirect URI: \`http://127.0.0.1:3001/api/auth/callback/spotify\`
4. Copy Client ID and Client Secret to \`.env.local\`

### 4. Database Setup

Run the database migration in Supabase SQL Editor:
- Execute \`supabase-schema.sql\` (in project root)
- Execute \`supabase-rls.sql\` for Row Level Security

### 5. Run Development Server

\`\`\`bash
npm run dev
\`\`\`

Open http://127.0.0.1:3001 in your browser.

## Tech Stack

- Next.js 16.1.1 + React 19.2.3
- NextAuth.js v4 (Spotify OAuth)
- Supabase (PostgreSQL)
- Tailwind CSS 4
- TypeScript 5.x

## Documentation

See \`../specs/001-host-auth-spotify/\` for detailed documentation.

