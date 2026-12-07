-- ============================================================
-- StudyFlow — Supabase schema
-- Run once in Supabase Dashboard -> SQL Editor -> New query.
--
-- Ownership model: every row belongs to a Supabase auth user.
-- The app never shows a login screen; it calls
-- supabase.auth.signInAnonymously() on first visit, which creates
-- a real (anonymous) user with a stable UUID. RLS below makes sure
-- that UUID can only ever read and write its own rows.
-- ============================================================

create extension if not exists pgcrypto;

-- ------------------------------------------------------------
-- Tables
-- ------------------------------------------------------------

create table public.subjects (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name        text not null check (char_length(btrim(name)) between 1 and 80),
  color       text not null default '#7C6CFF',
  description text not null default '',
  created_at  timestamptz not null default now()
);

create table public.tasks (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid() references auth.users (id) on delete cascade,
  subject_id   uuid references public.subjects (id) on delete set null,
  title        text not null check (char_length(btrim(title)) between 1 and 200),
  notes        text not null default '',
  priority     text not null default 'medium' check (priority in ('low', 'medium', 'high')),
  due_date     date,
  completed    boolean not null default false,
  created_at   timestamptz not null default now(),
  completed_at timestamptz
);

create table public.sessions (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null default auth.uid() references auth.users (id) on delete cascade,
  subject_id       uuid references public.subjects (id) on delete set null,
  mode             text not null default 'stopwatch' check (mode in ('stopwatch', 'pomodoro', 'countdown')),
  duration_seconds integer not null default 0 check (duration_seconds >= 0),
  started_at       timestamptz not null,
  ended_at         timestamptz not null,
  study_date       date not null,
  notes            text not null default '',
  created_at       timestamptz not null default now()
);

create table public.goals (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title          text not null check (char_length(btrim(title)) between 1 and 120),
  period         text not null default 'week' check (period in ('day', 'week', 'month')),
  target_minutes integer not null check (target_minutes > 0),
  subject_id     uuid references public.subjects (id) on delete set null,
  start_date     date not null default current_date,
  created_at     timestamptz not null default now()
);

-- One settings object per user (the app stores the whole settings blob as JSON).
create table public.settings (
  user_id    uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  data       jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- ------------------------------------------------------------
-- Indexes
-- ------------------------------------------------------------

create index subjects_user_idx on public.subjects (user_id);
create index tasks_user_completed_idx on public.tasks (user_id, completed);
create index tasks_user_due_idx on public.tasks (user_id, due_date);
create index sessions_user_date_idx on public.sessions (user_id, study_date desc);
create index sessions_user_started_idx on public.sessions (user_id, started_at desc);
create index goals_user_idx on public.goals (user_id);

-- ------------------------------------------------------------
-- Row Level Security
-- ------------------------------------------------------------

alter table public.subjects enable row level security;
alter table public.tasks enable row level security;
alter table public.sessions enable row level security;
alter table public.goals enable row level security;
alter table public.settings enable row level security;

-- Full access, but only for rows you own. `authenticated` includes
-- anonymous sign-in users; the plain `anon` role has no policy at all.
create policy "own subjects" on public.subjects
  for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "own tasks" on public.tasks
  for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "own sessions" on public.sessions
  for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "own goals" on public.goals
  for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "own settings" on public.settings
  for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ------------------------------------------------------------
-- Keep settings.updated_at honest
-- ------------------------------------------------------------

create or replace function public.touch_settings_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger settings_touch_updated_at
  before update on public.settings
  for each row execute function public.touch_settings_updated_at();
