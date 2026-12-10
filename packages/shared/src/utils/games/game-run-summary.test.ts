import { describe, expect, it } from 'vitest'
import {
  bestGameRunIndex,
  summarizeGameRuns,
  totalPlankSec,
} from './game-run-summary.ts'

const run = (
  score: number,
  level: number,
  plankSec: number,
  cutShort = false,
) => ({ score, level, plankSec, cutShort })

describe('summarizeGameRuns', () => {
  it('has no best figures and no plank time for a session with no runs', () => {
    expect(summarizeGameRuns([])).toEqual({
      runCount: 0,
      completedRunCount: 0,
      totalPlankSec: 0,
      bestScore: null,
      bestPlankSec: null,
      bestLevel: null,
    })
  })

  it('takes best figures from completed runs only', () => {
    const summary = summarizeGameRuns([
      run(100, 2, 30),
      run(250, 4, 45),
      run(900, 9, 99, true),
    ])
    expect(summary.bestScore).toBe(250)
    expect(summary.bestLevel).toBe(4)
    expect(summary.bestPlankSec).toBe(45)
    expect(summary.runCount).toBe(3)
    expect(summary.completedRunCount).toBe(2)
  })

  it('counts a cut-short run in total plank time', () => {
    expect(
      summarizeGameRuns([run(100, 2, 30), run(10, 1, 12.5, true)])
        .totalPlankSec,
    ).toBe(42.5)
  })

  it('has no best figures when every run was cut short', () => {
    const summary = summarizeGameRuns([run(10, 1, 12, true)])
    expect(summary.bestScore).toBeNull()
    expect(summary.runCount).toBe(1)
  })
})

describe('totalPlankSec', () => {
  it('sums plank time', () => {
    expect(totalPlankSec([{ plankSec: 10 }, { plankSec: 5.5 }])).toBe(15.5)
  })
})

describe('bestGameRunIndex', () => {
  it('skips cut-short runs and prefers the earlier of a tie', () => {
    expect(
      bestGameRunIndex([run(100, 1, 1), run(300, 1, 1, true), run(100, 1, 1)]),
    ).toBe(0)
  })

  it('is null when nothing completed', () => {
    expect(bestGameRunIndex([run(1, 1, 1, true)])).toBeNull()
  })
})
