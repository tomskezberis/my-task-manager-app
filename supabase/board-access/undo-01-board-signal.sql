-- Undoes 01-add-board-signal.sql. Changes no rows.
-- Refuses to run while step 2 is active: run undo-02-lock-down.sql first.
-- The new app still loads and saves after this, but other people's changes only show up after a
-- refresh, so go back to the old app version first.

begin;
set local lock_timeout = '5s';

do $$
declare t text;
begin
  foreach t in array array['sections', 'tasks', 'rules', 'projects'] loop
    execute format('drop trigger if exists board_signal_insert on public.%I', t);
    execute format('drop trigger if exists board_signal_update on public.%I', t);
    execute format('drop trigger if exists board_signal_delete on public.%I', t);
  end loop;
end $$;

drop function if exists public.signal_board_change();
-- Fails, and rolls everything back, if the step 2 policies still use it.
drop function if exists public.request_board_id();

commit;
