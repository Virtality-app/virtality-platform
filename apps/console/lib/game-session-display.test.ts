import { describe, expect, it } from 'vitest'
import {
  formatGameSeconds,
  getGameRunRows,
  getGameSessionDurationMinutes,
  getGameSessionFigures,
} from './game-session-display'
import { gameRunFixture } from './game-session-fixture'

describe('formatGameSeconds', () => {
  it('writes m:ss, rounded to the second', () => {
    expect(formatGameSeconds(0)).toBe('0:00')
    expect(formatGameSeconds(59.6)).toBe('1:00')
    expect(formatGameSeconds(125.2)).toBe('2:05')
  })
})

describe('getGameSessionDurationMinutes', () => {
  it('runs from load to end', () => {
    expect(
      getGameSessionDurationMinutes({
        startedAt: new Date('2026-10-01T09:00:00Z'),
        endedAt: new Date('2026-10-01T09:12:30Z'),
      }),
    ).toBe(12.5)
  })

  it('is null while the session is open', () => {
    expect(
      getGameSessionDurationMinutes({
        startedAt: new Date('2026-10-01T09:00:00Z'),
        endedAt: null,
      }),
    ).toBeNull()
  })
})

describe('getGameSessionFigures', () => {
  it('has no best figures for a session with no runs', () => {
    expect(getGameSessionFigures([])).toEqual({
      runCount: 0,
      totalPlankSec: 0,
      bestScore: null,
      bestPlankSec: null,
      bestLevel: null,
      bestRunIndex: null,
      bestRunNumber: null,
    })
  })

  it('ignores a cut-short run in the best figures but not in Plank Time', () => {
    const figures = getGameSessionFigures([
      gameRunFixture(1, { score: 200, level: 2, plankSec: 40 }),
      gameRunFixture(2, { score: 900, level: 9, plankSec: 20, cutShort: true }),
    ])
    expect(figures).toMatchObject({
      runCount: 2,
      totalPlankSec: 60,
      bestScore: 200,
      bestLevel: 2,
      bestPlankSec: 40,
      bestRunIndex: 0,
      bestRunNumber: 1,
    })
  })
})

describe('getGameRunRows', () => {
  it('flags the best completed run and the cut-short one', () => {
    const rows = getGameRunRows([
      gameRunFixture(1, { score: 100 }),
      gameRunFixture(2, { score: 500, runSec: 95, plankSec: 61 }),
      gameRunFixture(3, { score: 800, cutShort: true }),
    ])
    expect(rows.map((row) => row.isBest)).toEqual([false, true, false])
    expect(rows.map((row) => row.cutShort)).toEqual([false, false, true])
    expect(rows[1]).toMatchObject({ runTime: '1:35', plankTime: '1:01' })
  })

  it('flags no run when every run was cut short', () => {
    const rows = getGameRunRows([gameRunFixture(1, { cutShort: true })])
    expect(rows[0]!.isBest).toBe(false)
  })
})
