import type { BeforeSendEvent } from '@vercel/analytics/react'

/**
 * Runs on every Vercel Analytics event before it is sent. The board's name in the link is the only
 * key to the board, so everything after the path is dropped: `/?board=<slug>` is reported as `/`.
 */
export function withoutBoardLink(event: BeforeSendEvent): BeforeSendEvent {
  const { origin, pathname } = new URL(event.url)
  return { ...event, url: origin + pathname }
}
