// PROTOTYPE — throwaway. One fake Game Session with four Game Runs, the last
// one cut short when the physio unloaded the game.

export type PrototypeGameRun = {
  runNumber: number
  score: number
  level: number
  bestCombo: number
  cubesPlaced: number
  bombsDefused: number
  bombsExploded: number
  runSec: number
  plankSec: number
  cutShort: boolean
}

export const PROTOTYPE_GAME_SESSION = {
  gameTitle: 'Plank Object Catcher',
  thumbnailUrl: '/prototype-games/plank-object-catcher.jpg',
  startedAt: new Date('2026-12-09T10:12:00'),
  durationSec: 14 * 60 + 20,
  endReason: 'Stopped by physio',
  status: 'COMPLETED' as const,
  runs: [
    {
      runNumber: 1,
      score: 340,
      level: 3,
      bestCombo: 4,
      cubesPlaced: 14,
      bombsDefused: 0,
      bombsExploded: 1,
      runSec: 92,
      plankSec: 71,
      cutShort: false,
    },
    {
      runNumber: 2,
      score: 520,
      level: 4,
      bestCombo: 6,
      cubesPlaced: 19,
      bombsDefused: 1,
      bombsExploded: 0,
      runSec: 118,
      plankSec: 102,
      cutShort: false,
    },
    {
      runNumber: 3,
      score: 610,
      level: 5,
      bestCombo: 7,
      cubesPlaced: 22,
      bombsDefused: 2,
      bombsExploded: 1,
      runSec: 131,
      plankSec: 118,
      cutShort: false,
    },
    {
      runNumber: 4,
      score: 180,
      level: 2,
      bestCombo: 3,
      cubesPlaced: 7,
      bombsDefused: 0,
      bombsExploded: 0,
      runSec: 41,
      plankSec: 38,
      cutShort: true,
    },
  ] satisfies PrototypeGameRun[],
}

export const PROTOTYPE_SESSION_VARIANTS = [
  { key: 'A', name: 'Like the immersive card' },
  { key: 'B', name: 'Metric tiles and run chart' },
  { key: 'C', name: 'Run by run' },
]

/** `m:ss` for a number of seconds. */
export const formatSec = (sec: number) =>
  `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`

/** Best-of figures count only runs the clock ended, never a cut-short one. */
export function summarizeRuns(runs: PrototypeGameRun[]) {
  const finished = runs.filter((run) => !run.cutShort)
  const best = finished.reduce<PrototypeGameRun | null>(
    (top, run) => (!top || run.score > top.score ? run : top),
    null,
  )
  return {
    runCount: runs.length,
    bestScore: best?.score ?? null,
    bestRunNumber: best?.runNumber ?? null,
    highestLevel: finished.length
      ? Math.max(...finished.map((run) => run.level))
      : null,
    totalPlankSec: runs.reduce((sum, run) => sum + run.plankSec, 0),
    longestPlankSec: Math.max(0, ...runs.map((run) => run.plankSec)),
  }
}
