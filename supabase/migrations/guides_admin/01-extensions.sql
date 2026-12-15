-- Split from supabase/guides_admin.sql (canonical, unchanged).
-- Section: Extensions
-- Run files in numeric order, or paste the canonical file instead.

-- ---------------------------------------------------------------------------
-- Extensions
-- ---------------------------------------------------------------------------
create extension if not exists pgcrypto;
create extension if not exists btree_gist;

