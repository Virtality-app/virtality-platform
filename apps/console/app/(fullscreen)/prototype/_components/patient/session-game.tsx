// PROTOTYPE: throwaway. A game: the best of it, then every run.
/* eslint-disable i18next/no-literal-string */
import {
  formatGameSeconds,
  getGameSessionFigures,
} from '@/lib/game-session-display'
import type { SessionListRowModel } from '@/lib/session-list-row'
import Figure from './figure'
import GameRuns from './game-runs'

const SessionGame = ({ row }: { row: SessionListRowModel }) => {
  const runs = row.session.sessionGame?.runs ?? []
  const best = getGameSessionFigures(runs)

  return (
    <div className='flex min-w-0 flex-col gap-6'>
      {runs.length ? (
        <dl className='grid grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-4'>
          <Figure
            label='Best score'
            value={best.bestScore ?? '—'}
            hint={
              best.bestRunNumber
                ? `Run ${best.bestRunNumber}`
                : 'Only full runs count'
            }
          />
          <Figure label='Highest level' value={best.bestLevel ?? '—'} />
          <Figure
            label='Longest plank'
            value={
              best.bestPlankSec == null
                ? '—'
                : formatGameSeconds(best.bestPlankSec)
            }
          />
          <Figure
            label='Plank in total'
            value={formatGameSeconds(best.totalPlankSec)}
          />
        </dl>
      ) : null}
      <GameRuns runs={runs} />
    </div>
  )
}

export default SessionGame
