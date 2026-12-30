-- Chopping Wood database schema
-- Run this once in your Supabase project: Dashboard → SQL Editor → New query → paste → Run.

-- ───────────────────────── Tasks ─────────────────────────
-- A task is either one-off (recurrence = 'none') or a repeating series.
-- Dates are stored as the user's local calendar date (no timezone games).
create table if not exists public.tasks (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid() references auth.users on delete cascade,
  title        text not null check (char_length(title) between 1 and 200),
  due_date     date,                          -- first (or only) day it is due; empty = "Eventually"
  due_time     time,                          -- optional "done by" time
  recurrence   text not null default 'none'
               check (recurrence in ('none','daily','weekdays','weekly','monthly')),
  repeat_days  smallint[] not null default '{}',  -- for weekly: 0=Sun … 6=Sat
  repeat_until date,                          -- optional end of a series
  done         boolean not null default false,-- only used for one-off tasks
  created_at   timestamptz not null default now()
);
-- Set up before undated tasks existed? Run this line once (safe to repeat).
alter table public.tasks alter column due_date drop not null;
create index if not exists tasks_user_idx on public.tasks (user_id);

-- ─────────────────────── Completions ───────────────────────
-- One row per chopped task occurrence. The title is copied so your
-- history survives even if the task is later deleted.
create table if not exists public.completions (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null default auth.uid() references auth.users on delete cascade,
  task_id         uuid references public.tasks on delete set null,
  title           text not null,
  occurrence_date date not null,
  completed_at    timestamptz not null default now(),
  unique (task_id, occurrence_date)
);
create index if not exists completions_user_occ_idx  on public.completions (user_id, occurrence_date);
create index if not exists completions_user_done_idx on public.completions (user_id, completed_at);

-- ─────────────────────── Day flags ───────────────────────
-- Remembers "no tasks today" so the viking can rest inside.
create table if not exists public.day_flags (
  user_id  uuid not null default auth.uid() references auth.users on delete cascade,
  day      date not null,
  no_tasks boolean not null default true,
  primary key (user_id, day)
);

-- ─────────────────── Row Level Security ───────────────────
-- Every user can only ever see and change their own rows.
alter table public.tasks       enable row level security;
alter table public.completions enable row level security;
alter table public.day_flags   enable row level security;

drop policy if exists "own tasks" on public.tasks;
create policy "own tasks" on public.tasks
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "own completions" on public.completions;
create policy "own completions" on public.completions
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "own day flags" on public.day_flags;
create policy "own day flags" on public.day_flags
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
