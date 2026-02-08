-- Supabase Row Level Security Policies
-- Run this in Supabase SQL Editor AFTER running supabase-schema.sql

BEGIN;

-- Enable RLS
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE accounts ENABLE ROW LEVEL SECURITY;
-- NOTE: sessions table not created (JWT strategy used)

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Users can view own profile" ON users;
DROP POLICY IF EXISTS "Users can view own account" ON accounts;
DROP POLICY IF EXISTS "Service role full access - users" ON users;
DROP POLICY IF EXISTS "Service role full access - accounts" ON accounts;

-- Users can only view their own data
CREATE POLICY "Users can view own profile"
  ON users FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "Users can view own account"
  ON accounts FOR SELECT
  USING (auth.uid() = user_id);

-- Service role can manage all data (for NextAuth.js)
CREATE POLICY "Service role full access - users"
  ON users FOR ALL
  USING (auth.role() = 'service_role');

CREATE POLICY "Service role full access - accounts"
  ON accounts FOR ALL
  USING (auth.role() = 'service_role');

COMMIT;
