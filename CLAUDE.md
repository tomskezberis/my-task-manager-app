# My Tasks App (Personal & Small-Group Task Manager, No-Login Cloud Sync)

## Core Architecture
- Personal and small-group task manager built around customizable sections.
- Collapsible List sections and Board columns sharing the exact same `sections` state.
- Always include a non-deletable, locked intake section: "Recently assigned" (`is_locked: true`).
- Tasks created directly in My Tasks start PRIVATE (`projects: []`).
- Tasks can be linked to multiple projects (`projects: ['Launch', 'Ops']`), replacing the Private badge with project chips.
- Externally assigned tasks land in "Recently assigned" with `is_unread: true` (blue dot) until opened in the Task Drawer.
- Optional automation rules run on load and on task updates (e.g., "When due date is today -> move to Do today").

## Persistence (No-Login Shared Link)
- No authentication or login screens.
- Identify the workspace via URL query param `?board=<slug>` (defaulting to `default-team`).
- Persist `sections`, `tasks`, and `rules` in Supabase keyed by `board_id`.
- Every Supabase request sends the slug as an `x-board-id` header; row policies only allow that board's rows (`supabase/board-access`). Live sync is a content-free Broadcast signal per board, then a re-read.
- Optimistically update Zustand immediately, then sync to Supabase.
- Store only an optional local display name ("Who are you?") in `localStorage` for tracking assigned tasks.

## Tech & Conventions
- Vite + React + TypeScript + Tailwind CSS v4 (`@import "tailwindcss";` in `src/index.css`) + Zustand + `@dnd-kit` + `lucide-react` + `date-fns`.
- Keep state mutations in `src/store/useTaskStore.ts` and pure rule evaluation in `src/utils/ruleEngine.ts`.
