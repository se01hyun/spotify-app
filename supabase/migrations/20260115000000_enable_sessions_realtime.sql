-- =====================================================
-- Enable Realtime for sessions table
-- Feature: 002-session-guest
-- Date: 2026-01-15
-- =====================================================

-- Enable realtime for sessions table
-- This allows guests to receive real-time updates when host ends the session
ALTER PUBLICATION supabase_realtime ADD TABLE sessions;
