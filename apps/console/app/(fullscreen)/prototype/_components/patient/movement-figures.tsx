// PROTOTYPE: throwaway. The same five numbers for a session and an exercise,
// each with how to read it.
/* eslint-disable i18next/no-literal-string */
import Figure from './figure'

export type Movement = {
  average: number
  best: number | null
  /** Standard deviation of the repetition scores, in points. */
  spread: number | null
  /** Positive when scores fell. Null with fewer than two repetitions a set. */
  fatigue: number | null
  /** Null with one set. */
  firstToLast: number | null
  load: number
}

const pct = (value: number | null) =>
  value == null ? '—' : `${value.toFixed(1)}%`
const change = (value: number | null) =>
  value == null
    ? '—'
    : `${value > 0 ? '+' : value < 0 ? '−' : ''}${Math.abs(value).toFixed(1)}%`

const MovementFigures = ({ movement }: { movement: Movement }) => {
  const { average, best, spread, fatigue, firstToLast, load } = movement
  return (
    <dl className='grid grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-3'>
      <Figure label='Average progress' value={pct(average)} />
      <Figure label='Best repetition' value={pct(best)} />
      <Figure
        label='Consistency'
        value={spread == null ? '—' : `±${spread.toFixed(1)}`}
        unit={spread == null ? undefined : 'points'}
        hint='Lower is steadier'
      />
      <Figure
        label='Within a set'
        value={change(fatigue == null ? null : -fatigue)}
        hint={
          fatigue == null
            ? 'Needs two repetitions'
            : 'Last reps against the first. Minus is tiring'
        }
      />
      <Figure
        label='Set to set'
        value={change(firstToLast)}
        hint={
          firstToLast == null ? 'Needs two sets' : 'Last set against the first'
        }
      />
      <Figure
        label='Planned load'
        value={load.toLocaleString(undefined, { maximumFractionDigits: 0 })}
        hint='Sets × reps × hold × speed'
      />
    </dl>
  )
}

export default MovementFigures
