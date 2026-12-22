import { expect, it } from 'vitest'
import { withoutBoardLink } from '../src/lib/analytics'

it.each([
  'https://app.test/?board=board-a',
  'https://app.test/?x=1&board=board-a#board-a',
  'https://app.test/?BOARD=board-a',
  'https://app.test/',
])('reports %s without the board name', (url) => {
  expect(withoutBoardLink({ type: 'pageview', url })).toEqual({
    type: 'pageview',
    url: 'https://app.test/',
  })
})
