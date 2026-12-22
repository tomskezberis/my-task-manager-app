-- My Tasks: tables for the no-login shared-board app.
-- Run this once in the Supabase SQL editor.
--
-- Ids are text so seed rows can use deterministic ids (`<board>:section:do-today`),
-- which makes seeding a new board safe when two people open it at the same time.

create table if not exists public.sections (
  id           text primary key default gen_random_uuid()::text,
  board_id     text not null,
  name         text not null,
  position     double precision not null default 0,
  is_locked    boolean not null default false,
  is_collapsed boolean not null default false,
  created_at   timestamptz not null default now()
);

create table if not exists public.tasks (
  id           text primary key default gen_random_uuid()::text,
  board_id     text not null,
  section_id   text not null references public.sections(id) on delete cascade,
  title        text not null,
  description  text not null default '',
  position     double precision not null default 0,
  due_date     date,
  is_completed boolean not null default false,
  completed_at timestamptz,
  projects     text[] not null default '{}',
  assignee     text,
  assigned_by  text,
  is_unread    boolean not null default false,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create table if not exists public.rules (
  id         text primary key default gen_random_uuid()::text,
  board_id   text not null,
  name       text not null,
  enabled    boolean not null default true,
  position   double precision not null default 0,
  condition  jsonb not null,
  action     jsonb not null,
  created_at timestamptz not null default now()
);

-- Projects saved on their own, so a project can exist before any task uses it.
-- Tasks still link to projects by name through tasks.projects.
create table if not exists public.projects (
  id         text primary key default gen_random_uuid()::text,
  board_id   text not null,
  name       text not null,
  created_at timestamptz not null default now(),
  unique (board_id, name)
);

create index if not exists sections_board_idx on public.sections (board_id, position);
create index if not exists tasks_board_idx    on public.tasks (board_id, section_id, position);
create index if not exists rules_board_idx    on public.rules (board_id, position);

-- No login: the anon key may read and write every board.
-- Anyone who has the app URL and a board slug can see and change that board.
-- Newer Supabase projects don't grant table access to `anon` automatically,
-- so grant it explicitly (RLS policies below still apply on top of this).
grant select, insert, update, delete on public.sections, public.tasks, public.rules, public.projects to anon;

alter table public.sections enable row level security;
alter table public.tasks    enable row level security;
alter table public.rules    enable row level security;
alter table public.projects enable row level security;

drop policy if exists "anon full access" on public.sections;
drop policy if exists "anon full access" on public.tasks;
drop policy if exists "anon full access" on public.rules;
drop policy if exists "anon full access" on public.projects;

create policy "anon full access" on public.sections for all to anon using (true) with check (true);
create policy "anon full access" on public.tasks    for all to anon using (true) with check (true);
create policy "anon full access" on public.rules    for all to anon using (true) with check (true);
create policy "anon full access" on public.projects for all to anon using (true) with check (true);

-- ---------------------------------------------------------------------------
-- Realtime: stream row changes on these tables to open boards.
-- Safe to re-run: skips tables that are already published.
-- ---------------------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array['sections', 'tasks', 'rules', 'projects'] loop
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t
    ) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;
