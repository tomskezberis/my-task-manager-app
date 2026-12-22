# Board access

The app has no login: the board's name in the link is the key. These scripts make the database
enforce that. After `02-lock-down.sql`, a request only reaches the board it names, so nobody can list boards
or read one without knowing its name.

What this does not do: anyone who has a link still has full access to that board, and a
guessable name such as `default-team` is still easy to find. Tasks marked Private are still
visible to everyone on the board.

## Order for a live app

Take a backup first. Run each script in the Supabase SQL editor.

1. **Run `01-add-board-signal.sql`.** Adds the new live sync signal. Nothing changes for open tabs.
2. **Release the app version that contains this folder.** Do this after `01`, or changes made
   by other people will only show up after a refresh.
3. **Refresh every open tab and check live sync.** Old and new tabs work side by side at this point.
4. **Check that the board name reaches the database.** In PowerShell, with your own project URL
   and anon key:

   ```powershell
   $url = "https://YOUR-PROJECT.supabase.co"
   $key = "YOUR-ANON-KEY"
   Invoke-RestMethod -Method Post "$url/rest/v1/rpc/request_board_id" -ContentType "application/json" -Body "{}" -Headers @{ apikey = $key; "x-board-id" = "example-board" }
   ```

   It should print `example-board`. If it prints nothing or an error, don't run `02-lock-down.sql`.
5. **Run `02-lock-down.sql`.** A tab still on the old app stops working until it is refreshed;
   its saved tasks are safe.

For a brand new project, run `../schema.sql`, then `01`, then `02`.

## Undo

- `undo-02-lock-down.sql` reopens the tables as they were. Old and new app versions both work after it.
- `undo-01-board-signal.sql` removes the signal. Run it only after `undo-02-lock-down.sql` and going back
  to the old app version.

No script here changes or deletes a row in your tables.
