import type { BoardId } from '../types/task'

export const DEFAULT_BOARD_ID = 'default-team'

/** Request header that tells the database which board a request is for (see supabase/board-access). */
export const BOARD_HEADER = 'x-board-id'

/** The board is chosen by the link: `?board=<slug>`. */
export function getBoardIdFromUrl(search: string = window.location.search): BoardId {
  const raw = new URLSearchParams(search).get('board') ?? ''
  const slug = raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64)
  return slug || DEFAULT_BOARD_ID
}
