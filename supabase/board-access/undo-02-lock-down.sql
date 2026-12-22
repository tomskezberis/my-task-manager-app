-- Undoes 02-lock-down.sql: every board is readable and writable by anyone again, as before.
-- Changes no rows. Both the old and the new app work after this. Safe to re-run.

begin;
set local lock_timeout = '5s';

do $$
declare t text;
begin
  foreach t in array array['sections', 'tasks', 'rules', 'projects'] loop
    execute format('drop policy if exists "anon board link access" on public.%I', t);
    execute format('drop policy if exists "anon full access" on public.%I', t);
    execute format('create policy "anon full access" on public.%I for all to anon
      using (true) with check (true)', t);

    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t
    ) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;

commit;
