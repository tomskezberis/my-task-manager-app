import type { RealtimePostgresChangesPayload, SupabaseClient } from '@supabase/supabase-js'

export type RealtimeTable = 'sections' | 'tasks' | 'rules' | 'projects'
export type RealtimeStatus = 'connecting' | 'connected' | 'disconnected'

const TABLES: RealtimeTable[] = ['sections', 'tasks', 'rules', 'projects']

/** One row change from Postgres, reduced to what the store needs. */
export type RemoteChange =
  | { table: RealtimeTable; type: 'upsert'; row: Record<string, unknown> }
  | { table: RealtimeTable; type: 'delete'; id: string }

/**
 * Subscribes to row changes on one board. Returns a function that removes the channel.
 *
 * Inserts and updates are filtered by `board_id` on the server. Deletes can't be: Postgres only
 * sends the old row's primary key (unless REPLICA IDENTITY FULL is set), and Realtime does not
 * filter DELETE events. So deletes arrive for every board and the store matches them by id.
 */
export function subscribeToBoard(
  db: SupabaseClient,
  boardId: string,
  onChange: (change: RemoteChange) => void,
  onStatus: (status: RealtimeStatus) => void,
): () => void {
  // A unique topic per subscription, so a quick unsubscribe/resubscribe (React StrictMode,
  // reconnects) never reuses a channel that is still closing.
  const channel = db.channel(`board:${boardId}:${Math.random().toString(36).slice(2, 8)}`)

  for (const table of TABLES) {
    const handle = (payload: RealtimePostgresChangesPayload<Record<string, unknown>>) => {
      if (payload.eventType === 'DELETE') {
        const id = payload.old?.id
        if (typeof id === 'string') onChange({ table, type: 'delete', id })
        return
      }
      const row = payload.new
      if (row && row.board_id === boardId) onChange({ table, type: 'upsert', row })
    }
    const filter = `board_id=eq.${boardId}`
    channel
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table, filter }, handle)
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table, filter }, handle)
      .on('postgres_changes', { event: 'DELETE', schema: 'public', table }, handle)
  }

  onStatus('connecting')
  channel.subscribe((status, err) => {
    if (status === 'SUBSCRIBED') onStatus('connected')
    else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
      if (err) console.warn('[realtime]', status, err.message)
      onStatus('disconnected')
    }
  })

  return () => {
    void db.removeChannel(channel)
  }
}
