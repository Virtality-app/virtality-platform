// PROTOTYPE: throwaway.

import { format, isThisYear } from 'date-fns'
import { ChevronDown } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { SessionListRowModel } from '@/lib/session-list-row'
import KindIcon from '../shared/kind-icon'
import SessionExercises from './session-exercises'
import SessionGame from './session-game'
import SessionNote from './session-note'
import SessionVideo from './session-video'
import SessionWhen from './session-when'

function summary(row: SessionListRowModel): string {
  const minutes =
    row.durationMin == null
      ? null
      : row.durationMin < 1
        ? 'under a minute'
        : `${Math.round(row.durationMin)} min`
  return [
    row.exercisesPlanned
      ? `${row.exercisesDone} of ${row.exercisesPlanned} exercises`
      : null,
    row.game
      ? row.game.runCount === 1
        ? '1 run'
        : `${row.game.runCount} runs`
      : null,
    row.game?.bestScore != null ? `best score ${row.game.bestScore}` : null,
    row.avgProgressPct != null
      ? `${Math.round(row.avgProgressPct)}% progress`
      : null,
    minutes,
    row.session.status === 'INTERRUPTED' ? 'stopped early' : null,
  ]
    .filter(Boolean)
    .join(', ')
}

const SessionRow = ({
  row,
  patientId,
  open,
  onToggle,
}: {
  row: SessionListRowModel
  patientId: string
  open: boolean
  onToggle: () => void
}) => {
  const kind = row.game ? 'game' : row.activity ? 'video' : 'exercise'
  return (
    <div>
      <button
        type='button'
        aria-expanded={open}
        onClick={onToggle}
        className='hover:bg-muted/60 focus-visible:ring-ring/50 flex w-full cursor-pointer items-start gap-4 px-2 py-3 text-left outline-none focus-visible:ring-[3px]'
      >
        <KindIcon
          kind={kind}
          className='text-muted-foreground mt-1 size-5 shrink-0'
        />
        <span className='min-w-0 flex-1'>
          <span className='flex flex-wrap items-baseline justify-between gap-x-4'>
            <span className='font-medium break-words'>{row.programName}</span>
            <span className='text-muted-foreground text-sm tabular-nums'>
              {row.date
                ? format(
                    row.date,
                    isThisYear(row.date) ? 'd MMM' : 'd MMM yyyy',
                  )
                : ''}
            </span>
          </span>
          <span className='text-muted-foreground block text-sm'>
            {summary(row)}
          </span>
          {row.session.notes && !open ? (
            <span className='ph-sensitive mt-1 line-clamp-2 block'>
              {row.session.notes}
            </span>
          ) : null}
        </span>
        <ChevronDown
          className={cn(
            'text-muted-foreground mt-1 size-5 shrink-0 transition-transform duration-200',
            open && 'rotate-180',
          )}
          aria-hidden
        />
      </button>
      {open ? (
        <div className='flex min-w-0 flex-col gap-6 pt-1 pr-2 pb-8 pl-2 sm:pl-11'>
          <SessionWhen row={row} />
          {kind === 'exercise' ? (
            <SessionExercises row={row} />
          ) : kind === 'game' ? (
            <SessionGame row={row} />
          ) : (
            <SessionVideo row={row} />
          )}
          <SessionNote session={row.session} patientId={patientId} />
        </div>
      ) : null}
    </div>
  )
}

export default SessionRow
