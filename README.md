# My Tasks

A task manager for one person or a small group. There are no accounts: each board has its own link,
and everyone who opens that link works on the same tasks.

## What it does

- **List and Board views** of the same sections. Drag tasks between sections with the mouse or the
  keyboard.
- **Recently assigned**, a locked section for tasks assigned by someone else. New ones have a blue
  dot until they are opened or completed. For now the only way to create one is the
  **Simulate assigned task** button, which adds a sample; setting the assignee on a task doesn't send
  it there.
- **Projects.** A task can be in none, one or several. A task in no project shows a Private badge
  and appears only in My Tasks. Renaming a project updates all its tasks.
- **Automation rules**, such as "when the due date is today, move to Do today". They run when the
  board loads and when a task is added or edited. The first matching rule wins.
- **Repeating tasks**: daily, weekly on chosen days, monthly on a date, the last day or a weekday such
  as the last Wednesday, yearly, or a number of days after completion. Completing one adds the next. Dates that were missed are skipped.
- **Live updates.** Changes made by others appear without a refresh.
- Light and dark themes, English and Latvian, and a user guide inside the app.

## Who can see a board

The board is chosen by the link: `?board=example-board`. Without it, the app opens `default-team`.
Opening a name that has never been used creates a new board with sample tasks.

**Anyone with a board's link can see, change and delete everything on it.** That includes tasks marked
Private: the badge only means the task is in no project, and does not hide it from anyone.

- Use a long, random board name. A guessable one, including `default-team`, can be found by anyone.
- Treat the link like a password, and don't store passwords or other sensitive information on a board.
- The name in "Who are you?" is a label saved in the browser. It is not a login.

The database only returns rows of the board named in the request, so boards can't be listed. This
depends on the policies in [`supabase/board-access`](supabase/board-access/README.md).

## Run it locally

You need Node.js 22 or newer and a [Supabase](https://supabase.com) project.

1. Install the packages:

   ```sh
   npm install
   ```

2. For a new Supabase project, run these in its SQL editor, in this order:

   1. [`supabase/schema.sql`](supabase/schema.sql)
   2. [`supabase/board-access/01-add-board-signal.sql`](supabase/board-access/01-add-board-signal.sql)
   3. [`supabase/board-access/02-lock-down.sql`](supabase/board-access/02-lock-down.sql)

   If the database is already in use, follow the
   [board access runbook](supabase/board-access/README.md) instead. A database created before
   repeating tasks also needs
   [`supabase/repeating-tasks/01-add-repeat.sql`](supabase/repeating-tasks/01-add-repeat.sql).

3. Create a file named `.env` in the project folder. Git ignores it.

   ```sh
   VITE_SUPABASE_URL=https://YOUR-PROJECT.supabase.co
   VITE_SUPABASE_ANON_KEY=YOUR-ANON-KEY
   ```

   Both values end up in the built app, where visitors can read them. Use the anon key, never the
   service role key.

4. Start the app and open the address it prints, with `?board=example-board` added:

   ```sh
   npm run dev
   ```

Local changes are saved to whichever Supabase project `.env` points to. Use a separate project, or at
least a separate board, for trying things out.

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the development server |
| `npm test` | Runs the automated tests once |
| `npm run test:watch` | Re-runs tests as files change |
| `npm run lint` | Checks the code with ESLint |
| `npm run build` | Type-checks and builds into `dist/` |
| `npm run preview` | Serves the built app locally |

The tests need no Supabase project and never use the one in `.env`. They cover the rules, the store,
the database policies and live updates, but not the screens or a hosted Supabase project.

## Releasing

Merging to `main` releases the live app through Vercel, so run `npm test` and `npm run build` first.
Database scripts are not part of a release; run them by hand in the Supabase SQL editor.

## How it is built

React, TypeScript, Vite, Tailwind CSS v4, Zustand, dnd-kit and Supabase.

| Path | Contents |
| --- | --- |
| `src/store/useTaskStore.ts` | All state changes. They show at once, then save to Supabase |
| `src/utils/ruleEngine.ts` | Decides which rules apply, with no side effects |
| `src/utils/repeat.ts` | Works out the next date and task of a repeating task |
| `src/lib/` | Board name, Supabase client, live updates and theme |
| `src/components/` | The screens |
| `src/i18n/` | English and Latvian text, and the user guide |
| `supabase/` | Database tables, access policies and undo scripts |
| `tests/` | Automated tests |

[`CLAUDE.md`](CLAUDE.md) has the design rules to follow when changing the code.
