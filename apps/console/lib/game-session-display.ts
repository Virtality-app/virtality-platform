import type { GameRun, SessionGame } from '@virtality/db'
import { bestGameRunIndex, summarizeGameRuns } from '@virtality/shared/utils'

/** A Game Session's game, with its Game Runs by run number. */
export type GameSessionData = Pick<
  SessionGame,
  'gameTitle' | 'startedAt' | 'endedAt'
> & { runs: GameRun[] }

/** Seconds as `m:ss`, rounded to the whole second. */
export function formatGameSeconds(seconds: number): string {
  const whole = Math.max(0, Math.round(seconds))
  const minutes = Math.floor(whole / 60)
  return `${minutes}:${(whole % 60).toString().padStart(2, '0')}`
}

/**
 * Minutes from the game confirming load to the physio unloading it (or the
 * headset being lost), room setup and tutorial included. `null` while open.
 */
export function getGameSessionDurationMinutes(
  game: Pick<SessionGame, 'startedAt' | 'endedAt'>,
): number | null {
  if (!game.endedAt) return null
  const ms =
    new Date(game.endedAt).getTime() - new Date(game.startedAt).getTime()
  return Math.max(0, ms / 60_000)
}

export type GameSessionFigures = {
  runCount: number
  /** Plank Time over every run, cut short ones included. */
  totalPlankSec: number
  /** Best of the runs the game's clock ended; `null` when there are none. */
  bestScore: number | null
  bestPlankSec: number | null
  bestLevel: number | null
  /** Index in the runs of the best-scoring completed run; `null` when none. */
  bestRunIndex: number | null
  /** The best run's number, for "Best score (run 3)"; `null` when none. */
  bestRunNumber: number | null
}

export function getGameSessionFigures(runs: GameRun[]): GameSessionFigures {
  const summary = summarizeGameRuns(runs)
  const bestRunIndex = bestGameRunIndex(runs)
  return {
    runCount: summary.runCount,
    totalPlankSec: summary.totalPlankSec,
    bestScore: summary.bestScore,
    bestPlankSec: summary.bestPlankSec,
    bestLevel: summary.bestLevel,
    bestRunIndex,
    bestRunNumber:
      bestRunIndex == null ? null : (runs[bestRunIndex]?.runNumber ?? null),
  }
}

/** One line of the runs table. */
export type GameRunRow = {
  runNumber: number
  score: number
  level: number
  bestCombo: number
  cubesPlaced: number
  bombsDefused: number
  bombsExploded: number
  /** The run's length on the game's clock, `m:ss`. */
  runTime: string
  /** Seconds in the plank, `m:ss`. Never the run's length. */
  plankTime: string
  cutShort: boolean
  isBest: boolean
}

export function getGameRunRows(runs: GameRun[]): GameRunRow[] {
  const bestIndex = bestGameRunIndex(runs)
  return runs.map((run, index) => ({
    runNumber: run.runNumber,
    score: run.score,
    level: run.level,
    bestCombo: run.bestCombo,
    cubesPlaced: run.cubesPlaced,
    bombsDefused: run.bombsDefused,
    bombsExploded: run.bombsExploded,
    runTime: formatGameSeconds(run.runSec),
    plankTime: formatGameSeconds(run.plankSec),
    cutShort: run.cutShort,
    isBest: index === bestIndex,
  }))
}
