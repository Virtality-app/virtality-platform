// PROTOTYPE: throwaway.
/* eslint-disable i18next/no-literal-string */
import { format } from 'date-fns'

export type MovementPoint = {
  at: number
  average: number
  best: number | null
  program: string
}

const MovementTooltip = ({
  active,
  payload,
}: {
  active?: boolean
  payload?: { payload: MovementPoint }[]
}) => {
  const point = payload?.[0]?.payload
  if (!active || !point) return null
  return (
    <div className='bg-popover text-popover-foreground max-w-64 rounded-lg border px-3 py-2 text-sm shadow-md'>
      <p className='font-semibold tabular-nums'>
        {Math.round(point.average)}% average
      </p>
      {point.best == null ? null : (
        <p className='tabular-nums'>
          {Math.round(point.best)}% best repetition
        </p>
      )}
      <p className='text-muted-foreground'>
        {format(point.at, 'd MMM yyyy')}, {point.program}
      </p>
    </div>
  )
}

export default MovementTooltip
