-- =============================================================================
-- VIRA Database Schema (new modular flow)
-- Run this in Supabase SQL Editor before starting the backend.
-- =============================================================================

-- Enable UUID helper
create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- 1. resume_files
--    Stores uploaded PDFs + Groq-extracted JSON. Created BEFORE a session.
-- ---------------------------------------------------------------------------
create table if not exists public.resume_files (
  id            uuid primary key default gen_random_uuid(),
  file_name     text        not null,
  storage_path  text        not null,
  extracted_text text,
  parsed_json   jsonb,
  created_at    timestamptz not null default timezone('utc', now())
);

-- ---------------------------------------------------------------------------
-- 2. interviews
--    One row per session. history[] is the full Groq message array.
-- ---------------------------------------------------------------------------
create table if not exists public.interviews (
  id             uuid primary key default gen_random_uuid(),
  user_name      text        not null,
  type           text        not null,          -- hr | technical | verbal | mixed
  interviewer    text        not null,
  resume_file_id uuid        references public.resume_files(id) on delete set null,
  max_turns      int         not null default 10,
  wrap_at        int         not null default 10,
  current_turn   int         not null default 0,
  status         text        not null default 'active',  -- active | completed
  expires_at     timestamptz,
  ended_at       timestamptz,
  history        jsonb       not null default '[]'::jsonb,
  created_at     timestamptz not null default timezone('utc', now())
);

-- ---------------------------------------------------------------------------
-- 3. interview_turns  (optional — for per-turn analytics)
-- ---------------------------------------------------------------------------
create table if not exists public.interview_turns (
  id            uuid primary key default gen_random_uuid(),
  session_id    uuid        not null references public.interviews(id) on delete cascade,
  turn_number   int         not null,
  user_text     text,
  assistant_text text,
  clarity_score  int,
  confidence_score int,
  relevance_score  int,
  created_at    timestamptz not null default timezone('utc', now())
);

-- Indexes
create index if not exists idx_interviews_resume_file_id on public.interviews(resume_file_id);
create index if not exists idx_turns_session_id          on public.interview_turns(session_id);

-- ---------------------------------------------------------------------------
-- Storage bucket (run once if the bucket doesn't exist yet)
-- ---------------------------------------------------------------------------
-- insert into storage.buckets (id, name, public)
--   values ('resumes', 'resumes', false)
--   on conflict do nothing;
