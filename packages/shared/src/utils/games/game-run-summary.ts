/** The figures of a Game Run that the summaries read. */
export type GameRunFigures = {
  score: number
  level: number
  plankSec: number
  cutShort: boolean
}

export type GameRunSummary = {
  /** Every run kept, cut short or not. */
  runCount: number
  /** Runs the game's clock ended: the only ones best-of figures count. */
  completedRunCount: number
  /** Plank Time summed over every run, cut-short ones included. */
  totalPlankSec: number
  /** Best of the completed runs; null when there are none. */
  bestScore: number | null
  bestPlankSec: number | null
  bestLevel: number | null
}

function bestOf(values: number[]): number | null {
  return values.length === 0 ? null : Math.max(...values)
}

/**
 * Best-of figures ignore cut-short runs (ADR 0012): a run the physio ended by
 * unloading the game says little about the patient. Total Plank Time still
 * counts them, since the patient really held the plank.
 */
export function summarizeGameRuns(runs: GameRunFigures[]): GameRunSummary {
  const completed = runs.filter((run) => !run.cutShort)
  return {
    runCount: runs.length,
    completedRunCount: completed.length,
    totalPlankSec: runs.reduce((sum, run) => sum + run.plankSec, 0),
    bestScore: bestOf(completed.map((run) => run.score)),
    bestPlankSec: bestOf(completed.map((run) => run.plankSec)),
    bestLevel: bestOf(completed.map((run) => run.level)),
  }
}

export function totalPlankSec(
  runs: Pick<GameRunFigures, 'plankSec'>[],
): number {
  return runs.reduce((sum, run) => sum + run.plankSec, 0)
}

/**
 * The run with the best score among completed runs, for flagging in a table.
 * Ties go to the earlier run. Null when no run completed.
 */
export function bestGameRunIndex(runs: GameRunFigures[]): number | null {
  let best: number | null = null
  runs.forEach((run, index) => {
    if (run.cutShort) return
    if (best === null || run.score > runs[best]!.score) best = index
  })
  return best
}
