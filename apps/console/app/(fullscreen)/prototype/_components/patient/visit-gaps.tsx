// PROTOTYPE: throwaway. The weeks they did not come, longest first.
/* eslint-disable i18next/no-literal-string */
import { differenceInCalendarDays, format } from 'date-fns'
import {
  GAP_THRESHOLD_DAYS,
  type getVisitConsistency,
} from '@/lib/session-metrics'

const SHOWN = 3

const VisitGaps = ({
  gaps,
}: {
  gaps: ReturnType<typeof getVisitConsistency>['gaps']
}) => {
  if (!gaps.length) return null
  const longest = gaps.toSorted((a, b) => b.daysBetween - a.daysBetween)

  return (
    <div>
      <p>
        {gaps.length === 1 ? 'One gap' : `${gaps.length} gaps`} longer than{' '}
        {GAP_THRESHOLD_DAYS} days
        {gaps.length > SHOWN ? `, the ${SHOWN} longest:` : ':'}
      </p>
      <ul className='text-muted-foreground mt-1 tabular-nums'>
        {longest.slice(0, SHOWN).map((gap) => (
          <li key={gap.nextSessionId}>
            {format(gap.prevCompletedAt, 'd MMM')} to{' '}
            {format(gap.nextCompletedAt, 'd MMM')},{' '}
            {differenceInCalendarDays(gap.nextCompletedAt, gap.prevCompletedAt)}{' '}
            days
          </li>
        ))}
      </ul>
    </div>
  )
}

export default VisitGaps
