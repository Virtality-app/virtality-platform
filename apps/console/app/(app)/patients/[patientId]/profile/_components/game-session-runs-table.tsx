'use client'

import type { GameRun } from '@virtality/db'
import { Badge } from '@virtality/ui/components/badge'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@virtality/ui/components/table'
import { useClientT } from '@/i18n/use-client-t'
import { getGameRunRows } from '@/lib/game-session-display'
import { cn } from '@/lib/utils'
import GameSessionRunsEmpty from './game-session-runs-empty'

const COLUMNS = [
  'run',
  'score',
  'level',
  'bestCombo',
  'cubesPlaced',
  'bombsDefused',
  'bombsExploded',
  'runTime',
  'plankTime',
] as const

/** Every Game Run of the session, one row each; the best run is flagged. */
const GameSessionRunsTable = ({ runs }: { runs: GameRun[] }) => {
  const { t } = useClientT('patients')
  const rows = getGameRunRows(runs)

  return (
    <div className='space-y-2'>
      <h3 className='font-medium'>{t('session.game.runsTitle')}</h3>
      {rows.length === 0 ? (
        <GameSessionRunsEmpty />
      ) : (
        <>
          <Table>
            <TableHeader>
              <TableRow>
                {COLUMNS.map((column, index) => (
                  <TableHead
                    key={column}
                    className={cn(index > 0 && 'text-right')}
                  >
                    {t(`session.game.columns.${column}`)}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row) => (
                <TableRow
                  key={row.runNumber}
                  data-best={row.isBest || undefined}
                  className={cn(
                    row.cutShort && 'text-muted-foreground',
                    row.isBest && 'bg-muted/50 font-medium',
                  )}
                >
                  <TableCell>
                    <span className='flex flex-wrap items-center gap-2'>
                      {row.runNumber}
                      {row.isBest ? (
                        <Badge variant='secondary' className='font-normal'>
                          {t('session.game.bestRun')}
                        </Badge>
                      ) : null}
                      {row.cutShort ? (
                        <Badge
                          variant='outline'
                          className='font-normal'
                          title={t('session.game.cutShortHint')}
                        >
                          {t('session.game.cutShort')}
                        </Badge>
                      ) : null}
                    </span>
                  </TableCell>
                  {[
                    row.score,
                    row.level,
                    `×${row.bestCombo}`,
                    row.cubesPlaced,
                    row.bombsDefused,
                    row.bombsExploded,
                    row.runTime,
                    row.plankTime,
                  ].map((value, index) => (
                    <TableCell key={index} className='text-right tabular-nums'>
                      {value}
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <p className='text-muted-foreground text-xs'>
            {t('session.game.plankTimeHint')}
          </p>
        </>
      )}
    </div>
  )
}

export default GameSessionRunsTable
