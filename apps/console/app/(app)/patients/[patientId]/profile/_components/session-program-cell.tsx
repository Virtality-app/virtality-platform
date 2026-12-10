'use client'

import { Badge } from '@virtality/ui/components/badge'
import { Gamepad2 } from 'lucide-react'
import { useClientT } from '@/i18n/use-client-t'
import type { SessionListRowModel } from '@/lib/session-list-row'
import SessionActivityIcon from './session-activity-icon'
import GameSessionRowSummary from './game-session-row-summary'

/**
 * The program name; the video and an "Immersive video" badge; or the game,
 * a "Game" badge and its runs and best score.
 */
const SessionProgramCell = ({ row }: { row: SessionListRowModel }) => {
  const { t } = useClientT('patients')
  if (row.game) {
    return (
      <div className='flex min-w-0 flex-col gap-0.5'>
        <div className='flex min-w-0 items-center gap-2'>
          <Gamepad2
            aria-hidden
            className='size-4 shrink-0 text-zinc-500 dark:text-zinc-400'
          />
          <span className='truncate text-sm'>{row.programName}</span>
          <Badge variant='secondary' className='shrink-0 font-normal'>
            {t('session.game.badge')}
          </Badge>
        </div>
        <GameSessionRowSummary game={row.game} />
      </div>
    )
  }
  if (!row.activity) {
    return <span className='text-sm'>{row.programName}</span>
  }

  return (
    <div className='flex min-w-0 items-center gap-2'>
      <SessionActivityIcon activity={row.activity} />
      <span className='truncate text-sm'>{row.programName}</span>
      <Badge variant='secondary' className='shrink-0 font-normal'>
        {t('session.immersive.badge')}
      </Badge>
    </div>
  )
}

export default SessionProgramCell
