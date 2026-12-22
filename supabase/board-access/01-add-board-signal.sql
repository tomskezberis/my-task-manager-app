-- Step 1 of 2: ADDITIVE. Run before releasing the app version that uses it.
-- Changes no rows and no policies, so open boards keep working exactly as before.
-- Safe to re-run. Undo: undo-01-board-signal.sql (after undoing step 2, if that was run).

begin;
-- Give up rather than queue behind a long query and block the live app.
set local lock_timeout = '5s';

-- The board named by the current API request, or null when there is none.
-- PostgREST exposes the request's headers, with lowercase names, in `request.headers`.
create or replace function public.request_board_id()
returns text
language sql
stable
set search_path = ''
as $$
  select nullif(nullif(current_setting('request.headers', true), '')::json ->> 'x-board-id', '')
$$;

grant execute on function public.request_board_id() to anon;

-- Tells everyone who has a board open that something on it changed.
-- The message is empty on purpose, and is sent only on a topic that contains the board's name,
-- so receiving it takes the link. Clients then re-read the board through the normal policies.
create or replace function public.signal_board_change()
returns trigger
language plpgsql
security definer -- the anon role can't write to realtime.messages
set search_path = ''
as $$
declare
  boards text[];
  board  text;
begin
  if tg_op = 'INSERT' then
    select array_agg(distinct board_id) into boards from new_rows;
  elsif tg_op = 'DELETE' then
    select array_agg(distinct board_id) into boards from old_rows;
  else
    select array_agg(distinct board_id) into boards
    from (select board_id from new_rows union select board_id from old_rows) as changed;
  end if;

  foreach board in array coalesce(boards, '{}') loop
    perform realtime.send('{}'::jsonb, 'changed', 'board-changes:' || board, false);
  end loop;
  return null;
exception when others then
  -- A missed signal only delays other tabs. It must never stop a task from being saved.
  raise warning 'signal_board_change: %', sqlerrm;
  return null;
end;
$$;

revoke execute on function public.signal_board_change() from public, anon, authenticated;

-- Once per statement, not per row. One trigger per event: Postgres requires that for old/new row sets.
do $$
declare t text;
begin
  foreach t in array array['sections', 'tasks', 'rules', 'projects'] loop
    execute format('create or replace trigger board_signal_insert after insert on public.%I
      referencing new table as new_rows
      for each statement execute function public.signal_board_change()', t);
    execute format('create or replace trigger board_signal_update after update on public.%I
      referencing old table as old_rows new table as new_rows
      for each statement execute function public.signal_board_change()', t);
    execute format('create or replace trigger board_signal_delete after delete on public.%I
      referencing old table as old_rows
      for each statement execute function public.signal_board_change()', t);
  end loop;
end $$;

commit;
