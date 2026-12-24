// PROTOTYPE: throwaway. When, for how long and how it ended.
import { format } from 'date-fns'
import type { SessionListRowModel } from '@/lib/session-list-row'

const ENDED: Record<string, string> = {
  ENDED: 'played to the end',
  STOPPED: 'stopped by you',
  TIME_LIMIT: 'reached the time limit',
  INTERRUPTED: 'lost the connection',
  TIMED_OUT: 'closed because nobody was playing',
}

const SessionWhen = ({ row }: { row: SessionListRowModel }) => {
  const { session, date, durationMin } = row
  const reason =
    session.sessionGame?.endReason ?? session.sessionImmersiveVideo?.endReason

  return (
    <p className='text-muted-foreground tabular-nums'>
      {[
        date ? format(date, 'EEEE d MMMM yyyy, H:mm') : null,
        durationMin == null ? null : `${durationMin.toFixed(1)} minutes`,
        reason
          ? ENDED[reason]
          : session.status === 'INTERRUPTED'
            ? 'stopped early'
            : 'completed',
      ]
        .filter(Boolean)
        .join(', ')}
    </p>
  )
}

export default SessionWhen
