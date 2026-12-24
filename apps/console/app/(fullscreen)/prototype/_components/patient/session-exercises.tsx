// PROTOTYPE: throwaway. Seven columns of numbers become one: how far they moved.
/* eslint-disable i18next/no-literal-string */
import { useExercise } from '@virtality/react-query'
import { buildSessionExerciseMetricRows } from '@/lib/session-exercise-metrics'
import type { SessionListRowModel } from '@/lib/session-list-row'

const SessionExercises = ({ row }: { row: SessionListRowModel }) => {
  const { data: exercises } = useExercise()
  const metrics = buildSessionExerciseMetricRows(row.session)
  const delta = row.progressDeltaPct

  return (
    <div>
      {row.avgProgressPct != null ? (
        <p className='mb-3'>
          Reached <b>{Math.round(row.avgProgressPct)}%</b> of the movement on
          average
          {delta != null && Math.abs(delta) >= 1
            ? `, ${Math.abs(Math.round(delta))} points ${delta > 0 ? 'more' : 'less'} than the time before`
            : ''}
          .
        </p>
      ) : null}
      <ul className='flex flex-col gap-2'>
        {metrics.map((m) => {
          const exercise = exercises?.find((e) => e.id === m.exerciseId)
          return (
            <li
              key={m.sessionExerciseId}
              className='flex items-baseline justify-between gap-4 text-sm'
            >
              <span className='min-w-0'>
                {exercise?.displayName ?? 'Exercise'}{' '}
                <span className='text-muted-foreground'>
                  {exercise?.direction} {m.sets} × {m.reps}
                </span>
              </span>
              <span className='shrink-0 tabular-nums'>
                {m.avgProgressPct == null
                  ? 'Not done'
                  : `${Math.round(m.avgProgressPct)}%`}
              </span>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

export default SessionExercises
