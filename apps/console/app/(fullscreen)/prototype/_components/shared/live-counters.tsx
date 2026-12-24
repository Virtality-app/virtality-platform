// PROTOTYPE: throwaway.

import { cn } from '@/lib/utils'
import { clock, counters } from './session-clock'
import type { Session } from './types'

const LiveCounters = ({
  session,
  compact,
}: {
  session: Session
  compact?: boolean
}) => {
  const count = counters(session)
  const figures = count
    ? [
        { label: 'Set', value: count.set, of: count.step.sets },
        { label: 'Rep', value: count.rep, of: count.step.reps },
      ]
    : [{ label: 'Time', value: clock(session.elapsed), of: null }]

  return (
    <dl className={cn('flex', compact ? 'gap-8' : 'gap-16')}>
      {figures.map(({ label, value, of }) => (
        <div key={label}>
          <dt className='text-muted-foreground text-sm'>{label}</dt>
          <dd
            className={cn(
              'font-semibold tracking-tight tabular-nums',
              compact ? 'text-5xl' : 'text-8xl',
            )}
          >
            {value}
            {of ? (
              <span className='text-muted-foreground ml-2 text-xl font-normal tracking-normal'>
                of {of}
              </span>
            ) : null}
          </dd>
        </div>
      ))}
    </dl>
  )
}

export default LiveCounters
