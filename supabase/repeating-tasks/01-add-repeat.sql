-- Adds the column that stores how a task repeats.
--
-- Run this in the Supabase SQL editor BEFORE releasing the app version with repeating tasks.
-- It only adds an empty column: no task is changed or deleted, the app version that is live now
-- keeps working, and running it twice is harmless.
--
-- There is no undo script because none is needed: older app versions ignore the column.

alter table public.tasks add column if not exists repeat jsonb;

-- Tell the API about the new column straight away.
notify pgrst, 'reload schema';
