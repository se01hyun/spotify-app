// Database migration script for Supabase
const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: './my-app/.env.local' });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('Missing Supabase credentials in .env.local');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

const migration1 = `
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

-- Create sessions table
CREATE TABLE IF NOT EXISTS sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_token VARCHAR(255) UNIQUE NOT NULL,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires TIMESTAMP WITH TIME ZONE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

-- Create verification_tokens table
CREATE TABLE IF NOT EXISTS verification_tokens (
  identifier VARCHAR(255) NOT NULL,
  token VARCHAR(255) UNIQUE NOT NULL,
  expires TIMESTAMP WITH TIME ZONE NOT NULL,
  PRIMARY KEY (identifier, token)
);

-- Create indexes
CREATE UNIQUE INDEX IF NOT EXISTS idx_users_spotify_id ON users(spotify_user_id);
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_accounts_user_id ON accounts(user_id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_accounts_provider_account ON accounts(provider, provider_account_id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_sessions_token ON sessions(session_token);
CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_sessions_expires ON sessions(expires);
CREATE UNIQUE INDEX IF NOT EXISTS idx_verification_tokens_token ON verification_tokens(token);

-- Create updated_at trigger function
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
   NEW.updated_at = NOW();
   RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Drop existing triggers if they exist
DROP TRIGGER IF EXISTS update_users_updated_at ON users;
DROP TRIGGER IF EXISTS update_accounts_updated_at ON accounts;

-- Apply updated_at trigger to tables
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_accounts_updated_at BEFORE UPDATE ON accounts
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
`;

const migration2RLS = `
-- Enable RLS
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE sessions ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Users can view own profile" ON users;
DROP POLICY IF EXISTS "Users can view own account" ON accounts;
DROP POLICY IF EXISTS "Users can view own sessions" ON sessions;
DROP POLICY IF EXISTS "Service role full access - users" ON users;
DROP POLICY IF EXISTS "Service role full access - accounts" ON accounts;
DROP POLICY IF EXISTS "Service role full access - sessions" ON sessions;

-- Users can only view their own data
CREATE POLICY "Users can view own profile"
  ON users FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "Users can view own account"
  ON accounts FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can view own sessions"
  ON sessions FOR SELECT
  USING (auth.uid() = user_id);

-- Service role can manage all data (for NextAuth.js)
CREATE POLICY "Service role full access - users"
  ON users FOR ALL
  USING (auth.role() = 'service_role');

CREATE POLICY "Service role full access - accounts"
  ON accounts FOR ALL
  USING (auth.role() = 'service_role');

CREATE POLICY "Service role full access - sessions"
  ON sessions FOR ALL
  USING (auth.role() = 'service_role');
`;

async function runMigrations() {
  console.log('Starting database migration...');

  try {
    // Run main schema migration
    console.log('Running schema migration...');
    const { data: data1, error: error1 } = await supabase.rpc('exec_sql', { sql: migration1 });

    if (error1) {
      // Try alternative method using REST API
      const response1 = await fetch(`${supabaseUrl}/rest/v1/rpc/exec_sql`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'apikey': supabaseServiceKey,
          'Authorization': `Bearer ${supabaseServiceKey}`
        },
        body: JSON.stringify({ query: migration1 })
      });

      if (!response1.ok) {
        console.log('Note: Direct SQL execution not available via API.');
        console.log('Please run the migration manually in Supabase SQL Editor.');
        console.log('\nMigration SQL:');
        console.log('---');
        console.log(migration1);
        console.log('---');
        console.log('\nRLS Policies SQL:');
        console.log('---');
        console.log(migration2RLS);
        console.log('---');
        return;
      }
    }

    console.log('Schema migration completed successfully!');

    // Run RLS policies migration
    console.log('Running RLS policies migration...');
    const { data: data2, error: error2 } = await supabase.rpc('exec_sql', { sql: migration2RLS });

    if (error2) {
      console.log('Note: RLS policies need to be configured manually.');
      console.log('\nRLS Policies SQL:');
      console.log('---');
      console.log(migration2RLS);
      console.log('---');
    } else {
      console.log('RLS policies migration completed successfully!');
    }

    console.log('\n✅ Database migration complete!');

  } catch (error) {
    console.error('Migration error:', error.message);
    console.log('\nPlease run these SQL scripts manually in Supabase SQL Editor:');
    console.log('\n--- SCHEMA MIGRATION ---');
    console.log(migration1);
    console.log('\n--- RLS POLICIES ---');
    console.log(migration2RLS);
  }
}

runMigrations();
