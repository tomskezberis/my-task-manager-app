import type { SupabaseClient } from '@supabase/supabase-js'

export type RealtimeStatus = 'connecting' | 'connected' | 'disconnected'

/** Must match the topic and event sent by `signal_board_change()` in supabase/board-access. */
const topicFor = (boardId: string) => `board-changes:${boardId}`
const CHANGED_EVENT = 'changed'

/** Resolves once the previous channel has closed. */
let previousClosed: Promise<unknown> = Promise.resolve()

/**
 * Listens for "something changed" signals on one board. Returns a function that stops listening.
 *
 * A database trigger sends the signal. It carries no task content, only the fact that the board
 * changed, so the caller re-reads the board. Row changes are not streamed because Realtime can't
 * see the board header that the row policies check, and it sends deletes to everyone.
 */
export function subscribeToBoard(
  db: SupabaseClient,
  boardId: string,
  onChanged: () => void,
  onStatus: (status: RealtimeStatus) => void,
): () => void {
  let stopped = false
  let stop = () => {}

  onStatus('connecting')
  // Every subscription to a board shares one topic, and supabase-js hands back the old channel
  // while it is still closing. Wait for it, so a quick stop/start (React StrictMode, reconnects)
  // gets a fresh channel.
  void previousClosed.then(() => {
    if (stopped) return
    const channel = db
      .channel(topicFor(boardId))
      .on('broadcast', { event: CHANGED_EVENT }, onChanged)
      .subscribe((status, err) => {
        if (status === 'SUBSCRIBED') onStatus('connected')
        else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
          if (err) console.warn('[realtime]', status, err.message)
          onStatus('disconnected')
        }
      })
    stop = () => {
      previousClosed = db.removeChannel(channel).catch(() => {})
    }
  })

  return () => {
    stopped = true
    stop()
  }
}
