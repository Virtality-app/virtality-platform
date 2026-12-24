// PROTOTYPE: throwaway. The session in a sentence and six numbers, then each
// exercise, which opens to its own.
/* eslint-disable i18next/no-literal-string */
import { useState } from 'react'
import { useExercise } from '@virtality/react-query'
import { buildSessionExerciseMetricRows } from '@/lib/session-exercise-metrics'
import type { SessionListRowModel } from '@/lib/session-list-row'
import ExerciseRow from './exercise-row'
import { exerciseMovement, repSets, sessionMovement } from './movement'
import MovementFigures from './movement-figures'

const SessionExercises = ({ row }: { row: SessionListRowModel }) => {
  const { data: exercises } = useExercise()
  const [openId, setOpenId] = useState<string | null>(null)
  const rows = buildSessionExerciseMetricRows(row.session).map((metrics) => ({
    metrics,
    movement: exerciseMovement(row, metrics),
  }))
  const overall = sessionMovement(
    row,
    rows.map((r) => r.movement),
  )
  const delta = row.progressDeltaPct

  return (
    <div className='flex flex-col gap-6'>
      {overall ? (
        <>
          {delta == null ? null : (
            <p>
              {Math.abs(delta) < 1
                ? 'About the same progress as the time before.'
                : `${Math.abs(delta).toFixed(1)} points ${delta > 0 ? 'more' : 'less'} progress than the time before.`}
            </p>
          )}
          <MovementFigures movement={overall} />
        </>
      ) : (
        <p>The headset recorded no movement.</p>
      )}
      <ul className='divide-y border-y'>
        {rows.map(({ metrics, movement }) => {
          const id = metrics.sessionExerciseId
          const exercise = exercises?.find((e) => e.id === metrics.exerciseId)
          return (
            <ExerciseRow
              key={id}
              name={exercise?.displayName ?? 'Exercise'}
              plan={[exercise?.direction, `${metrics.sets} × ${metrics.reps}`]
                .filter(Boolean)
                .join(', ')}
              movement={movement}
              sets={repSets(row, id)}
              hideFigures={rows.filter((r) => r.movement).length === 1}
              open={openId === id}
              onToggle={() => setOpenId(openId === id ? null : id)}
            />
          )
        })}
      </ul>
    </div>
  )
}

export default SessionExercises
