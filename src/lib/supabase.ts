import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { BOARD_HEADER, getBoardIdFromUrl } from './board'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

export const supabaseConfigError: string | null =
  url && anonKey
    ? null
    : 'Supabase is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env and restart the dev server.'

/**
 * No-login app: there is no user session to persist or refresh. Every request names the board
 * from the link, and the database's row policies only allow that board's rows.
 */
export const supabase: SupabaseClient | null =
  url && anonKey
    ? createClient(url, anonKey, {
        auth: { persistSession: false, autoRefreshToken: false },
        global: { headers: { [BOARD_HEADER]: getBoardIdFromUrl() } },
      })
    : null

/** Returns the client, or throws a readable error when the env vars are missing. */
export function requireSupabase(): SupabaseClient {
  if (!supabase) throw new Error(supabaseConfigError ?? 'Supabase is not configured.')
  return supabase
}
