// PROTOTYPE: throwaway. Today's metrics, with "no answer" where there is none
// instead of 0%.
import type { SessionExerciseMetricRow } from '@/lib/session-exercise-metrics'
import {
  getDosePerExercise,
  getRepScoresByExercise,
  getStabilityScore,
} from '@/lib/session-metrics'
import type { SessionListRowModel } from '@/lib/session-list-row'
import type { Movement } from './movement-figures'

export type RepSet = { set: number; reps: { rep: number; score: number }[] }

/** What the headset recorded for one exercise, set by set. */
export function repSets(
  { session }: SessionListRowModel,
  sessionExerciseId: string,
): RepSet[] {
  const data = session.sessionData?.find(
    (d) => d.sessionExerciseId === sessionExerciseId,
  )
  const sets = new Map<number, RepSet['reps']>()
  for (const r of data ? getRepScoresByExercise(data.value) : []) {
    if (!r.setKey) continue
    const set = Number(r.setKey.replace('set_', ''))
    const reps = sets.get(set) ?? []
    reps.push({ rep: reps.length + 1, score: r.score })
    sets.set(set, reps)
  }
  return [...sets]
    .sort(([a], [b]) => a - b)
    .map(([set, reps]) => ({ set, reps }))
}

export function exerciseMovement(
  row: SessionListRowModel,
  metrics: SessionExerciseMetricRow,
): Movement | null {
  if (metrics.avgProgressPct == null) return null
  const sets = repSets(row, metrics.sessionExerciseId)
  return {
    average: metrics.avgProgressPct,
    best: metrics.bestRepPct,
    spread: metrics.consistencySd,
    fatigue: sets.some((s) => s.reps.length > 1)
      ? metrics.fatigueDropOffPct
      : null,
    firstToLast: sets.length > 1 ? metrics.firstToLastSetPct : null,
    load:
      getDosePerExercise(row.session).find(
        (d) => d.sessionExerciseId === metrics.sessionExerciseId,
      )?.dose ?? 0,
  }
}

export function sessionMovement(
  row: SessionListRowModel,
  exercises: (Movement | null)[],
): Movement | null {
  if (row.avgProgressPct == null) return null
  const mean = (key: 'fatigue' | 'firstToLast') => {
    const known = exercises.flatMap((e) => e?.[key] ?? [])
    return known.length ? known.reduce((a, b) => a + b, 0) / known.length : null
  }
  return {
    average: row.avgProgressPct,
    best: row.bestRepPct,
    spread: getStabilityScore(row.session, 'sd').sessionValue,
    fatigue: mean('fatigue'),
    firstToLast: mean('firstToLast'),
    load: getDosePerExercise(row.session).reduce((a, b) => a + b.dose, 0),
  }
}
