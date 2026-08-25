-- =============================================================================
-- Migration: 002_user_status_columns.sql
-- Description: Align pre-existing users table with canonical schema (is_active, created_at)
-- =============================================================================

ALTER TABLE users 
ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT TRUE,
ADD COLUMN IF NOT EXISTS created_at DATETIME DEFAULT CURRENT_TIMESTAMP;
