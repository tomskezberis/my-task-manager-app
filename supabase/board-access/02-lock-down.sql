-- Step 2 of 2: THE SWITCH. Run only after step 1 is in place, the new app is released, and every
-- open tab has been refreshed. A tab still running the old app will look empty until refreshed.
--
-- Replaces the open policies with ones that only allow rows of the board named in the request,
-- and stops streaming row changes. Changes no rows. All or nothing: any error leaves things as
-- they were. Safe to re-run. Undo: undo-02-lock-down.sql.

begin;
set local lock_timeout = '5s';

do $$
begin
  if to_regprocedure('public.request_board_id()') is null
     or (select count(*) from pg_trigger
         where tgname in ('board_signal_insert', 'board_signal_update', 'board_signal_delete')
           and tgrelid in ('public.sections'::regclass, 'public.tasks'::regclass,
                           'public.rules'::regclass, 'public.projects'::regclass)) <> 12 then
    raise exception 'Run 01-add-board-signal.sql first. Nothing was changed.';
  end if;
end $$;

do $$
declare t text;
begin
  foreach t in array array['sections', 'tasks', 'rules', 'projects'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "anon full access" on public.%I', t);
    execute format('drop policy if exists "anon board link access" on public.%I', t);
    -- `(select ...)` makes Postgres read the header once per query instead of once per row.
    execute format('create policy "anon board link access" on public.%I for all to anon
      using (board_id = (select public.request_board_id()))
      with check (board_id = (select public.request_board_id()))', t);

    -- Realtime can't apply policies to deletes: it sends deleted ids to every listener, and the
    -- ids of starter rows contain the board's name.
    if exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t
    ) then
      execute format('alter publication supabase_realtime drop table public.%I', t);
    end if;
  end loop;
end $$;

-- Policies add up, so one forgotten open policy would undo all of this.
do $$
declare extra text;
begin
  select string_agg(format('%s: "%s"', tablename, policyname), ', ') into extra
  from pg_policies
  where schemaname = 'public' and tablename in ('sections', 'tasks', 'rules', 'projects')
    and policyname <> 'anon board link access';
  if extra is not null then
    raise exception 'Other policies exist (%). Nothing was changed; review them first.', extra;
  end if;
end $$;

commit;
