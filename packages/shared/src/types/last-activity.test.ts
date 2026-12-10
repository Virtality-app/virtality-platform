import { describe, expect, it } from 'vitest'
import { readLastActivity, toLastActivityCells } from './last-activity.js'

describe('Last Activity cells', () => {
  it('round-trips a game', () => {
    const cells = toLastActivityCells({ kind: 'GAME', id: 'game-1' })
    expect(cells).toEqual({
      lastActivityKind: 'GAME',
      lastActivityId: 'game-1',
    })
    expect(readLastActivity(cells)).toEqual({ kind: 'GAME', id: 'game-1' })
  })

  it.each([
    [{}],
    [{ lastActivityKind: 'GAME' as const }],
    [{ lastActivityId: 'p1' }],
    [{ lastActivityKind: 'VIDEO' as never, lastActivityId: 'v1' }],
  ])('reads %j as none', (cells) => {
    expect(readLastActivity(cells)).toBeNull()
  })
})
